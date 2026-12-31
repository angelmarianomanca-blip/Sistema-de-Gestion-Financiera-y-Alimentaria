import { z } from "zod";
import {
  centavosNoNegativosSchema,
  centavosPositivosSchema,
  isoDateTimeSchema,
  medioContadoSchema,
  periodoSchema
} from "./common";

export const marcaTarjetaSchema = z.enum([
  "Visa",
  "Mastercard",
  "Amex",
  "Naranja",
  "Otra"
]);

// Regla 11 (RF-TC1): solo se aceptan 4 dígitos opcionales; .strict() rechaza PAN completo o CVV
export const crearTarjetaSchema = z
  .object({
    nombre: z.string().trim().min(2, "Ingresá el nombre o alias de la tarjeta.").max(80),
    marca: marcaTarjetaSchema,
    ultimos4: z
      .string()
      .trim()
      .regex(/^\d{4}$/, "Solo se permiten exactamente 4 dígitos (nunca el número completo).")
      .optional()
      .nullable(),
    diaCierre: z.number().int().min(1).max(28).default(28),
    diaVencimiento: z.number().int().min(1).max(31).default(8)
  })
  .strict();

export const actualizarTarjetaSchema = z
  .object({
    nombre: z.string().trim().min(2).max(80).optional(),
    marca: marcaTarjetaSchema.optional(),
    ultimos4: z
      .string()
      .trim()
      .regex(/^\d{4}$/, "Solo se permiten exactamente 4 dígitos (nunca el número completo).")
      .optional()
      .nullable(),
    diaCierre: z.number().int().min(1).max(28).optional(),
    diaVencimiento: z.number().int().min(1).max(31).optional(),
    activa: z.boolean().optional()
  })
  .strict();

export const crearGastoTarjetaSchema = z
  .object({
    tarjetaId: z.number().int().positive("Seleccioná una tarjeta válida."),
    fecha: isoDateTimeSchema,
    descripcion: z
      .string()
      .trim()
      .min(2, "Ingresá el producto o concepto de la compra.")
      .max(140),
    precioContado: centavosPositivosSchema,
    cantidadCuotas: z.number().int().min(1).max(36).default(1),
    conInteres: z.boolean().default(false),
    porcentajeInteres: z.number().min(0).max(500).default(0),
    importeTotalFinanciado: centavosPositivosSchema.optional()
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.conInteres &&
      data.importeTotalFinanciado !== undefined &&
      data.importeTotalFinanciado < data.precioContado
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["importeTotalFinanciado"],
        message: "El total financiado con interés no puede ser menor al precio contado."
      });
    }
  });

export const crearIngresoSchema = z
  .object({
    entidad: z.literal("ingreso"),
    periodo: periodoSchema,
    fecha: isoDateTimeSchema,
    descripcion: z.string().trim().min(2).max(160),
    fuente: z.string().trim().min(2).max(80),
    importe: centavosPositivosSchema
  })
  .strict();

export const crearGastoFijoSchema = z
  .object({
    entidad: z.literal("gasto_fijo"),
    nombre: z.string().trim().min(2).max(100),
    categoria: z.string().trim().min(2).max(60),
    importeBase: centavosNoNegativosSchema,
    diaVencimiento: z.number().int().min(1).max(31).default(10)
  })
  .strict();

const crearGastoVarioBaseSchema = z
  .object({
    entidad: z.literal("gasto_vario"),
    fecha: isoDateTimeSchema,
    descripcion: z.string().trim().min(2).max(160),
    importe: centavosPositivosSchema,
    modalidadPago: z.enum(["contado", "credito"]),
    medioContado: medioContadoSchema.optional().nullable(),
    tarjetaId: z.number().int().positive().optional().nullable(),
    cantidadCuotas: z.number().int().min(1).max(36).default(1)
  })
  .strict();

function validarGastoVario(
  data: z.infer<typeof crearGastoVarioBaseSchema>,
  ctx: z.RefinementCtx
) {
  if (data.modalidadPago === "contado" && !data.medioContado) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["medioContado"],
      message: "Elegí el medio de pago al contado."
    });
  }
  if (data.modalidadPago === "credito" && !data.tarjetaId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["tarjetaId"],
      message: "Seleccioná la tarjeta de crédito."
    });
  }
}

export const crearGastoVarioSchema = crearGastoVarioBaseSchema.superRefine(validarGastoVario);

export const crearMovimientoAhorroSchema = z
  .object({
    entidad: z.literal("ahorro"),
    periodo: periodoSchema,
    fecha: isoDateTimeSchema,
    tipo: z.enum(["aporte_manual", "retiro"]),
    importe: centavosPositivosSchema,
    descripcion: z.string().trim().min(3, "Indicá un motivo o concepto.").max(160),
    objetivoId: z.number().int().positive().optional().nullable()
  })
  .strict();

export const crearFinanzaSchema = z
  .discriminatedUnion("entidad", [
    crearIngresoSchema,
    crearGastoFijoSchema,
    crearGastoVarioBaseSchema,
    crearMovimientoAhorroSchema
  ])
  .superRefine((data, ctx) => {
    if (data.entidad === "gasto_vario") {
      validarGastoVario(data, ctx);
    }
  });

export const actualizarFinanzaSchema = z.discriminatedUnion("entidad", [
  z
    .object({
      entidad: z.literal("ingreso"),
      descripcion: z.string().trim().min(2).max(160).optional(),
      fuente: z.string().trim().min(2).max(80).optional(),
      importe: centavosPositivosSchema.optional(),
      activo: z.boolean().optional()
    })
    .strict(),
  z
    .object({
      entidad: z.literal("gasto_fijo"),
      nombre: z.string().trim().min(2).max(100).optional(),
      categoria: z.string().trim().min(2).max(60).optional(),
      importeBase: centavosNoNegativosSchema.optional(),
      diaVencimiento: z.number().int().min(1).max(31).optional(),
      activo: z.boolean().optional()
    })
    .strict(),
  z
    .object({
      entidad: z.literal("gasto_vario"),
      descripcion: z.string().trim().min(2).max(160).optional(),
      activo: z.boolean().optional()
    })
    .strict()
]);
