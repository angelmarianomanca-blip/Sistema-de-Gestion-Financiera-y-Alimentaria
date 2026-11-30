import { ApiError } from "./errors";
import { requireCurrentUser, type AuthUser } from "./session";

export type ActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: string;
        message: string;
        details?: Array<{ campo: string; mensaje: string }>;
      };
    };

export async function runAuthAction<T>(
  fn: (user: AuthUser) => Promise<T>
): Promise<ActionResult<T>> {
  try {
    const user = await requireCurrentUser();
    const data = await fn(user);
    return { ok: true, data };
  } catch (err) {
    if (err instanceof ApiError) {
      return {
        ok: false,
        error: {
          code: err.code,
          message: err.message,
          details: err.details
        }
      };
    }
    console.error("[SIGFAF ACTION ERROR]", err);
    return {
      ok: false,
      error: {
        code: "ERROR_INTERNO",
        message: "Ocurrió un error inesperado al procesar la acción."
      }
    };
  }
}
