import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, type DbTransaction } from "@/db";
import {
  ahorrosMovimientos,
  cuotasTarjeta,
  gastosFijos,
  gastosVarios,
  ingresos,
  libroMovimientos,
  objetivosAhorro,
  tarjetas,
  usuarios
} from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import { getArgentinaDateParts, getPeriodoActualAR } from "@/lib/format";
import { requireRole, type AuthUser } from "@/lib/session";
import {
  actualizarFinanzaSchema,
  crearFinanzaSchema
} from "@/schemas/finanzas.schema";
import { listarObjetivosAhorro } from "./objetivos.service";
import { calcularPeriodosCuotas } from "./tarjetas.service";

export interface LibroMovimientoInput {
  hogarId: number;
  fecha?: string;
  periodo: string;
  modulo: string;
  tipo: string;
  descripcion: string;
  importe: number;
  referenciaTipo: string;
  referenciaId?: number | null;
  usuarioId: number;
}

/**
 * Graba un asiento inmutable en el Libro Diario Auditable usando EXCLUSIVAMENTE `tx`.
 * Implementa RF-F5 y Regla 12 (§3.9 / §10.2).
 */
export async function registrarLibroMovimiento(
  tx: DbTransaction,
  datos: LibroMovimientoInput
) {
  return tx
    .insert(libroMovimientos)
    .values({
      hogarId: datos.hogarId,
      fecha: datos.fecha ?? new Date().toISOString(),
      periodo: datos.periodo,
      modulo: datos.modulo,
      tipo: datos.tipo,
      descripcion: datos.descripcion,
      importe: datos.importe,
      referenciaTipo: datos.referenciaTipo,
      referenciaId: datos.referenciaId ?? null,
      usuarioId: datos.usuarioId
    })
    .returning()
    .get();
}

/**
 * Consolida Ingresos, Gastos Fijos, Gastos Varios y Fondo de Ahorros para `/finanzas`.
 * Implementa RF-F1, RF-F2, RF-F3 y RF-F4.
 */
export async function obtenerPanelFinanzas(
  usuarioAutenticado: AuthUser,
  periodo?: string
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const per = periodo || getPeriodoActualAR();
  const hogarId = usuarioAutenticado.hogarId;

  const [ingresosMes, fijos, variosMes, ahorros, tarjetasActivas, objetivos] =
    await Promise.all([
      db
        .select()
        .from(ingresos)
        .where(
          and(
            eq(ingresos.hogarId, hogarId),
            eq(ingresos.periodo, per),
            eq(ingresos.activo, true)
          )
        )
        .orderBy(desc(ingresos.fecha), desc(ingresos.id))
        .all(),
      db
        .select()
        .from(gastosFijos)
        .where(eq(gastosFijos.hogarId, hogarId))
        .orderBy(asc(gastosFijos.diaVencimiento), asc(gastosFijos.nombre))
        .all(),
      db
        .select({
          id: gastosVarios.id,
          periodo: gastosVarios.periodo,
          fecha: gastosVarios.fecha,
          descripcion: gastosVarios.descripcion,
          importe: gastosVarios.importe,
          modalidadPago: gastosVarios.modalidadPago,
          medioContado: gastosVarios.medioContado,
          tarjetaId: gastosVarios.tarjetaId,
          tarjetaNombre: tarjetas.nombre,
          cantidadCuotas: gastosVarios.cantidadCuotas,
          compraSuperId: gastosVarios.compraSuperId,
          activo: gastosVarios.activo
        })
        .from(gastosVarios)
        .leftJoin(tarjetas, eq(gastosVarios.tarjetaId, tarjetas.id))
        .where(
          and(
            eq(gastosVarios.hogarId, hogarId),
            eq(gastosVarios.periodo, per),
            eq(gastosVarios.activo, true)
          )
        )
        .orderBy(desc(gastosVarios.fecha), desc(gastosVarios.id))
        .all(),
      db
        .select({
          id: ahorrosMovimientos.id,
          periodo: ahorrosMovimientos.periodo,
          fecha: ahorrosMovimientos.fecha,
          tipo: ahorrosMovimientos.tipo,
          importe: ahorrosMovimientos.importe,
          descripcion: ahorrosMovimientos.descripcion,
          facturaId: ahorrosMovimientos.facturaId,
          objetivoId: ahorrosMovimientos.objetivoId,
          objetivoNombre: objetivosAhorro.nombre
        })
        .from(ahorrosMovimientos)
        .leftJoin(
          objetivosAhorro,
          eq(ahorrosMovimientos.objetivoId, objetivosAhorro.id)
        )
        .where(eq(ahorrosMovimientos.hogarId, hogarId))
        .orderBy(desc(ahorrosMovimientos.fecha), desc(ahorrosMovimientos.id))
        .all(),
      db
        .select()
        .from(tarjetas)
        .where(and(eq(tarjetas.hogarId, hogarId), eq(tarjetas.activa, true)))
        .orderBy(asc(tarjetas.id))
        .all(),
      listarObjetivosAhorro(usuarioAutenticado, false)
    ]);

  const totalIngresos = ingresosMes.reduce((acc, i) => acc + i.importe, 0);
  const totalGastosFijosActivos = fijos
    .filter((f) => f.activo)
    .reduce((acc, f) => acc + f.importeBase, 0);
  const totalVariosContado = variosMes
    .filter((v) => v.modalidadPago === "contado")
    .reduce((acc, v) => acc + v.importe, 0);
  const totalVariosCredito = variosMes
    .filter((v) => v.modalidadPago === "credito")
    .reduce((acc, v) => acc + v.importe, 0);
  const saldoAhorrosAcumulado = ahorros.reduce((acc, a) => acc + a.importe, 0);

  return {
    periodo: per,
    totales: {
      totalIngresos,
      totalGastosFijosActivos,
      totalVariosContado,
      totalVariosCredito,
      saldoAhorrosAcumulado
    },
    ingresos: ingresosMes,
    gastosFijos: fijos,
    gastosVarios: variosMes,
    ahorrosMovimientos: ahorros,
    objetivosAhorro: objetivos,
    tarjetasActivas
  };
}

