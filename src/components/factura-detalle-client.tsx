"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Printer,
  Lock,
  Ban,
  AlertCircle,
  CheckCircle2,
  AlertTriangle
} from "lucide-react";
import {
  anularFacturaAction,
  cerrarMercaderiaAction
} from "@/actions/sigfaf.actions";
import {
  formatARS,
  formatDateAR,
  formatDateTimeAR,
  formatPeriodoLabel
} from "@/lib/format";
import { MODULE_BANNERS } from "@/lib/mercaderia-media";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  ConfirmDialog,
  FamilyLogo,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";

interface FacturaDetalleData {
  nombreHogar: string;
  objetivosAhorro?: Array<{
    id: number;
    nombre: string;
    porcentaje: number;
  }>;
  factura: {
    id: number;
    numeroFormateado: string;
    periodo: string;
    fechaEmision: string;
    totalIngresos: number;
    totalGastosFijos: number;
    totalTarjetasYVarios: number;
    totalCumpleanos: number;
    presupuestoMercaderia: number;
    descuentoExcesoAnterior: number;
    ahorroPlanificado: number;
    objetivoAhorroId?: number | null;
    sobranteNeto: number;
    estado: "emitida" | "anulada";
    cierreMercaderiaEstado: "abierto" | "cerrado";
    motivoAnulacion: string | null;
    usuarioNombre: string;
  };
  renglones: Array<{
    id: number;
    grupo:
      | "ingreso"
      | "gasto_fijo"
      | "tarjeta"
      | "gasto_vario"
      | "cumpleanos"
      | "mercaderia"
      | "descuento_exceso"
      | "ahorro";
    descripcion: string;
    importe: number;
  }>;
  cierreMercaderia: {
    id: number;
    presupuesto: number;
    gastadoContado: number;
    gastadoCreditoInformativo: number;
    diferencia: number;
    resultado: "sobrante_a_ahorro" | "exceso_alerta" | "equilibrado";
    fechaCierre: string;
  } | null;
  mercaderiaEnVivo: {
    presupuesto: number;
    gastadoContado: number;
    gastadoCreditoInformativo: number;
    disponible: number;
    porcentajeUso: number;
  };
}

const GRUPO_META: Record<string, { label: string; signo: "+" | "−" }> = {
  ingreso: { label: "Ingresos del Mes", signo: "+" },
  gasto_fijo: { label: "Gastos Fijos", signo: "−" },
  tarjeta: { label: "Resúmenes de Tarjetas", signo: "−" },
  gasto_vario: { label: "Gastos Varios Contado", signo: "−" },
  cumpleanos: { label: "Previsión Cumpleaños y Eventos", signo: "−" },
  mercaderia: { label: "Variable de Mercadería", signo: "−" },
  descuento_exceso: { label: "Descuento por Exceso Anterior", signo: "−" },
  ahorro: { label: "Ahorro Planificado", signo: "−" }
};

