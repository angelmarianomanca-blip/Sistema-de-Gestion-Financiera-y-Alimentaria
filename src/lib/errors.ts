import { ZodError } from "zod";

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
    mensaje: issue.message
  }));
  return new ApiError(422, "VALIDACION", "Hay campos con errores.", details);
}

export function parseOrThrow<T>(
  schema: { safeParse: (input: unknown) => { success: true; data: T } | { success: false; error: ZodError } },
  input: unknown
): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw zodToApiError(parsed.error);
  }
  return parsed.data;
}
