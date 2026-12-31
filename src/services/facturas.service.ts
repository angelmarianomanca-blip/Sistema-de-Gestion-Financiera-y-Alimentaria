import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { db, type DbTransaction } from "@/db";
import {
  ahorrosMovimientos,
  cierresMercaderia,
  comprasSuper,
  configuracionFamiliar,
  cuotasTarjeta,
  eventosCalendario,
  facturaRenglones,
  facturasMensuales,
  gastosFijos,
  gastosVarios,
  ingresos,
  objetivosAhorro,
  tarjetas,
  usuarios
} from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import { addMonthsToPeriodo, getPeriodoActualAR } from "@/lib/format";
import { requireRole, type AuthUser } from "@/lib/session";
import {
  anularFacturaSchema,
  cierreMercaderiaSchema,
  emitirFacturaSchema
} from "@/schemas/facturas.schema";
import { registrarLibroMovimiento } from "./finanzas.service";
import { listarObjetivosAhorro } from "./objetivos.service";

async function generarSiguienteNumeroFactura(
  tx: DbTransaction,
  hogarId: number
): Promise<{
  puntoVenta: number;
  numero: number;
  numeroFormateado: string;
}> {
  const row = await tx
    .select({ maxNum: sql<number>`coalesce(max(${facturasMensuales.numero}), 0)`.mapWith(Number) })
    .from(facturasMensuales)
    .where(eq(facturasMensuales.hogarId, hogarId))
    .get();

  const puntoVenta = 1;
  const numero = (row?.maxNum ?? 0) + 1;
  const numeroFormateado = `${String(puntoVenta).padStart(4, "0")}-${String(numero).padStart(8, "0")}`;
  return { puntoVenta, numero, numeroFormateado };
}

/**
 * Calcula los insumos precargados para la vista dividida de `/facturas/nueva`.
 * Incluye ingresos activos, plantilla de gastos fijos, resúmenes de tarjetas del período,
 * gastos varios al contado, cumpleaños del mes y alerta de exceso anterior pendiente.
 * Implementa RF-FM1.
 */
