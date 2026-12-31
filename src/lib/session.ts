import { cache } from "react";
import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchemaReady } from "@/db/bootstrap";
import { usuarios, type RolUsuario } from "@/db/schema";
import { ApiError } from "./errors";

export const SESSION_COOKIE_NAME = "sigfaf_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 días

export interface AuthUser {
  id: number;
  hogarId: number;
  email: string;
  nombre: string;
  rol: RolUsuario;
  activo: boolean;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    "sigfaf-familia-manca-fallback-dev-secret-change-in-prod-2026";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: {
  userId: number;
  hogarId: number;
  email: string;
  rol: RolUsuario;
}): Promise<string> {
  return new SignJWT({
    sub: String(payload.userId),
    hogarId: payload.hogarId,
    email: payload.email,
    rol: payload.rol
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<{ userId: number; hogarId: number; email: string; rol: RolUsuario } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) return null;
    const hogarId = Number(payload.hogarId ?? 1);
    return {
      userId,
      hogarId: Number.isInteger(hogarId) && hogarId > 0 ? hogarId : 1,
      email: String(payload.email ?? ""),
      rol: payload.rol as RolUsuario
    };
  } catch {
    return null;
  }
}

async function shouldUseSecureCookie(): Promise<boolean> {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  try {
    const hdrs = await headers();
    const proto = hdrs.get("x-forwarded-proto");
    if (proto) return proto.split(",")[0].trim() === "https";
    const origin = hdrs.get("origin") || hdrs.get("referer") || "";
    if (origin.startsWith("https://")) return true;
    return false;
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  const secure = await shouldUseSecureCookie();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const secure = await shouldUseSecureCookie();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0
  });
}

/**
 * Resuelve la sesión verificando el usuario real en la BD en cada request (§10.3).
 * Envuelto en React `cache()` para deduplicar la consulta a Turso entre layout.tsx y page.tsx
 * dentro del mismo request sin comprometer la revocación instantánea.
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const decoded = await verifySessionToken(token);
  if (!decoded) return null;

  await ensureSchemaReady();

  const row = await db
    .select({
      id: usuarios.id,
      hogarId: usuarios.hogarId,
      email: usuarios.email,
      nombre: usuarios.nombre,
      rol: usuarios.rol,
      activo: usuarios.activo
    })
    .from(usuarios)
    .where(eq(usuarios.id, decoded.userId))
    .get();

  if (!row || !row.activo) {
    return null;
  }

  return row;
});

export async function requireCurrentUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new ApiError(
      401,
      "NO_AUTENTICADO",
      "Debés iniciar sesión para realizar esta operación."
    );
  }
  return user;
}

/**
 * Guard obligatorio de RBAC en la capa de servicios (§3 y §10).
 */
export function requireRole(
  user: AuthUser,
  allowedRoles: readonly RolUsuario[]
): void {
  if (!user.activo) {
    throw new ApiError(401, "NO_AUTENTICADO", "Tu usuario se encuentra inactivo.");
  }
  if (!allowedRoles.includes(user.rol)) {
    throw new ApiError(
      403,
      "SIN_PERMISO",
      "No tenés permisos suficientes para realizar esta operación."
    );
  }
}
