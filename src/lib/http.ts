import { NextResponse } from "next/server";
import { ApiError } from "./errors";
import { requireCurrentUser, type AuthUser } from "./session";

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function jsonCreated<T>(data: T): NextResponse {
  return NextResponse.json(data, { status: 201 });
}

export function jsonNoContent(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, "JSON_INVALIDO", "El cuerpo de la petición no es un JSON válido.");
  }
}

export function parseNumericId(raw: string, label = "ID"): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(404, "NO_ENCONTRADO", `${label} inválido.`);
  }
  return id;
}

export function handleRouteError(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json(err.toJSON(), { status: err.status });
  }
  console.error("[SIGFAF API ERROR]", err);
  return NextResponse.json(
    {
      error: {
        code: "ERROR_INTERNO",
        message: "Ocurrió un error interno inesperado. Intentá nuevamente."
      }
    },
    { status: 500 }
  );
}

export async function withAuthApi<T>(
  handler: (user: AuthUser) => Promise<NextResponse | T>
): Promise<NextResponse> {
  try {
    const user = await requireCurrentUser();
    const result = await handler(user);
    if (result instanceof NextResponse) return result;
    return jsonOk(result);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function withPublicApi(
  handler: () => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    return await handler();
  } catch (err) {
    return handleRouteError(err);
  }
}
