import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  ahorrosMovimientos,
  facturasMensuales,
  objetivosAhorro
} from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import { requireRole, type AuthUser } from "@/lib/session";
import {
  actualizarObjetivoAhorroSchema,
  crearObjetivoAhorroSchema,
  type ObjetivoColor,
  type ObjetivoIcono
} from "@/schemas/objetivos.schema";

export interface ObjetivoAhorroDTO {
  id: number;
  hogarId: number;
  nombre: string;
  descripcion: string | null;
  icono: ObjetivoIcono;
  color: ObjetivoColor;
  montoObjetivo: number;
  montoAcumulado: number;
  faltante: number;
  porcentaje: number;
  porcentajeBarra: number;
  completado: boolean;
  cantidadMovimientos: number;
  fechaLimite: string | null;
  activo: boolean;
  createdAt: string;
}

/**
 * Lista los objetivos de ahorro del hogar del usuario con su progreso real
 * calculado a partir de los movimientos de ahorro asignados a cada objetivo.
 */
export async function listarObjetivosAhorro(
  usuarioAutenticado: AuthUser,
  incluirInactivos = false
): Promise<ObjetivoAhorroDTO[]> {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const hogarId = usuarioAutenticado.hogarId;

  const [rows, movs] = await Promise.all([
    db
      .select()
      .from(objetivosAhorro)
      .where(
        incluirInactivos
          ? eq(objetivosAhorro.hogarId, hogarId)
          : and(
              eq(objetivosAhorro.hogarId, hogarId),
              eq(objetivosAhorro.activo, true)
            )
      )
      .orderBy(asc(objetivosAhorro.id))
      .all(),
    db
      .select({
        objetivoId: ahorrosMovimientos.objetivoId,
        importe: ahorrosMovimientos.importe
      })
      .from(ahorrosMovimientos)
      .where(eq(ahorrosMovimientos.hogarId, hogarId))
      .all()
  ]);

  const acumMap = new Map<number, { total: number; count: number }>();
  for (const m of movs) {
    if (!m.objetivoId) continue;
    const prev = acumMap.get(m.objetivoId) ?? { total: 0, count: 0 };
    prev.total += m.importe;
    prev.count += 1;
    acumMap.set(m.objetivoId, prev);
  }

  return rows.map((r) => {
    const stats = acumMap.get(r.id) ?? { total: 0, count: 0 };
    const montoAcumulado = Math.max(0, stats.total);
    const porcentaje =
      r.montoObjetivo > 0
        ? Math.round((montoAcumulado / r.montoObjetivo) * 1000) / 10
        : 0;
    const porcentajeBarra = Math.min(100, Math.max(0, porcentaje));
    const faltante = Math.max(0, r.montoObjetivo - montoAcumulado);

    return {
      id: r.id,
      hogarId: r.hogarId,
      nombre: r.nombre,
      descripcion: r.descripcion,
      icono: (r.icono as ObjetivoIcono) || "target",
      color: (r.color as ObjetivoColor) || "emerald",
      montoObjetivo: r.montoObjetivo,
      montoAcumulado,
      faltante,
      porcentaje,
      porcentajeBarra,
      completado: montoAcumulado >= r.montoObjetivo,
      cantidadMovimientos: stats.count,
      fechaLimite: r.fechaLimite,
      activo: r.activo,
      createdAt: r.createdAt
    };
  });
}

/**
 * Crea un nuevo objetivo de ahorro personal/familiar (ej: Vacaciones, Auto, Emergencia).
 */
export async function crearObjetivoAhorro(
  usuarioAutenticado: AuthUser,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const input = parseOrThrow(crearObjetivoAhorroSchema, inputSinValidar);

  const created = await db
    .insert(objetivosAhorro)
    .values({
      hogarId: usuarioAutenticado.hogarId,
      nombre: input.nombre,
      descripcion: input.descripcion?.trim() ? input.descripcion.trim() : null,
      icono: input.icono,
      color: input.color,
      montoObjetivo: input.montoObjetivo,
      fechaLimite: input.fechaLimite?.trim() ? input.fechaLimite.trim() : null,
      activo: true
    })
    .returning()
    .get();

  return created;
}

/**
 * Actualiza un objetivo de ahorro existente perteneciente al hogar del usuario.
 */
export async function actualizarObjetivoAhorro(
  usuarioAutenticado: AuthUser,
  objetivoId: number,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const input = parseOrThrow(actualizarObjetivoAhorroSchema, inputSinValidar);

  const actual = await db
    .select()
    .from(objetivosAhorro)
    .where(
      and(
        eq(objetivosAhorro.id, objetivoId),
        eq(objetivosAhorro.hogarId, usuarioAutenticado.hogarId)
      )
    )
    .get();

  if (!actual) {
    throw new ApiError(
      404,
      "NO_ENCONTRADO",
      "Objetivo de ahorro no encontrado."
    );
  }

  return db
    .update(objetivosAhorro)
    .set({
      ...(input.nombre !== undefined ? { nombre: input.nombre } : {}),
      ...(input.descripcion !== undefined
        ? {
            descripcion: input.descripcion?.trim()
              ? input.descripcion.trim()
              : null
          }
        : {}),
      ...(input.icono !== undefined ? { icono: input.icono } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.montoObjetivo !== undefined
        ? { montoObjetivo: input.montoObjetivo }
        : {}),
      ...(input.fechaLimite !== undefined
        ? {
            fechaLimite: input.fechaLimite?.trim()
              ? input.fechaLimite.trim()
              : null
          }
        : {}),
      ...(input.activo !== undefined ? { activo: input.activo } : {})
    })
    .where(
      and(
        eq(objetivosAhorro.id, objetivoId),
        eq(objetivosAhorro.hogarId, usuarioAutenticado.hogarId)
      )
    )
    .returning()
    .get();
}

/**
 * Elimina un objetivo de ahorro del hogar. Los movimientos previos de ahorro
 * no se pierden: quedan conservados en el Fondo de Ahorros General (`objetivoId = null`).
 */
export async function eliminarObjetivoAhorro(
  usuarioAutenticado: AuthUser,
  objetivoId: number
): Promise<{ eliminado: true; id: number }> {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const hogarId = usuarioAutenticado.hogarId;

  return db.transaction(async (tx) => {
    const actual = await tx
      .select({ id: objetivosAhorro.id })
      .from(objetivosAhorro)
      .where(
        and(
          eq(objetivosAhorro.id, objetivoId),
          eq(objetivosAhorro.hogarId, hogarId)
        )
      )
      .get();

    if (!actual) {
      throw new ApiError(
        404,
        "NO_ENCONTRADO",
        "Objetivo de ahorro no encontrado."
      );
    }

    await tx
      .update(ahorrosMovimientos)
      .set({ objetivoId: null })
      .where(
        and(
          eq(ahorrosMovimientos.objetivoId, objetivoId),
          eq(ahorrosMovimientos.hogarId, hogarId)
        )
      );

    await tx
      .update(facturasMensuales)
      .set({ objetivoAhorroId: null })
      .where(
        and(
          eq(facturasMensuales.objetivoAhorroId, objetivoId),
          eq(facturasMensuales.hogarId, hogarId)
        )
      );

    await tx
      .delete(objetivosAhorro)
      .where(
        and(
          eq(objetivosAhorro.id, objetivoId),
          eq(objetivosAhorro.hogarId, hogarId)
        )
      );

    return { eliminado: true, id: objetivoId };
  });
}
