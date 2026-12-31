import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { categorias, productos } from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import { getStockSemaforo } from "@/lib/format";
import { requireRole, type AuthUser } from "@/lib/session";
import {
  actualizarProductoSchema,
  crearProductoSchema
} from "@/schemas/stock.schema";
import { listarMovimientosStock, moverStock } from "./stock.service";

export interface ProductoDTO {
  id: number;
  codigo: string;
  nombre: string;
  categoriaId: number;
  categoriaNombre: string;
  existencia: number;
  stockMinimo: number;
  ultimoPrecio: number;
  habitualSuper: boolean;
  activo: boolean;
  semaforo: "rojo" | "amarillo" | "verde";
  semaforoLabel: string;
  createdAt: string;
}

/**
 * Lista el inventario de productos con filtros por búsqueda, categoría, solo faltantes y activos.
 * Implementa RF-S1 y RF-SM1.
 */
export async function listarProductos(
  usuarioAutenticado: AuthUser,
  filtros?: {
    q?: string;
    categoriaId?: number;
    soloFaltantes?: boolean;
    soloHabituales?: boolean;
    incluirInactivos?: boolean;
  }
): Promise<ProductoDTO[]> {
  requireRole(usuarioAutenticado, ["admin", "cogestor", "integrante"]);

  const hogarId = usuarioAutenticado.hogarId;
  const conditions = [eq(productos.hogarId, hogarId)];
  if (!filtros?.incluirInactivos) {
    conditions.push(eq(productos.activo, true));
  }
  if (filtros?.categoriaId) {
    conditions.push(eq(productos.categoriaId, filtros.categoriaId));
  }
  if (filtros?.soloHabituales) {
    conditions.push(eq(productos.habitualSuper, true));
  }

  const rows = await db
    .select({
      id: productos.id,
      codigo: productos.codigo,
      nombre: productos.nombre,
      categoriaId: productos.categoriaId,
      categoriaNombre: categorias.nombre,
      existencia: productos.existencia,
      stockMinimo: productos.stockMinimo,
      ultimoPrecio: productos.ultimoPrecio,
      habitualSuper: productos.habitualSuper,
      activo: productos.activo,
      createdAt: productos.createdAt
    })
    .from(productos)
    .innerJoin(categorias, eq(productos.categoriaId, categorias.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(categorias.orden), asc(productos.nombre))
    .all();

  const qNorm = filtros?.q?.trim().toLowerCase() || "";
  const semaforoOrden = { rojo: 0, amarillo: 1, verde: 2 };

  return rows
    .map((r) => {
      const sem = getStockSemaforo(r.existencia, r.stockMinimo);
      return {
        ...r,
        semaforo: sem.estado,
        semaforoLabel: sem.label
      };
    })
    .filter((p) => {
      if (filtros?.soloFaltantes && p.semaforo !== "rojo") return false;
      if (
        qNorm &&
        !p.nombre.toLowerCase().includes(qNorm) &&
        !p.codigo.toLowerCase().includes(qNorm)
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const diff = semaforoOrden[a.semaforo] - semaforoOrden[b.semaforo];
      if (diff !== 0) return diff;
      return a.nombre.localeCompare(b.nombre, "es-AR");
    });
}

/**
 * Obtiene ficha completa de un producto junto con su historial paginado de movimientos_stock.
 * Implementa RF-S1 y RF-S6.
 */
export async function obtenerProductoDetalle(
  usuarioAutenticado: AuthUser,
  productoId: number,
  page = 1,
  pageSize = 20
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor", "integrante"]);

  const row = await db
    .select({
      id: productos.id,
      codigo: productos.codigo,
      nombre: productos.nombre,
      categoriaId: productos.categoriaId,
      categoriaNombre: categorias.nombre,
      existencia: productos.existencia,
      stockMinimo: productos.stockMinimo,
      ultimoPrecio: productos.ultimoPrecio,
      habitualSuper: productos.habitualSuper,
      activo: productos.activo,
      createdAt: productos.createdAt
    })
    .from(productos)
    .innerJoin(categorias, eq(productos.categoriaId, categorias.id))
    .where(
      and(
        eq(productos.id, productoId),
        eq(productos.hogarId, usuarioAutenticado.hogarId)
      )
    )
    .get();

  if (!row) {
    throw new ApiError(404, "NO_ENCONTRADO", "Producto no encontrado.");
  }

  const sem = getStockSemaforo(row.existencia, row.stockMinimo);
  const movimientos = await listarMovimientosStock(usuarioAutenticado, {
    productoId,
    page,
    pageSize
  });

  return {
    producto: {
      ...row,
      semaforo: sem.estado,
      semaforoLabel: sem.label
    },
    movimientos
  };
}

/**
 * Da de alta un producto. Si trae stockInicial > 0, ingresa las existencias EXCLUSIVAMENTE
 * mediante moverStock(tx, ...) dentro de la misma transacción.
 * Implementa RF-S2, RF-SM1 y Regla 2.
 */
export async function crearProducto(
  usuarioAutenticado: AuthUser,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const input = parseOrThrow(crearProductoSchema, inputSinValidar);

  const hogarId = usuarioAutenticado.hogarId;
  return db.transaction(async (tx) => {
    const cat = await tx
      .select()
      .from(categorias)
      .where(
        and(
          eq(categorias.id, input.categoriaId),
          eq(categorias.hogarId, hogarId),
          eq(categorias.activa, true)
        )
      )
      .get();

    if (!cat) {
      throw new ApiError(
        422,
        "VALIDACION",
        "La categoría seleccionada no existe o se encuentra inactiva."
      );
    }

    let codigoFinal = input.codigo?.toUpperCase();
    if (!codigoFinal) {
      const countRow = await tx
        .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
        .from(productos)
        .where(eq(productos.hogarId, hogarId))
        .get();
      const prefijo = cat.nombre
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-Za-z]/g, "")
        .slice(0, 3)
        .toUpperCase() || "PRD";
      codigoFinal = `${prefijo}-${String((countRow?.cnt ?? 0) + 1).padStart(3, "0")}`;
      // Garantizar unicidad en caso de colisión dentro del hogar
      let intento = 1;
      while (
        await tx
          .select({ id: productos.id })
          .from(productos)
          .where(
            and(eq(productos.hogarId, hogarId), eq(productos.codigo, codigoFinal))
          )
          .get()
      ) {
        intento++;
        codigoFinal = `${prefijo}-${String((countRow?.cnt ?? 0) + intento).padStart(3, "0")}`;
      }
    } else {
      const dup = await tx
        .select({ id: productos.id })
        .from(productos)
        .where(
          and(
            eq(productos.hogarId, hogarId),
            sql`upper(${productos.codigo}) = ${codigoFinal}`
          )
        )
        .get();
      if (dup) {
        throw new ApiError(
          409,
          "CODIGO_DUPLICADO",
          `Ya existe un producto con el código ${codigoFinal}.`
        );
      }
    }

    const creado = await tx
      .insert(productos)
      .values({
        hogarId,
        codigo: codigoFinal,
        nombre: input.nombre,
        categoriaId: input.categoriaId,
        existencia: 0, // Regla 2: siempre nace en 0 y se suma vía moverStock()
        stockMinimo: input.stockMinimo,
        ultimoPrecio: input.ultimoPrecio,
        habitualSuper: input.habitualSuper,
        activo: true
      })
      .returning()
      .get();

    let existenciaFinal = 0;
    if (input.stockInicial > 0) {
      const res = await moverStock(tx, {
        productoId: creado.id,
        tipo: "stock_inicial",
        cantidadConSigno: input.stockInicial,
        motivo: "Stock inicial al dar de alta el producto",
        usuarioId: usuarioAutenticado.id
      });
      existenciaFinal = res.existenciaResultante;
    }

    const sem = getStockSemaforo(existenciaFinal, creado.stockMinimo);
    return {
      ...creado,
      existencia: existenciaFinal,
      categoriaNombre: cat.nombre,
      semaforo: sem.estado,
      semaforoLabel: sem.label
    };
  });
}

