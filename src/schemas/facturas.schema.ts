import { z } from "zod";
import { centavosNoNegativosSchema, periodoSchema } from "./common";

export const emitirFacturaSchema = z
  .object({
    periodo: periodoSchema,
    gastosFijos: z
      .array(
        z
          .object({
            gastoFijoId: z.number().int().positive(),
            descripcion: z.string().trim().min(2).max(120),
            importe: centavosNoNegativosSchema
          })
          .strict()
      )
      .default([]),
    partidaCumpleanos: centavosNoNegativosSchema.default(0),
    presupuestoMercaderia: centavosNoNegativosSchema,
    aplicarDescuentoExcesoAnterior: z.boolean().default(true),
    ahorroPlanificado: centavosNoNegativosSchema.default(0),
    objetivoAhorroId: z.number().int().positive().optional().nullable(),
    fechaEmision: z.string().optional()
  })
  .strict();

export const anularFacturaSchema = z
  .object({
    motivo: z
      .string()
      .trim()
      .min(5, "El motivo de anulación es obligatorio (mínimo 5 caracteres).")
      .max(240)
  })
  .strict();

export const cierreMercaderiaSchema = z
  .object({
    fechaCierre: z.string().optional(),
    objetivoAhorroId: z.number().int().positive().optional().nullable()
  })
  .strict();
