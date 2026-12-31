import { z } from "zod";
import { centavosNoNegativosSchema, rolUsuarioSchema } from "./common";

export const loginSchema = z
  .object({
    email: z.string().trim().email("Ingresá un correo electrónico válido."),
    password: z.string().min(1, "Ingresá tu contraseña.")
  })
  .strict();

export const registerSchema = z
  .object({
    nombre: z
      .string()
      .trim()
      .min(2, "Ingresá tu nombre (mínimo 2 caracteres).")
      .max(80),
    email: z.string().trim().email("Ingresá un correo electrónico válido.").max(120),
    password: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres.")
      .max(100),
    nombreHogar: z
      .string()
      .trim()
      .min(2, "El nombre de tu espacio/hogar debe tener al menos 2 caracteres.")
      .max(80)
      .optional()
      .or(z.literal(""))
  })
  .strict();

export const changePasswordSchema = z
  .object({
    passwordActual: z.string().min(1, "Ingresá tu contraseña actual."),
    passwordNueva: z
      .string()
      .min(8, "La nueva contraseña debe tener al menos 8 caracteres.")
      .max(100)
  })
  .strict();

export const crearUsuarioSchema = z
  .object({
    nombre: z.string().trim().min(2, "El nombre es obligatorio.").max(80),
    email: z.string().trim().email("Email inválido.").max(120),
    password: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres.")
      .max(100),
    rol: rolUsuarioSchema
  })
  .strict();

export const actualizarUsuarioSchema = z
  .object({
    nombre: z.string().trim().min(2).max(80).optional(),
    email: z.string().trim().email("Email inválido.").max(120).optional(),
    rol: rolUsuarioSchema.optional(),
    activo: z.boolean().optional()
  })
  .strict()
  .refine(
    (d) =>
      d.nombre !== undefined ||
      d.email !== undefined ||
      d.rol !== undefined ||
      d.activo !== undefined,
    "Indicá al menos un campo para actualizar."
  );

export const resetPasswordSchema = z
  .object({
    passwordNueva: z
      .string()
      .min(8, "La contraseña temporal debe tener al menos 8 caracteres.")
      .max(100)
  })
  .strict();

export const actualizarConfiguracionSchema = z
  .object({
    nombreHogar: z.string().trim().min(2).max(80).optional(),
    diaAdministracion: z.number().int().min(1).max(28).optional(),
    presupuestoMercaderiaDefault: centavosNoNegativosSchema.optional()
  })
  .strict();
