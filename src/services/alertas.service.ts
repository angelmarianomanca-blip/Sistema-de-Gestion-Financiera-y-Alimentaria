import { and, eq, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  cierresMercaderia,
  configuracionFamiliar,
  eventosCalendario,
  productos,
  tarjetas
} from "@/db/schema";
import {
  formatARS,
  formatARSCompact,
  getArgentinaDateParts,
  getPeriodoActualAR
} from "@/lib/format";
import { requireRole, type AuthUser } from "@/lib/session";

export interface AlertaVisualDTO {
  id: string;
  tipo: "faltantes_stock" | "dia_pago_vencimientos" | "cumpleanos_mes" | "exceso_mercaderia";
  severidad: "danger" | "warning" | "info";
  categoria: string;
  titulo: string;
  detalle: string;
  href: string;
  accionLabel: string;
}

/**
 * Genera dinámicamente el Centro de Alertas Visuales In-App (100% interno, cero SMS/WhatsApp).
 * Respeta privacidad por rol: `integrante` solo ve faltantes de stock y cumpleaños (§3).
 * Implementa RF-T2.
 */
export async function obtenerAlertasVisuales(
  usuarioAutenticado: AuthUser,
  periodo?: string
): Promise<AlertaVisualDTO[]> {
  requireRole(usuarioAutenticado, ["admin", "cogestor", "integrante"]);

  const per = periodo || getPeriodoActualAR();
  const [anioStr, mesStr] = per.split("-");
  const anioNum = Number(anioStr);
  const mesNum = Number(mesStr);
  const hoy = getArgentinaDateParts(new Date());

  const hogarId = usuarioAutenticado.hogarId;
  const [faltantes, cfg, tarjetasActivas, eventosMes, excesosPendientes] =
    await Promise.all([
      db
        .select({
          id: productos.id,
          nombre: productos.nombre,
          existencia: productos.existencia,
          stockMinimo: productos.stockMinimo
        })
        .from(productos)
        .where(
          and(
            eq(productos.hogarId, hogarId),
            eq(productos.activo, true),
            lte(productos.existencia, productos.stockMinimo)
          )
        )
        .all(),
      db
        .select()
        .from(configuracionFamiliar)
        .where(eq(configuracionFamiliar.id, hogarId))
        .get(),
      usuarioAutenticado.rol === "integrante"
        ? Promise.resolve([])
        : db
            .select()
            .from(tarjetas)
            .where(and(eq(tarjetas.hogarId, hogarId), eq(tarjetas.activa, true)))
            .all(),
      db
        .select()
        .from(eventosCalendario)
        .where(
          and(
            eq(eventosCalendario.hogarId, hogarId),
            eq(eventosCalendario.activo, true),
            eq(eventosCalendario.mes, mesNum)
          )
        )
        .all(),
      usuarioAutenticado.rol === "integrante"
        ? Promise.resolve([])
        : db
            .select()
            .from(cierresMercaderia)
            .where(
              and(
                eq(cierresMercaderia.hogarId, hogarId),
                eq(cierresMercaderia.resultado, "exceso_alerta"),
                isNull(cierresMercaderia.alertaAplicadaEnFacturaId)
              )
            )
            .all()
    ]);

  const alertas: AlertaVisualDTO[] = [];

  // 1. Faltantes de stock
  if (faltantes.length > 0) {
    const nombres = faltantes
      .slice(0, 3)
      .map((f) => f.nombre)
      .join(", ");
    alertas.push({
      id: "alerta-faltantes",
      tipo: "faltantes_stock",
      severidad: "danger",
      categoria: "Alacena",
      titulo: `${faltantes.length} producto${faltantes.length === 1 ? "" : "s"} para reponer`,
      detalle: `${nombres}${faltantes.length > 3 ? ` y ${faltantes.length - 3} más` : ""}.`,
      href: "/supermercado",
      accionLabel: "Ir a Lista Súper"
    });
  }

  // 2. Exceso de Variable de Mercadería pendiente de aplicar (solo admin / cogestor)
  if (usuarioAutenticado.rol !== "integrante" && excesosPendientes.length > 0) {
    for (const ex of excesosPendientes) {
      alertas.push({
        id: `alerta-exceso-${ex.id}`,
        tipo: "exceso_mercaderia",
        severidad: "danger",
        categoria: "Descuento Mercadería",
        titulo: `Exceso de ${formatARS(Math.abs(ex.diferencia))} en ${ex.periodo}`,
        detalle: `Pendiente de contemplar como descuento en la próxima liquidación mensual.`,
        href: usuarioAutenticado.rol === "admin" ? "/facturas/nueva" : "/facturas",
        accionLabel:
          usuarioAutenticado.rol === "admin" ? "Aplicar en Factura" : "Ver Facturas"
      });
    }
  }

  // 3. Día mensual de administración y vencimientos de tarjetas (solo admin / cogestor)
  if (usuarioAutenticado.rol !== "integrante") {
    const diaAdmin = cfg?.diaAdministracion ?? 5;
    const vencimientosStr = tarjetasActivas
      .map((t) => `${t.marca} (cierre ${t.diaCierre} / vence ${t.diaVencimiento})`)
      .join(" · ");
    const diffAdmin = diaAdmin - hoy.day;
    const cercano = diffAdmin >= 0 && diffAdmin <= 3;

    alertas.push({
      id: "alerta-dia-admin",
      tipo: "dia_pago_vencimientos",
      severidad: cercano ? "warning" : "info",
      categoria: "Cuentas y Tarjetas",
      titulo: cercano
        ? `¡Se acerca el día ${diaAdmin} de cuentas del mes!`
        : `Día mensual de cuentas: ${diaAdmin} · Cierre tarjetas: 28`,
      detalle:
        vencimientosStr ||
        "Recordá revisar ingresos, gastos fijos y resúmenes de tarjetas.",
      href: "/tarjetas",
      accionLabel: "Ver Tarjetas"
    });
  }

  // 4. Cumpleaños / Eventos del mes
  const eventosFiltrados = eventosMes.filter(
    (e) => e.anio === null || e.anio === anioNum
  );
  if (eventosFiltrados.length > 0) {
    const montoTotal = eventosFiltrados.reduce(
      (a, e) => a + (e.montoEstimado ?? 0),
      0
    );
    alertas.push({
      id: "alerta-cumpleanos",
      tipo: "cumpleanos_mes",
      severidad: "warning",
      categoria: "Calendario",
      titulo: `${eventosFiltrados.length} fecha${eventosFiltrados.length === 1 ? "" : "s"} especial${eventosFiltrados.length === 1 ? "" : "es"} este mes${usuarioAutenticado.rol !== "integrante" && montoTotal > 0 ? ` (${formatARSCompact(montoTotal)})` : ""}`,
      detalle: eventosFiltrados
        .map((e) => `${e.dia}/${e.mes} ${e.titulo}`)
        .join(" · "),
      href: "/calendario",
      accionLabel: "Abrir Calendario"
    });
  }

  return alertas;
}

