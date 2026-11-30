import { z } from "zod";
import {
  centavosNoNegativosSchema,
  isoDateTimeSchema,
  medioContadoSchema
} from "./common";

export const compraSuperItemInputSchema = z
  .object({
    productoId: z.number().int().positive(),
    cantidad: z.number().int().min(1, "La cantidad debe ser al menos 1."),
    precioUnitario: centavosNoNegativosSchema
  })
  .strict();

export const pagoCompraSuperSchema = z.discriminatedUnion("modalidad", [
  z
    .object({
      modalidad: z.literal("contado"),
      medioContado: medioContadoSchema
    })
    .strict(),
  z
    .object({
      modalidad: z.literal("credito"),
      tarjetaId: z.number().int().positive("Seleccioná una tarjeta válida."),
      cuotas: z.number().int().min(1).max(36).default(1)
    })
    .strict()
]);

export const crearCompraSuperSchema = z
  .object({
    fecha: isoDateTimeSchema.optional(),
    comercio: z.string().trim().min(2, "Indicá el supermercado o comercio.").max(120),
    items: z
      .array(compraSuperItemInputSchema)
      .min(1, "Agregá al menos un producto al carrito."),
    pago: pagoCompraSuperSchema
  })
  .strict();

export const anularCompraSuperSchema = z
  .object({
    motivo: z
      .string()
      .trim()
      .min(5, "El motivo de anulación es obligatorio (mínimo 5 caracteres).")
      .max(240)
  })
  .strict();
