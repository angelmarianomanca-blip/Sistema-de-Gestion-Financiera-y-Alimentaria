import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchemaReady } from "@/db/bootstrap";
import { categorias, configuracionFamiliar, usuarios } from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import { signSessionToken, type AuthUser } from "@/lib/session";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema
} from "@/schemas/auth.schema";

const CATEGORIAS_INICIALES_NUEVA_CUENTA = [
  { nombre: "Carnes y pollo", orden: 1 },
  { nombre: "Frutas y Verduras", orden: 2 },
  { nombre: "No perecederos", orden: 3 },
  { nombre: "Lácteos y Frescos", orden: 4 },
  { nombre: "Limpieza Hogar", orden: 5 },
  { nombre: "Higiene Personal", orden: 6 }
];

/**
 * Autentica un usuario verificando email, contraseña hasheada con bcryptjs y estado activo.
 * Implementa RF-U1 y Regla 12 (§10.3).
 */
export async function iniciarSesion(inputSinValidar: unknown): Promise<{
  token: string;
  usuario: AuthUser;
}> {
  await ensureSchemaReady();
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
    hogarId: row.hogarId,
    email: row.email,
    nombre: row.nombre,
    rol: row.rol,
    activo: row.activo
  };

  const token = await signSessionToken({
    userId: usuario.id,
    hogarId: usuario.hogarId,
    email: usuario.email,
    rol: usuario.rol
  });

  return { token, usuario };
}

/**
 * Auto-registro público de una nueva cuenta con espacio de datos 100% independiente.
 * Crea su propio `hogar`, su usuario `admin` y sus categorías iniciales de alacena.
 */
export async function registrarCuenta(inputSinValidar: unknown): Promise<{
  token: string;
  usuario: AuthUser;
}> {
  await ensureSchemaReady();
  const input = parseOrThrow(registerSchema, inputSinValidar);
  const emailNorm = input.email.toLowerCase();

  const existente = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(eq(usuarios.email, emailNorm))
    .get();

  if (existente) {
    throw new ApiError(
      409,
      "EMAIL_DUPLICADO",
      "Ya existe una cuenta registrada con ese correo electrónico."
    );
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const primerNombre = input.nombre.split(/\s+/)[0] || input.nombre;
  const nombreHogarFinal =
    input.nombreHogar && input.nombreHogar.trim().length >= 2
      ? input.nombreHogar.trim()
      : `Hogar de ${primerNombre}`;

  const creado = await db.transaction(async (tx) => {
    const hogar = await tx
      .insert(configuracionFamiliar)
      .values({
        nombreHogar: nombreHogarFinal,
        diaAdministracion: 5,
        presupuestoMercaderiaDefault: 0
      })
      .returning()
      .get();

    const userRow = await tx
      .insert(usuarios)
      .values({
        hogarId: hogar.id,
        email: emailNorm,
        nombre: input.nombre,
        passwordHash,
        rol: "admin",
        activo: true
      })
      .returning({
        id: usuarios.id,
        hogarId: usuarios.hogarId,
        email: usuarios.email,
        nombre: usuarios.nombre,
        rol: usuarios.rol,
        activo: usuarios.activo
      })
      .get();

    // Sembrar las 6 categorías iniciales de alacena exclusivamente para este espacio
    for (const cat of CATEGORIAS_INICIALES_NUEVA_CUENTA) {
      await tx.insert(categorias).values({
        hogarId: hogar.id,
        nombre: cat.nombre,
        orden: cat.orden,
        activa: true
      });
    }

    return userRow;
  });

  const token = await signSessionToken({
    userId: creado.id,
    hogarId: creado.hogarId,
    email: creado.email,
    rol: creado.rol
  });

  return { token, usuario: creado };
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
