import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, type DbTransaction } from "@/db";
import {
  categorias,
  compraSuperItems,
  comprasSuper,
  configuracionFamiliar,
  cuotasTarjeta,
  facturasMensuales,
  gastosVarios,
  productos,
  tarjetas,
  usuarios
} from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import {
  getArgentinaDateParts,
  getPeriodoActualAR,
  getStockSemaforo
} from "@/lib/format";
import { requireRole, type AuthUser } from "@/lib/session";
import {
  anularCompraSuperSchema,
  crearCompraSuperSchema
} from "@/schemas/supermercado.schema";
import { registrarLibroMovimiento } from "./finanzas.service";
import { moverStock } from "./stock.service";
import { calcularPeriodosCuotas } from "./tarjetas.service";

async function generarSiguienteNumeroCompra(
  tx: DbTransaction,
  hogarId: number
): Promise<{
  numero: number;
  numeroFormateado: string;
}> {
  const row = await tx
    .select({ maxNum: sql<number>`coalesce(max(${comprasSuper.numero}), 0)`.mapWith(Number) })
    .from(comprasSuper)
    .where(eq(comprasSuper.hogarId, hogarId))
    .get();
  const numero = (row?.maxNum ?? 0) + 1;
  return {
    numero,
    numeroFormateado: `SUP-${String(numero).padStart(5, "0")}`
  };
}

/**
 * Devuelve la lista inteligente del Modo Supermercado (habituales ordenados por faltantes rojo primero),
 * el estado en vivo de la Variable de Mercadería del período y las tarjetas activas.
 * Implementa RF-SM1, RF-SM2 y RF-SM3.
 */
export async function obtenerEstadoSupermercado(
  usuarioAutenticado: AuthUser,
  periodo?: string
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor", "integrante"]);
  const per = periodo || getPeriodoActualAR();
  const hogarId = usuarioAutenticado.hogarId;

  const [prods, cats, facturaActiva, cfg, comprasContado, tarjetasActivas] =
    await Promise.all([
      db
        .select({
          id: productos.id,
          codigo: productos.codigo,
          nombre: productos.nombre,
          categoriaId: productos.categoriaId,
          categoriaNombre: categorias.nombre,
          existencia: productos.existencia,
          stockMinimo: productos.stockMinimo,
          ultimoPrecio: productos.ultimoPrecio,
          habitualSuper: productos.habitualSuper
        })
        .from(productos)
        .innerJoin(categorias, eq(productos.categoriaId, categorias.id))
        .where(and(eq(productos.hogarId, hogarId), eq(productos.activo, true)))
        .orderBy(asc(categorias.orden), asc(productos.nombre))
        .all(),
      db
        .select()
        .from(categorias)
        .where(and(eq(categorias.hogarId, hogarId), eq(categorias.activa, true)))
        .orderBy(asc(categorias.orden))
        .all(),
      db
        .select({
          presupuestoMercaderia: facturasMensuales.presupuestoMercaderia
        })
        .from(facturasMensuales)
        .where(
          and(
            eq(facturasMensuales.hogarId, hogarId),
            eq(facturasMensuales.periodo, per),
            eq(facturasMensuales.estado, "emitida")
          )
        )
        .get(),
      db
        .select()
        .from(configuracionFamiliar)
        .where(eq(configuracionFamiliar.id, hogarId))
        .get(),
      db
        .select({ total: comprasSuper.total })
        .from(comprasSuper)
        .where(
          and(
            eq(comprasSuper.hogarId, hogarId),
            eq(comprasSuper.periodo, per),
            eq(comprasSuper.estado, "confirmada"),
            eq(comprasSuper.modalidadPago, "contado")
          )
        )
        .all(),
      usuarioAutenticado.rol === "integrante"
        ? Promise.resolve([])
        : db
            .select()
            .from(tarjetas)
            .where(and(eq(tarjetas.hogarId, hogarId), eq(tarjetas.activa, true)))
            .orderBy(asc(tarjetas.id))
            .all()
    ]);

  const ordenSem = { rojo: 0, amarillo: 1, verde: 2 };
  const productosOrdenados = prods
    .map((p) => {
      const sem = getStockSemaforo(p.existencia, p.stockMinimo);
      return { ...p, semaforo: sem.estado, semaforoLabel: sem.label };
    })
    .sort((a, b) => {
      if (a.habitualSuper !== b.habitualSuper) return a.habitualSuper ? -1 : 1;
      const diff = ordenSem[a.semaforo] - ordenSem[b.semaforo];
      if (diff !== 0) return diff;
      return a.nombre.localeCompare(b.nombre, "es-AR");
    });

  const presupuestoMercaderia =
    facturaActiva?.presupuestoMercaderia ??
    cfg?.presupuestoMercaderiaDefault ??
    42000000;
  const gastadoContado = comprasContado.reduce((a, c) => a + c.total, 0);
  const disponibleMercaderia = presupuestoMercaderia - gastadoContado;
  const porcentajeUso =
    presupuestoMercaderia > 0
      ? Math.round((gastadoContado / presupuestoMercaderia) * 1000) / 10
      : 0;

  return {
    periodo: per,
    puedeConfirmarCompra: usuarioAutenticado.rol !== "integrante",
    productos: productosOrdenados,
    categorias: cats,
    tarjetasActivas,
    mercaderia:
      usuarioAutenticado.rol === "integrante"
        ? null
        : {
            presupuestoMercaderia,
            gastadoContado,
            disponibleMercaderia,
            porcentajeUso
          }
  };
}

