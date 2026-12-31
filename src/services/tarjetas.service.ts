import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  comprasSuper,
  cuotasTarjeta,
  gastosVarios,
  libroMovimientos,
  tarjetas
} from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import {
  addMonthsToPeriodo,
  formatARS,
  getArgentinaDateParts,
  getPeriodoActualAR
} from "@/lib/format";
import { requireRole, type AuthUser } from "@/lib/session";
import {
  actualizarTarjetaSchema,
  crearGastoTarjetaSchema,
  crearTarjetaSchema
} from "@/schemas/finanzas.schema";

export interface CuotaCalculada {
  numeroCuota: number;
  totalCuotas: number;
  periodoResumen: string;
  importeCuota: number;
}

/**
 * Calcula los períodos de resumen y montos exactos en centavos de cada cuota.
 * Regla de corte día 28 (RF-TC2 / Regla 7):
 * - Si día de compra (hora Argentina) <= diaCierre: Cuota 1 entra en el período actual AAAA-MM.
 * - Si día de compra > diaCierre (ej. 29, 30, 31): Cuota 1 pasa a AAAA-MM + 1.
 * - El resto de centavos de la división se asigna a la Cuota 1 para suma exacta al centavo.
 */
export function calcularPeriodosCuotas(
  fechaCompraISO: string,
  diaCierre: number,
  cantidadCuotas: number,
  importeTotalCentavos: number
): CuotaCalculada[] {
  const { day, periodo } = getArgentinaDateParts(fechaCompraISO);
  const primerPeriodo =
    day <= diaCierre ? periodo : addMonthsToPeriodo(periodo, 1);

  const cuotaBase = Math.floor(importeTotalCentavos / cantidadCuotas);
  const resto = importeTotalCentavos - cuotaBase * cantidadCuotas;

  const cuotas: CuotaCalculada[] = [];
  for (let i = 1; i <= cantidadCuotas; i++) {
    cuotas.push({
      numeroCuota: i,
      totalCuotas: cantidadCuotas,
      periodoResumen: addMonthsToPeriodo(primerPeriodo, i - 1),
      importeCuota: i === 1 ? cuotaBase + resto : cuotaBase
    });
  }
  return cuotas;
}

/**
 * Lista todas las tarjetas con su total de resumen del período actual y proyección al siguiente.
 * Implementa RF-TC1 y RF-TC3.
 */
export async function listarTarjetas(
  usuarioAutenticado: AuthUser,
  periodo?: string
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const per = periodo || getPeriodoActualAR();
  const prox = addMonthsToPeriodo(per, 1);

  const hogarId = usuarioAutenticado.hogarId;
  const listaTarjetas = await db
    .select()
    .from(tarjetas)
    .where(eq(tarjetas.hogarId, hogarId))
    .orderBy(asc(tarjetas.id))
    .all();

  const todasCuotas = await db
    .select()
    .from(cuotasTarjeta)
    .where(
      and(eq(cuotasTarjeta.hogarId, hogarId), eq(cuotasTarjeta.activa, true))
    )
    .all();

  return listaTarjetas.map((t) => {
    const cuotasActual = todasCuotas.filter(
      (c) => c.tarjetaId === t.id && c.periodoResumen === per
    );
    const cuotasProximo = todasCuotas.filter(
      (c) => c.tarjetaId === t.id && c.periodoResumen === prox
    );

    return {
      ...t,
      periodoResumen: per,
      totalResumenActual: cuotasActual.reduce((a, c) => a + c.importeCuota, 0),
      cantidadCuotasActual: cuotasActual.length,
      periodoProximo: prox,
      totalResumenProximo: cuotasProximo.reduce((a, c) => a + c.importeCuota, 0),
      cantidadCuotasProximo: cuotasProximo.length
    };
  });
}

/**
 * Devuelve el detalle completo de una tarjeta, sus cuotas del período elegido y
 * la proyección de los próximos 6 períodos.
 * Implementa RF-TC2 y RF-TC3.
 */
