import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { cuotasTarjeta, gastosVarios, tarjetas } from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import {
  addMonthsToPeriodo,
  getArgentinaDateParts,
  getPeriodoActualAR
} from "@/lib/format";
import { requireRole, type AuthUser } from "@/lib/session";
import {
  actualizarTarjetaSchema,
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

  const listaTarjetas = await db
    .select()
    .from(tarjetas)
    .orderBy(asc(tarjetas.id))
    .all();

  const todasCuotas = await db
    .select()
    .from(cuotasTarjeta)
    .where(eq(cuotasTarjeta.activa, true))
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

  const tarjeta = await db
    .select()
    .from(tarjetas)
    .where(eq(tarjetas.id, tarjetaId))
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
    .where(eq(tarjetas.id, tarjetaId))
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