/**
 * Checkout transaccional atómico de una compra de supermercado (admin / cogestor).
 * En una sola transacción `tx`:
 * 1) Asigna número correlativo de compra
 * 2) Guarda cabecera e ítems con precios unitarios congelados
 * 3) Incrementa existencias vía `moverStock(tx, ...)` (`compra_super`)
 * 4) Actualiza `productos.ultimoPrecio` de referencia
 * 5) Imputa a Contado (Variable Mercadería) o Crédito (`gasto_vario` + `cuotas_tarjeta` corte día 28)
 * 6) Registra asiento en `libro_movimientos`
 * Implementa RF-SM2..4 y Reglas 1, 2, 4, 5, 6, 7 y 8.
 */
export async function confirmarCompraSupermercado(
  usuarioAutenticado: AuthUser,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const input = parseOrThrow(crearCompraSuperSchema, inputSinValidar);
  const hogarId = usuarioAutenticado.hogarId;

  return db.transaction(async (tx) => {
    const fechaISO = input.fecha ?? new Date().toISOString();
    const { periodo } = getArgentinaDateParts(fechaISO);

    let tarjetaElegida: typeof tarjetas.$inferSelect | undefined;
    if (input.pago.modalidad === "credito") {
      tarjetaElegida = await tx
        .select()
        .from(tarjetas)
        .where(and(eq(tarjetas.id, input.pago.tarjetaId), eq(tarjetas.hogarId, hogarId)))
        .get();
      if (!tarjetaElegida) {
        throw new ApiError(404, "NO_ENCONTRADO", "La tarjeta seleccionada no existe.");
      }
      if (!tarjetaElegida.activa) {
        throw new ApiError(
          422,
          "TARJETA_INACTIVA",
          "No se puede abonar con una tarjeta inactiva."
        );
      }
    }

    // Validar todos los productos y calcular total exacto en centavos
    const itemsPreparados: Array<{
      productoId: number;
      descripcion: string;
      cantidad: number;
      precioUnitario: number;
      subtotal: number;
    }> = [];

    let totalCentavos = 0;
    for (const item of input.items) {
      const prod = await tx
        .select()
        .from(productos)
        .where(and(eq(productos.id, item.productoId), eq(productos.hogarId, hogarId)))
        .get();
      if (!prod) {
        throw new ApiError(
          404,
          "NO_ENCONTRADO",
          `El producto #${item.productoId} no existe.`
        );
      }
      if (!prod.activo) {
        throw new ApiError(
          422,
          "PRODUCTO_INACTIVO",
          `El producto "${prod.nombre}" está dado de baja.`
        );
      }
      const subtotal = item.cantidad * item.precioUnitario;
      totalCentavos += subtotal;
      itemsPreparados.push({
        productoId: prod.id,
        descripcion: prod.nombre,
        cantidad: item.cantidad,
        precioUnitario: item.precioUnitario,
        subtotal
      });
    }

    const seq = await generarSiguienteNumeroCompra(tx, hogarId);

    const compra = await tx
      .insert(comprasSuper)
      .values({
        hogarId,
        numero: seq.numero,
        numeroFormateado: seq.numeroFormateado,
        periodo,
        fecha: fechaISO,
        comercio: input.comercio,
        total: totalCentavos,
        modalidadPago: input.pago.modalidad,
        medioContado:
          input.pago.modalidad === "contado" ? input.pago.medioContado : null,
        tarjetaId:
          input.pago.modalidad === "credito" ? tarjetaElegida!.id : null,
        cantidadCuotas:
          input.pago.modalidad === "credito" ? input.pago.cuotas : 1,
        estado: "confirmada",
        motivoAnulacion: null,
        usuarioId: usuarioAutenticado.id
      })
      .returning()
      .get();

    for (const it of itemsPreparados) {
      await tx.insert(compraSuperItems).values({
        compraSuperId: compra.id,
        productoId: it.productoId,
        descripcion: it.descripcion,
        cantidad: it.cantidad,
        precioUnitario: it.precioUnitario,
        subtotal: it.subtotal
      });

      // Única puerta de cambio de stock usando tx
      await moverStock(tx, {
        productoId: it.productoId,
        hogarId,
        tipo: "compra_super",
        cantidadConSigno: it.cantidad,
        motivo: `Compra ${compra.numeroFormateado} (${input.comercio})`,
        usuarioId: usuarioAutenticado.id,
        compraSuperId: compra.id,
        fecha: fechaISO
      });

      // Actualiza último precio pagado como referencia (Regla 4)
      await tx
        .update(productos)
        .set({ ultimoPrecio: it.precioUnitario })
        .where(and(eq(productos.id, it.productoId), eq(productos.hogarId, hogarId)));
    }

    let cuotasGeneradas: Array<typeof cuotasTarjeta.$inferSelect> = [];
    if (input.pago.modalidad === "credito" && tarjetaElegida) {
      const gastoVario = await tx
        .insert(gastosVarios)
        .values({
          hogarId,
          periodo,
          fecha: fechaISO,
          descripcion: `Compra Súper ${compra.numeroFormateado} (${input.comercio})`,
          importe: totalCentavos,
          modalidadPago: "credito",
          medioContado: null,
          tarjetaId: tarjetaElegida.id,
          cantidadCuotas: input.pago.cuotas,
          compraSuperId: compra.id,
          usuarioId: usuarioAutenticado.id,
          activo: true
        })
        .returning()
        .get();

      const plan = calcularPeriodosCuotas(
        fechaISO,
        tarjetaElegida.diaCierre,
        input.pago.cuotas,
        totalCentavos
      );

      for (const c of plan) {
        const cuota = await tx
          .insert(cuotasTarjeta)
          .values({
            hogarId,
            tarjetaId: tarjetaElegida.id,
            gastoVarioId: gastoVario.id,
            numeroCuota: c.numeroCuota,
            totalCuotas: c.totalCuotas,
            periodoResumen: c.periodoResumen,
            importeCuota: c.importeCuota,
            descripcion: `Supermercado ${input.comercio} (${compra.numeroFormateado})`,
            activa: true
          })
          .returning()
          .get();
        cuotasGeneradas.push(cuota);
      }
    }

    await registrarLibroMovimiento(tx, {
      hogarId,
      fecha: fechaISO,
      periodo,
      modulo: "Supermercado",
      tipo:
        input.pago.modalidad === "contado"
          ? "compra_super_contado"
          : "compra_super_credito",
      descripcion:
        input.pago.modalidad === "contado"
          ? `Compra ${compra.numeroFormateado} en ${input.comercio} — Contado (${input.pago.medioContado})`
          : `Compra ${compra.numeroFormateado} en ${input.comercio} — ${tarjetaElegida?.nombre} (${input.pago.cuotas} cuota/s)`,
      importe: -totalCentavos,
      referenciaTipo: "compras_super",
      referenciaId: compra.id,
      usuarioId: usuarioAutenticado.id
    });

    // Devolver estado actualizado de Variable de Mercadería del período
    const facturaActiva = await tx
      .select({ presupuestoMercaderia: facturasMensuales.presupuestoMercaderia })
      .from(facturasMensuales)
      .where(
        and(
          eq(facturasMensuales.hogarId, hogarId),
          eq(facturasMensuales.periodo, periodo),
          eq(facturasMensuales.estado, "emitida")
        )
      )
      .get();
    const cfg = await tx
      .select({ presupuestoMercaderiaDefault: configuracionFamiliar.presupuestoMercaderiaDefault })
      .from(configuracionFamiliar)
      .where(eq(configuracionFamiliar.id, hogarId))
      .get();
    const gastadoRow = await tx
      .select({
        total: sql<number>`coalesce(sum(${comprasSuper.total}), 0)`.mapWith(Number)
      })
      .from(comprasSuper)
      .where(
        and(
          eq(comprasSuper.hogarId, hogarId),
          eq(comprasSuper.periodo, periodo),
          eq(comprasSuper.estado, "confirmada"),
          eq(comprasSuper.modalidadPago, "contado")
        )
      )
      .get();

    const presupuestoMercaderia =
      facturaActiva?.presupuestoMercaderia ??
      cfg?.presupuestoMercaderiaDefault ??
      42000000;
    const gastadoContado = gastadoRow?.total ?? 0;

    return {
      compra,
      items: itemsPreparados,
      cuotasGeneradas,
      estadoMercaderia: {
        presupuestoMercaderia,
        gastadoContado,
        disponibleMercaderia: presupuestoMercaderia - gastadoContado,
        porcentajeUso:
          presupuestoMercaderia > 0
            ? Math.round((gastadoContado / presupuestoMercaderia) * 1000) / 10
            : 0
      }
    };
  });
}

