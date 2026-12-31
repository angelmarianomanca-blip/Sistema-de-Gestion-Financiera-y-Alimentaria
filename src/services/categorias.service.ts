import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { categorias, productos } from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import { requireRole, type AuthUser } from "@/lib/session";
import {
  actualizarCategoriaSchema,
  crearCategoriaSchema
} from "@/schemas/stock.schema";

/**
 * Lista todas las categorías con conteo de productos activos.
 * Implementa RF-S6.
 */
export async function listarCategorias(
  usuarioAutenticado: AuthUser,
  soloActivas = false
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor", "integrante"]);

  const hogarId = usuarioAutenticado.hogarId;

  const rows = await db
    .select({
      id: categorias.id,
      nombre: categorias.nombre,
      orden: categorias.orden,
      activa: categorias.activa,
      createdAt: categorias.createdAt
    })
    .from(categorias)
    .where(
      soloActivas
        ? and(eq(categorias.hogarId, hogarId), eq(categorias.activa, true))
        : eq(categorias.hogarId, hogarId)
    )
    .orderBy(asc(categorias.orden), asc(categorias.nombre))
    .all();

  const counts = await db
    .select({
      categoriaId: productos.categoriaId,
      totalActivos: sql<number>`count(*)`.mapWith(Number)
    })
    .from(productos)
    .where(and(eq(productos.hogarId, hogarId), eq(productos.activo, true)))
    .groupBy(productos.categoriaId)
    .all();

  const countMap = new Map(counts.map((c) => [c.categoriaId, c.totalActivos]));

  return rows.map((r) => ({
    ...r,
    cantidadProductosActivos: countMap.get(r.id) ?? 0
  }));
}

/**
 * Crea una nueva categoría validando nombre único (409 NOMBRE_DUPLICADO).
 * Implementa RF-S6.
 */
export async function crearCategoria(
  usuarioAutenticado: AuthUser,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const input = parseOrThrow(crearCategoriaSchema, inputSinValidar);

  const hogarId = usuarioAutenticado.hogarId;
  const dup = await db
    .select({ id: categorias.id })
    .from(categorias)
    .where(
      and(
        eq(categorias.hogarId, hogarId),
        sql`lower(${categorias.nombre}) = ${input.nombre.toLowerCase()}`
      )
    )
    .get();

  if (dup) {
    throw new ApiError(
      409,
      "NOMBRE_DUPLICADO",
      "Ya existe una categoría con ese nombre."
    );
  }

  return db
    .insert(categorias)
    .values({
      hogarId,
      nombre: input.nombre,
      orden: input.orden,
      activa: true
    })
    .returning()
    .get();
}

/**
 * Edita o desactiva lógicamente una categoría.
 * Impide desactivar si posee productos activos (409 CATEGORIA_EN_USO).
 * Implementa RF-S6 y Regla 12.
 */
export async function actualizarCategoria(
  usuarioAutenticado: AuthUser,
  categoriaId: number,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const input = parseOrThrow(actualizarCategoriaSchema, inputSinValidar);

  const hogarId = usuarioAutenticado.hogarId;
  const actual = await db
    .select()
    .from(categorias)
    .where(and(eq(categorias.id, categoriaId), eq(categorias.hogarId, hogarId)))
    .get();

  if (!actual) {
    throw new ApiError(404, "NO_ENCONTRADO", "Categoría no encontrada.");
  }

  if (input.nombre && input.nombre.toLowerCase() !== actual.nombre.toLowerCase()) {
    const dup = await db
      .select({ id: categorias.id })
      .from(categorias)
      .where(
        and(
          eq(categorias.hogarId, hogarId),
          sql`lower(${categorias.nombre}) = ${input.nombre.toLowerCase()}`
        )
      )
      .get();
    if (dup && dup.id !== categoriaId) {
      throw new ApiError(409, "NOMBRE_DUPLICADO", "Ya existe una categoría con ese nombre.");
    }
  }

  if (input.activa === false && actual.activa) {
    const enUso = await db
      .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
      .from(productos)
      .where(
        and(
          eq(productos.hogarId, hogarId),
          eq(productos.categoriaId, categoriaId),
          eq(productos.activo, true)
        )
      )
      .get();

    if ((enUso?.cnt ?? 0) > 0) {
      throw new ApiError(
        409,
        "CATEGORIA_EN_USO",
        `No podés desactivar esta categoría porque tiene ${enUso?.cnt} producto(s) activo(s).`
      );
    }
  }

  return db
    .update(categorias)
    .set({
      ...(input.nombre !== undefined ? { nombre: input.nombre } : {}),
      ...(input.orden !== undefined ? { orden: input.orden } : {}),
      ...(input.activa !== undefined ? { activa: input.activa } : {})
    })
    .where(eq(categorias.id, categoriaId))
    .returning()
    .get();
}
