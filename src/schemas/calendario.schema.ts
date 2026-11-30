import { z } from "zod";
import { centavosNoNegativosSchema } from "./common";

export const crearEventoCalendarioSchema = z
  .object({
    titulo: z.string().trim().min(2, "El título es obligatorio.").max(120),
    tipo: z.enum(["cumpleanos", "evento_familiar", "recordatorio"]),
    dia: z.number().int().min(1).max(31),
    mes: z.number().int().min(1).max(12),
    anio: z.number().int().min(2020).max(2100).nullable().optional(),
    montoEstimado: centavosNoNegativosSchema.nullable().optional(),
    permitirFechaPasadaSeed: z.boolean().optional()
  })
  .strict();

export const actualizarEventoCalendarioSchema = z
  .object({
    titulo: z.string().trim().min(2).max(120).optional(),
    tipo: z.enum(["cumpleanos", "evento_familiar", "recordatorio"]).optional(),
    dia: z.number().int().min(1).max(31).optional(),
    mes: z.number().int().min(1).max(12).optional(),
    anio: z.number().int().min(2020).max(2100).nullable().optional(),
    montoEstimado: centavosNoNegativosSchema.nullable().optional(),
    activo: z.boolean().optional()
  })
  .strict();