/**
 * Anula una compra de supermercado en una única transacción (exclusivo admin).
 * Revierte el stock ingresado (fallando con 409 STOCK_INSUFICIENTE si ya se consumió),
 * anula cuotas de tarjeta si fue a crédito y deja asiento en Libro Diario.
 * Implementa RF-SM5 y Reglas 1, 2 y 12.
 */
export async function anularCompraSupermercado(
  usuarioAutenticado: AuthUser,
  compraId: number,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin"]);
  const input = parseOrThrow(anularCompraSuperSchema, inputSinValidar);

  const hogarId = usuarioAutenticado.hogarId;
  return db.transaction(async (tx) => {
    const compra = await tx
      .select()
      .from(comprasSuper)
      .where(and(eq(comprasSuper.id, compraId), eq(comprasSuper.hogarId, hogarId)))
      .get();

    if (!compra) {
      throw new ApiError(404, "NO_ENCONTRADO", "Compra de supermercado no encontrada.");
    }
    if (compra.estado === "anulada") {
      throw new ApiError(409, "COMPRA_ANULADA", "Esta compra ya se encuentra anulada.");
    }

    const items = await tx
      .select()
      .from(compraSuperItems)
      .where(eq(compraSuperItems.compraSuperId, compraId))
      .all();

    for (const it of items) {
      await moverStock(tx, {
        productoId: it.productoId,
        hogarId,
        tipo: "anulacion_compra",
        cantidadConSigno: -it.cantidad,
        motivo: `Anulación compra ${compra.numeroFormateado}: ${input.motivo}`,
        usuarioId: usuarioAutenticado.id,
        compraSuperId: compra.id
      });
    }

    // Si fue con tarjeta, desactivar gasto_vario y sus cuotas
    if (compra.modalidadPago === "credito") {
      const gv = await tx
        .select({ id: gastosVarios.id })
        .from(gastosVarios)
        .where(eq(gastosVarios.compraSuperId, compra.id))
        .get();

      if (gv) {
        await tx
          .update(gastosVarios)
          .set({ activo: false })
          .where(eq(gastosVarios.id, gv.id));
        await tx
          .update(cuotasTarjeta)
          .set({ activa: false })
          .where(eq(cuotasTarjeta.gastoVarioId, gv.id));
      }
    }

    const updated = await tx
      .update(comprasSuper)
      .set({
        estado: "anulada",
        motivoAnulacion: input.motivo
      })
      .where(eq(comprasSuper.id, compra.id))
      .returning()
      .get();

    await registrarLibroMovimiento(tx, {
      hogarId,
      periodo: compra.periodo,
      modulo: "Supermercado",
      tipo: "anulacion_compra",
      descripcion: `Anulación ${compra.numeroFormateado} (${compra.comercio}): ${input.motivo}`,
      importe: compra.total,
      referenciaTipo: "compras_super",
      referenciaId: compra.id,
      usuarioId: usuarioAutenticado.id
    });

    return updated;
  });
}

