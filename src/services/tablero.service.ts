import { and, eq, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  ahorrosMovimientos,
  comprasSuper,
  configuracionFamiliar,
  cuotasTarjeta,
  eventosCalendario,
  facturasMensuales,
  gastosFijos,
  gastosVarios,
  ingresos,
  productos
} from "@/db/schema";
import {
  buildLastNPeriodos,
  formatPeriodoCorto,
  getPeriodoActualAR
} from "@/lib/format";
import { requireRole, type AuthUser } from "@/lib/session";
import { obtenerAlertasVisuales } from "./alertas.service";
import { listarObjetivosAhorro } from "./objetivos.service";

/**
 * Consolida el Tablero Principal (/) para admin/cogestor (Bento Grid 4 KPIs,
 * Alertas Visuales In-App, evolución 6 meses sin huecos y distribución del mes)
 * o la Vista Doméstica Resumida para `integrante`.
 * Implementa RF-T1, RF-T2 y RF-T3.
 */
export async function obtenerTablero(
  usuarioAutenticado: AuthUser,
  periodo?: string
) {
  requireRole(usuarioAutenticado, ["admin", "cogestor", "integrante"]);
  const per = periodo || getPeriodoActualAR();
  const hogarId = usuarioAutenticado.hogarId;
  const [anioStr, mesStr] = per.split("-");
  const anioNum = Number(anioStr);
  const mesNum = Number(mesStr);

  const [alertasVisuales, cfg, faltantesRows, totalProdsRow, eventosMesRows] =
    await Promise.all([
      obtenerAlertasVisuales(usuarioAutenticado, per),
      db
        .select()
        .from(configuracionFamiliar)
        .where(eq(configuracionFamiliar.id, hogarId))
        .get(),
      db
        .select({
          id: productos.id,
          codigo: productos.codigo,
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
        .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
        .from(productos)
        .where(and(eq(productos.hogarId, hogarId), eq(productos.activo, true)))
        .get(),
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
        .all()
    ]);

  const eventosMes = eventosMesRows.filter(
    (e) => e.anio === null || e.anio === anioNum
  );

  // Vista doméstica acotada para `integrante` (sin exponer salarios, facturas ni tarjetas)
  if (usuarioAutenticado.rol === "integrante") {
    return {
      vista: "domestica" as const,
      periodo: per,
      nombreHogar: cfg?.nombreHogar ?? "Mi Hogar",
      alertasVisuales,
      resumenDomestico: {
        cantidadFaltantes: faltantesRows.length,
        totalProductosActivos: totalProdsRow?.cnt ?? 0,
        faltantes: faltantesRows.slice(0, 8),
        proximosEventos: eventosMes
      }
    };
  }

  // Vista analítica completa para `admin` y `cogestor`
  const periodos6 = buildLastNPeriodos(per, 6);

  const [
    ingresosAll,
    facturasEmitidas,
    ahorrosAll,
    comprasConfirmadas,
    cuotasActivas,
    variosActivos,
    fijosActivos,
    objetivosAhorroList
  ] = await Promise.all([
    db
      .select()
      .from(ingresos)
      .where(and(eq(ingresos.hogarId, hogarId), eq(ingresos.activo, true)))
      .all(),
    db
      .select()
      .from(facturasMensuales)
      .where(
        and(
          eq(facturasMensuales.hogarId, hogarId),
          eq(facturasMensuales.estado, "emitida")
        )
      )
      .all(),
    db
      .select()
      .from(ahorrosMovimientos)
      .where(eq(ahorrosMovimientos.hogarId, hogarId))
      .all(),
    db
      .select()
      .from(comprasSuper)
      .where(
        and(
          eq(comprasSuper.hogarId, hogarId),
          eq(comprasSuper.estado, "confirmada")
        )
      )
      .all(),
    db
      .select()
      .from(cuotasTarjeta)
      .where(and(eq(cuotasTarjeta.hogarId, hogarId), eq(cuotasTarjeta.activa, true)))
      .all(),
    db
      .select()
      .from(gastosVarios)
      .where(and(eq(gastosVarios.hogarId, hogarId), eq(gastosVarios.activo, true)))
      .all(),
    db
      .select()
      .from(gastosFijos)
      .where(and(eq(gastosFijos.hogarId, hogarId), eq(gastosFijos.activo, true)))
      .all(),
    listarObjetivosAhorro(usuarioAutenticado, false)
  ]);

  const ingresosMesRows = ingresosAll.filter((i) => i.periodo === per);
  const ingresosMes = ingresosMesRows.reduce((a, i) => a + i.importe, 0);

  const facturaActiva = facturasEmitidas.find((f) => f.periodo === per) ?? null;
  const presupuestoMercaderia =
    facturaActiva?.presupuestoMercaderia ??
    cfg?.presupuestoMercaderiaDefault ??
    42000000;

  const gastadoContado = comprasConfirmadas
    .filter((c) => c.periodo === per && c.modalidadPago === "contado")
    .reduce((a, c) => a + c.total, 0);

  const disponibleMercaderia = presupuestoMercaderia - gastadoContado;
  const porcentajeMercaderia =
    presupuestoMercaderia > 0
      ? Math.round((gastadoContado / presupuestoMercaderia) * 1000) / 10
      : 0;

  const ahorroAcumulado = ahorrosAll.reduce((a, m) => a + m.importe, 0);

  const totalFijosMes =
    facturaActiva?.totalGastosFijos ??
    fijosActivos.reduce((a, f) => a + f.importeBase, 0);
  const totalTarjetasMes = cuotasActivas
    .filter((c) => c.periodoResumen === per)
    .reduce((a, c) => a + c.importeCuota, 0);
  const totalVariosContadoMes = variosActivos
    .filter((v) => v.periodo === per && v.modalidadPago === "contado")
    .reduce((a, v) => a + v.importe, 0);
  const ahorroMes =
    facturaActiva?.ahorroPlanificado ??
    ahorrosAll
      .filter((a) => a.periodo === per && a.importe > 0)
      .reduce((s, a) => s + a.importe, 0);

  const compromisosFactura = facturaActiva
    ? facturaActiva.totalIngresos - facturaActiva.sobranteNeto
    : totalFijosMes +
      totalTarjetasMes +
      totalVariosContadoMes +
      presupuestoMercaderia +
      ahorroMes;

  // Serie últimos 6 meses sin huecos para Chart.js (RF-T3)
  const evolucionSeisMeses = periodos6.map((p) => {
    const ingP = ingresosAll
      .filter((i) => i.periodo === p)
      .reduce((a, i) => a + i.importe, 0);
    const facP = facturasEmitidas.find((f) => f.periodo === p);
    const superContP = comprasConfirmadas
      .filter((c) => c.periodo === p && c.modalidadPago === "contado")
      .reduce((a, c) => a + c.total, 0);
    const cuotasP = cuotasActivas
      .filter((c) => c.periodoResumen === p)
      .reduce((a, c) => a + c.importeCuota, 0);
    const variosContP = variosActivos
      .filter((v) => v.periodo === p && v.modalidadPago === "contado")
      .reduce((a, v) => a + v.importe, 0);
    const gastosTotales = facP
      ? facP.totalGastosFijos +
        facP.totalTarjetasYVarios +
        facP.totalCumpleanos +
        superContP
      : cuotasP + variosContP + superContP;
    const ahorroNeto = ahorrosAll
      .filter((a) => a.periodo === p)
      .reduce((s, a) => s + a.importe, 0);

    return {
      periodo: p,
      label: formatPeriodoCorto(p),
      ingresos: ingP,
      gastosTotales,
      ahorroNeto: Math.max(0, ahorroNeto)
    };
  });

  const distribucionMes = [
    { label: "Gastos Fijos", valor: totalFijosMes, color: "#2d6a57" },
    { label: "Tarjetas / Cuotas", valor: totalTarjetasMes, color: "#2563eb" },
    { label: "Mercadería Contado", valor: gastadoContado, color: "#c2653c" },
    { label: "Gastos Varios Contado", valor: totalVariosContadoMes, color: "#7c3aed" },
    { label: "Ahorro del Mes", valor: ahorroMes, color: "#1f7a4c" }
  ];

  return {
    vista: "financiera" as const,
    periodo: per,
    nombreHogar: cfg?.nombreHogar ?? "Mi Hogar",
    diaAdministracion: cfg?.diaAdministracion ?? 5,
    kpis: {
      ingresosMes,
      cantidadIngresosMes: ingresosMesRows.length,
      compromisosFactura,
      facturaActiva: facturaActiva
        ? {
            id: facturaActiva.id,
            numeroFormateado: facturaActiva.numeroFormateado,
            sobranteNeto: facturaActiva.sobranteNeto,
            cierreMercaderiaEstado: facturaActiva.cierreMercaderiaEstado
          }
        : null,
      ahorroAcumulado,
      mercaderia: {
        presupuesto: presupuestoMercaderia,
        gastadoContado,
        disponible: disponibleMercaderia,
        porcentaje: porcentajeMercaderia,
        estadoCierre: facturaActiva?.cierreMercaderiaEstado ?? "abierto"
      }
    },
    objetivosAhorro: objetivosAhorroList,
    alertasVisuales,
    evolucionSeisMeses,
    distribucionMes
  };
}
