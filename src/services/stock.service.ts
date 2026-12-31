import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db, type DbTransaction } from "@/db";
import { movimientosStock, productos, usuarios } from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import { requireRole, type AuthUser } from "@/lib/session";
import { registrarMovimientoStockSchema } from "@/schemas/stock.schema";

export type TipoMovimientoStock =
  | "stock_inicial"
  | "consumo"
  | "compra_super"
  | "anulacion_compra"
  | "ajuste_alacena";

export interface MoverStockParams {
  productoId: number;
  hogarId?: number;
  tipo: TipoMovimientoStock;
  cantidadConSigno: number;
  motivo: string;
  usuarioId: number;
  compraSuperId?: number | null;
  fecha?: string;
}

/**
 * ÚNICA PUERTA DE CAMBIO DE EXISTENCIAS DEL SISTEMA.
 * Usa exclusivamente el parámetro `tx` (nunca `db` global) para garantizar
 * rollback atómico real y evitar bloqueos SQLITE_BUSY (§3.9).
 * Implementa RF-S4, RF-S5, RF-S6 y Reglas 1, 2 y 3.
 */
export async function moverStock(
  tx: DbTransaction,
  params: MoverStockParams
): Promise<{
  productoId: number;
  existenciaResultante: number;
  movimientoId: number;
}> {
  const {
    productoId,
    hogarId,
    tipo,
    cantidadConSigno,
    motivo,
    usuarioId,
    compraSuperId = null,
    fecha = new Date().toISOString()
  } = params;

  if (!Number.isInteger(cantidadConSigno) || cantidadConSigno === 0) {
    throw new ApiError(
      422,
      "SIN_CAMBIOS",
      "La variación de stock debe ser un número entero distinto de cero."
    );
  }

  const prod = await tx
    .select()
    .from(productos)
    .where(
      hogarId !== undefined
        ? and(eq(productos.id, productoId), eq(productos.hogarId, hogarId))
        : eq(productos.id, productoId)
    )
    .get();

  if (!prod) {
    throw new ApiError(404, "NO_ENCONTRADO", "Producto no encontrado.");
  }

  if (!prod.activo && tipo !== "anulacion_compra") {
    throw new ApiError(
      422,
      "PRODUCTO_INACTIVO",
      "No se pueden registrar movimientos sobre un producto dado de baja."
    );
  }

  let updated: { id: number; existencia: number } | undefined;

  if (cantidadConSigno < 0) {
    const absQty = Math.abs(cantidadConSigno);
    // Actualización condicional atómica: jamás permite existencia < 0 (Regla 1)
    updated = await tx
      .update(productos)
      .set({ existencia: sql`${productos.existencia} - ${absQty}` })
      .where(
        and(eq(productos.id, productoId), gte(productos.existencia, absQty))
      )
      .returning({ id: productos.id, existencia: productos.existencia })
      .get();

    if (!updated) {
      throw new ApiError(
        409,
        "STOCK_INSUFICIENTE",
        `Stock insuficiente para "${prod.nombre}". Existencia actual: ${prod.existencia} u.`
      );
    }
  } else {
    updated = await tx
      .update(productos)
      .set({ existencia: sql`${productos.existencia} + ${cantidadConSigno}` })
      .where(eq(productos.id, productoId))
      .returning({ id: productos.id, existencia: productos.existencia })
      .get();
  }

  if (!updated) {
    throw new ApiError(404, "NO_ENCONTRADO", "No se pudo actualizar el producto.");
  }

  const mov = await tx
    .insert(movimientosStock)
    .values({
      hogarId: prod.hogarId,
      productoId,
      tipo,
      cantidad: cantidadConSigno,
      existenciaResultante: updated.existencia,
      motivo,
      compraSuperId,
      usuarioId,
      fecha
    })
    .returning({ id: movimientosStock.id })
    .get();

  return {
    productoId: updated.id,
    existenciaResultante: updated.existencia,
    movimientoId: mov.id
  };
}