/**
 * Lista el historial de compras de supermercado (admin / cogestor).
 * Implementa RF-SM4.
 */
export async function listarComprasSuper(
  usuarioAutenticado: AuthUser,
  periodo?: string
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);

  const hogarId = usuarioAutenticado.hogarId;
  const rows = await db
    .select({
      id: comprasSuper.id,
      numero: comprasSuper.numero,
      numeroFormateado: comprasSuper.numeroFormateado,
      periodo: comprasSuper.periodo,
      fecha: comprasSuper.fecha,
      comercio: comprasSuper.comercio,
      total: comprasSuper.total,
      modalidadPago: comprasSuper.modalidadPago,
      medioContado: comprasSuper.medioContado,
      tarjetaId: comprasSuper.tarjetaId,
      tarjetaNombre: tarjetas.nombre,
      cantidadCuotas: comprasSuper.cantidadCuotas,
      estado: comprasSuper.estado,
      motivoAnulacion: comprasSuper.motivoAnulacion,
      usuarioNombre: usuarios.nombre
    })
    .from(comprasSuper)
    .leftJoin(tarjetas, eq(comprasSuper.tarjetaId, tarjetas.id))
    .innerJoin(usuarios, eq(comprasSuper.usuarioId, usuarios.id))
    .where(
      periodo && periodo !== "all"
        ? and(eq(comprasSuper.hogarId, hogarId), eq(comprasSuper.periodo, periodo))
        : eq(comprasSuper.hogarId, hogarId)
    )
    .orderBy(desc(comprasSuper.fecha), desc(comprasSuper.id))
    .all();

  const itemsAll = await db.select().from(compraSuperItems).all();
  const itemsByCompra = new Map<number, typeof itemsAll>();
  for (const it of itemsAll) {
    const arr = itemsByCompra.get(it.compraSuperId) ?? [];
    arr.push(it);
    itemsByCompra.set(it.compraSuperId, arr);
  }

  return rows.map((r) => ({
    ...r,
    items: itemsByCompra.get(r.id) ?? []
  }));
}

