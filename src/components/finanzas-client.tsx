"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Wallet,
  Receipt,
  CreditCard,
  PiggyBank,
  Trash2,
  Power,
  AlertCircle,
  CheckCircle2,
  Info,
  Percent,
  Calculator,
  Target
} from "lucide-react";
import {
  actualizarFinanzaAction,
  crearFinanzaAction,
  registrarGastoTarjetaAction
} from "@/actions/sigfaf.actions";
import {
  addMonthsToPeriodo,
  formatARS,
  formatDateAR,
  formatPeriodoLabel,
  getTodayISOAR
} from "@/lib/format";
import { MODULE_BANNERS } from "@/lib/mercaderia-media";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import {
  ConfirmDialog,
  EmptyState,
  FormErrorBanner,
  Grid,
  MoneyInput,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";
import { ObjetivosAhorroPanel } from "@/components/objetivos-ahorro-panel";
import type { ObjetivoAhorroDTO } from "@/services/objetivos.service";

type TabKey = "ingresos" | "fijos" | "varios" | "ahorros";

interface PanelFinanzasData {
  periodo: string;
  totales: {
    totalIngresos: number;
    totalGastosFijosActivos: number;
    totalVariosContado: number;
    totalVariosCredito: number;
    saldoAhorrosAcumulado: number;
  };
  ingresos: Array<{
    id: number;
    periodo: string;
    fecha: string;
    descripcion: string;
    fuente: string;
    importe: number;
    activo: boolean;
  }>;
  gastosFijos: Array<{
    id: number;
    nombre: string;
    categoria: string;
    importeBase: number;
    diaVencimiento: number;
    activo: boolean;
  }>;
  gastosVarios: Array<{
    id: number;
    periodo: string;
    fecha: string;
    descripcion: string;
    importe: number;
    modalidadPago: "contado" | "credito";
    medioContado: string | null;
    tarjetaId: number | null;
    tarjetaNombre: string | null;
    cantidadCuotas: number;
    compraSuperId: number | null;
    activo: boolean;
  }>;
  ahorrosMovimientos: Array<{
    id: number;
    periodo: string;
    fecha: string;
    tipo: "aporte_factura" | "aporte_manual" | "sobrante_mercaderia" | "retiro";
    importe: number;
    descripcion: string;
    facturaId: number | null;
    objetivoId: number | null;
    objetivoNombre: string | null;
  }>;
  objetivosAhorro: ObjetivoAhorroDTO[];
  tarjetasActivas: Array<{
    id: number;
    nombre: string;
    marca: string;
    ultimos4: string | null;
    diaCierre: number;
    diaVencimiento: number;
  }>;
}

function getAhorroTipoLabel(tipo: string): { label: string; tone: "green" | "teal" | "warm" | "red" } {
  if (tipo === "aporte_factura") return { label: "Factura mensual", tone: "teal" };
  if (tipo === "sobrante_mercaderia") return { label: "Sobrante Mercadería", tone: "green" };
  if (tipo === "aporte_manual") return { label: "Aporte manual", tone: "warm" };
  return { label: "Retiro", tone: "red" };
}

export function FinanzasClient({
  data,
  initialTab
}: {
  data: PanelFinanzasData;
  initialTab: TabKey;
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState<TabKey>(initialTab);
  const [modal, setModal] = React.useState<TabKey | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = React.useState<{
    entidad: "ingreso" | "gasto_vario";
    id: number;
    label: string;
  } | null>(null);

  const hoyISO = getTodayISOAR();
  const defaultFechaEnPeriodo =
    hoyISO.slice(0, 7) === data.periodo ? hoyISO : `${data.periodo}-10`;

  // Form Ingreso
  const [ingDesc, setIngDesc] = React.useState("");
  const [ingFuente, setIngFuente] = React.useState("Sueldo");
  const [ingFecha, setIngFecha] = React.useState(defaultFechaEnPeriodo);
  const [ingImporte, setIngImporte] = React.useState(0);

  // Form Gasto Fijo
  const [fijoNombre, setFijoNombre] = React.useState("");
  const [fijoCat, setFijoCat] = React.useState("Servicios");
  const [fijoImporte, setFijoImporte] = React.useState(0);
  const [fijoDia, setFijoDia] = React.useState(10);

  // Form Gasto Vario (Contado o Tarjeta de Crédito con/sin interés)
  const [varioDesc, setVarioDesc] = React.useState("");
  const [varioFecha, setVarioFecha] = React.useState(defaultFechaEnPeriodo);
  const [varioImporte, setVarioImporte] = React.useState(0);
  const [varioModalidad, setVarioModalidad] = React.useState<"contado" | "credito">("contado");
  const [varioMedio, setVarioMedio] = React.useState<"debito" | "efectivo" | "transferencia" | "billetera_virtual">("debito");
  const [varioTarjetaId, setVarioTarjetaId] = React.useState<number>(data.tarjetasActivas[0]?.id ?? 0);
  const [varioCuotas, setVarioCuotas] = React.useState(1);
  const [varioConInteres, setVarioConInteres] = React.useState(false);
  const [varioModoInteres, setVarioModoInteres] = React.useState<"porcentaje" | "cuota">("porcentaje");
  const [varioPctInteres, setVarioPctInteres] = React.useState("25");
  const [varioValorCuotaManual, setVarioValorCuotaManual] = React.useState(0);

  // Form Ahorro (con selección dinámica de Objetivo destino)
  const [ahorroTipo, setAhorroTipo] = React.useState<"aporte_manual" | "retiro">("aporte_manual");
  const [ahorroDesc, setAhorroDesc] = React.useState("");
  const [ahorroFecha, setAhorroFecha] = React.useState(defaultFechaEnPeriodo);
  const [ahorroImporte, setAhorroImporte] = React.useState(0);
  const [ahorroObjetivoId, setAhorroObjetivoId] = React.useState<string>("");

  const tarjetaSeleccionada = data.tarjetasActivas.find((t) => t.id === varioTarjetaId);
  const diaCompraPreview = Number(varioFecha.split("-")[2] || "1");
  const periodoCompraPreview = varioFecha.slice(0, 7);
  const diaCierrePreview = tarjetaSeleccionada?.diaCierre ?? 28;
  const pasaAlProximoMes = diaCompraPreview > diaCierrePreview;
  const primerPeriodoCuota = pasaAlProximoMes
    ? addMonthsToPeriodo(periodoCompraPreview, 1)
    : periodoCompraPreview;

  const varioPctNum = Math.max(0, Number(varioPctInteres.replace(",", ".")) || 0);
  const varioTotalFinanciado = !varioConInteres
    ? varioImporte
    : varioModoInteres === "porcentaje"
      ? Math.round(varioImporte * (1 + varioPctNum / 100))
      : varioValorCuotaManual * varioCuotas;
  const varioRecargo = Math.max(0, varioTotalFinanciado - varioImporte);
  const varioCuotaEst =
    varioCuotas > 0 ? Math.round(varioTotalFinanciado / varioCuotas) : varioTotalFinanciado;
  const varioPctEfectivo =
    varioImporte > 0 && varioRecargo > 0
      ? Math.round((varioRecargo / varioImporte) * 1000) / 10
      : 0;

  async function handleSubmitIngreso(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setModalError(null);
    const res = await crearFinanzaAction({
      entidad: "ingreso",
      periodo: ingFecha.slice(0, 7),
      fecha: `${ingFecha}T12:00:00-03:00`,
      descripcion: ingDesc,
      fuente: ingFuente,
      importe: ingImporte
    });
    setBusy(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }
    setIngDesc("");
    setIngImporte(0);
    setModal(null);
    setFeedback({ type: "ok", text: "Ingreso registrado correctamente en el Libro Diario." });
    router.refresh();
  }

  async function handleSubmitFijo(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setModalError(null);
    const res = await crearFinanzaAction({
      entidad: "gasto_fijo",
      nombre: fijoNombre,
      categoria: fijoCat,
      importeBase: fijoImporte,
      diaVencimiento: Number(fijoDia)
    });
    setBusy(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }
    setFijoNombre("");
    setFijoImporte(0);
    setModal(null);
    setFeedback({ type: "ok", text: "Gasto fijo agregado a la plantilla mensual." });
    router.refresh();
  }

  async function handleSubmitVario(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setModalError(null);

    if (
      varioModalidad === "credito" &&
      varioConInteres &&
      varioModoInteres === "cuota" &&
      varioTotalFinanciado < varioImporte
    ) {
      setModalError("El total de cuotas no puede ser menor al precio contado.");
      return;
    }

    setBusy(true);
    const res =
      varioModalidad === "contado"
        ? await crearFinanzaAction({
            entidad: "gasto_vario",
            fecha: `${varioFecha}T12:00:00-03:00`,
            descripcion: varioDesc,
            importe: varioImporte,
            modalidadPago: "contado",
            medioContado: varioMedio,
            cantidadCuotas: 1
          })
        : await registrarGastoTarjetaAction({
            tarjetaId: varioTarjetaId,
            fecha: `${varioFecha}T12:00:00-03:00`,
            descripcion: varioDesc,
            precioContado: varioImporte,
            cantidadCuotas: Number(varioCuotas),
            conInteres: varioConInteres,
            porcentajeInteres: varioConInteres ? varioPctEfectivo : 0,
            ...(varioConInteres ? { importeTotalFinanciado: varioTotalFinanciado } : {})
          });

    setBusy(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }
    setVarioDesc("");
    setVarioImporte(0);
    setVarioCuotas(1);
    setVarioConInteres(false);
    setVarioValorCuotaManual(0);
    setModal(null);
    setFeedback({
      type: "ok",
      text:
        varioModalidad === "credito"
          ? `Gasto en ${varioCuotas} cuota(s) ${varioConInteres ? `con interés (+${varioPctEfectivo}%)` : "sin interés"} imputado desde el resumen ${primerPeriodoCuota}.`
          : "Gasto vario al contado registrado correctamente."
    });
    router.refresh();
  }

  async function handleSubmitAhorro(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setModalError(null);
    const res = await crearFinanzaAction({
      entidad: "ahorro",
      periodo: ahorroFecha.slice(0, 7),
      fecha: `${ahorroFecha}T12:00:00-03:00`,
      tipo: ahorroTipo,
      importe: ahorroImporte,
      descripcion: ahorroDesc,
      objetivoId: ahorroObjetivoId ? Number(ahorroObjetivoId) : null
    });
    setBusy(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }
    setAhorroDesc("");
    setAhorroImporte(0);
    setAhorroObjetivoId("");
    setModal(null);
    setFeedback({
      type: "ok",
      text: ahorroObjetivoId
        ? "Ahorro registrado y acreditado en tu objetivo seleccionado."
        : "Movimiento de Fondo de Ahorros registrado."
    });
    router.refresh();
  }

  async function toggleGastoFijo(id: number, activoActual: boolean) {
    setBusy(true);
    const res = await actualizarFinanzaAction(id, {
      entidad: "gasto_fijo",
      activo: !activoActual
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    router.refresh();
  }

  async function confirmBajaLogica() {
    if (!confirmTarget) return;
    setBusy(true);
    const res = await actualizarFinanzaAction(confirmTarget.id, {
      entidad: confirmTarget.entidad,
      activo: false
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setConfirmTarget(null);
    setFeedback({ type: "ok", text: "Registro dado de baja lógicamente con asiento en el Libro Diario." });
    router.refresh();
  }

  const periodoAnterior = addMonthsToPeriodo(data.periodo, -1);
  const periodoSiguiente = addMonthsToPeriodo(data.periodo, 1);

  return (
    <Stack gap="lg">
      <PageHeader
        image={MODULE_BANNERS.finanzas.src}
        imageAlt={MODULE_BANNERS.finanzas.alt}
        eyebrow={`FINANZAS DEL HOGAR · PERÍODO ${data.periodo}`}
        title="Finanzas del Hogar"
        description={`Ingresos, gastos fijos recurrentes, gastos varios y fondo de ahorros de ${formatPeriodoLabel(data.periodo, false)}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-full border border-white/20 bg-black/45 p-1 text-[#F1F5F2]">
              <Button asChild variant="ghost" size="icon" className="h-7 w-7 text-[#F1F5F2] hover:bg-white/15">
                <Link href={`/finanzas?periodo=${periodoAnterior}&tab=${tab}`}>
                  <ChevronLeft className="h-4 w-4" />
                </Link>
              </Button>
              <span className="px-2.5 text-xs font-bold tabular-money">{data.periodo}</span>
              <Button asChild variant="ghost" size="icon" className="h-7 w-7 text-[#F1F5F2] hover:bg-white/15">
                <Link href={`/finanzas?periodo=${periodoSiguiente}&tab=${tab}`}>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <Button onClick={() => setModal(tab)}>
              <Plus className="h-4 w-4" />
              {tab === "ingresos"
                ? "Nuevo Ingreso"
                : tab === "fijos"
                  ? "Nuevo Gasto Fijo"
                  : tab === "varios"
                    ? "Nuevo Gasto Vario"
                    : "Mover Ahorro"}
            </Button>
          </div>
        }
      />

      {feedback ? (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* RESUMEN 4 MÉTRICAS EDITORIALES */}
      <Grid cols={4}>
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <span className="eyebrow-mono text-muted-foreground">01 · Ingresos</span>
            <CardTitle className="font-editorial text-3xl font-normal tabular-money text-primary pt-1">
              {formatARS(data.totales.totalIngresos)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <span className="eyebrow-mono text-muted-foreground">02 · Gastos Fijos</span>
            <CardTitle className="font-editorial text-3xl font-normal tabular-money pt-1">
              {formatARS(data.totales.totalGastosFijosActivos)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <span className="eyebrow-mono text-muted-foreground">03 · Varios Mes</span>
            <CardTitle className="font-editorial text-3xl font-normal tabular-money text-warm pt-1">
              {formatARS(data.totales.totalVariosContado + data.totales.totalVariosCredito)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <span className="eyebrow-mono text-muted-foreground">04 · Fondo Ahorros</span>
            <CardTitle className="font-editorial text-3xl font-normal tabular-money text-emerald-600 dark:text-emerald-400 pt-1">
              {formatARS(data.totales.saldoAhorrosAcumulado)}
            </CardTitle>
          </CardHeader>
        </Card>
      </Grid>

      {/* PESTAÑAS */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {(
          [
            { key: "ingresos", label: "Ingresos", icon: Wallet, count: data.ingresos.length },
            { key: "fijos", label: "Gastos Fijos", icon: Receipt, count: data.gastosFijos.length },
            { key: "varios", label: "Gastos Varios", icon: CreditCard, count: data.gastosVarios.length },
            { key: "ahorros", label: "Fondo de Ahorros", icon: PiggyBank, count: data.ahorrosMovimientos.length }
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card border border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-money ${
                  active ? "bg-white/20 text-white" : "bg-secondary text-foreground"
                }`}
              >
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: INGRESOS */}
      {tab === "ingresos" ? (
        data.ingresos.length === 0 ? (
          <EmptyState
            icon={<Wallet className="h-5 w-5" />}
            title="Sin ingresos cargados en este mes"
            description="Cargá sueldos, honorarios o ingresos extra para que se precarguen automáticamente en la Factura Mensual."
            action={
              <Button onClick={() => setModal("ingresos")}>
                <Plus className="h-4 w-4" /> Cargar primer ingreso
              </Button>
            }
          />
        ) : (
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-secondary/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left font-bold">Fecha</th>
                    <th className="px-4 py-3 text-left font-bold">Descripción</th>
                    <th className="px-4 py-3 text-left font-bold">Fuente</th>
                    <th className="px-4 py-3 text-right font-bold">Importe</th>
                    <th className="px-4 py-3 text-right font-bold">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.ingresos.map((i) => (
                    <tr key={i.id} className="hover:bg-secondary/30">
                      <td className="px-4 py-3 tabular-money text-xs text-muted-foreground">
                        {formatDateAR(i.fecha)}
                      </td>
                      <td className="px-4 py-3 font-semibold">{i.descripcion}</td>
                      <td className="px-4 py-3">
                        <StatusBadge tone="teal">{i.fuente}</StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-money text-primary">
                        {formatARS(i.importe, true)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() =>
                            setConfirmTarget({
                              entidad: "ingreso",
                              id: i.id,
                              label: `${i.descripcion} (${formatARS(i.importe)})`
                            })
                          }
                          title="Dar de baja lógica"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )
      ) : null}

      {/* TAB 2: GASTOS FIJOS */}
      {tab === "fijos" ? (
        data.gastosFijos.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-5 w-5" />}
            title="Sin gastos fijos en la plantilla"
            description="Cargá alquiler, servicios, escuela o internet para que se sugieran al emitir cada factura mensual."
            action={
              <Button onClick={() => setModal("fijos")}>
                <Plus className="h-4 w-4" /> Agregar gasto fijo
              </Button>
            }
          />
        ) : (
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-secondary/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left font-bold">Servicio / Concepto</th>
                    <th className="px-4 py-3 text-left font-bold">Categoría</th>
                    <th className="px-4 py-3 text-center font-bold">Día Vto.</th>
                    <th className="px-4 py-3 text-left font-bold">Estado</th>
                    <th className="px-4 py-3 text-right font-bold">Importe base</th>
                    <th className="px-4 py-3 text-right font-bold">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.gastosFijos.map((g) => (
                    <tr key={g.id} className={!g.activo ? "opacity-60" : "hover:bg-secondary/30"}>
                      <td className="px-4 py-3 font-semibold">{g.nombre}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{g.categoria}</td>
                      <td className="px-4 py-3 text-center tabular-money font-semibold">
                        Día {g.diaVencimiento}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={g.activo ? "green" : "neutral"}>
                          {g.activo ? "Activo" : "Pausado"}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-money">
                        {formatARS(g.importeBase)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          onClick={() => void toggleGastoFijo(g.id, g.activo)}
                        >
                          <Power className="h-3.5 w-3.5" />
                          {g.activo ? "Pausar" : "Activar"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )
      ) : null}

      {/* TAB 3: GASTOS VARIOS (CONTADO Y TARJETA DE CRÉDITO) */}
      {tab === "varios" ? (
        <div className="space-y-3">
          {data.gastosVarios.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-5 w-5" />}
              title="Sin gastos varios en este período"
              description="Registrá compras al contado (débito, efectivo, transferencia, billetera virtual) o con tarjeta de crédito en cuotas con o sin interés."
              action={
                <Button onClick={() => setModal("varios")}>
                  <Plus className="h-4 w-4" /> Registrar gasto vario
                </Button>
              }
            />
          ) : (
            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-border bg-secondary/50 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 text-left font-bold">Fecha</th>
                      <th className="px-4 py-3 text-left font-bold">Descripción</th>
                      <th className="px-4 py-3 text-left font-bold">Modalidad</th>
                      <th className="px-4 py-3 text-right font-bold">Importe</th>
                      <th className="px-4 py-3 text-right font-bold">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.gastosVarios.map((v) => (
                      <tr key={v.id} className="hover:bg-secondary/30">
                        <td className="px-4 py-3 text-xs tabular-money text-muted-foreground">
                          {formatDateAR(v.fecha)}
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          {v.descripcion}
                          {v.compraSuperId ? (
                            <StatusBadge tone="warm" className="ml-2 text-[10px]">
                              Súper
                            </StatusBadge>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          {v.modalidadPago === "credito" ? (
                            <StatusBadge tone="teal">
                              {v.tarjetaNombre ?? "Tarjeta"} · {v.cantidadCuotas} cuota(s)
                            </StatusBadge>
                          ) : (
                            <StatusBadge tone="neutral">
                              Contado ({v.medioContado})
                            </StatusBadge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-bold tabular-money text-warm">
                          {formatARS(v.importe)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {!v.compraSuperId ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={() =>
                                setConfirmTarget({
                                  entidad: "gasto_vario",
                                  id: v.id,
                                  label: `${v.descripcion} (${formatARS(v.importe)})`
                                })
                              }
                              title="Dar de baja lógica"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">
                              Desde Súper
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </div>
      ) : null}

      {/* TAB 4: FONDO DE AHORROS + OBJETIVOS CRUD */}
      {tab === "ahorros" ? (
        <div className="space-y-6">
          <ObjetivosAhorroPanel
            objetivos={data.objetivosAhorro}
            onFeedback={setFeedback}
            onAportarObjetivo={(obj) => {
              setAhorroTipo("aporte_manual");
              setAhorroObjetivoId(String(obj.id));
              setAhorroDesc(`Aporte del mes para ${obj.nombre}`);
              setAhorroImporte(0);
              setModalError(null);
              setModal("ahorros");
            }}
          />

          <Card>
            <CardHeader>
              <CardTitle>Movimientos del Fondo de Ahorros</CardTitle>
              <CardDescription>
                Saldo acumulado histórico: <strong className="tabular-money text-emerald-700 dark:text-emerald-400">{formatARS(data.totales.saldoAhorrosAcumulado)}</strong>. Incluye aportes de facturas, sobrantes automáticos de mercadería, aportes manuales y retiros.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              {data.ahorrosMovimientos.length === 0 ? (
                <div className="p-6 text-sm text-muted-foreground">
                  Todavía no hay movimientos en el Fondo de Ahorros.
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="border-y border-border bg-secondary/50 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 text-left font-bold">Fecha</th>
                      <th className="px-4 py-3 text-left font-bold">Período</th>
                      <th className="px-4 py-3 text-left font-bold">Origen</th>
                      <th className="px-4 py-3 text-left font-bold">Objetivo</th>
                      <th className="px-4 py-3 text-left font-bold">Concepto</th>
                      <th className="px-4 py-3 text-right font-bold">Importe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.ahorrosMovimientos.map((a) => {
                      const meta = getAhorroTipoLabel(a.tipo);
                      return (
                        <tr key={a.id} className="hover:bg-secondary/30 transition-colors">
                          <td className="px-4 py-3 text-xs tabular-money text-muted-foreground">
                            {formatDateAR(a.fecha)}
                          </td>
                          <td className="px-4 py-3 text-xs font-mono">{a.periodo}</td>
                          <td className="px-4 py-3">
                            <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                          </td>
                          <td className="px-4 py-3">
                            {a.objetivoNombre ? (
                              <StatusBadge tone="warm" className="text-[10px]">
                                <Target className="h-3 w-3" /> {a.objetivoNombre}
                              </StatusBadge>
                            ) : (
                              <span className="text-xs text-muted-foreground">Fondo general</span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-medium">{a.descripcion}</td>
                          <td
                            className={`px-4 py-3 text-right font-bold tabular-money ${
                              a.importe >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-destructive"
                            }`}
                          >
                            {formatARS(a.importe, true)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* MODALES */}
      <Dialog
        open={modal === "ingresos"}
        onOpenChange={(o) => {
          if (!o) {
            setModal(null);
            setModalError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar Ingreso Familiar</DialogTitle>
            <DialogDescription>Se imputará al período de la fecha elegida y al Libro Diario.</DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleSubmitIngreso} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ing-desc">Descripción</Label>
              <Input
                id="ing-desc"
                required
                value={ingDesc}
                onChange={(e) => setIngDesc(e.target.value)}
                placeholder="Ej: Sueldo mensual Carlos"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ing-fuente">Fuente</Label>
                <Input
                  id="ing-fuente"
                  required
                  value={ingFuente}
                  onChange={(e) => setIngFuente(e.target.value)}
                  placeholder="Sueldo / Honorarios / Extra"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ing-fecha">Fecha</Label>
                <Input
                  id="ing-fecha"
                  type="date"
                  required
                  value={ingFecha}
                  onChange={(e) => setIngFecha(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ing-importe">Importe (ARS)</Label>
              <MoneyInput
                id="ing-importe"
                valueCentavos={ingImporte}
                onChangeCentavos={setIngImporte}
              />
            </div>
            <FormErrorBanner error={modalError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModal(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Guardando..." : "Guardar Ingreso"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={modal === "fijos"}
        onOpenChange={(o) => {
          if (!o) {
            setModal(null);
            setModalError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo Gasto Fijo Recurrente</DialogTitle>
            <DialogDescription>Se precargará cada mes como plantilla editable al emitir la Factura Mensual.</DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleSubmitFijo} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fijo-nombre">Nombre del gasto</Label>
              <Input
                id="fijo-nombre"
                required
                value={fijoNombre}
                onChange={(e) => setFijoNombre(e.target.value)}
                placeholder="Ej: Alquiler departamento"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fijo-cat">Categoría</Label>
                <Input
                  id="fijo-cat"
                  required
                  value={fijoCat}
                  onChange={(e) => setFijoCat(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fijo-dia">Día de vencimiento (1-31)</Label>
                <Input
                  id="fijo-dia"
                  type="number"
                  min={1}
                  max={31}
                  required
                  value={fijoDia}
                  onChange={(e) => setFijoDia(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fijo-imp">Importe base (ARS)</Label>
              <MoneyInput
                id="fijo-imp"
                valueCentavos={fijoImporte}
                onChangeCentavos={setFijoImporte}
              />
            </div>
            <FormErrorBanner error={modalError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModal(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Guardando..." : "Guardar Gasto Fijo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={modal === "varios"}
        onOpenChange={(o) => {
          if (!o) {
            setModal(null);
            setModalError(null);
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Registrar Gasto Vario</DialogTitle>
            <DialogDescription>
              Elegí Contado o Tarjeta de Crédito (con o sin interés y corte día {diaCierrePreview}). También podés cargar consumos directo desde la sección Tarjetas.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleSubmitVario} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="vario-desc">Descripción</Label>
              <Input
                id="vario-desc"
                required
                value={varioDesc}
                onChange={(e) => setVarioDesc(e.target.value)}
                placeholder="Ej: Farmacia / Licuadora / Zapatillas"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="vario-fecha">Fecha de compra</Label>
                <Input
                  id="vario-fecha"
                  type="date"
                  required
                  value={varioFecha}
                  onChange={(e) => setVarioFecha(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vario-imp">
                  {varioModalidad === "credito" ? "Precio contado (ARS)" : "Importe total (ARS)"}
                </Label>
                <MoneyInput
                  id="vario-imp"
                  valueCentavos={varioImporte}
                  onChangeCentavos={setVarioImporte}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVarioModalidad("contado")}
                className={`rounded-xl border px-3 py-2.5 text-xs font-bold ${
                  varioModalidad === "contado"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                Contado
              </button>
              <button
                type="button"
                onClick={() => setVarioModalidad("credito")}
                className={`rounded-xl border px-3 py-2.5 text-xs font-bold ${
                  varioModalidad === "credito"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                Tarjeta de Crédito
              </button>
            </div>

            {varioModalidad === "contado" ? (
              <div className="space-y-1.5">
                <Label htmlFor="vario-medio">Medio de pago al contado</Label>
                <select
                  id="vario-medio"
                  value={varioMedio}
                  onChange={(e) =>
                    setVarioMedio(
                      e.target.value as "debito" | "efectivo" | "transferencia" | "billetera_virtual"
                    )
                  }
                  className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="debito">Tarjeta de Débito</option>
                  <option value="efectivo">Efectivo</option>
                  <option value="transferencia">Transferencia</option>
                  <option value="billetera_virtual">Billetera Virtual / QR</option>
                </select>
              </div>
            ) : (
              <div className="space-y-3">
                {data.tarjetasActivas.length === 0 ? (
                  <div className="rounded-xl border border-amber-300/60 bg-amber-500/10 p-3 text-xs">
                    Todavía no hay tarjetas activas. Creá una primero desde{" "}
                    <Link href="/tarjetas" className="font-bold text-primary underline">
                      Tarjetas
                    </Link>
                    .
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="vario-tarjeta">Tarjeta</Label>
                        <select
                          id="vario-tarjeta"
                          value={varioTarjetaId}
                          onChange={(e) => setVarioTarjetaId(Number(e.target.value))}
                          className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                        >
                          {data.tarjetasActivas.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.nombre} {t.ultimos4 ? `(*${t.ultimos4})` : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="vario-cuotas">Cuotas</Label>
                        <select
                          id="vario-cuotas"
                          value={varioCuotas}
                          onChange={(e) => setVarioCuotas(Number(e.target.value))}
                          className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                        >
                          {[1, 2, 3, 6, 9, 12, 18, 24].map((n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? "pago" : "cuotas"}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Sin interés vs Con interés */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setVarioConInteres(false)}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                          !varioConInteres
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-card text-muted-foreground"
                        }`}
                      >
                        Sin interés (0%)
                      </button>
                      <button
                        type="button"
                        onClick={() => setVarioConInteres(true)}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                          varioConInteres
                            ? "border-warm bg-warm/10 text-warm"
                            : "border-border bg-card text-muted-foreground"
                        }`}
                      >
                        Con interés
                      </button>
                    </div>

                    {varioConInteres ? (
                      <div className="rounded-xl border border-border bg-secondary/40 p-3 space-y-2.5">
                        <div className="flex gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => setVarioModoInteres("porcentaje")}
                            className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 font-bold ${
                              varioModoInteres === "porcentaje"
                                ? "bg-card text-foreground border border-border"
                                : "text-muted-foreground"
                            }`}
                          >
                            <Percent className="h-3.5 w-3.5" /> Por % recargo
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setVarioModoInteres("cuota");
                              if (varioValorCuotaManual === 0 && varioCuotaEst > 0) {
                                setVarioValorCuotaManual(varioCuotaEst);
                              }
                            }}
                            className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 font-bold ${
                              varioModoInteres === "cuota"
                                ? "bg-card text-foreground border border-border"
                                : "text-muted-foreground"
                            }`}
                          >
                            <Calculator className="h-3.5 w-3.5" /> Por valor de cuota
                          </button>
                        </div>
                        {varioModoInteres === "porcentaje" ? (
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            max="500"
                            value={varioPctInteres}
                            onChange={(e) => setVarioPctInteres(e.target.value)}
                            placeholder="% de recargo total (ej: 25)"
                          />
                        ) : (
                          <MoneyInput
                            valueCentavos={varioValorCuotaManual}
                            onChangeCentavos={setVarioValorCuotaManual}
                          />
                        )}
                      </div>
                    ) : null}

                    <div className="rounded-xl border border-primary/25 bg-primary/5 p-3 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Cuota estimada ({varioCuotas}x)
                        </span>
                        <strong className="tabular-money text-primary">
                          {formatARS(varioCuotaEst)}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Total financiado</span>
                        <strong className="tabular-money">
                          {formatARS(varioTotalFinanciado)}
                          {varioConInteres && varioRecargo > 0
                            ? ` (+${varioPctEfectivo}%)`
                            : " (Sin interés)"}
                        </strong>
                      </div>
                      <div className="flex items-start gap-1.5 pt-1 text-[11px] text-muted-foreground">
                        <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                        <span>
                          Compra día <strong>{diaCompraPreview}</strong> (cierre día{" "}
                          <strong>{diaCierrePreview}</strong>): Cuota 1/{varioCuotas} entra en{" "}
                          <strong className="font-mono text-foreground">{primerPeriodoCuota}</strong>
                          {pasaAlProximoMes ? " (próximo mes)." : " (mes actual)."}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            <FormErrorBanner error={modalError} />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModal(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Guardando..." : "Registrar Gasto"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={modal === "ahorros"}
        onOpenChange={(o) => {
          if (!o) {
            setModal(null);
            setModalError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Movimiento del Fondo de Ahorros</DialogTitle>
            <DialogDescription>
              Saldo disponible actual: {formatARS(data.totales.saldoAhorrosAcumulado)}.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleSubmitAhorro} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAhorroTipo("aporte_manual")}
                className={`rounded-xl border px-3 py-2.5 text-xs font-bold ${
                  ahorroTipo === "aporte_manual"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                + Aporte Manual
              </button>
              <button
                type="button"
                onClick={() => setAhorroTipo("retiro")}
                className={`rounded-xl border px-3 py-2.5 text-xs font-bold ${
                  ahorroTipo === "retiro"
                    ? "border-destructive bg-destructive/10 text-destructive"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                − Retiro de Ahorro
              </button>
            </div>
            {/* Selector dinámico de Objetivo destino */}
            <div className="space-y-1.5">
              <Label htmlFor="ahorro-objetivo">
                {ahorroTipo === "aporte_manual"
                  ? "¿A qué objetivo destinás este ahorro?"
                  : "¿De qué objetivo retirás este monto?"}
              </Label>
              <select
                id="ahorro-objetivo"
                value={ahorroObjetivoId}
                onChange={(e) => setAhorroObjetivoId(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                <option value="">Fondo General (sin objetivo específico)</option>
                {data.objetivosAhorro.map((obj) => (
                  <option key={obj.id} value={String(obj.id)}>
                    {obj.nombre} ({obj.porcentaje}% · {formatARS(obj.montoAcumulado)} /{" "}
                    {formatARS(obj.montoObjetivo)})
                  </option>
                ))}
              </select>
              {data.objetivosAhorro.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">
                  Tip: creá objetivos como <strong>Vacaciones</strong> arriba para asignarlos desde acá.
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ahorro-desc">Motivo / Concepto</Label>
              <Input
                id="ahorro-desc"
                required
                value={ahorroDesc}
                onChange={(e) => setAhorroDesc(e.target.value)}
                placeholder="Ej: Reserva vacaciones verano"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ahorro-fecha">Fecha</Label>
                <Input
                  id="ahorro-fecha"
                  type="date"
                  required
                  value={ahorroFecha}
                  onChange={(e) => setAhorroFecha(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ahorro-imp">Importe (ARS)</Label>
                <MoneyInput
                  id="ahorro-imp"
                  valueCentavos={ahorroImporte}
                  onChangeCentavos={setAhorroImporte}
                />
              </div>
            </div>
            <FormErrorBanner error={modalError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModal(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Registrando..." : "Confirmar Movimiento"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(o) => !o && setConfirmTarget(null)}
        title="¿Dar de baja lógica este registro?"
        description={`Se marcará como inactivo "${confirmTarget?.label ?? ""}" y quedará constancia en el Libro Diario Auditable. No se elimina físicamente.`}
        confirmLabel="Sí, dar de baja"
        destructive
        loading={busy}
        onConfirm={confirmBajaLogica}
      />
    </Stack>
  );
}