/**
 * Consulta liviana exclusiva para el AppShell (layout.tsx):
 * reemplaza múltiples scans/joins por 4 consultas escalares COUNT en paralelo
 * para acelerar cada navegación móvil sobre Turso.
 */
export async function obtenerResumenShell(
  usuarioAutenticado: AuthUser,
  periodo?: string
): Promise<{
  nombreHogar: string;
  faltantesCount: number;
  alertasCount: number;
}> {
  requireRole(usuarioAutenticado, ["admin", "cogestor", "integrante"]);

  const per = periodo || getPeriodoActualAR();
  const [anioStr, mesStr] = per.split("-");
  const anioNum = Number(anioStr);
  const mesNum = Number(mesStr);

  const hogarId = usuarioAutenticado.hogarId;
  const [cfg, faltantesRow, eventosMes, excesosRow] = await Promise.all([
    db
      .select({ nombreHogar: configuracionFamiliar.nombreHogar })
      .from(configuracionFamiliar)
      .where(eq(configuracionFamiliar.id, hogarId))
      .get(),
    db
      .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
      .from(productos)
      .where(
        and(
          eq(productos.hogarId, hogarId),
          eq(productos.activo, true),
          lte(productos.existencia, productos.stockMinimo)
        )
      )
      .get(),
    db
      .select({ anio: eventosCalendario.anio })
      .from(eventosCalendario)
      .where(
        and(
          eq(eventosCalendario.hogarId, hogarId),
          eq(eventosCalendario.activo, true),
          eq(eventosCalendario.mes, mesNum)
        )
      )
      .all(),
    usuarioAutenticado.rol === "integrante"
      ? Promise.resolve({ cnt: 0 })
      : db
          .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
          .from(cierresMercaderia)
          .where(
            and(
              eq(cierresMercaderia.hogarId, hogarId),
              eq(cierresMercaderia.resultado, "exceso_alerta"),
              isNull(cierresMercaderia.alertaAplicadaEnFacturaId)
            )
          )
          .get()
  ]);

  const faltantesCount = faltantesRow?.cnt ?? 0;
  const tieneEventosMes = eventosMes.some(
    (e) => e.anio === null || e.anio === anioNum
  );
  const excesosCount = excesosRow?.cnt ?? 0;

  let alertasCount = 0;
  if (faltantesCount > 0) alertasCount += 1;
  if (usuarioAutenticado.rol !== "integrante") {
    alertasCount += excesosCount;
    alertasCount += 1; // Hito día de administración / cierre tarjetas
  }
  if (tieneEventosMes) alertasCount += 1;

  return {
    nombreHogar: cfg?.nombreHogar ?? "Mi Hogar",
    faltantesCount,
    alertasCount
  };
}