/**
 * Crea un ingreso, gasto fijo, gasto vario (Contado o Crédito con cuotas corte día 28)
 * o movimiento de ahorro, asentando en Libro Diario dentro de una transacción.
 * Implementa RF-F1..F5, RF-TC2 y Reglas 5, 6 y 7.
 */
export async function crearMovimientoFinanciero(
  usuarioAutenticado: AuthUser,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const input = parseOrThrow(crearFinanzaSchema, inputSinValidar);
  const hogarId = usuarioAutenticado.hogarId;

  return db.transaction(async (tx) => {
    if (input.entidad === "ingreso") {
      const creado = await tx
        .insert(ingresos)
        .values({
          hogarId,
          periodo: input.periodo,
          fecha: input.fecha,
          descripcion: input.descripcion,
          fuente: input.fuente,
          importe: input.importe,
          usuarioId: usuarioAutenticado.id,
          activo: true
        })
        .returning()
        .get();

      await registrarLibroMovimiento(tx, {
        hogarId,
        fecha: input.fecha,
        periodo: input.periodo,
        modulo: "Finanzas",
        tipo: "ingreso",
        descripcion: `${input.descripcion} (${input.fuente})`,
        importe: input.importe,
        referenciaTipo: "ingresos",
        referenciaId: creado.id,
        usuarioId: usuarioAutenticado.id
      });

      return creado;
    }

    if (input.entidad === "gasto_fijo") {
      return tx
        .insert(gastosFijos)
        .values({
          hogarId,
          nombre: input.nombre,
          categoria: input.categoria,
          importeBase: input.importeBase,
          diaVencimiento: input.diaVencimiento,
          activo: true
        })
        .returning()
        .get();
    }

    if (input.entidad === "gasto_vario") {
      const { periodo } = getArgentinaDateParts(input.fecha);

      let tarjetaSeleccionada: typeof tarjetas.$inferSelect | undefined;
      if (input.modalidadPago === "credito") {
        tarjetaSeleccionada = await tx
          .select()
          .from(tarjetas)
          .where(and(eq(tarjetas.id, input.tarjetaId!), eq(tarjetas.hogarId, hogarId)))
          .get();

        if (!tarjetaSeleccionada) {
          throw new ApiError(404, "NO_ENCONTRADO", "La tarjeta seleccionada no existe.");
        }
        if (!tarjetaSeleccionada.activa) {
          throw new ApiError(
            422,
            "TARJETA_INACTIVA",
            "No podés registrar compras en una tarjeta desactivada."
          );
        }
      }

      const gasto = await tx
        .insert(gastosVarios)
        .values({
          hogarId,
          periodo,
          fecha: input.fecha,
          descripcion: input.descripcion,
          importe: input.importe,
          modalidadPago: input.modalidadPago,
          medioContado:
            input.modalidadPago === "contado" ? input.medioContado! : null,
          tarjetaId:
            input.modalidadPago === "credito" ? tarjetaSeleccionada!.id : null,
          cantidadCuotas:
            input.modalidadPago === "credito" ? input.cantidadCuotas : 1,
          compraSuperId: null,
          usuarioId: usuarioAutenticado.id,
          activo: true
        })
        .returning()
        .get();

      const cuotasGeneradas = [];
      if (input.modalidadPago === "credito" && tarjetaSeleccionada) {
        const plan = calcularPeriodosCuotas(
          input.fecha,
          tarjetaSeleccionada.diaCierre,
          input.cantidadCuotas,
          input.importe
        );

        for (const c of plan) {
          const insertedCuota = await tx
            .insert(cuotasTarjeta)
            .values({
              hogarId,
              tarjetaId: tarjetaSeleccionada.id,
              gastoVarioId: gasto.id,
              numeroCuota: c.numeroCuota,
              totalCuotas: c.totalCuotas,
              periodoResumen: c.periodoResumen,
              importeCuota: c.importeCuota,
              descripcion: input.descripcion,
              activa: true
            })
            .returning()
            .get();
          cuotasGeneradas.push(insertedCuota);
        }
      }

      await registrarLibroMovimiento(tx, {
        hogarId,
        fecha: input.fecha,
        periodo,
        modulo: input.modalidadPago === "credito" ? "Tarjetas" : "Finanzas",
        tipo:
          input.modalidadPago === "credito"
            ? "gasto_vario_credito"
            : "gasto_vario_contado",
        descripcion:
          input.modalidadPago === "credito" && tarjetaSeleccionada
            ? `${input.descripcion} (${tarjetaSeleccionada.nombre} en ${input.cantidadCuotas} cuota/s)`
            : `${input.descripcion} (${input.medioContado})`,
        importe: -input.importe,
        referenciaTipo: "gastos_varios",
        referenciaId: gasto.id,
        usuarioId: usuarioAutenticado.id
      });

      return { gasto, cuotasGeneradas };
    }

    // Movimiento de ahorro (aporte_manual o retiro), opcionalmente destinado a un Objetivo
    let objetivoNombre: string | null = null;
    const objetivoIdFinal = input.objetivoId ?? null;
    if (objetivoIdFinal !== null) {
      const obj = await tx
        .select({ id: objetivosAhorro.id, nombre: objetivosAhorro.nombre, activo: objetivosAhorro.activo })
        .from(objetivosAhorro)
        .where(
          and(
            eq(objetivosAhorro.id, objetivoIdFinal),
            eq(objetivosAhorro.hogarId, hogarId)
          )
        )
        .get();
      if (!obj || !obj.activo) {
        throw new ApiError(
          422,
          "VALIDACION",
          "El objetivo de ahorro seleccionado no existe o está inactivo."
        );
      }
      objetivoNombre = obj.nombre;
    }

    const importeConSigno =
      input.tipo === "retiro" ? -input.importe : input.importe;

    if (input.tipo === "retiro") {
      const saldoRow = await tx
        .select({
          saldo: sql<number>`coalesce(sum(${ahorrosMovimientos.importe}), 0)`.mapWith(
            Number
          )
        })
        .from(ahorrosMovimientos)
        .where(
          objetivoIdFinal !== null
            ? and(
                eq(ahorrosMovimientos.hogarId, hogarId),
                eq(ahorrosMovimientos.objetivoId, objetivoIdFinal)
              )
            : eq(ahorrosMovimientos.hogarId, hogarId)
        )
        .get();

      if ((saldoRow?.saldo ?? 0) < input.importe) {
        throw new ApiError(
          422,
          "VALIDACION",
          objetivoNombre
            ? `El retiro solicitado supera el saldo acumulado en "${objetivoNombre}".`
            : "El retiro solicitado supera el saldo disponible en el Fondo de Ahorros."
        );
      }
    }

    const mov = await tx
      .insert(ahorrosMovimientos)
      .values({
        hogarId,
        periodo: input.periodo,
        fecha: input.fecha,
        tipo: input.tipo,
        importe: importeConSigno,
        descripcion: input.descripcion,
        facturaId: null,
        objetivoId: objetivoIdFinal,
        usuarioId: usuarioAutenticado.id
      })
      .returning()
      .get();

    await registrarLibroMovimiento(tx, {
      hogarId,
      fecha: input.fecha,
      periodo: input.periodo,
      modulo: "Ahorros",
      tipo: input.tipo,
      descripcion: objetivoNombre
        ? `${input.descripcion} · Objetivo: ${objetivoNombre}`
        : input.descripcion,
      importe: importeConSigno,
      referenciaTipo: "ahorros_movimientos",
      referenciaId: mov.id,
      usuarioId: usuarioAutenticado.id
    });

    return mov;
  });
}