/**
 * Registra un consumo táctil (`consumo`, permitido a todos los roles) o un
 * Ajuste Rápido de Alacena (`ajuste_alacena`, exclusivo admin/cogestor, sin impacto financiero).
 * Implementa RF-S4, RF-S5 y Reglas 1, 2 y 3.
 */
export async function registrarMovimientoStock(
  usuarioAutenticado: AuthUser,
  productoId: number,
  inputSinValidar: unknown
) {
  const input = parseOrThrow(registrarMovimientoStockSchema, inputSinValidar);

  if (input.tipo === "consumo") {
    requireRole(usuarioAutenticado, ["admin", "cogestor", "integrante"]);
    return db.transaction(async (tx) => {
      return moverStock(tx, {
        productoId,
        hogarId: usuarioAutenticado.hogarId,
        tipo: "consumo",
        cantidadConSigno: -input.cantidad,
        motivo: input.motivo,
        usuarioId: usuarioAutenticado.id
      });
    });
  }

  // ajuste_alacena: exclusivo admin y cogestor — neutro en finanzas (Regla 3)
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  return db.transaction(async (tx) => {
    const prod = await tx
      .select({
        id: productos.id,
        existencia: productos.existencia,
        activo: productos.activo
      })
      .from(productos)
      .where(
        and(
          eq(productos.id, productoId),
          eq(productos.hogarId, usuarioAutenticado.hogarId)
        )
      )
      .get();

    if (!prod) {
      throw new ApiError(404, "NO_ENCONTRADO", "Producto no encontrado.");
    }
    if (!prod.activo) {
      throw new ApiError(
        422,
        "PRODUCTO_INACTIVO",
        "No se puede ajustar un producto inactivo."
      );
    }

    const diferencia = input.nuevaExistenciaReal - prod.existencia;
    if (diferencia === 0) {
      throw new ApiError(
        422,
        "SIN_CAMBIOS",
        "La existencia real ingresada coincide con el stock actual."
      );
    }

    return moverStock(tx, {
      productoId,
      tipo: "ajuste_alacena",
      cantidadConSigno: diferencia,
      motivo: input.motivo,
      usuarioId: usuarioAutenticado.id
    });
  });
}

/**
 * Lista movimientos de stock paginados (filtrable por producto y tipo).
 * Implementa RF-S6.
 */
export async function listarMovimientosStock(
  usuarioAutenticado: AuthUser,
  filtros?: {
    productoId?: number;
    tipo?: TipoMovimientoStock;
    page?: number;
    pageSize?: number;
  }
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor", "integrante"]);

  const page = Math.max(1, filtros?.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filtros?.pageSize ?? 25));
  const offset = (page - 1) * pageSize;

  const conditions = [eq(movimientosStock.hogarId, usuarioAutenticado.hogarId)];
  if (filtros?.productoId) {
    conditions.push(eq(movimientosStock.productoId, filtros.productoId));
  }
  if (filtros?.tipo) {
    conditions.push(eq(movimientosStock.tipo, filtros.tipo));
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const totalRow = await db
    .select({ total: sql<number>`count(*)`.mapWith(Number) })
    .from(movimientosStock)
    .where(whereClause)
    .get();

  const rows = await db
    .select({
      id: movimientosStock.id,
      productoId: movimientosStock.productoId,
      productoNombre: productos.nombre,
      productoCodigo: productos.codigo,
      tipo: movimientosStock.tipo,
      cantidad: movimientosStock.cantidad,
      existenciaResultante: movimientosStock.existenciaResultante,
      motivo: movimientosStock.motivo,
      compraSuperId: movimientosStock.compraSuperId,
      usuarioId: movimientosStock.usuarioId,
      usuarioNombre: usuarios.nombre,
      fecha: movimientosStock.fecha
    })
    .from(movimientosStock)
    .innerJoin(productos, eq(movimientosStock.productoId, productos.id))
    .innerJoin(usuarios, eq(movimientosStock.usuarioId, usuarios.id))
    .where(whereClause)
    .orderBy(desc(movimientosStock.fecha), desc(movimientosStock.id))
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