export function FacturaDetalleClient({
  data,
  esAdmin
}: {
  data: FacturaDetalleData;
  esAdmin: boolean;
}) {
  const router = useRouter();
  const [openCierre, setOpenCierre] = React.useState(false);
  const [objetivoCierreId, setObjetivoCierreId] = React.useState<string>(
    data.factura.objetivoAhorroId ? String(data.factura.objetivoAhorroId) : ""
  );
  const [openAnular, setOpenAnular] = React.useState(false);
  const [motivo, setMotivo] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  const { factura, renglones, cierreMercaderia, mercaderiaEnVivo } = data;
  const pct = mercaderiaEnVivo.porcentajeUso;
  const barColor =
    pct > 100 ? "bg-destructive" : pct >= 80 ? "bg-amber-500" : "bg-primary";

  async function handleCerrarMercaderia() {
    setBusy(true);
    setFeedback(null);
    const res = await cerrarMercaderiaAction(factura.id, {
      objetivoAhorroId: objetivoCierreId ? Number(objetivoCierreId) : null
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setOpenCierre(false);
    setFeedback({
      type: "ok",
      text:
        res.data.cierre.resultado === "sobrante_a_ahorro"
          ? `Variable cerrada: sobrante de ${formatARS(res.data.cierre.diferencia)} transferido automáticamente al Fondo de Ahorros.`
          : res.data.cierre.resultado === "exceso_alerta"
            ? `Variable cerrada con exceso de ${formatARS(Math.abs(res.data.cierre.diferencia))}. Se activó la Alerta de Descuento para el mes siguiente.`
            : "Variable de Mercadería cerrada en equilibrio exacto."
    });
    router.refresh();
  }

  async function handleAnular() {
    if (motivo.trim().length < 5) {
      setFeedback({
        type: "err",
        text: "Ingresá un motivo de anulación de al menos 5 caracteres."
      });
      return;
    }
    setBusy(true);
    setFeedback(null);
    const res = await anularFacturaAction(factura.id, { motivo: motivo.trim() });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setOpenAnular(false);
    setMotivo("");
    setFeedback({
      type: "ok",
      text: "Factura anulada lógicamente. El ahorro planificado fue revertido y el período quedó liberado."
    });
    router.refresh();
  }

  const gruposOrden = [
    "ingreso",
    "gasto_fijo",
    "tarjeta",
    "gasto_vario",
    "cumpleanos",
    "mercaderia",
    "descuento_exceso",
    "ahorro"
  ] as const;

  return (
    <Stack gap="lg">
      {/* BARRA DE ACCIONES SUPERIOR + BANNER EDITORIAL (no se imprime en A4) */}
      <div className="no-print">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/facturas">
            <ArrowLeft className="h-4 w-4" /> Volver a Facturas
          </Link>
        </Button>
      </div>

      <PageHeader
        noPrintBanner
        image={MODULE_BANNERS.facturas.src}
        imageAlt={MODULE_BANNERS.facturas.alt}
        eyebrow={`COMPROBANTE CONGELADO · ${factura.numeroFormateado}`}
        title={`Factura de ${formatPeriodoLabel(factura.periodo, false)}`}
        description={`Emitida el ${formatDateAR(factura.fechaEmision)} por ${factura.usuarioNombre}. Lista para imprimir o guardar como PDF A4.`}
        badge={
          <StatusBadge tone={factura.estado === "emitida" ? "green" : "red"}>
            {factura.estado === "emitida" ? "Emitida" : "Anulada"}
          </StatusBadge>
        }
        actions={
          <>
            <Button onClick={() => window.print()} variant="default">
              <Printer className="h-4 w-4" /> Descargar PDF / Imprimir
            </Button>
            {esAdmin &&
            factura.estado === "emitida" &&
            factura.cierreMercaderiaEstado === "abierto" ? (
              <>
                <Button variant="warm" onClick={() => setOpenCierre(true)}>
                  <Lock className="h-4 w-4" /> Cerrar Mercadería
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setOpenAnular(true)}
                >
                  <Ban className="h-4 w-4" /> Anular
                </Button>
              </>
            ) : null}
          </>
        }
      />

      {feedback ? (
        <div
          className={`no-print flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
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

      {/* COMPROBANTE A4 IMPRIMIBLE (CR-01 / RF-FM5) */}
      <Card className="print-card overflow-hidden">
        <CardContent className="p-6 sm:p-8 space-y-6">
          {/* Cabecera del comprobante */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-border pb-5">
            <div className="flex items-center gap-3.5">
              <FamilyLogo size={52} />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
                  SIGFAF · Factura Mensual Familiar
                </p>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  {data.nombreHogar}
                </h1>
                <p className="text-xs text-muted-foreground">
                  Período liquidado: <strong>{formatPeriodoLabel(factura.periodo)}</strong>
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right space-y-1">
              <p className="font-mono text-lg font-extrabold text-foreground">
                N° {factura.numeroFormateado}
              </p>
              <p className="text-xs text-muted-foreground">
                Emitida el {formatDateTimeAR(factura.fechaEmision)} por {factura.usuarioNombre}
              </p>
              <div className="flex sm:justify-end gap-1.5 pt-1">
                <StatusBadge tone={factura.estado === "emitida" ? "green" : "red"}>
                  {factura.estado === "emitida" ? "EMITIDA" : "ANULADA"}
                </StatusBadge>
                <StatusBadge
                  tone={factura.cierreMercaderiaEstado === "cerrado" ? "teal" : "amber"}
                >
                  Mercadería:{" "}
                  {factura.cierreMercaderiaEstado === "cerrado" ? "Cerrada" : "Abierta"}
                </StatusBadge>
              </div>
            </div>
          </div>

          {factura.estado === "anulada" && factura.motivoAnulacion ? (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Comprobante Anulado</p>
                <p className="text-xs mt-0.5">Motivo: {factura.motivoAnulacion}</p>
              </div>
            </div>
          ) : null}

          {/* Renglones congelados */}
          <div className="space-y-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
              Detalle Congelado del Período
            </h2>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary/50 border-b border-border text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-bold">Sección</th>
                    <th className="px-4 py-2.5 text-left font-bold">Descripción</th>
                    <th className="px-4 py-2.5 text-right font-bold">Importe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {gruposOrden.flatMap((g) => {
                    const items = renglones.filter((r) => r.grupo === g);
                    if (items.length === 0) return [];
                    const meta = GRUPO_META[g];
                    return items.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap">
                          {meta.label}
                        </td>
                        <td className="px-4 py-2.5 font-medium">{r.descripcion}</td>
                        <td
                          className={`px-4 py-2.5 text-right tabular-money font-bold whitespace-nowrap ${
                            meta.signo === "+"
                              ? "text-primary"
                              : g === "ahorro"
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-foreground"
                          }`}
                        >
                          {meta.signo} {formatARS(r.importe)}
                        </td>
                      </tr>
                    ));
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totales finales de la factura */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-2 text-xs">
              <p className="font-extrabold text-sm text-foreground">
                Resumen de Partidas
              </p>
              <div className="flex justify-between">
                <span>Total Ingresos</span>
                <strong className="tabular-money text-primary">
                  {formatARS(factura.totalIngresos)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Gastos Fijos</span>
                <strong className="tabular-money">
                  − {formatARS(factura.totalGastosFijos)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Tarjetas y Varios Contado</span>
                <strong className="tabular-money">
                  − {formatARS(factura.totalTarjetasYVarios)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Cumpleaños y Eventos</span>
                <strong className="tabular-money">
                  − {formatARS(factura.totalCumpleanos)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Variable de Mercadería (tope)</span>
                <strong className="tabular-money">
                  − {formatARS(factura.presupuestoMercaderia)}
                </strong>
              </div>
              {factura.descuentoExcesoAnterior > 0 ? (
                <div className="flex justify-between text-destructive">
                  <span>Descuento Exceso Mes Anterior</span>
                  <strong className="tabular-money">
                    − {formatARS(factura.descuentoExcesoAnterior)}
                  </strong>
                </div>
              ) : null}
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <span>Ahorro Planificado</span>
                <strong className="tabular-money">
                  − {formatARS(factura.ahorroPlanificado)}
                </strong>
              </div>
            </div>

            <div className="rounded-xl border-2 border-primary/25 bg-primary/5 p-5 flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  Sobrante Neto del Comprobante
                </p>
                <p
                  className={`text-3xl font-extrabold tabular-money mt-1 ${
                    factura.sobranteNeto < 0 ? "text-destructive" : "text-primary"
                  }`}
                >
                  {formatARS(factura.sobranteNeto)}
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                Los cambios posteriores en tarjetas, gastos fijos o precios de productos no alteran este comprobante histórico congelado.
              </p>
            </div>
          </div>

          {/* BLOQUE AISLADO: VARIABLE DE MERCADERÍA (RF-FM3 / RF-FM4) */}
          <div className="rounded-2xl border border-border bg-secondary/40 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold">
                  Variable de Mercadería (Seguimiento Aislado del Período {factura.periodo})
                </h3>
                <p className="text-xs text-muted-foreground">
                  Solo las compras de supermercado al <strong>Contado</strong> descuentan de este presupuesto. Las compras con tarjeta impactan en resúmenes de tarjeta y se muestran aquí de modo informativo.
                </p>
              </div>
              <StatusBadge
                tone={
                  cierreMercaderia
                    ? cierreMercaderia.resultado === "sobrante_a_ahorro"
                      ? "green"
                      : cierreMercaderia.resultado === "exceso_alerta"
                        ? "red"
                        : "neutral"
                    : pct > 100
                      ? "red"
                      : pct >= 80
                        ? "amber"
                        : "green"
                }
              >
                {cierreMercaderia
                  ? `Cerrada el ${formatDateAR(cierreMercaderia.fechaCierre)}`
                  : `${pct}% ejecutado`}
              </StatusBadge>
            </div>

            <div className="h-2.5 w-full rounded-full bg-background overflow-hidden border border-border">
              <div
                className={`h-full rounded-full ${barColor}`}
                style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
              <div className="rounded-xl bg-card border border-border p-3">
                <p className="text-muted-foreground">Presupuesto asignado</p>
                <p className="text-sm font-extrabold tabular-money mt-0.5">
                  {formatARS(mercaderiaEnVivo.presupuesto)}
                </p>
              </div>
              <div className="rounded-xl bg-card border border-border p-3">
                <p className="text-muted-foreground">Gastado Contado</p>
                <p className="text-sm font-extrabold tabular-money text-warm mt-0.5">
                  {formatARS(mercaderiaEnVivo.gastadoContado)}
                </p>
              </div>
              <div className="rounded-xl bg-card border border-border p-3">
                <p className="text-muted-foreground">
                  {mercaderiaEnVivo.disponible >= 0 ? "Saldo / Sobrante" : "Exceso al Contado"}
                </p>
                <p
                  className={`text-sm font-extrabold tabular-money mt-0.5 ${
                    mercaderiaEnVivo.disponible < 0
                      ? "text-destructive"
                      : "text-emerald-700 dark:text-emerald-400"
                  }`}
                >
                  {formatARS(mercaderiaEnVivo.disponible)}
                </p>
              </div>
              <div className="rounded-xl bg-card border border-border p-3">
                <p className="text-muted-foreground">Súper Crédito (info)</p>
                <p className="text-sm font-extrabold tabular-money text-muted-foreground mt-0.5">
                  {formatARS(mercaderiaEnVivo.gastadoCreditoInformativo)}
                </p>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-center text-muted-foreground pt-2 border-t border-border">
            Documento generado por SIGFAF v1.0 · {data.nombreHogar} · No válido como comprobante fiscal ante AFIP
          </p>
        </CardContent>
      </Card>

      {/* DIÁLOGO CERRAR VARIABLE DE MERCADERÍA */}
      <ConfirmDialog
        open={openCierre}
        onOpenChange={setOpenCierre}
        title="¿Ejecutar Cierre de Variable de Mercadería?"
        description={
          mercaderiaEnVivo.disponible > 0
            ? `Hay un sobrante de ${formatARS(mercaderiaEnVivo.disponible)}. Al cerrar se transferirá automáticamente al Fondo de Ahorros y esta acción es definitiva.`
            : mercaderiaEnVivo.disponible < 0
              ? `Hay un exceso de ${formatARS(Math.abs(mercaderiaEnVivo.disponible))}. Al cerrar se activará automáticamente la Alerta de Descuento para la factura del mes próximo.`
              : "El presupuesto y lo gastado al contado están equilibrados. Al cerrar quedará registrado de forma definitiva."
        }
        confirmLabel="Sí, cerrar Variable"
        loading={busy}
        onConfirm={handleCerrarMercaderia}
      >
        {mercaderiaEnVivo.disponible > 0 && (data.objetivosAhorro?.length ?? 0) > 0 ? (
          <div className="space-y-1.5 pt-2">
            <Label htmlFor="cierre-obj">¿A qué objetivo destinás este sobrante?</Label>
            <select
              id="cierre-obj"
              value={objetivoCierreId}
              onChange={(e) => setObjetivoCierreId(e.target.value)}
              className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            >
              <option value="">Fondo General (sin objetivo específico)</option>
              {data.objetivosAhorro?.map((o) => (
                <option key={o.id} value={String(o.id)}>
                  {o.nombre} ({o.porcentaje}%)
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </ConfirmDialog>

      {/* DIÁLOGO ANULAR FACTURA CON MOTIVO OBLIGATORIO */}
      <ConfirmDialog
        open={openAnular}
        onOpenChange={setOpenAnular}
        title={`Anular Factura ${factura.numeroFormateado}`}
        description="La factura pasará a estado anulada (no se elimina), se revertirá el ahorro planificado acreditado y el período quedará habilitado para emitir una nueva."
        confirmLabel="Confirmar Anulación"
        destructive
        loading={busy}
        onConfirm={handleAnular}
      >
        <div className="space-y-1.5 pt-2">
          <Label htmlFor="anular-motivo">Motivo de anulación (obligatorio)</Label>
          <Input
            id="anular-motivo"
            required
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ej: Faltó cargar un ingreso extra del período"
          />
        </div>
      </ConfirmDialog>
    </Stack>
  );
}