/**
 * Actualiza o da de baja lógica un ingreso, gasto fijo o gasto vario.
 * Si se da de baja lógica un gasto vario con crédito, desactiva sus cuotas.
 * Implementa RF-F1..F3 y Regla 12.
 */
export async function actualizarEntidadFinanciera(
  usuarioAutenticado: AuthUser,
  entidadId: number,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const input = parseOrThrow(actualizarFinanzaSchema, inputSinValidar);
  const hogarId = usuarioAutenticado.hogarId;

  return db.transaction(async (tx) => {
    if (input.entidad === "ingreso") {
      const actual = await tx
        .select()
        .from(ingresos)
        .where(and(eq(ingresos.id, entidadId), eq(ingresos.hogarId, hogarId)))
        .get();
      if (!actual) throw new ApiError(404, "NO_ENCONTRADO", "Ingreso no encontrado.");

      const updated = await tx
        .update(ingresos)
        .set({
          ...(input.descripcion !== undefined ? { descripcion: input.descripcion } : {}),
          ...(input.fuente !== undefined ? { fuente: input.fuente } : {}),
          ...(input.importe !== undefined ? { importe: input.importe } : {}),
          ...(input.activo !== undefined ? { activo: input.activo } : {})
        })
        .where(and(eq(ingresos.id, entidadId), eq(ingresos.hogarId, hogarId)))
        .returning()
        .get();

      if (input.activo === false && actual.activo) {
        await registrarLibroMovimiento(tx, {
          hogarId,
          periodo: actual.periodo,
          modulo: "Finanzas",
          tipo: "baja_ingreso",
          descripcion: `Baja lógica de ingreso: ${actual.descripcion}`,
          importe: -actual.importe,
          referenciaTipo: "ingresos",
          referenciaId: actual.id,
          usuarioId: usuarioAutenticado.id
        });
      }
      return updated;
    }

    if (input.entidad === "gasto_fijo") {
      const actual = await tx
        .select()
        .from(gastosFijos)
        .where(and(eq(gastosFijos.id, entidadId), eq(gastosFijos.hogarId, hogarId)))
        .get();
      if (!actual) {
        throw new ApiError(404, "NO_ENCONTRADO", "Gasto fijo no encontrado.");
      }

      return tx
        .update(gastosFijos)
        .set({
          ...(input.nombre !== undefined ? { nombre: input.nombre } : {}),
          ...(input.categoria !== undefined ? { categoria: input.categoria } : {}),
          ...(input.importeBase !== undefined ? { importeBase: input.importeBase } : {}),
          ...(input.diaVencimiento !== undefined
            ? { diaVencimiento: input.diaVencimiento }
            : {}),
          ...(input.activo !== undefined ? { activo: input.activo } : {})
        })
        .where(and(eq(gastosFijos.id, entidadId), eq(gastosFijos.hogarId, hogarId)))
        .returning()
        .get();
    }

    const actual = await tx
      .select()
      .from(gastosVarios)
      .where(and(eq(gastosVarios.id, entidadId), eq(gastosVarios.hogarId, hogarId)))
      .get();
    if (!actual) {
      throw new ApiError(404, "NO_ENCONTRADO", "Gasto vario no encontrado.");
    }

    const updated = await tx
      .update(gastosVarios)
      .set({
        ...(input.descripcion !== undefined ? { descripcion: input.descripcion } : {}),
        ...(input.activo !== undefined ? { activo: input.activo } : {})
      })
      .where(and(eq(gastosVarios.id, entidadId), eq(gastosVarios.hogarId, hogarId)))
      .returning()
      .get();

    if (input.activo === false && actual.activo) {
      await tx
        .update(cuotasTarjeta)
        .set({ activa: false })
        .where(eq(cuotasTarjeta.gastoVarioId, entidadId));

      await registrarLibroMovimiento(tx, {
        hogarId,
        periodo: actual.periodo,
        modulo: "Finanzas",
        tipo: "baja_gasto_vario",
        descripcion: `Baja lógica de gasto vario: ${actual.descripcion}`,
        importe: actual.importe,
        referenciaTipo: "gastos_varios",
        referenciaId: actual.id,
        usuarioId: usuarioAutenticado.id
      });
    }

    return updated;
  });
}

