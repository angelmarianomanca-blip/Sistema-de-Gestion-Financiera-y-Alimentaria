import bcrypt from "bcryptjs";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  ahorrosMovimientos,
  cierresMercaderia,
  comprasSuper,
  configuracionFamiliar,
  facturasMensuales,
  gastosVarios,
  ingresos,
  libroMovimientos,
  movimientosStock,
  usuarios
} from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import { requireRole, type AuthUser } from "@/lib/session";
import {
  actualizarConfiguracionSchema,
  actualizarUsuarioSchema,
  crearUsuarioSchema,
  resetPasswordSchema
} from "@/schemas/auth.schema";

export interface UsuarioDTO {
  id: number;
  email: string;
  nombre: string;
  rol: "admin" | "cogestor" | "integrante";
  activo: boolean;
  createdAt: string;
}

/**
 * Lista todos los usuarios familiares (exclusivo admin).
 * Implementa RF-U4.
 */
export async function listarUsuarios(
  usuarioAutenticado: AuthUser
): Promise<UsuarioDTO[]> {
  requireRole(usuarioAutenticado, ["admin"]);

  return db
    .select({
      id: usuarios.id,
      email: usuarios.email,
      nombre: usuarios.nombre,
      rol: usuarios.rol,
      activo: usuarios.activo,
      createdAt: usuarios.createdAt
    })
    .from(usuarios)
    .where(eq(usuarios.hogarId, usuarioAutenticado.hogarId))
    .orderBy(asc(usuarios.id))
    .all();
}

/**
 * Crea un nuevo usuario familiar con contraseña hasheada (exclusivo admin).
 * Implementa RF-U4.
 */
export async function crearUsuario(
  usuarioAutenticado: AuthUser,
  inputSinValidar: unknown
): Promise<UsuarioDTO> {
  requireRole(usuarioAutenticado, ["admin"]);
  const input = parseOrThrow(crearUsuarioSchema, inputSinValidar);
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
      "Ya existe un usuario registrado con ese correo electrónico."
    );
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const inserted = await db
    .insert(usuarios)
    .values({
      hogarId: usuarioAutenticado.hogarId,
      email: emailNorm,
      nombre: input.nombre,
      passwordHash,
      rol: input.rol,
      activo: true
    })
    .returning({
      id: usuarios.id,
      email: usuarios.email,
      nombre: usuarios.nombre,
      rol: usuarios.rol,
      activo: usuarios.activo,
      createdAt: usuarios.createdAt
    })
    .get();

  return inserted;
}

/**
 * Actualiza nombre, rol o estado activo de un usuario (exclusivo admin).
 * Bloquea que un admin se desactive a sí mismo o se quite el rol admin (422 OPERACION_SOBRE_SI_MISMO).
 * Implementa RF-U4 y Regla 12.
 */
export async function actualizarUsuario(
  usuarioAutenticado: AuthUser,
  targetId: number,
  inputSinValidar: unknown
): Promise<UsuarioDTO> {
  requireRole(usuarioAutenticado, ["admin"]);
  const input = parseOrThrow(actualizarUsuarioSchema, inputSinValidar);

  const target = await db
    .select()
    .from(usuarios)
    .where(
      and(
        eq(usuarios.id, targetId),
        eq(usuarios.hogarId, usuarioAutenticado.hogarId)
      )
    )
    .get();

  if (!target) {
    throw new ApiError(404, "NO_ENCONTRADO", "Usuario no encontrado.");
  }

  if (targetId === usuarioAutenticado.id) {
    if (input.activo === false) {
      throw new ApiError(
        422,
        "OPERACION_SOBRE_SI_MISMO",
        "No podés desactivar tu propia cuenta de administrador."
      );
    }
    if (input.rol !== undefined && input.rol !== "admin") {
      throw new ApiError(
        422,
        "OPERACION_SOBRE_SI_MISMO",
        "No podés quitarte a vos mismo el rol de administrador."
      );
    }
  }

  let emailNorm: string | undefined;
  if (input.email !== undefined) {
    emailNorm = input.email.toLowerCase();
    if (emailNorm !== target.email.toLowerCase()) {
      const dup = await db
        .select({ id: usuarios.id })
        .from(usuarios)
        .where(eq(usuarios.email, emailNorm))
        .get();
      if (dup && dup.id !== targetId) {
        throw new ApiError(
          409,
          "EMAIL_DUPLICADO",
          "Ya existe otro usuario registrado con ese correo electrónico."
        );
      }
    }
  }

  const updated = await db
    .update(usuarios)
    .set({
      ...(input.nombre !== undefined ? { nombre: input.nombre } : {}),
      ...(emailNorm !== undefined ? { email: emailNorm } : {}),
      ...(input.rol !== undefined ? { rol: input.rol } : {}),
      ...(input.activo !== undefined ? { activo: input.activo } : {})
    })
    .where(eq(usuarios.id, targetId))
    .returning({
      id: usuarios.id,
      email: usuarios.email,
      nombre: usuarios.nombre,
      rol: usuarios.rol,
      activo: usuarios.activo,
      createdAt: usuarios.createdAt
    })
    .get();

  return updated;
}

/**
 * Elimina definitivamente una cuenta de usuario (exclusivo admin) si no posee
 * movimientos registrados en el sistema y no corresponde al propio administrador.
 * Si tiene historial, devuelve 409 USUARIO_EN_USO recomendando desactivarlo.
 */