export async function obtenerDetalleTarjeta(
  usuarioAutenticado: AuthUser,
  tarjetaId: number,
  periodo?: string
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const per = periodo || getPeriodoActualAR();

  const hogarId = usuarioAutenticado.hogarId;
  const tarjeta = await db
    .select()
    .from(tarjetas)
    .where(and(eq(tarjetas.id, tarjetaId), eq(tarjetas.hogarId, hogarId)))
    .get();

  if (!tarjeta) {
    throw new ApiError(404, "NO_ENCONTRADO", "Tarjeta no encontrada.");
  }

  const cuotasPeriodo = await db
    .select({
      id: cuotasTarjeta.id,
      tarjetaId: cuotasTarjeta.tarjetaId,
      gastoVarioId: cuotasTarjeta.gastoVarioId,
      numeroCuota: cuotasTarjeta.numeroCuota,
      totalCuotas: cuotasTarjeta.totalCuotas,
      periodoResumen: cuotasTarjeta.periodoResumen,
      importeCuota: cuotasTarjeta.importeCuota,
      descripcion: cuotasTarjeta.descripcion,
      fechaCompra: gastosVarios.fecha,
      compraSuperId: gastosVarios.compraSuperId
    })
    .from(cuotasTarjeta)
    .innerJoin(gastosVarios, eq(cuotasTarjeta.gastoVarioId, gastosVarios.id))
    .where(
      and(
        eq(cuotasTarjeta.tarjetaId, tarjetaId),
        eq(cuotasTarjeta.periodoResumen, per),
        eq(cuotasTarjeta.activa, true)
      )
    )
    .orderBy(asc(cuotasTarjeta.id))
    .all();

  const todasCuotas = await db
    .select({
      periodoResumen: cuotasTarjeta.periodoResumen,
      importeCuota: cuotasTarjeta.importeCuota
    })
    .from(cuotasTarjeta)
    .where(
      and(eq(cuotasTarjeta.tarjetaId, tarjetaId), eq(cuotasTarjeta.activa, true))
    )
    .all();

  const proyeccion: Array<{ periodo: string; total: number; cantidadCuotas: number }> =
    [];
  for (let i = -1; i <= 4; i++) {
    const p = addMonthsToPeriodo(per, i);
    const matches = todasCuotas.filter((c) => c.periodoResumen === p);
    proyeccion.push({
      periodo: p,
      total: matches.reduce((a, c) => a + c.importeCuota, 0),
      cantidadCuotas: matches.length
    });
  }

  return {
    tarjeta,
    periodo: per,
    totalResumen: cuotasPeriodo.reduce((a, c) => a + c.importeCuota, 0),
    cuotas: cuotasPeriodo,
    proyeccion
  };
}

/**
 * Da de alta una tarjeta familiar (exclusivo admin).
 * Rechaza con 422 cualquier campo extra como número completo/PAN o CVV (Regla 11).
 * Implementa RF-TC1.
 */
export async function crearTarjeta(
  usuarioAutenticado: AuthUser,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin"]);
  const input = parseOrThrow(crearTarjetaSchema, inputSinValidar);

  return db
    .insert(tarjetas)
    .values({
      hogarId: usuarioAutenticado.hogarId,
      nombre: input.nombre,
      marca: input.marca,
      ultimos4: input.ultimos4 ?? null,
      diaCierre: input.diaCierre,
      diaVencimiento: input.diaVencimiento,
      activa: true
    })
    .returning()
    .get();
}

/**
 * Edita una tarjeta existente o aplica baja lógica (exclusivo admin).
 * Implementa RF-TC1 y Regla 12.
 */