/**
 * Consulta paginada y filtrable del Libro Diario Auditable global.
 * Implementa RF-F5.
 */
export async function listarLibroMovimientos(
  usuarioAutenticado: AuthUser,
  filtros?: {
    periodo?: string;
    modulo?: string;
    tipo?: string;
    usuarioId?: number;
    q?: string;
    page?: number;
    pageSize?: number;
  }
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);

  const page = Math.max(1, filtros?.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filtros?.pageSize ?? 30));
  const offset = (page - 1) * pageSize;

  const conditions = [eq(libroMovimientos.hogarId, usuarioAutenticado.hogarId)];
  if (filtros?.periodo && filtros.periodo !== "all") {
    conditions.push(eq(libroMovimientos.periodo, filtros.periodo));
  }
  if (filtros?.modulo && filtros.modulo !== "all") {
    conditions.push(eq(libroMovimientos.modulo, filtros.modulo));
  }
  if (filtros?.tipo && filtros.tipo !== "all") {
    conditions.push(eq(libroMovimientos.tipo, filtros.tipo));
  }
  if (filtros?.usuarioId) {
    conditions.push(eq(libroMovimientos.usuarioId, filtros.usuarioId));
  }
  if (filtros?.q?.trim()) {
    const pattern = `%${filtros.q.trim().toLowerCase()}%`;
    conditions.push(
      sql`(lower(${libroMovimientos.descripcion}) like ${pattern} or lower(${libroMovimientos.tipo}) like ${pattern})`
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const totalRow = await db
    .select({ total: sql<number>`count(*)`.mapWith(Number) })
    .from(libroMovimientos)
    .where(whereClause)
    .get();

  const rows = await db
    .select({
      id: libroMovimientos.id,
      fecha: libroMovimientos.fecha,
      periodo: libroMovimientos.periodo,
      modulo: libroMovimientos.modulo,
      tipo: libroMovimientos.tipo,
      descripcion: libroMovimientos.descripcion,
      importe: libroMovimientos.importe,
      referenciaTipo: libroMovimientos.referenciaTipo,
      referenciaId: libroMovimientos.referenciaId,
      usuarioId: libroMovimientos.usuarioId,
      usuarioNombre: usuarios.nombre
    })
    .from(libroMovimientos)
    .innerJoin(usuarios, eq(libroMovimientos.usuarioId, usuarios.id))
    .where(whereClause)
    .orderBy(desc(libroMovimientos.fecha), desc(libroMovimientos.id))
    .limit(pageSize)
    .offset(offset)
    .all();

  return {
    data: rows,
    page,
    pageSize,
    total: totalRow?.total ?? 0
  };
}
