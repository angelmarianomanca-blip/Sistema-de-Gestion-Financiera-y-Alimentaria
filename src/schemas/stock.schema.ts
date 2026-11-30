import { z } from "zod";
import { centavosNoNegativosSchema } from "./common";

export const crearCategoriaSchema = z
  .object({
    nombre: z.string().trim().min(2, "El nombre de la categoría es obligatorio.").max(60),
    orden: z.number().int().min(1).max(999).default(1)
  })
  .strict();

export const actualizarCategoriaSchema = z
  .object({
    nombre: z.string().trim().min(2).max(60).optional(),
    orden: z.number().int().min(1).max(999).optional(),
    activa: z.boolean().optional()
  })
  .strict();

export const crearProductoSchema = z
  .object({
    codigo: z
      .string()
      .trim()
      .min(2)
      .max(24)
      .optional(),
    nombre: z.string().trim().min(2, "El nombre del producto es obligatorio.").max(120),
    categoriaId: z.number().int().positive("Seleccioná una categoría válida."),
    stockMinimo: z.number().int().min(0, "Debe ser mayor o igual a 0.").default(1),
    ultimoPrecio: centavosNoNegativosSchema.default(0),
    habitualSuper: z.boolean().default(true),
    stockInicial: z.number().int().min(0, "El stock inicial no puede ser negativo.").default(0)
  })
  .strict();

// NOTA DE SEGURIDAD (Regla 2 / RF-S2): `.strict()` excluye explícitamente `existencia`,
// rechazando con 422 VALIDACION cualquier intento de modificar existencias fuera de moverStock().
export const actualizarProductoSchema = z
  .object({
    codigo: z.string().trim().min(2).max(24).optional(),
    nombre: z.string().trim().min(2).max(120).optional(),
    categoriaId: z.number().int().positive().optional(),
    stockMinimo: z.number().int().min(0).optional(),
    ultimoPrecio: centavosNoNegativosSchema.optional(),
    habitualSuper: z.boolean().optional(),
    activo: z.boolean().optional()
  })
  .strict();

export const movimientoStockConsumoSchema = z
  .object({
    tipo: z.literal("consumo"),
    cantidad: z.number().int().min(1, "La cantidad a descontar debe ser al menos 1."),
    motivo: z.string().trim().min(2).max(160).default("Consumo diario en cocina")
  })
  .strict();

export const movimientoStockAjusteSchema = z
  .object({
    tipo: z.literal("ajuste_alacena"),
    nuevaExistenciaReal: z
      .number()
      .int()
      .min(0, "La existencia física real no puede ser negativa."),
    motivo: z
      .string()
      .trim()
      .min(3, "Indicá un motivo breve para el ajuste.")
      .max(160)
      .default("Ajuste rápido de alacena")
  })
  .strict();

export const registrarMovimientoStockSchema = z.discriminatedUnion("tipo", [
  movimientoStockConsumoSchema,
  movimientoStockAjusteSchema
]);
