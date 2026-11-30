import { z } from "zod";

export const periodoSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "El período debe tener formato AAAA-MM.");

export const centavosNoNegativosSchema = z
  .number({ message: "Debe ser un número entero en centavos." })
  .int("El importe debe estar expresado en centavos enteros.")
  .min(0, "El importe no puede ser negativo.");

export const centavosPositivosSchema = z
  .number({ message: "Debe ser un número entero en centavos." })
  .int("El importe debe estar expresado en centavos enteros.")
  .positive("El importe debe ser mayor a cero.");

export const isoDateTimeSchema = z
  .string()
  .min(10, "Fecha inválida.")
  .refine((v) => !Number.isNaN(new Date(v).getTime()), "Fecha ISO inválida.");

export const medioContadoSchema = z.enum([
  "efectivo",
  "debito",
  "transferencia",
  "billetera_virtual"
]);

export const rolUsuarioSchema = z.enum(["admin", "cogestor", "integrante"]);

export const paginacionSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25)
});