/**
 * Obtiene el detalle congelado de una compra específica.
 * Implementa RF-SM4.
 */
export async function obtenerDetalleCompraSuper(
  usuarioAutenticado: AuthUser,
  compraId: number
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);

  const compra = await db
    .select({
      id: comprasSuper.id,
      numero: comprasSuper.numero,
      numeroFormateado: comprasSuper.numeroFormateado,
      periodo: comprasSuper.periodo,
      fecha: comprasSuper.fecha,
      comercio: comprasSuper.comercio,
      total: comprasSuper.total,
      modalidadPago: comprasSuper.modalidadPago,
      medioContado: comprasSuper.medioContado,
      tarjetaId: comprasSuper.tarjetaId,
      tarjetaNombre: tarjetas.nombre,
      cantidadCuotas: comprasSuper.cantidadCuotas,
      estado: comprasSuper.estado,
      motivoAnulacion: comprasSuper.motivoAnulacion,
      usuarioNombre: usuarios.nombre
    })
    .from(comprasSuper)
    .leftJoin(tarjetas, eq(comprasSuper.tarjetaId, tarjetas.id))
    .innerJoin(usuarios, eq(comprasSuper.usuarioId, usuarios.id))
    .where(
      and(
        eq(comprasSuper.id, compraId),
        eq(comprasSuper.hogarId, usuarioAutenticado.hogarId)
      )
    )
    .get();

  if (!compra) {
    throw new ApiError(404, "NO_ENCONTRADO", "Compra no encontrada.");
  }

  const items = await db
    .select()
    .from(compraSuperItems)
    .where(eq(compraSuperItems.compraSuperId, compraId))
    .orderBy(asc(compraSuperItems.id))
    .all();

  return { compra, items };
}
