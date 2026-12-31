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
  Info,
  ArrowUpRight,
  Target,
  Plus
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
import { Grid, Stack, StatusBadge } from "@/components/primitives";
import { DashboardChartsLazy } from "@/components/dashboard-charts-lazy";
import { ObjetivoProgressCard } from "@/components/objetivos-ahorro-panel";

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
  const primerNombre = user.nombre.split(" ")[0];

  // ==========================================================================
  // Vista Doméstica Resumida para rol `integrante` (sin sueldos ni tarjetas)
  // ==========================================================================
  if (tablero.vista === "domestica") {
    const faltantes = tablero.resumenDomestico.cantidadFaltantes;
    const totalActivos = tablero.resumenDomestico.totalProductosActivos;
    const pctOk =
      totalActivos > 0
        ? Math.max(0, Math.round(((totalActivos - faltantes) / totalActivos) * 100))
        : 100;

    return (
      <Stack gap="lg">
        {/* Cabecera Editorial de Bienvenida */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <span className="eyebrow-mono text-warm">
                MI HOGAR · {periodoLabel}
              </span>
              <StatusBadge tone="neutral" className="text-[10px]">
                Vista Integrante
              </StatusBadge>
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight leading-none text-foreground">
              Hola, {primerNombre}
            </h1>
            <p className="text-sm text-muted-foreground">
              Alacena en vivo, lista de compras y calendario compartido de{" "}
              {tablero.nombreHogar}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="default" className="rounded-full">
              <Link href="/stock">
                <Package className="h-4 w-4" /> Abrir Alacena
              </Link>
            </Button>
            <Button asChild variant="warm" className="rounded-full">
              <Link href="/supermercado">
                <ShoppingCart className="h-4 w-4" /> Lista Súper
              </Link>
            </Button>
          </div>
        </div>

        {/* HERO SPOTLIGHT CARD DOMÉSTICA (Inspirada en Biblioteca Personal) */}
        <section className="rounded-3xl bg-card border border-border/80 p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-7 items-center shadow-sm">
          <div className="md:col-span-5 relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-border/60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/scenes/scene-02.jpg"
              alt="Alacena familiar ordenada"
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
            />
            <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 border border-white/15 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.14em] text-white">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  faltantes > 0 ? "bg-amber-400" : "bg-emerald-400"
                }`}
              />
              <span>ALACENA · {pctOk}% ABASTECIDA</span>
            </div>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="eyebrow-mono text-muted-foreground">
                ESTADO DE LA DESPENSA FAMILIAR
              </span>
              <StatusBadge tone={faltantes > 0 ? "amber" : "green"}>
                {faltantes > 0 ? `${faltantes} por reponer` : "Alacena al día"}
              </StatusBadge>
            </div>

            <div>
              <div className="font-editorial text-4xl sm:text-5xl leading-none text-foreground">
                {faltantes === 0
                  ? "Todo completo en casa"
                  : `${faltantes} producto${faltantes === 1 ? "" : "s"} para reponer`}
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">
                De {totalActivos} productos activos en el inventario doméstico.
                Descontá consumos con un toque desde la cocina.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-warm transition-all"
                  style={{ width: `${pctOk}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button asChild className="rounded-full">
                <Link href="/supermercado">
                  Ir al Modo Súper <ArrowUpRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="rounded-full">
                <Link href="/stock">Gestionar Stock</Link>
              </Button>
            </div>
          </div>
        </section>

        <Grid cols={3}>
          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <span className="eyebrow-mono text-muted-foreground">
                01 · Para reponer
              </span>
              <CardTitle className="font-editorial text-4xl font-normal tabular-money text-warm pt-1">
                {faltantes}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              De {totalActivos} productos activos en la alacena.
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <span className="eyebrow-mono text-muted-foreground">
                02 · Fechas del mes
              </span>
              <CardTitle className="font-editorial text-4xl font-normal tabular-money text-primary pt-1">
                {tablero.resumenDomestico.proximosEventos.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Cumpleaños y recordatorios familiares de {periodoLabel}.
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <span className="eyebrow-mono text-muted-foreground">
                03 · Avisos activos
              </span>
              <CardTitle className="font-editorial text-4xl font-normal tabular-money pt-1">
                {tablero.alertasVisuales.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Alertas domésticas actualizadas en tiempo real.
            </CardContent>
          </Card>
        </Grid>

        <Grid cols={2}>
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="font-editorial text-2xl font-normal">
                Faltantes en la alacena
              </CardTitle>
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
                <Button asChild variant="outline" size="sm" className="w-full rounded-full">
                  <Link href="/stock">
                    Ver toda la alacena y registrar consumos{" "}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="font-editorial text-2xl font-normal">
                Cumpleaños y eventos de {periodoLabel}
              </CardTitle>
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
                      {String(ev.dia).padStart(2, "0")}/
                      {String(ev.mes).padStart(2, "0")}
                    </StatusBadge>
                  </div>
                ))
              )}
              <div className="pt-2">
                <Button asChild variant="outline" size="sm" className="w-full rounded-full">
                  <Link href="/calendario">
                    <CalendarDays className="h-3.5 w-3.5" /> Abrir Calendario
                    Familiar
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </Grid>
      </Stack>
    );
  }

  // ==========================================================================
  // Vista Financiera Completa para `admin` y `cogestor`
  // ==========================================================================
  const { kpis } = tablero;
  const pctMerc = kpis.mercaderia.porcentaje;
  const mercBarClass =
    pctMerc > 100
      ? "bg-destructive"
      : pctMerc >= 80
        ? "bg-amber-500"
        : "bg-gradient-to-r from-primary to-warm";
  const mercTone =
    pctMerc > 100 ? "red" : pctMerc >= 80 ? "amber" : "green";
  const mercDotClass =
    pctMerc > 100
      ? "bg-red-400"
      : pctMerc >= 80
        ? "bg-amber-400"
        : "bg-emerald-400";

  return (
    <Stack gap="lg">
      {/* CABECERA EDITORIAL DE BIENVENIDA + SELECTOR DE PERÍODO */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            <span className="eyebrow-mono text-warm">
              MI HOGAR · {periodoLabel} · DÍA DE CUENTAS {tablero.diaAdministracion}
            </span>
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight leading-none text-foreground">
            Hola, {primerNombre}
          </h1>
          <p className="text-sm text-muted-foreground">
            Tablero financiero y alimentario de {tablero.nombreHogar}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-border bg-card p-1">
            <Button asChild variant="ghost" size="icon" className="h-7 w-7 rounded-full">
              <Link href={`/?periodo=${periodoAnterior}`} aria-label="Mes anterior">
                <ChevronLeft className="h-4 w-4" />
              </Link>
            </Button>
            <span className="px-3 text-xs font-bold tabular-money">
              {tablero.periodo}
            </span>
            <Button asChild variant="ghost" size="icon" className="h-7 w-7 rounded-full">
              <Link href={`/?periodo=${periodoSiguiente}`} aria-label="Mes siguiente">
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          {user.rol === "admin" && !kpis.facturaActiva ? (
            <Button asChild size="sm" className="rounded-full px-4">
              <Link href={`/facturas/nueva?periodo=${tablero.periodo}`}>
                <ReceiptText className="h-4 w-4" /> Emitir Factura
              </Link>
            </Button>
          ) : kpis.facturaActiva ? (
            <Button asChild size="sm" variant="outline" className="rounded-full px-4">
              <Link href={`/facturas/${kpis.facturaActiva.id}`}>
                <ReceiptText className="h-4 w-4 text-primary" /> Factura{" "}
                {kpis.facturaActiva.numeroFormateado}
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {/* HERO SPOTLIGHT CARD — VARIABLE DE MERCADERÍA (Estilo Biblioteca Personal) */}
      <section className="rounded-3xl bg-card border border-border/80 p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-7 items-center shadow-sm">
        <div className="md:col-span-5 relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-border/60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/scenes/scene-03.jpg"
            alt="Canasta de mercadería familiar"
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
          />
          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 border border-white/15 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.14em] text-white">
            <span className={`h-1.5 w-1.5 rounded-full ${mercDotClass}`} />
            <span>MERCADERÍA · {pctMerc}% USADO</span>
          </div>
        </div>

        <div className="md:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="eyebrow-mono text-muted-foreground">
              VARIABLE DE MERCADERÍA · {tablero.periodo}
            </span>
            <StatusBadge tone={mercTone} className="text-[10px] tabular-money">
              {pctMerc > 100
                ? "Tope superado"
                : pctMerc >= 80
                  ? "Cerca del límite"
                  : "En calma"}
            </StatusBadge>
          </div>

          <div>
            <div className="font-editorial text-4xl sm:text-5xl leading-none text-foreground tabular-money">
              {formatARS(kpis.mercaderia.disponible)}
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">
              Disponible para compras del supermercado este mes. El sobrante al
              cierre pasa al Fondo de Ahorros.
            </p>
          </div>

          <div className="space-y-2">
            <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${mercBarClass}`}
                style={{ width: `${Math.min(100, Math.max(0, pctMerc))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground tabular-money">
              <span>Contado: {formatARS(kpis.mercaderia.gastadoContado)}</span>
              <span>Tope: {formatARS(kpis.mercaderia.presupuesto)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button asChild className="rounded-full px-5">
              <Link href="/supermercado">
                <ShoppingCart className="h-4 w-4" /> Ir al Modo Súper
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full px-4">
              <Link href={`/finanzas?periodo=${tablero.periodo}`}>
                Finanzas del Mes
              </Link>
            </Button>
            <Button asChild variant="ghost" className="rounded-full px-4">
              <Link href="/stock">Ver Alacena</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 3 TARJETAS EDITORIALES RESPIRABLES (Ingresos, Compromisos, Ahorros) */}
      <Grid cols={3} className="stagger-children">
        <Card className="rounded-2xl border-border/80">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="eyebrow-mono text-muted-foreground">
                01 · Ingresos del mes
              </span>
              <Wallet className="h-4 w-4 text-primary" />
            </div>
            <CardTitle className="font-editorial text-3xl sm:text-4xl font-normal tabular-money pt-1">
              {formatARS(kpis.ingresosMes)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground flex items-center justify-between pt-1">
            <span>{kpis.cantidadIngresosMes} ingreso(s) activo(s)</span>
            <Link
              href={`/finanzas?periodo=${tablero.periodo}`}
              className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
            >
              Detalle <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/80">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="eyebrow-mono text-muted-foreground">
                02 · Compromisos
              </span>
              <ReceiptText className="h-4 w-4 text-warm" />
            </div>
            <CardTitle className="font-editorial text-3xl sm:text-4xl font-normal tabular-money pt-1">
              {formatARS(kpis.compromisosFactura)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground flex items-center justify-between gap-2 pt-1">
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
                  href={
                    user.rol === "admin"
                      ? `/facturas/nueva?periodo=${tablero.periodo}`
                      : "/facturas"
                  }
                  className="text-primary font-semibold hover:underline"
                >
                  {user.rol === "admin" ? "Emitir ahora" : "Ver facturas"}
                </Link>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/80">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="eyebrow-mono text-muted-foreground">
                03 · Fondo de ahorros
              </span>
              <PiggyBank className="h-4 w-4 text-emerald-500" />
            </div>
            <CardTitle className="font-editorial text-3xl sm:text-4xl font-normal tabular-money text-emerald-600 dark:text-emerald-400 pt-1">
              {formatARS(kpis.ahorroAcumulado)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground flex items-center justify-between pt-1">
            <span>Aportes + sobrantes mercadería</span>
            <Link
              href={`/finanzas?periodo=${tablero.periodo}&tab=ahorros`}
              className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
            >
              Movimientos <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>
      </Grid>

      {/* OBJETIVOS DE AHORRO EN VIVO CON BARRAS DE PORCENTAJE ANIMADAS */}
      <section className="space-y-3.5 animate-fade-up">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-warm" />
              <span className="eyebrow-mono text-warm">METAS DE AHORRO</span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-normal text-foreground mt-0.5">
              Tus Objetivos de Ahorro
            </h2>
          </div>
          <Button asChild size="sm" variant="outline" className="rounded-full">
            <Link href={`/finanzas?periodo=${tablero.periodo}&tab=ahorros`}>
              <Plus className="h-3.5 w-3.5" />
              {tablero.objetivosAhorro.length > 0 ? "Gestionar objetivos" : "Crear objetivo"}
            </Link>
          </Button>
        </div>

        {tablero.objetivosAhorro.length === 0 ? (
          <Card className="rounded-3xl border-dashed border-border/80">
            <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">
                  Aún no definiste un objetivo de ahorro (ej: Vacaciones)
                </p>
                <p className="text-xs text-muted-foreground">
                  Creá tus metas personales o familiares y elegí a cuál destinar tu ahorro cada mes para ver avanzar la barra porcentual.
                </p>
              </div>
              <Button asChild size="sm" variant="warm" className="rounded-full shrink-0">
                <Link href={`/finanzas?periodo=${tablero.periodo}&tab=ahorros`}>
                  <Plus className="h-3.5 w-3.5" /> Crear primer objetivo
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
            {tablero.objetivosAhorro.slice(0, 4).map((obj) => (
              <ObjetivoProgressCard key={obj.id} objetivo={obj} compact />
            ))}
          </div>
        )}
      </section>

      {/* PANEL DE ALERTAS VISUALES IN-APP (§3.9 / RF-T2) */}
      <Card className="rounded-3xl border-border/80">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-warm" />
              <CardTitle className="font-editorial text-2xl font-normal">
                Centro de Alertas del Hogar
              </CardTitle>
            </div>
            <StatusBadge tone="neutral">
              {tablero.alertasVisuales.length} aviso(s) en vivo
            </StatusBadge>
          </div>
          <CardDescription>
            Alertas 100% internas sobre stock faltante, excesos de mercadería,
            cierre de tarjetas y cumpleaños del mes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tablero.alertasVisuales.length === 0 ? (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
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
                    className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 ${style}`}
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
                      <p className="text-xs text-muted-foreground">
                        {al.detalle}
                      </p>
                    </div>
                    <div>
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="h-7 rounded-full text-xs"
                      >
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