export async function obtenerInsumosNuevaFactura(
  usuarioAutenticado: AuthUser,
  periodo?: string
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const per = periodo || getPeriodoActualAR();
  const hogarId = usuarioAutenticado.hogarId;
  const [anioStr, mesStr] = per.split("-");
  const anioNum = Number(anioStr);
  const mesNum = Number(mesStr);
  const perAnterior = addMonthsToPeriodo(per, -1);

  const [
    facturaExistente,
    cfg,
    ingresosMes,
    fijosActivos,
    cuotasMes,
    variosContado,
    eventosMes,
    alertaExcesoAnterior,
    objetivosActivos
  ] = await Promise.all([
    db
      .select({
        id: facturasMensuales.id,
        numeroFormateado: facturasMensuales.numeroFormateado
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
      .select()
      .from(ingresos)
      .where(
        and(
          eq(ingresos.hogarId, hogarId),
          eq(ingresos.periodo, per),
          eq(ingresos.activo, true)
        )
      )
      .all(),
    db
      .select()
      .from(gastosFijos)
      .where(and(eq(gastosFijos.hogarId, hogarId), eq(gastosFijos.activo, true)))
      .orderBy(asc(gastosFijos.diaVencimiento), asc(gastosFijos.nombre))
      .all(),
    db
      .select({
        tarjetaId: cuotasTarjeta.tarjetaId,
        tarjetaNombre: tarjetas.nombre,
        tarjetaUltimos4: tarjetas.ultimos4,
        importeCuota: cuotasTarjeta.importeCuota
      })
      .from(cuotasTarjeta)
      .innerJoin(tarjetas, eq(cuotasTarjeta.tarjetaId, tarjetas.id))
      .where(
        and(
          eq(cuotasTarjeta.hogarId, hogarId),
          eq(cuotasTarjeta.periodoResumen, per),
          eq(cuotasTarjeta.activa, true)
        )
      )
      .all(),
    db
      .select()
      .from(gastosVarios)
      .where(
        and(
          eq(gastosVarios.hogarId, hogarId),
          eq(gastosVarios.periodo, per),
          eq(gastosVarios.modalidadPago, "contado"),
          eq(gastosVarios.activo, true)
        )
      )
      .all(),
    db
      .select()
      .from(eventosCalendario)
      .where(
        and(
          eq(eventosCalendario.hogarId, hogarId),
          eq(eventosCalendario.activo, true),
          eq(eventosCalendario.mes, mesNum)
        )
      )
      .all(),
    db
      .select()
      .from(cierresMercaderia)
      .where(
        and(
          eq(cierresMercaderia.hogarId, hogarId),
          eq(cierresMercaderia.periodo, perAnterior),
          eq(cierresMercaderia.resultado, "exceso_alerta"),
          isNull(cierresMercaderia.alertaAplicadaEnFacturaId)
        )
      )
      .get(),
    listarObjetivosAhorro(usuarioAutenticado, false)
  ]);

  const eventosFiltrados = eventosMes.filter(
    (e) => e.anio === null || e.anio === anioNum
  );

  // Agrupar cuotas por tarjeta
  const resumenPorTarjetaMap = new Map<
    number,
    { tarjetaId: number; nombre: string; ultimos4: string | null; total: number; cantidadCuotas: number }
  >();
  for (const c of cuotasMes) {
    const prev = resumenPorTarjetaMap.get(c.tarjetaId) ?? {
      tarjetaId: c.tarjetaId,
      nombre: c.tarjetaNombre,
      ultimos4: c.tarjetaUltimos4,
      total: 0,
      cantidadCuotas: 0
    };
    prev.total += c.importeCuota;
    prev.cantidadCuotas += 1;
    resumenPorTarjetaMap.set(c.tarjetaId, prev);
  }

  const resumenTarjetas = Array.from(resumenPorTarjetaMap.values());
  const totalIngresos = ingresosMes.reduce((a, i) => a + i.importe, 0);
  const totalTarjetas = resumenTarjetas.reduce((a, t) => a + t.total, 0);
  const totalVariosContado = variosContado.reduce((a, v) => a + v.importe, 0);
  const sugeridoCumpleanos = eventosFiltrados.reduce(
    (a, e) => a + (e.montoEstimado ?? 0),
    0
  );

  return {
    periodo: per,
    facturaActivaExistente: facturaExistente ?? null,
    presupuestoMercaderiaDefault: cfg?.presupuestoMercaderiaDefault ?? 42000000,
    ingresos: ingresosMes,
    totalIngresos,
    gastosFijosPlantilla: fijosActivos,
    resumenTarjetas,
    gastosVariosContado: variosContado,
    totalTarjetasYVarios: totalTarjetas + totalVariosContado,
    eventosMes: eventosFiltrados,
    sugeridoCumpleanos,
    objetivosAhorro: objetivosActivos,
    alertaExcesoAnterior: alertaExcesoAnterior
      ? {
          id: alertaExcesoAnterior.id,
          periodoOrigen: alertaExcesoAnterior.periodo,
          montoExceso: Math.abs(alertaExcesoAnterior.diferencia)
        }
      : null
  };
}

/**
 * Emite una Factura Mensual Familiar en una única transacción atómica (exclusivo admin).
 * Garantiza unicidad de factura `emitida` por período (409 FACTURA_PERIODO_EXISTENTE),
 * congela `factura_renglones`, acredita `ahorroPlanificado` en `ahorros_movimientos`,
 * consume la alerta de exceso anterior si se aplicó y asienta en `libro_movimientos`.
 * Implementa RF-FM1, RF-FM2 y Reglas 5 y 10.
 */
export async function emitirFacturaMensual(
  usuarioAutenticado: AuthUser,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin"]);
  const input = parseOrThrow(emitirFacturaSchema, inputSinValidar);
  const hogarId = usuarioAutenticado.hogarId;

  return db.transaction(async (tx) => {
    const yaEmitida = await tx
      .select({ id: facturasMensuales.id, numeroFormateado: facturasMensuales.numeroFormateado })
      .from(facturasMensuales)
      .where(
        and(
          eq(facturasMensuales.hogarId, hogarId),
          eq(facturasMensuales.periodo, input.periodo),
          eq(facturasMensuales.estado, "emitida")
        )
      )
      .get();

    if (yaEmitida) {
      throw new ApiError(
        409,
        "FACTURA_PERIODO_EXISTENTE",
        `Ya existe la factura emitida ${yaEmitida.numeroFormateado} para el período ${input.periodo}. Anulala primero si necesitás reemitir.`
      );
    }

    let objetivoDestino: { id: number; nombre: string } | null = null;
    if (input.objetivoAhorroId) {
      const obj = await tx
        .select({ id: objetivosAhorro.id, nombre: objetivosAhorro.nombre, activo: objetivosAhorro.activo })
        .from(objetivosAhorro)
        .where(
          and(
            eq(objetivosAhorro.id, input.objetivoAhorroId),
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
      objetivoDestino = { id: obj.id, nombre: obj.nombre };
    }

    const ingresosMes = await tx
      .select()
      .from(ingresos)
      .where(
        and(
          eq(ingresos.hogarId, hogarId),
          eq(ingresos.periodo, input.periodo),
          eq(ingresos.activo, true)
        )
      )
      .all();

    const cuotasMes = await tx
      .select({
        tarjetaId: cuotasTarjeta.tarjetaId,
        tarjetaNombre: tarjetas.nombre,
        ultimos4: tarjetas.ultimos4,
        importeCuota: cuotasTarjeta.importeCuota
      })
      .from(cuotasTarjeta)
      .innerJoin(tarjetas, eq(cuotasTarjeta.tarjetaId, tarjetas.id))
      .where(
        and(
          eq(cuotasTarjeta.hogarId, hogarId),
          eq(cuotasTarjeta.periodoResumen, input.periodo),
          eq(cuotasTarjeta.activa, true)
        )
      )
      .all();

    const variosContado = await tx
      .select()
      .from(gastosVarios)
      .where(
        and(
          eq(gastosVarios.hogarId, hogarId),
          eq(gastosVarios.periodo, input.periodo),
          eq(gastosVarios.modalidadPago, "contado"),
          eq(gastosVarios.activo, true)
        )
      )
      .all();

    const perAnterior = addMonthsToPeriodo(input.periodo, -1);
    const alertaExceso = await tx
      .select()
      .from(cierresMercaderia)
      .where(
        and(
          eq(cierresMercaderia.hogarId, hogarId),
          eq(cierresMercaderia.periodo, perAnterior),
          eq(cierresMercaderia.resultado, "exceso_alerta"),
          isNull(cierresMercaderia.alertaAplicadaEnFacturaId)
        )
      )
      .get();

    const totalIngresos = ingresosMes.reduce((a, i) => a + i.importe, 0);
    const totalGastosFijos = input.gastosFijos.reduce((a, g) => a + g.importe, 0);

    const resumenTarjetasMap = new Map<string, number>();
    for (const c of cuotasMes) {
      const label = `Resumen ${c.tarjetaNombre}${c.ultimos4 ? ` (*${c.ultimos4})` : ""}`;
      resumenTarjetasMap.set(label, (resumenTarjetasMap.get(label) ?? 0) + c.importeCuota);
    }
    const totalTarjetas = Array.from(resumenTarjetasMap.values()).reduce(
      (a, b) => a + b,
      0
    );
    const totalVariosContado = variosContado.reduce((a, v) => a + v.importe, 0);
    const totalTarjetasYVarios = totalTarjetas + totalVariosContado;

    const descuentoExcesoAnterior =
      input.aplicarDescuentoExcesoAnterior && alertaExceso
        ? Math.abs(alertaExceso.diferencia)
        : 0;

    const sobranteNeto =
      totalIngresos -
      totalGastosFijos -
      totalTarjetasYVarios -
      input.partidaCumpleanos -
      input.presupuestoMercaderia -
      descuentoExcesoAnterior -
      input.ahorroPlanificado;

    const seq = await generarSiguienteNumeroFactura(tx, hogarId);
    const fechaEmision = input.fechaEmision ?? new Date().toISOString();

    const factura = await tx
      .insert(facturasMensuales)
      .values({
        hogarId,
        puntoVenta: seq.puntoVenta,
        numero: seq.numero,
        numeroFormateado: seq.numeroFormateado,
        periodo: input.periodo,
        fechaEmision,
        totalIngresos,
        totalGastosFijos,
        totalTarjetasYVarios,
        totalCumpleanos: input.partidaCumpleanos,
        presupuestoMercaderia: input.presupuestoMercaderia,
        descuentoExcesoAnterior,
        ahorroPlanificado: input.ahorroPlanificado,
        objetivoAhorroId: objetivoDestino?.id ?? null,
        sobranteNeto,
        estado: "emitida",
        cierreMercaderiaEstado: "abierto",
        motivoAnulacion: null,
        usuarioId: usuarioAutenticado.id
      })
      .returning()
      .get();

    // Snapshot congelado de renglones (RF-FM2 / RF-FM5)
    const renglonesToInsert: Array<{
      facturaId: number;
      grupo:
        | "ingreso"
        | "gasto_fijo"
        | "tarjeta"
        | "gasto_vario"
        | "cumpleanos"
        | "mercaderia"
        | "descuento_exceso"
        | "ahorro";
      descripcion: string;
      importe: number;
    }> = [];

    for (const ing of ingresosMes) {
      renglonesToInsert.push({
        facturaId: factura.id,
        grupo: "ingreso",
        descripcion: `${ing.descripcion} (${ing.fuente})`,
        importe: ing.importe
      });
    }
    for (const gf of input.gastosFijos) {
      renglonesToInsert.push({
        facturaId: factura.id,
        grupo: "gasto_fijo",
        descripcion: gf.descripcion,
        importe: gf.importe
      });
    }
    for (const [label, monto] of resumenTarjetasMap.entries()) {
      renglonesToInsert.push({
        facturaId: factura.id,
        grupo: "tarjeta",
        descripcion: label,
        importe: monto
      });
    }
    for (const gv of variosContado) {
      renglonesToInsert.push({
        facturaId: factura.id,
        grupo: "gasto_vario",
        descripcion: `${gv.descripcion} (${gv.medioContado ?? "contado"})`,
        importe: gv.importe
      });
    }
    if (input.partidaCumpleanos > 0) {
      renglonesToInsert.push({
        facturaId: factura.id,
        grupo: "cumpleanos",
        descripcion: `Previsión Cumpleaños y Eventos (${input.periodo})`,
        importe: input.partidaCumpleanos
      });
    }
    renglonesToInsert.push({
      facturaId: factura.id,
      grupo: "mercaderia",
      descripcion: "Variable de Mercadería del mes (compras al contado)",
      importe: input.presupuestoMercaderia
    });
    if (descuentoExcesoAnterior > 0 && alertaExceso) {
      renglonesToInsert.push({
        facturaId: factura.id,
        grupo: "descuento_exceso",
        descripcion: `Descuento por exceso de mercadería (${alertaExceso.periodo})`,
        importe: descuentoExcesoAnterior
      });
      await tx
        .update(cierresMercaderia)
        .set({ alertaAplicadaEnFacturaId: factura.id })
        .where(eq(cierresMercaderia.id, alertaExceso.id));
    }
    if (input.ahorroPlanificado > 0) {
      renglonesToInsert.push({
        facturaId: factura.id,
        grupo: "ahorro",
        descripcion: objetivoDestino
          ? `Ahorro planificado → Objetivo: ${objetivoDestino.nombre}`
          : "Ahorro planificado acreditado al Fondo Familiar",
        importe: input.ahorroPlanificado
      });

      await tx.insert(ahorrosMovimientos).values({
        hogarId,
        periodo: input.periodo,
        fecha: fechaEmision,
        tipo: "aporte_factura",
        importe: input.ahorroPlanificado,
        descripcion: objetivoDestino
          ? `Ahorro planificado Factura ${factura.numeroFormateado} (${objetivoDestino.nombre})`
          : `Ahorro planificado Factura ${factura.numeroFormateado}`,
        facturaId: factura.id,
        objetivoId: objetivoDestino?.id ?? null,
        usuarioId: usuarioAutenticado.id
      });
    }

    if (renglonesToInsert.length > 0) {
      await tx.insert(facturaRenglones).values(renglonesToInsert);
    }

    await registrarLibroMovimiento(tx, {
      hogarId,
      fecha: fechaEmision,
      periodo: input.periodo,
      modulo: "Facturas",
      tipo: "emision_factura",
      descripcion: `Emisión Factura Mensual Familiar ${factura.numeroFormateado} (${input.periodo})`,
      importe: totalIngresos,
      referenciaTipo: "facturas_mensuales",
      referenciaId: factura.id,
      usuarioId: usuarioAutenticado.id
    });

    return {
      factura,
      renglones: renglonesToInsert
    };
  });
}

/**
 * Anula lógicamente una Factura Mensual con motivo obligatorio (exclusivo admin).
 * Revierte el ahorro planificado acreditado al emitirla y libera la alerta anterior si la consumió.
 * Implementa RF-FM6 y Regla 12.
 */
export async function anularFacturaMensual(
  usuarioAutenticado: AuthUser,
  facturaId: number,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin"]);
  const input = parseOrThrow(anularFacturaSchema, inputSinValidar);
  const hogarId = usuarioAutenticado.hogarId;

  return db.transaction(async (tx) => {
    const factura = await tx
      .select()
      .from(facturasMensuales)
      .where(
        and(
          eq(facturasMensuales.id, facturaId),
          eq(facturasMensuales.hogarId, hogarId)
        )
      )
      .get();

    if (!factura) {
      throw new ApiError(404, "NO_ENCONTRADO", "Factura mensual no encontrada.");
    }
    if (factura.estado === "anulada") {
      throw new ApiError(409, "FACTURA_ANULADA", "Esta factura ya se encuentra anulada.");
    }
    if (factura.cierreMercaderiaEstado === "cerrado") {
      throw new ApiError(
        409,
        "CIERRE_YA_EJECUTADO",
        "No se puede anular una factura cuya Variable de Mercadería ya fue cerrada definitivamente."
      );
    }

    const updated = await tx
      .update(facturasMensuales)
      .set({
        estado: "anulada",
        motivoAnulacion: input.motivo
      })
      .where(eq(facturasMensuales.id, facturaId))
      .returning()
      .get();

    // Revertir el ahorro planificado acreditado al emitirla (respetando su objetivo si tenía)
    if (factura.ahorroPlanificado > 0) {
      await tx.insert(ahorrosMovimientos).values({
        hogarId,
        periodo: factura.periodo,
        fecha: new Date().toISOString(),
        tipo: "retiro",
        importe: -factura.ahorroPlanificado,
        descripcion: `Reversión ahorro por anulación de Factura ${factura.numeroFormateado}`,
        facturaId: factura.id,
        objetivoId: factura.objetivoAhorroId ?? null,
        usuarioId: usuarioAutenticado.id
      });
    }

    // Si había consumido una alerta de exceso del mes anterior, volver a dejarla pendiente
    await tx
      .update(cierresMercaderia)
      .set({ alertaAplicadaEnFacturaId: null })
      .where(eq(cierresMercaderia.alertaAplicadaEnFacturaId, factura.id));

    await registrarLibroMovimiento(tx, {
      hogarId,
      periodo: factura.periodo,
      modulo: "Facturas",
      tipo: "anulacion_factura",
      descripcion: `Anulación Factura ${factura.numeroFormateado}: ${input.motivo}`,
      importe: 0,
      referenciaTipo: "facturas_mensuales",
      referenciaId: factura.id,
      usuarioId: usuarioAutenticado.id
    });

    return updated;
  });
}

/**
 * Ejecuta el Cierre Mensual Automático de la Variable de Mercadería (exclusivo admin).
 * - Si presupuesto > gastadoContado (sobrante): transfiere automáticamente a `ahorros_movimientos` (`sobrante_mercaderia`).
 * - Si gastadoContado > presupuesto (exceso): registra `cierres_mercaderia` con `exceso_alerta`, activando la Alerta de Descuento para periodo + 1.
 * Implementa RF-FM4 y Regla 9.
 */
export async function cerrarVariableMercaderia(
  usuarioAutenticado: AuthUser,
  facturaId: number,
  inputSinValidar?: unknown
) {
  requireRole(usuarioAutenticado, ["admin"]);
  const input = parseOrThrow(cierreMercaderiaSchema, inputSinValidar ?? {});
  const hogarId = usuarioAutenticado.hogarId;

  return db.transaction(async (tx) => {
    const factura = await tx
      .select()
      .from(facturasMensuales)
      .where(
        and(
          eq(facturasMensuales.id, facturaId),
          eq(facturasMensuales.hogarId, hogarId)
        )
      )
      .get();

    if (!factura) {
      throw new ApiError(404, "NO_ENCONTRADO", "Factura mensual no encontrada.");
    }
    if (factura.estado === "anulada") {
      throw new ApiError(
        409,
        "FACTURA_ANULADA",
        "No se puede cerrar mercadería sobre una factura anulada."
      );
    }
    if (factura.cierreMercaderiaEstado === "cerrado") {
      throw new ApiError(
        409,
        "CIERRE_YA_EJECUTADO",
        `La Variable de Mercadería de ${factura.periodo} ya fue cerrada.`
      );
    }

    const cierrePrevio = await tx
      .select({ id: cierresMercaderia.id })
      .from(cierresMercaderia)
      .where(
        and(
          eq(cierresMercaderia.hogarId, hogarId),
          eq(cierresMercaderia.periodo, factura.periodo)
        )
      )
      .get();
    if (cierrePrevio) {
      throw new ApiError(
        409,
        "CIERRE_YA_EJECUTADO",
        `El período ${factura.periodo} ya posee un cierre de mercadería.`
      );
    }

    const comprasPeriodo = await tx
      .select({
        total: comprasSuper.total,
        modalidadPago: comprasSuper.modalidadPago
      })
      .from(comprasSuper)
      .where(
        and(
          eq(comprasSuper.hogarId, hogarId),
          eq(comprasSuper.periodo, factura.periodo),
          eq(comprasSuper.estado, "confirmada")
        )
      )
      .all();

    const gastadoContado = comprasPeriodo
      .filter((c) => c.modalidadPago === "contado")
      .reduce((a, c) => a + c.total, 0);
    const gastadoCreditoInformativo = comprasPeriodo
      .filter((c) => c.modalidadPago === "credito")
      .reduce((a, c) => a + c.total, 0);

    const diferencia = factura.presupuestoMercaderia - gastadoContado;
    const resultado: "sobrante_a_ahorro" | "exceso_alerta" | "equilibrado" =
      diferencia > 0
        ? "sobrante_a_ahorro"
        : diferencia < 0
          ? "exceso_alerta"
          : "equilibrado";

    const fechaCierre = input.fechaCierre ?? new Date().toISOString();

    const cierre = await tx
      .insert(cierresMercaderia)
      .values({
        hogarId,
        periodo: factura.periodo,
        facturaId: factura.id,
        presupuesto: factura.presupuestoMercaderia,
        gastadoContado,
        gastadoCreditoInformativo,
        diferencia,
        resultado,
        alertaAplicadaEnFacturaId: null,
        fechaCierre,
        usuarioId: usuarioAutenticado.id
      })
      .returning()
      .get();

    await tx
      .update(facturasMensuales)
      .set({ cierreMercaderiaEstado: "cerrado" })
      .where(eq(facturasMensuales.id, factura.id));

    const objetivoDestinoId =
      input.objetivoAhorroId !== undefined
        ? input.objetivoAhorroId
        : (factura.objetivoAhorroId ?? null);

    if (resultado === "sobrante_a_ahorro") {
      await tx.insert(ahorrosMovimientos).values({
        hogarId,
        periodo: factura.periodo,
        fecha: fechaCierre,
        tipo: "sobrante_mercaderia",
        importe: diferencia,
        descripcion: `Sobrante Variable de Mercadería ${factura.periodo}`,
        facturaId: factura.id,
        objetivoId: objetivoDestinoId,
        usuarioId: usuarioAutenticado.id
      });
    }

    await registrarLibroMovimiento(tx, {
      hogarId,
      fecha: fechaCierre,
      periodo: factura.periodo,
      modulo: resultado === "sobrante_a_ahorro" ? "Ahorros" : "Facturas",
      tipo: `cierre_mercaderia_${resultado}`,
      descripcion:
        resultado === "sobrante_a_ahorro"
          ? `Cierre Mercadería ${factura.periodo}: sobrante transferido automáticamente a Ahorro`
          : resultado === "exceso_alerta"
            ? `Cierre Mercadería ${factura.periodo}: exceso generando Alerta de Descuento para ${addMonthsToPeriodo(factura.periodo, 1)}`
            : `Cierre Mercadería ${factura.periodo}: equilibrado sin diferencia`,
      importe: diferencia,
      referenciaTipo: "cierres_mercaderia",
      referenciaId: cierre.id,
      usuarioId: usuarioAutenticado.id
    });

    return {
      cierre,
      gastoTotalAlimentosInformativo: gastadoContado + gastadoCreditoInformativo
    };
  });
}

/**
 * Lista todas las facturas mensuales ordenadas de más reciente a más antigua.
 * Implementa RF-FM1 y RF-FM5.
 */
export async function listarFacturas(usuarioAutenticado: AuthUser) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const hogarId = usuarioAutenticado.hogarId;

  const [facturas, cierres] = await Promise.all([
    db
      .select({
        id: facturasMensuales.id,
        numeroFormateado: facturasMensuales.numeroFormateado,
        periodo: facturasMensuales.periodo,
        fechaEmision: facturasMensuales.fechaEmision,
        totalIngresos: facturasMensuales.totalIngresos,
        totalGastosFijos: facturasMensuales.totalGastosFijos,
        totalTarjetasYVarios: facturasMensuales.totalTarjetasYVarios,
        totalCumpleanos: facturasMensuales.totalCumpleanos,
        presupuestoMercaderia: facturasMensuales.presupuestoMercaderia,
        descuentoExcesoAnterior: facturasMensuales.descuentoExcesoAnterior,
        ahorroPlanificado: facturasMensuales.ahorroPlanificado,
        sobranteNeto: facturasMensuales.sobranteNeto,
        estado: facturasMensuales.estado,
        cierreMercaderiaEstado: facturasMensuales.cierreMercaderiaEstado,
        motivoAnulacion: facturasMensuales.motivoAnulacion,
        usuarioNombre: usuarios.nombre
      })
      .from(facturasMensuales)
      .innerJoin(usuarios, eq(facturasMensuales.usuarioId, usuarios.id))
      .where(eq(facturasMensuales.hogarId, hogarId))
      .orderBy(desc(facturasMensuales.periodo), desc(facturasMensuales.id))
      .all(),
    db
      .select()
      .from(cierresMercaderia)
      .where(eq(cierresMercaderia.hogarId, hogarId))
      .all()
  ]);

  const cierreByFactura = new Map(cierres.map((c) => [c.facturaId, c]));

  return facturas.map((f) => ({
    ...f,
    cierreMercaderia: cierreByFactura.get(f.id) ?? null
  }));
}

/**
 * Obtiene el comprobante completo de una factura (renglones congelados + estado aislado de mercadería).
 * Implementa RF-FM3 y RF-FM5 (CR-01 PDF).
 */
export async function obtenerDetalleFactura(
  usuarioAutenticado: AuthUser,
  facturaId: number
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const hogarId = usuarioAutenticado.hogarId;

  const factura = await db
    .select({
      id: facturasMensuales.id,
      puntoVenta: facturasMensuales.puntoVenta,
      numero: facturasMensuales.numero,
      numeroFormateado: facturasMensuales.numeroFormateado,
      periodo: facturasMensuales.periodo,
      fechaEmision: facturasMensuales.fechaEmision,
      totalIngresos: facturasMensuales.totalIngresos,
      totalGastosFijos: facturasMensuales.totalGastosFijos,
      totalTarjetasYVarios: facturasMensuales.totalTarjetasYVarios,
      totalCumpleanos: facturasMensuales.totalCumpleanos,
      presupuestoMercaderia: facturasMensuales.presupuestoMercaderia,
      descuentoExcesoAnterior: facturasMensuales.descuentoExcesoAnterior,
      ahorroPlanificado: facturasMensuales.ahorroPlanificado,
      objetivoAhorroId: facturasMensuales.objetivoAhorroId,
      sobranteNeto: facturasMensuales.sobranteNeto,
      estado: facturasMensuales.estado,
      cierreMercaderiaEstado: facturasMensuales.cierreMercaderiaEstado,
      motivoAnulacion: facturasMensuales.motivoAnulacion,
      usuarioId: facturasMensuales.usuarioId,
      usuarioNombre: usuarios.nombre
    })
    .from(facturasMensuales)
    .innerJoin(usuarios, eq(facturasMensuales.usuarioId, usuarios.id))
    .where(
      and(
        eq(facturasMensuales.id, facturaId),
        eq(facturasMensuales.hogarId, hogarId)
      )
    )
    .get();

  if (!factura) {
    throw new ApiError(404, "NO_ENCONTRADO", "Factura mensual no encontrada.");
  }

  const [renglones, cierre, comprasPeriodo, cfg, objetivosActivos] =
    await Promise.all([
      db
        .select()
        .from(facturaRenglones)
        .where(eq(facturaRenglones.facturaId, facturaId))
        .orderBy(asc(facturaRenglones.id))
        .all(),
      db
        .select()
        .from(cierresMercaderia)
        .where(eq(cierresMercaderia.facturaId, facturaId))
        .get(),
      db
        .select({
          total: comprasSuper.total,
          modalidadPago: comprasSuper.modalidadPago
        })
        .from(comprasSuper)
        .where(
          and(
            eq(comprasSuper.hogarId, hogarId),
            eq(comprasSuper.periodo, factura.periodo),
            eq(comprasSuper.estado, "confirmada")
          )
        )
        .all(),
      db
        .select()
        .from(configuracionFamiliar)
        .where(eq(configuracionFamiliar.id, hogarId))
        .get(),
      listarObjetivosAhorro(usuarioAutenticado, false)
    ]);

  const gastadoContado = comprasPeriodo
    .filter((c) => c.modalidadPago === "contado")
    .reduce((a, c) => a + c.total, 0);
  const gastadoCredito = comprasPeriodo
    .filter((c) => c.modalidadPago === "credito")
    .reduce((a, c) => a + c.total, 0);

  return {
    nombreHogar: cfg?.nombreHogar ?? "Mi Hogar",
    objetivosAhorro: objetivosActivos,
    factura,
    renglones,
    cierreMercaderia: cierre ?? null,
    mercaderiaEnVivo: {
      presupuesto: factura.presupuestoMercaderia,
      gastadoContado,
      gastadoCreditoInformativo: gastadoCredito,
      disponible: factura.presupuestoMercaderia - gastadoContado,
      porcentajeUso:
        factura.presupuestoMercaderia > 0
          ? Math.round((gastadoContado / factura.presupuestoMercaderia) * 1000) /
            10
          : 0
    }
  };
}