export async function eliminarUsuario(
  usuarioAutenticado: AuthUser,
  targetId: number
): Promise<{ eliminado: true; id: number }> {
  requireRole(usuarioAutenticado, ["admin"]);

  if (targetId === usuarioAutenticado.id) {
    throw new ApiError(
      422,
      "OPERACION_SOBRE_SI_MISMO",
      "No podés eliminar tu propia cuenta de administrador."
    );
  }

  const target = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(
      and(
        eq(usuarios.id, targetId),
        eq(usuarios.hogarId, usuarioAutenticado.hogarId)
      )
    )
    .get();

  if (!target) {
    throw new ApiError(404, "NO_ENCONTRADO", "Usuario no encontrado.");
  }

  const checks = await Promise.all([
    db.select({ cnt: sql<number>`count(*)`.mapWith(Number) }).from(comprasSuper).where(eq(comprasSuper.usuarioId, targetId)).get(),
    db.select({ cnt: sql<number>`count(*)`.mapWith(Number) }).from(movimientosStock).where(eq(movimientosStock.usuarioId, targetId)).get(),
    db.select({ cnt: sql<number>`count(*)`.mapWith(Number) }).from(ingresos).where(eq(ingresos.usuarioId, targetId)).get(),
    db.select({ cnt: sql<number>`count(*)`.mapWith(Number) }).from(gastosVarios).where(eq(gastosVarios.usuarioId, targetId)).get(),
    db.select({ cnt: sql<number>`count(*)`.mapWith(Number) }).from(facturasMensuales).where(eq(facturasMensuales.usuarioId, targetId)).get(),
    db.select({ cnt: sql<number>`count(*)`.mapWith(Number) }).from(ahorrosMovimientos).where(eq(ahorrosMovimientos.usuarioId, targetId)).get(),
    db.select({ cnt: sql<number>`count(*)`.mapWith(Number) }).from(cierresMercaderia).where(eq(cierresMercaderia.usuarioId, targetId)).get(),
    db.select({ cnt: sql<number>`count(*)`.mapWith(Number) }).from(libroMovimientos).where(eq(libroMovimientos.usuarioId, targetId)).get()
  ]);

  const totalAsociados = checks.reduce((acc, r) => acc + (r?.cnt ?? 0), 0);
  if (totalAsociados > 0) {
    throw new ApiError(
      409,
      "USUARIO_EN_USO",
      "No podés eliminar este usuario porque ya tiene movimientos registrados. Podés desactivarlo para conservar el historial."
    );
  }

  await db.delete(usuarios).where(eq(usuarios.id, targetId));
  return { eliminado: true, id: targetId };
}

/**
 * Restablece la contraseña de otro integrante familiar (exclusivo admin).
 * Implementa RF-U5.
 */
export async function resetearPasswordUsuario(
  usuarioAutenticado: AuthUser,
  targetId: number,
  inputSinValidar: unknown
): Promise<{ actualizado: true }> {
  requireRole(usuarioAutenticado, ["admin"]);
  const input = parseOrThrow(resetPasswordSchema, inputSinValidar);

  const target = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(
      and(
        eq(usuarios.id, targetId),
        eq(usuarios.hogarId, usuarioAutenticado.hogarId)
      )
    )
    .get();

  if (!target) {
    throw new ApiError(404, "NO_ENCONTRADO", "Usuario no encontrado.");
  }

  const passwordHash = await bcrypt.hash(input.passwordNueva, 10);
  await db
    .update(usuarios)
    .set({ passwordHash })
    .where(eq(usuarios.id, targetId));

  return { actualizado: true };
}

/**
 * Obtiene la configuración global del hogar (fila única id = 1).
 * Implementa RF-CAL2 y §7.
 */
export async function obtenerConfiguracionFamiliar(
  usuarioAutenticado: AuthUser
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor", "integrante"]);

  let cfg = await db
    .select()
    .from(configuracionFamiliar)
    .where(eq(configuracionFamiliar.id, usuarioAutenticado.hogarId))
    .get();

  if (!cfg) {
    cfg = await db
      .insert(configuracionFamiliar)
      .values({
        id: usuarioAutenticado.hogarId,
        nombreHogar: `Hogar de ${usuarioAutenticado.nombre.split(" ")[0]}`,
        diaAdministracion: 5,
        presupuestoMercaderiaDefault: 0
      })
      .returning()
      .get();
  }

  return cfg;
}

/**
 * Actualiza los parámetros globales del hogar del usuario (exclusivo admin).
 * Implementa §7 y §11.2.
 */
export async function actualizarConfiguracionFamiliar(
  usuarioAutenticado: AuthUser,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin"]);
  const input = parseOrThrow(actualizarConfiguracionSchema, inputSinValidar);

  await obtenerConfiguracionFamiliar(usuarioAutenticado);

  const updated = await db
    .update(configuracionFamiliar)
    .set({
      ...(input.nombreHogar !== undefined ? { nombreHogar: input.nombreHogar } : {}),
      ...(input.diaAdministracion !== undefined
        ? { diaAdministracion: input.diaAdministracion }
        : {}),
      ...(input.presupuestoMercaderiaDefault !== undefined
        ? { presupuestoMercaderiaDefault: input.presupuestoMercaderiaDefault }
        : {})
    })
    .where(eq(configuracionFamiliar.id, usuarioAutenticado.hogarId))
    .returning()
    .get();

  return updated;
}