export async function actualizarTarjeta(
  usuarioAutenticado: AuthUser,
  tarjetaId: number,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin"]);
  const input = parseOrThrow(actualizarTarjetaSchema, inputSinValidar);

  const actual = await db
    .select()
    .from(tarjetas)
    .where(
      and(
        eq(tarjetas.id, tarjetaId),
        eq(tarjetas.hogarId, usuarioAutenticado.hogarId)
      )
    )
    .get();

  if (!actual) {
    throw new ApiError(404, "NO_ENCONTRADO", "Tarjeta no encontrada.");
  }

  return db
    .update(tarjetas)
    .set({
      ...(input.nombre !== undefined ? { nombre: input.nombre } : {}),
      ...(input.marca !== undefined ? { marca: input.marca } : {}),
      ...(input.ultimos4 !== undefined ? { ultimos4: input.ultimos4 } : {}),
      ...(input.diaCierre !== undefined ? { diaCierre: input.diaCierre } : {}),
      ...(input.diaVencimiento !== undefined
        ? { diaVencimiento: input.diaVencimiento }
        : {}),
      ...(input.activa !== undefined ? { activa: input.activa } : {})
    })
    .where(eq(tarjetas.id, tarjetaId))
    .returning()
    .get();
}

/**
 * Elimina definitivamente una tarjeta creada (exclusivo admin) si no tiene gastos,
 * cuotas ni compras de supermercado asociadas. Si tiene historial, devuelve 409 TARJETA_EN_USO
 * recomendando desactivarla para preservar la integridad contable.
 */
export async function eliminarTarjeta(
  usuarioAutenticado: AuthUser,
  tarjetaId: number
): Promise<{ eliminada: true; id: number }> {
  requireRole(usuarioAutenticado, ["admin"]);

  const actual = await db
    .select()
    .from(tarjetas)
    .where(
      and(
        eq(tarjetas.id, tarjetaId),
        eq(tarjetas.hogarId, usuarioAutenticado.hogarId)
      )
    )
    .get();

  if (!actual) {
    throw new ApiError(404, "NO_ENCONTRADO", "Tarjeta no encontrada.");
  }

  const [cuotasCnt, variosCnt, superCnt] = await Promise.all([
    db
      .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
      .from(cuotasTarjeta)
      .where(eq(cuotasTarjeta.tarjetaId, tarjetaId))
      .get(),
    db
      .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
      .from(gastosVarios)
      .where(eq(gastosVarios.tarjetaId, tarjetaId))
      .get(),
    db
      .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
      .from(comprasSuper)
      .where(eq(comprasSuper.tarjetaId, tarjetaId))
      .get()
  ]);

  const totalAsociados =
    (cuotasCnt?.cnt ?? 0) + (variosCnt?.cnt ?? 0) + (superCnt?.cnt ?? 0);

  if (totalAsociados > 0) {
    throw new ApiError(
      409,
      "TARJETA_EN_USO",
      "No podés eliminar esta tarjeta porque ya tiene gastos o cuotas registradas. Podés desactivarla para conservar el historial."
    );
  }

  await db.delete(tarjetas).where(eq(tarjetas.id, tarjetaId));
  return { eliminada: true, id: tarjetaId };
}

/**
 * Registra un gasto externo al supermercado directamente desde el módulo Tarjetas,
 * soportando cuotas con o sin interés y aplicando la regla de corte día 28.
 */
