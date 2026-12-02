import { ZodError, type ZodIssue } from "zod";

export type ErrorCode =
  | "JSON_INVALIDO"
  | "NO_AUTENTICADO"
  | "CREDENCIALES_INVALIDAS"
  | "SIN_PERMISO"
  | "NO_ENCONTRADO"
  | "CODIGO_DUPLICADO"
  | "EMAIL_DUPLICADO"
  | "NOMBRE_DUPLICADO"
  | "CATEGORIA_EN_USO"
  | "STOCK_INSUFICIENTE"
  | "FACTURA_PERIODO_EXISTENTE"
  | "FACTURA_ANULADA"
  | "CIERRE_YA_EJECUTADO"
  | "COMPRA_ANULADA"
  | "VALIDACION"
  | "PRODUCTO_INACTIVO"
  | "TARJETA_INACTIVA"
  | "TARJETA_EN_USO"
  | "USUARIO_EN_USO"
  | "SIN_CAMBIOS"
  | "CONTRASENA_ACTUAL_INCORRECTA"
  | "OPERACION_SOBRE_SI_MISMO"
  | "FECHA_PASADA"
  | "ERROR_INTERNO";

export interface ErrorDetail {
  campo: string;
  mensaje: string;
}

const FIELD_LABELS: Record<string, string> = {
  email: "Correo electrónico",
  password: "Contraseña",
  passwordActual: "Contraseña actual",
  passwordNueva: "Nueva contraseña",
  nombre: "Nombre",
  rol: "Rol",
  nombreHogar: "Nombre del hogar",
  diaAdministracion: "Día de administración",
  presupuestoMercaderiaDefault: "Presupuesto base de mercadería",
  marca: "Marca",
  ultimos4: "Últimos 4 dígitos",
  diaCierre: "Día de cierre",
  diaVencimiento: "Día de vencimiento",
  descripcion: "Descripción",
  fuente: "Fuente",
  fecha: "Fecha",
  periodo: "Período",
  importe: "Importe",
  importeBase: "Importe base",
  precioContado: "Precio contado",
  importeTotalFinanciado: "Total financiado",
  cantidadCuotas: "Cantidad de cuotas",
  porcentajeInteres: "Porcentaje de interés",
  tarjetaId: "Tarjeta",
  medioContado: "Medio de pago",
  categoria: "Categoría",
  categoriaId: "Categoría",
  codigo: "Código",
  stockMinimo: "Stock mínimo",
  stockInicial: "Stock inicial",
  ultimoPrecio: "Último precio",
  cantidad: "Cantidad",
  nuevaExistenciaReal: "Existencia real",
  motivo: "Motivo",
  comercio: "Comercio",
  items: "Productos del carrito",
  titulo: "Título",
  dia: "Día",
  mes: "Mes",
  anio: "Año",
  montoEstimado: "Monto estimado",
  presupuestoMercaderia: "Presupuesto de mercadería",
  ahorroPlanificado: "Ahorro planificado",
  partidaCumpleanos: "Previsión cumpleaños"
};

function humanizeField(path: (string | number)[]): string {
  if (path.length === 0) return "Formulario";
  const last = String(path[path.length - 1]);
  return FIELD_LABELS[last] ?? path.join(".");
}

function humanizeZodIssue(issue: ZodIssue): string {
  // Si ya viene con un mensaje custom en español (no empieza con frases estándar en inglés de Zod), usarlo directo
  const msg = issue.message || "";
  const isDefaultEnglish =
    /^Required$/i.test(msg) ||
    /^Expected /i.test(msg) ||
    /^String must /i.test(msg) ||
    /^Number must /i.test(msg) ||
    /^Array must /i.test(msg) ||
    /^Invalid /i.test(msg) ||
    /^Unrecognized key/i.test(msg);

  if (!isDefaultEnglish && msg.trim().length > 0) {
    return msg;
  }

  switch (issue.code) {
    case "invalid_type":
      if (issue.received === "undefined" || issue.received === "null") {
        return "Este campo es obligatorio.";
      }
      if (issue.expected === "number") {
        return "Ingresá un número válido.";
      }
      return "El formato ingresado no es válido.";
    case "too_small":
      if (issue.type === "string") {
        return `Debe tener al menos ${issue.minimum} caracteres.`;
      }
      if (issue.type === "number") {
        return issue.inclusive
          ? `Debe ser mayor o igual a ${issue.minimum}.`
          : `Debe ser mayor a ${issue.minimum}.`;
      }
      if (issue.type === "array") {
        return `Debés agregar al menos ${issue.minimum} elemento(s).`;
      }
      return "El valor es demasiado pequeño.";
    case "too_big":
      if (issue.type === "string") {
        return `No puede superar los ${issue.maximum} caracteres.`;
      }
      if (issue.type === "number") {
        return `Debe ser como máximo ${issue.maximum}.`;
      }
      return "El valor supera el máximo permitido.";
    case "invalid_string":
      if (issue.validation === "email") return "Ingresá un correo electrónico válido.";
      return "El formato del texto no es válido.";
    case "invalid_enum_value":
      return "Seleccioná una opción válida.";
    case "unrecognized_keys":
      return `Campo(s) no permitido(s): ${issue.keys.join(", ")}.`;
    default:
      return msg || "Dato inválido.";
  }
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly details?: ErrorDetail[];

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    details?: ErrorDetail[]
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  toJSON() {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.details && this.details.length > 0
          ? { details: this.details }
          : {})
      }
    };
  }
}

export function zodToApiError(err: ZodError): ApiError {
  const details: ErrorDetail[] = err.issues.map((issue) => ({
    campo: issue.path.join(".") || "cuerpo",
    mensaje: humanizeZodIssue(issue)
  }));

  const resumen = details
    .slice(0, 3)
    .map((d) => {
      const label = FIELD_LABELS[d.campo.split(".").pop() || ""] ?? d.campo;
      return `${label}: ${d.mensaje}`;
    })
    .join(" · ");

  const message =
    details.length === 1
      ? `${humanizeField(err.issues[0].path)}: ${details[0].mensaje}`
      : resumen || "Hay campos con errores de validación.";

  return new ApiError(422, "VALIDACION", message, details);
}

export function parseOrThrow<T>(
  schema: {
    safeParse: (
      input: unknown
    ) => { success: true; data: T } | { success: false; error: ZodError };
  },
  input: unknown
): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw zodToApiError(parsed.error);
  }
  return parsed.data;
}