/**
 * Actualiza metadatos de un producto o realiza su baja lógica (activo = false).
 * El esquema .strict() rechaza `existencia` con 422 VALIDACION (Regla 2).
 * Implementa RF-S2 y RF-S3.
 */
export async function actualizarProducto(
  usuarioAutenticado: AuthUser,
  productoId: number,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const input = parseOrThrow(actualizarProductoSchema, inputSinValidar);

  const hogarId = usuarioAutenticado.hogarId;
  const actual = await db
    .select()
    .from(productos)
    .where(and(eq(productos.id, productoId), eq(productos.hogarId, hogarId)))
    .get();

  if (!actual) {
    throw new ApiError(404, "NO_ENCONTRADO", "Producto no encontrado.");
  }

  if (input.codigo && input.codigo.toUpperCase() !== actual.codigo.toUpperCase()) {
    const dup = await db
      .select({ id: productos.id })
      .from(productos)
      .where(
        and(
          eq(productos.hogarId, hogarId),
          sql`upper(${productos.codigo}) = ${input.codigo.toUpperCase()}`
        )
      )
      .get();
    if (dup && dup.id !== productoId) {
      throw new ApiError(409, "CODIGO_DUPLICADO", "El código ya está en uso.");
    }
  }

  if (input.categoriaId !== undefined) {
    const cat = await db
      .select({ id: categorias.id, activa: categorias.activa })
      .from(categorias)
      .where(
        and(eq(categorias.id, input.categoriaId), eq(categorias.hogarId, hogarId))
      )
      .get();
    if (!cat || !cat.activa) {
      throw new ApiError(422, "VALIDACION", "La categoría elegida no está activa.");
    }
  }

  const updated = await db
    .update(productos)
    .set({
      ...(input.codigo !== undefined ? { codigo: input.codigo.toUpperCase() } : {}),
      ...(input.nombre !== undefined ? { nombre: input.nombre } : {}),
      ...(input.categoriaId !== undefined ? { categoriaId: input.categoriaId } : {}),
      ...(input.stockMinimo !== undefined ? { stockMinimo: input.stockMinimo } : {}),
      ...(input.ultimoPrecio !== undefined ? { ultimoPrecio: input.ultimoPrecio } : {}),
      ...(input.habitualSuper !== undefined ? { habitualSuper: input.habitualSuper } : {}),
      ...(input.activo !== undefined ? { activo: input.activo } : {})
    })
    .where(eq(productos.id, productoId))
    .returning()
    .get();

  const sem = getStockSemaforo(updated.existencia, updated.stockMinimo);
  return {
    ...updated,
    semaforo: sem.estado,
    semaforoLabel: sem.label
  };
}
