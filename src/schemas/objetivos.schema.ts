import { z } from "zod";
import { centavosPositivosSchema } from "./common";

export const OBJETIVO_ICONOS = [
  "plane",
  "home",
  "car",
  "shield",
  "laptop",
  "gift",
  "graduation",
  "heart",
  "target"
] as const;

export const OBJETIVO_COLORES = [
  "emerald",
  "gold",
  "ocean",
  "terracotta",
  "violet"
] as const;

export type ObjetivoIcono = (typeof OBJETIVO_ICONOS)[number];
export type ObjetivoColor = (typeof OBJETIVO_COLORES)[number];

const fechaOpcionalSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Usá una fecha válida (AAAA-MM-DD).")
  .optional()
  .nullable()
  .or(z.literal(""));

export const crearObjetivoAhorroSchema = z
  .object({
    nombre: z
      .string()
      .trim()
      .min(2, "Ingresá el nombre del objetivo (ej: Vacaciones).")
      .max(80),
    descripcion: z.string().trim().max(200).optional().nullable().or(z.literal("")),
    icono: z.enum(OBJETIVO_ICONOS).default("plane"),
    color: z.enum(OBJETIVO_COLORES).default("emerald"),
    montoObjetivo: centavosPositivosSchema,
    fechaLimite: fechaOpcionalSchema
  })
  .strict();

export const actualizarObjetivoAhorroSchema = z
  .object({
    nombre: z.string().trim().min(2).max(80).optional(),
    descripcion: z.string().trim().max(200).optional().nullable().or(z.literal("")),
    icono: z.enum(OBJETIVO_ICONOS).optional(),
    color: z.enum(OBJETIVO_COLORES).optional(),
    montoObjetivo: centavosPositivosSchema.optional(),
    fechaLimite: fechaOpcionalSchema,
    activo: z.boolean().optional()
  })
  .strict();
