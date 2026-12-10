import Link from "next/link";
import {
  Wallet,
  ReceiptText,
  PiggyBank,
  ShoppingCart,
  Bell,
  ChevronLeft,
  ChevronRight,
  Package,
  CalendarDays,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Info
} from "lucide-react";
import {
  addMonthsToPeriodo,
  formatARS,
  formatPeriodoLabel,
  getPeriodoActualAR
} from "@/lib/format";
import { requireCurrentUser } from "@/lib/session";
import { obtenerTablero } from "@/services/tablero.service";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import {
  Grid,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";
import { DashboardChartsLazy } from "@/components/dashboard-charts-lazy";

export const metadata = {
  title: "Inicio"
};

export default async function DashboardPage({
  searchParams
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const user = await requireCurrentUser();
  const sp = await searchParams;
  const periodoParam =
    sp.periodo && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.periodo)
      ? sp.periodo
      : getPeriodoActualAR();

  const tablero = await obtenerTablero(user, periodoParam);
  const periodoAnterior = addMonthsToPeriodo(tablero.periodo, -1);
  const periodoSiguiente = addMonthsToPeriodo(tablero.periodo, 1);
  const periodoLabel = formatPeriodoLabel(tablero.periodo, false);

  // Vista Doméstica Resumida para rol `integrante` (sin salarios, facturas ni tarjetas)
  if (tablero.vista === "domestica") {
    return (
      <Stack gap="lg">
        <PageHeader
          title={`¡Hola, ${user.nombre.split(" ")[0]}!`}
          description={`Resumen doméstico de ${tablero.nombreHogar} para ${periodoLabel}.`}
          badge={<StatusBadge tone="neutral">Vista Integrante</StatusBadge>}
          actions={
            <>
              <Button asChild variant="default">
                <Link href="/stock">
                  <Package className="h-4 w-4" /> Abrir Alacena
                </Link>
              </Button>
              <Button asChild variant="warm">
                <Link href="/supermercado">
                  <ShoppingCart className="h-4 w-4" /> Lista Súper
                </Link>
              </Button>
            </>
          }
        />

        <Grid cols={3}>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Productos para reponer</CardDescription>
              <CardTitle className="text-3xl tabular-money text-warm">
                {tablero.resumenDomestico.cantidadFaltantes}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              De {tablero.resumenDomestico.totalProductosActivos} productos activos en la alacena.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Fechas especiales del mes</CardDescription>
              <CardTitle className="text-3xl tabular-money text-primary">
                {tablero.resumenDomestico.proximosEventos.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Cumpleaños y recordatorios familiares de {periodoLabel}.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Avisos activos</CardDescription>
              <CardTitle className="text-3xl tabular-money">
                {tablero.alertasVisuales.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Alertas domésticas del hogar actualizadas en tiempo real.
            </CardContent>
          </Card>
        </Grid>

        <Grid cols={2}>
          <Card>
            <CardHeader>
              <CardTitle>Faltantes en la alacena</CardTitle>
              <CardDescription>
                Productos con existencia igual o menor al stock mínimo
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {tablero.resumenDomestico.faltantes.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">
                  ¡Alacena al día! No hay faltantes críticos en este momento.
                </p>
              ) : (
                tablero.resumenDomestico.faltantes.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm"
                  >
                    <div>
                      <span className="font-semibold">{p.nombre}</span>
                      <span className="ml-2 text-xs text-muted-foreground font-mono">
                        {p.codigo}
                      </span>
                    </div>
                    <StatusBadge tone="red" className="tabular-money">
                      {p.existencia} / mín {p.stockMinimo}
                    </StatusBadge>
                  </div>
                ))
              )}
              <div className="pt-2">
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href="/stock">
                    Ver toda la alacena y registrar consumos <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Cumpleaños y eventos de {periodoLabel}</CardTitle>
              <CardDescription>Agenda familiar compartida</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {tablero.resumenDomestico.proximosEventos.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">
                  No hay fechas especiales cargadas en este mes.
                </p>
              ) : (
                tablero.resumenDomestico.proximosEventos.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-sm"
                  >
                    <span className="font-semibold">{ev.titulo}</span>
                    <StatusBadge tone="amber" className="tabular-money">
                      {String(ev.dia).padStart(2, "0")}/{String(ev.mes).padStart(2, "0")}
                    </StatusBadge>
                  </div>
                ))
              )}
              <div className="pt-2">
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href="/calendario">
                    <CalendarDays className="h-3.5 w-3.5" /> Abrir Calendario Familiar
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </Grid>
      </Stack>
    );
  }

  // Vista Financiera Completa para `admin` y `cogestor`
  const { kpis } = tablero;
  const pctMerc = kpis.mercaderia.porcentaje;
  const mercBarColor =
    pctMerc > 100
      ? "bg-destructive"
      : pctMerc >= 80
        ? "bg-amber-500"
        : "bg-primary";
  const mercTone =
    pctMerc > 100 ? "red" : pctMerc >= 80 ? "amber" : "green";

  return (
    <Stack gap="lg">
      <PageHeader
        title={`Resumen de ${periodoLabel}`}
        description={`Control financiero y alimentario de ${tablero.nombreHogar}. Día mensual de cuentas: ${tablero.diaAdministracion}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-xl border border-border bg-card p-1">
              <Button asChild variant="ghost" size="icon" className="h-7 w-7">
                <Link href={`/?periodo=${periodoAnterior}`} aria-label="Mes anterior">
                  <ChevronLeft className="h-4 w-4" />
                </Link>
              </Button>
              <span className="px-2.5 text-xs font-bold tabular-money">
                {tablero.periodo}
              </span>
              <Button asChild variant="ghost" size="icon" className="h-7 w-7">
                <Link href={`/?periodo=${periodoSiguiente}`} aria-label="Mes siguiente">
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <Button asChild variant="warm" size="sm">
              <Link href="/supermercado">
                <ShoppingCart className="h-4 w-4" /> Ir al Súper
              </Link>
            </Button>
            {user.rol === "admin" && !kpis.facturaActiva ? (
              <Button asChild size="sm">
                <Link href={`/facturas/nueva?periodo=${tablero.periodo}`}>
                  <ReceiptText className="h-4 w-4" /> Emitir Factura
                </Link>
              </Button>
            ) : null}
          </div>
        }
      />

      {/* BENTO GRID 4 KPIs PRINCIPALES (§8 / RF-T1) */}
      <Grid cols={4}>
        <Card className="border-t-2 border-t-primary">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="eyebrow-mono text-muted-foreground">
                01 · Ingresos
              </span>
              <Wallet className="h-4 w-4 text-primary" />
            </div>
            <CardTitle className="text-2xl tabular-money pt-1">
              {formatARS(kpis.ingresosMes)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground flex items-center justify-between">
            <span>{kpis.cantidadIngresosMes} ingreso(s) activo(s)</span>
            <Link href={`/finanzas?periodo=${tablero.periodo}`} className="text-primary font-semibold hover:underline">
              Ver detalle
            </Link>
          </CardContent>
        </Card>

        <Card className="border-t-2 border-t-warm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="eyebrow-mono text-muted-foreground">
                02 · Compromisos
              </span>
              <ReceiptText className="h-4 w-4 text-warm" />
            </div>
            <CardTitle className="text-2xl tabular-money pt-1">
              {formatARS(kpis.compromisosFactura)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground flex items-center justify-between gap-2">
            {kpis.facturaActiva ? (
              <>
                <StatusBadge tone="green" className="text-[10px]">
                  Emitida {kpis.facturaActiva.numeroFormateado}
                </StatusBadge>
                <Link
                  href={`/facturas/${kpis.facturaActiva.id}`}
                  className="text-primary font-semibold hover:underline"
                >
                  Abrir PDF
                </Link>
              </>
            ) : (
              <>
                <StatusBadge tone="amber" className="text-[10px]">
                  Sin emitir aún
                </StatusBadge>
                <Link
                  href={user.rol === "admin" ? `/facturas/nueva?periodo=${tablero.periodo}` : "/facturas"}
                  className="text-primary font-semibold hover:underline"
                >
                  {user.rol === "admin" ? "Emitir ahora" : "Ver facturas"}
                </Link>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-t-2 border-t-emerald-500">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="eyebrow-mono text-muted-foreground">
                03 · Ahorros
              </span>
              <PiggyBank className="h-4 w-4 text-emerald-500" />
            </div>
            <CardTitle className="text-2xl tabular-money text-emerald-500 dark:text-emerald-400 pt-1">
              {formatARS(kpis.ahorroAcumulado)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground flex items-center justify-between">
            <span>Aportes + sobrantes mercadería</span>
            <Link href={`/finanzas?periodo=${tablero.periodo}&tab=ahorros`} className="text-primary font-semibold hover:underline">
              Movimientos
            </Link>
          </CardContent>
        </Card>

        <Card className="border-t-2 border-t-primary">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="eyebrow-mono text-muted-foreground">
                04 · Mercadería
              </span>
              <StatusBadge tone={mercTone} className="text-[10px] tabular-money">
                {pctMerc}% usado
              </StatusBadge>
            </div>
            <CardTitle className="text-2xl tabular-money pt-1">
              {formatARS(kpis.mercaderia.disponible)}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${mercBarColor}`}
                style={{ width: `${Math.min(100, Math.max(0, pctMerc))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-money">
              <span>Contado: {formatARS(kpis.mercaderia.gastadoContado)}</span>
              <span>Tope: {formatARS(kpis.mercaderia.presupuesto)}</span>
            </div>
          </CardContent>
        </Card>
      </Grid>

      {/* PANEL DE ALERTAS VISUALES IN-APP (§3.9 / RF-T2) */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-warm" />
              <CardTitle>Centro de Alertas del Hogar</CardTitle>
            </div>
            <StatusBadge tone="neutral">
              {tablero.alertasVisuales.length} aviso(s) en vivo
            </StatusBadge>
          </div>
          <CardDescription>
            Alertas 100% internas sobre stock faltante, excesos de mercadería, cierre de tarjetas y cumpleaños del mes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tablero.alertasVisuales.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 text-sm text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>Todo en orden este mes. No hay alertas pendientes.</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {tablero.alertasVisuales.map((al) => {
                const style =
                  al.severidad === "danger"
                    ? "border-red-300/80 bg-red-50/70 dark:bg-red-950/30 dark:border-red-900"
                    : al.severidad === "warning"
                      ? "border-amber-300/80 bg-amber-50/70 dark:bg-amber-950/30 dark:border-amber-900"
                      : "border-border bg-secondary/40";
                const tone =
                  al.severidad === "danger"
                    ? "red"
                    : al.severidad === "warning"
                      ? "amber"
                      : "teal";
                const Icon =
                  al.severidad === "danger"
                    ? AlertTriangle
                    : al.severidad === "warning"
                      ? Bell
                      : Info;

                return (
                  <div
                    key={al.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${style}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge tone={tone} className="text-[10px]">
                          <Icon className="h-3 w-3" /> {al.categoria}
                        </StatusBadge>
                      </div>
                      <p className="text-sm font-bold text-foreground">
                        {al.titulo}
                      </p>
                      <p className="text-xs text-muted-foreground">{al.detalle}</p>
                    </div>
                    <div>
                      <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                        <Link href={al.href}>
                          {al.accionLabel} <ArrowRight className="h-3 w-3" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* GRÁFICOS ANALÍTICOS CON CHART.JS DIFERIDO (RF-T3) */}
      <DashboardChartsLazy
        evolucion={tablero.evolucionSeisMeses}
        distribucion={tablero.distribucionMes}
        periodoLabel={periodoLabel}
      />
    </Stack>
  );
}