export async function registrarGastoTarjeta(
  usuarioAutenticado: AuthUser,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const input = parseOrThrow(crearGastoTarjetaSchema, inputSinValidar);

  const hogarId = usuarioAutenticado.hogarId;
  return db.transaction(async (tx) => {
    const tarjeta = await tx
      .select()
      .from(tarjetas)
      .where(and(eq(tarjetas.id, input.tarjetaId), eq(tarjetas.hogarId, hogarId)))
      .get();

    if (!tarjeta) {
      throw new ApiError(404, "NO_ENCONTRADO", "La tarjeta seleccionada no existe.");
    }
    if (!tarjeta.activa) {
      throw new ApiError(
        422,
        "TARJETA_INACTIVA",
        "No podés registrar compras en una tarjeta desactivada."
      );
    }

    const { periodo } = getArgentinaDateParts(input.fecha);

    const importeTotal = input.conInteres
      ? (input.importeTotalFinanciado ??
        Math.round(input.precioContado * (1 + input.porcentajeInteres / 100)))
      : input.precioContado;

    const recargoCentavos = Math.max(0, importeTotal - input.precioContado);
    const pctReal =
      input.precioContado > 0 && recargoCentavos > 0
        ? Math.round((recargoCentavos / input.precioContado) * 1000) / 10
        : 0;

    const etiquetaInteres = input.conInteres
      ? recargoCentavos > 0
        ? `Con interés +${pctReal}% (contado ${formatARS(input.precioContado)})`
        : "Con interés"
      : "Sin interés";

    const descripcionFinal = `${input.descripcion} · ${etiquetaInteres}`;

    const gasto = await tx
      .insert(gastosVarios)
      .values({
        hogarId,
        periodo,
        fecha: input.fecha,
        descripcion: descripcionFinal,
        importe: importeTotal,
        modalidadPago: "credito",
        medioContado: null,
        tarjetaId: tarjeta.id,
        cantidadCuotas: input.cantidadCuotas,
        compraSuperId: null,
        usuarioId: usuarioAutenticado.id,
        activo: true
      })
      .returning()
      .get();

    const plan = calcularPeriodosCuotas(
      input.fecha,
      tarjeta.diaCierre,
      input.cantidadCuotas,
      importeTotal
    );

    const cuotasGeneradas = [];
    for (const c of plan) {
      const cuota = await tx
        .insert(cuotasTarjeta)
        .values({
          hogarId,
          tarjetaId: tarjeta.id,
          gastoVarioId: gasto.id,
          numeroCuota: c.numeroCuota,
          totalCuotas: c.totalCuotas,
          periodoResumen: c.periodoResumen,
          importeCuota: c.importeCuota,
          descripcion: descripcionFinal,
          activa: true
        })
        .returning()
        .get();
      cuotasGeneradas.push(cuota);
    }

    await tx.insert(libroMovimientos).values({
      hogarId,
      fecha: input.fecha,
      periodo,
      modulo: "Tarjetas",
      tipo: input.conInteres ? "gasto_tarjeta_con_interes" : "gasto_tarjeta_sin_interes",
      descripcion: `${descripcionFinal} — ${tarjeta.nombre} (${input.cantidadCuotas} cuota/s)`,
      importe: -importeTotal,
      referenciaTipo: "gastos_varios",
      referenciaId: gasto.id,
      usuarioId: usuarioAutenticado.id
    });

    return {
      gasto,
      cuotasGeneradas,
      resumenCalculo: {
        precioContado: input.precioContado,
        recargoInteres: recargoCentavos,
        importeTotal,
        primerPeriodoResumen: plan[0]?.periodoResumen ?? periodo
      }
    };
  });
}

/**
 * Da de baja lógica un gasto externo cargado en Tarjetas y desactiva todas sus cuotas.
 */
export async function anularGastoTarjeta(
  usuarioAutenticado: AuthUser,
  gastoVarioId: number
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);

  const hogarId = usuarioAutenticado.hogarId;
  return db.transaction(async (tx) => {
    const actual = await tx
      .select()
      .from(gastosVarios)
      .where(and(eq(gastosVarios.id, gastoVarioId), eq(gastosVarios.hogarId, hogarId)))
      .get();

    if (!actual) {
      throw new ApiError(404, "NO_ENCONTRADO", "Gasto de tarjeta no encontrado.");
    }
    if (actual.compraSuperId) {
      throw new ApiError(
        422,
        "VALIDACION",
        "Este gasto proviene del Modo Supermercado; anulalo desde el Historial de Supermercado."
      );
    }
    if (!actual.activo) {
      return actual;
    }

    const updated = await tx
      .update(gastosVarios)
      .set({ activo: false })
      .where(eq(gastosVarios.id, gastoVarioId))
      .returning()
      .get();

    await tx
      .update(cuotasTarjeta)
      .set({ activa: false })
      .where(eq(cuotasTarjeta.gastoVarioId, gastoVarioId));

    await tx.insert(libroMovimientos).values({
      hogarId,
      fecha: new Date().toISOString(),
      periodo: actual.periodo,
      modulo: "Tarjetas",
      tipo: "baja_gasto_tarjeta",
      descripcion: `Baja lógica de gasto con tarjeta: ${actual.descripcion}`,
      importe: actual.importe,
      referenciaTipo: "gastos_varios",
      referenciaId: actual.id,
      usuarioId: usuarioAutenticado.id
    });

    return updated;
  });
}
