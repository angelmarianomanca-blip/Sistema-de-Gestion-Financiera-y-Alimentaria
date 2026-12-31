import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  configuracionFamiliar,
  eventosCalendario,
  tarjetas
} from "@/db/schema";
import { ApiError, parseOrThrow } from "@/lib/errors";
import { getArgentinaDateParts, getTodayISOAR } from "@/lib/format";
import { requireRole, type AuthUser } from "@/lib/session";
import {
  actualizarEventoCalendarioSchema,
  crearEventoCalendarioSchema
} from "@/schemas/calendario.schema";

/**
 * Devuelve la vista unificada de cualquier mes y año del calendario familiar:
 * cumpleaños recurrentes, eventos puntuales de ese año, día de administración y cierres/vencimientos de tarjetas.
 * Implementa RF-CAL1 y RF-CAL2.
 */
export async function obtenerCalendarioMensual(
  usuarioAutenticado: AuthUser,
  anioInput?: number,
  mesInput?: number
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor", "integrante"]);

  const hoy = getArgentinaDateParts(new Date());
  const anio = anioInput && anioInput >= 2020 && anioInput <= 2100 ? anioInput : hoy.year;
  const mes = mesInput && mesInput >= 1 && mesInput <= 12 ? mesInput : hoy.month;

  const hogarId = usuarioAutenticado.hogarId;

  const [cfg, eventosActivos, tarjetasActivas] = await Promise.all([
    db
      .select()
      .from(configuracionFamiliar)
      .where(eq(configuracionFamiliar.id, hogarId))
      .get(),
    db
      .select()
      .from(eventosCalendario)
      .where(
        and(
          eq(eventosCalendario.hogarId, hogarId),
          eq(eventosCalendario.activo, true)
        )
      )
      .orderBy(asc(eventosCalendario.mes), asc(eventosCalendario.dia))
      .all(),
    usuarioAutenticado.rol === "integrante"
      ? Promise.resolve([])
      : db
          .select()
          .from(tarjetas)
          .where(and(eq(tarjetas.hogarId, hogarId), eq(tarjetas.activa, true)))
          .orderBy(asc(tarjetas.id))
          .all()
  ]);

  const eventosMes = eventosActivos.filter(
    (e) => e.mes === mes && (e.anio === null || e.anio === anio)
  );

  // Indicador de qué meses del año seleccionado tienen eventos (para píldoras Ene..Dic)
  const mesesConEventos: number[] = [];
  for (let m = 1; m <= 12; m++) {
    if (
      eventosActivos.some((e) => e.mes === m && (e.anio === null || e.anio === anio))
    ) {
      mesesConEventos.push(m);
    }
  }

  return {
    anio,
    mes,
    hoyISO: hoy.isoDate,
    diaAdministracion: cfg?.diaAdministracion ?? 5,
    eventosMes,
    mesesConEventos,
    tarjetasActivas: tarjetasActivas.map((t) => ({
      id: t.id,
      nombre: t.nombre,
      marca: t.marca,
      ultimos4: t.ultimos4,
      diaCierre: t.diaCierre,
      diaVencimiento: t.diaVencimiento
    }))
  };
}

/**
 * Crea un cumpleaños (recurrente anual) o evento/recordatorio familiar.
 * Regla de negocio: impide agendar fechas pasadas anteriores a hoy en Argentina (422 FECHA_PASADA),
 * salvo carga histórica explícita de seed.
 * Implementa RF-CAL1.
 */
export async function crearEventoCalendario(
  usuarioAutenticado: AuthUser,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const input = parseOrThrow(crearEventoCalendarioSchema, inputSinValidar);

  const hoy = getArgentinaDateParts(new Date());
  const anioEvaluar = input.anio ?? hoy.year;
  const maxDiaMes = new Date(anioEvaluar, input.mes, 0).getDate();
  if (input.dia > maxDiaMes) {
    throw new ApiError(
      422,
      "VALIDACION",
      `El mes seleccionado tiene como máximo ${maxDiaMes} días.`
    );
  }

  // Regla estricta: no se pueden agendar fechas anteriores a hoy
  if (!input.permitirFechaPasadaSeed) {
    const fechaEvaluarISO = `${anioEvaluar}-${String(input.mes).padStart(2, "0")}-${String(input.dia).padStart(2, "0")}`;
    const hoyISO = getTodayISOAR();
    if (fechaEvaluarISO < hoyISO) {
      throw new ApiError(
        422,
        "FECHA_PASADA",
        "No se pueden agendar fechas anteriores a hoy."
      );
    }
  }

  return db
    .insert(eventosCalendario)
    .values({
      hogarId: usuarioAutenticado.hogarId,
      titulo: input.titulo,
      tipo: input.tipo,
      dia: input.dia,
      mes: input.mes,
      anio: input.tipo === "cumpleanos" ? null : (input.anio ?? hoy.year),
      montoEstimado: input.montoEstimado ?? null,
      activo: true
    })
    .returning()
    .get();
}

/**
 * Edita o desactiva lógicamente un evento/cumpleaños del calendario.
 * Implementa RF-CAL1 y Regla 12.
 */
export async function actualizarEventoCalendario(
  usuarioAutenticado: AuthUser,
  eventoId: number,
  inputSinValidar: unknown
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor"]);
  const input = parseOrThrow(actualizarEventoCalendarioSchema, inputSinValidar);

  const actual = await db
    .select()
    .from(eventosCalendario)
    .where(
      and(
        eq(eventosCalendario.id, eventoId),
        eq(eventosCalendario.hogarId, usuarioAutenticado.hogarId)
      )
    )
    .get();

  if (!actual) {
    throw new ApiError(404, "NO_ENCONTRADO", "Evento no encontrado.");
  }

  return db
    .update(eventosCalendario)
    .set({
      ...(input.titulo !== undefined ? { titulo: input.titulo } : {}),
      ...(input.tipo !== undefined ? { tipo: input.tipo } : {}),
      ...(input.dia !== undefined ? { dia: input.dia } : {}),
      ...(input.mes !== undefined ? { mes: input.mes } : {}),
      ...(input.anio !== undefined ? { anio: input.anio } : {}),
      ...(input.montoEstimado !== undefined
        ? { montoEstimado: input.montoEstimado }
        : {}),
      ...(input.activo !== undefined ? { activo: input.activo } : {})
    })
    .where(eq(eventosCalendario.id, eventoId))
    .returning()
    .get();
}
