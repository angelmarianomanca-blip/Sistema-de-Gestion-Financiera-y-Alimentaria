import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { usuarios } from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import { signSessionToken, type AuthUser } from "@/lib/session";
import { changePasswordSchema, loginSchema } from "@/schemas/auth.schema";

/**
 * Autentica un usuario familiar verificando email, contraseña hasheada con bcryptjs y estado activo.
 * Implementa RF-U1 y Regla 12 (§10.3).
 */
export async function iniciarSesion(inputSinValidar: unknown): Promise<{
  token: string;
  usuario: AuthUser;
}> {
  const input = parseOrThrow(loginSchema, inputSinValidar);
  const emailNorm = input.email.toLowerCase();

  const row = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.email, emailNorm))
    .get();

  if (!row || !row.activo) {
    throw new ApiError(
      401,
      "CREDENCIALES_INVALIDAS",
      "Email inexistente, contraseña incorrecta o usuario inactivo."
    );
  }

  const valid = await bcrypt.compare(input.password, row.passwordHash);
  if (!valid) {
    throw new ApiError(
      401,
      "CREDENCIALES_INVALIDAS",
      "Email inexistente, contraseña incorrecta o usuario inactivo."
    );
  }

  const usuario: AuthUser = {
    id: row.id,
    email: row.email,
    nombre: row.nombre,
    rol: row.rol,
    activo: row.activo
  };

  const token = await signSessionToken({
    userId: usuario.id,
    email: usuario.email,
    rol: usuario.rol
  });

  return { token, usuario };
}

/**
 * Permite a cualquier usuario autenticado actualizar su propia contraseña validando la actual.
 * Implementa RF-U5.
 */
export async function cambiarPasswordPropia(
  usuarioAutenticado: AuthUser,
  inputSinValidar: unknown
): Promise<{ actualizado: true }> {
  const input = parseOrThrow(changePasswordSchema, inputSinValidar);

  const row = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.id, usuarioAutenticado.id))
    .get();

  if (!row || !row.activo) {
    throw new ApiError(401, "NO_AUTENTICADO", "Usuario no encontrado o inactivo.");
  }

  const ok = await bcrypt.compare(input.passwordActual, row.passwordHash);
  if (!ok) {
    throw new ApiError(
      422,
      "CONTRASENA_ACTUAL_INCORRECTA",
      "La contraseña actual ingresada es incorrecta."
    );
  }

  const nuevoHash = await bcrypt.hash(input.passwordNueva, 10);
  await db
    .update(usuarios)
    .set({ passwordHash: nuevoHash })
    .where(eq(usuarios.id, usuarioAutenticado.id));

  return { actualizado: true };
}
