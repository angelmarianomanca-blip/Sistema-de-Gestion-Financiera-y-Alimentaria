"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Cake,
  CalendarHeart,
  CreditCard,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Lock,
  CalendarCheck
} from "lucide-react";
import {
  actualizarEventoCalendarioAction,
  crearEventoCalendarioAction
} from "@/actions/sigfaf.actions";
import { formatARS, MESES_AR } from "@/lib/format";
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
  FormErrorBanner,
  MoneyInput,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";

interface CalendarioData {
  anio: number;
  mes: number;
  hoyISO: string;
  diaAdministracion: number;
  eventosMes: Array<{
    id: number;
    titulo: string;
    tipo: "cumpleanos" | "evento_familiar" | "recordatorio";
    dia: number;
    mes: number;
    anio: number | null;
    montoEstimado: number | null;
  }>;
  mesesConEventos: number[];
  tarjetasActivas: Array<{
    id: number;
    nombre: string;
    marca: string;
    ultimos4: string | null;
    diaCierre: number;
    diaVencimiento: number;
  }>;
}

const ANIOS_DISPONIBLES = [2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032];
const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export function CalendarioClient({
  data,
  puedeEditar
}: {
  data: CalendarioData;
  puedeEditar: boolean;
}) {
  const router = useRouter();
  const [isNavigating, startTransition] = React.useTransition();
  const [optimisticTarget, setOptimisticTarget] = React.useState<{ anio: number; mes: number } | null>(null);
  const [openNew, setOpenNew] = React.useState(false);

  React.useEffect(() => {
    setOptimisticTarget(null);
  }, [data.anio, data.mes]);
  const [titulo, setTitulo] = React.useState("");
  const [tipo, setTipo] = React.useState<"cumpleanos" | "evento_familiar" | "recordatorio">("evento_familiar");
  const [fechaElegida, setFechaElegida] = React.useState(data.hoyISO);
  const [montoEstimado, setMontoEstimado] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalError, setModalError] = React.useState<string | null>(null);

  const [hoyY, hoyM] = data.hoyISO.split("-").map(Number);

  function goTo(anio: number, mes: number) {
    let targetY = anio;
    let targetM = mes;
    if (targetM < 1) {
      targetM = 12;
      targetY -= 1;
    } else if (targetM > 12) {
      targetM = 1;
      targetY += 1;
    }
    if (targetY < 2020) targetY = 2020;
    if (targetY > 2100) targetY = 2100;
    setOptimisticTarget({ anio: targetY, mes: targetM });
    startTransition(() => {
      router.push(`/calendario?anio=${targetY}&mes=${targetM}`);
    });
  }

  const activeMesDisplay = optimisticTarget?.mes ?? data.mes;

  function openModalForDate(isoDate: string) {
    if (!puedeEditar) return;
    if (isoDate < data.hoyISO) {
      setFeedback({
        type: "err",
        text: "No se pueden agendar fechas anteriores a hoy."
      });
      return;
    }
    setFechaElegida(isoDate);
    setTitulo("");
    setMontoEstimado(0);
    setOpenNew(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    if (fechaElegida < data.hoyISO) {
      setModalError("No se pueden agendar fechas anteriores a hoy.");
      return;
    }
    const [yStr, mStr, dStr] = fechaElegida.split("-");
    setBusy(true);
    setFeedback(null);
    const res = await crearEventoCalendarioAction({
      titulo,
      tipo,
      dia: Number(dStr),
      mes: Number(mStr),
      anio: Number(yStr),
      montoEstimado: montoEstimado > 0 ? montoEstimado : null
    });
    setBusy(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }
    setOpenNew(false);
    setTitulo("");
    setMontoEstimado(0);
    setFeedback({ type: "ok", text: "Evento agendado en el calendario familiar." });
    router.refresh();
  }

  async function handleDeactivate(id: number) {
    setBusy(true);
    setFeedback(null);
    const res = await actualizarEventoCalendarioAction(id, { activo: false });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setFeedback({ type: "ok", text: "Evento quitado del calendario (baja lógica)." });
    router.refresh();
  }

  // Construcción de grilla real del mes (con años bisiestos reales)
  const daysInMonth = new Date(data.anio, data.mes, 0).getDate();
  const firstJsDay = new Date(data.anio, data.mes - 1, 1).getDay(); // 0=Dom..6=Sab
  const offsetMon = (firstJsDay + 6) % 7; // 0=Lun..6=Dom

  const cells: Array<{ day: number | null; iso: string | null }> = [];
  for (let i = 0; i < offsetMon; i++) {
    cells.push({ day: null, iso: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${data.anio}-${String(data.mes).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, iso });
  }

  const totalEstimadoMes = data.eventosMes.reduce(
    (a, e) => a + (e.montoEstimado ?? 0),
    0
  );

  return (
    <Stack gap="lg">
      <PageHeader
        image={MODULE_BANNERS.calendario.src}
        imageAlt={MODULE_BANNERS.calendario.alt}
        eyebrow={`AGENDA Y CELEBRACIONES · ${data.anio}`}
        title={`Calendario Familiar · ${MESES_AR[data.mes]} ${data.anio}`}
        description="Cumpleaños, fechas especiales, día de administración mensual y vencimientos de tarjetas. No se pueden agendar fechas pasadas."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/45 p-1 text-[#F1F5F2]">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-[#F1F5F2] hover:bg-white/15"
                onClick={() => goTo(data.anio, data.mes - 1)}
                aria-label="Mes anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <select
                aria-label="Seleccionar año"
                value={data.anio}
                onChange={(e) => goTo(Number(e.target.value), data.mes)}
                className="h-8 rounded-lg bg-[#0B1614] text-[#F1F5F2] px-2 text-xs font-extrabold tabular-money focus:outline-none"
              >
                {ANIOS_DISPONIBLES.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-[#F1F5F2] hover:bg-white/15"
                onClick={() => goTo(data.anio, data.mes + 1)}
                aria-label="Mes siguiente"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="bg-black/35 border-white/20 text-[#F1F5F2] hover:bg-white/15"
              onClick={() => goTo(hoyY, hoyM)}
            >
              Hoy
            </Button>
            {puedeEditar ? (
              <Button size="sm" onClick={() => openModalForDate(data.hoyISO)}>
                <Plus className="h-4 w-4" /> Agendar Fecha
              </Button>
            ) : null}
          </div>
        }
      />

      {/* SELECTOR DE LOS 12 MESES DEL AÑO */}
      <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
        {MESES_AR.slice(1).map((nombre, idx) => {
          const mNum = idx + 1;
          const active = mNum === activeMesDisplay;
          const tieneEv = data.mesesConEventos.includes(mNum);
          return (
            <button
              key={nombre}
              type="button"
              onClick={() => goTo(data.anio, mNum)}
              className={`relative rounded-full border px-2 py-2 text-xs font-bold transition-transform duration-75 active:scale-95 ${
                active
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card text-muted-foreground border-border hover:bg-secondary hover:text-foreground"
              } ${isNavigating && active ? "opacity-90" : ""}`}
            >
              <span>{nombre.slice(0, 3)}</span>
              {tieneEv ? (
                <span
                  className={`absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ${
                    active ? "bg-white" : "bg-warm"
                  }`}
                />
              ) : null}
            </button>
          );
        })}
      </div>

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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* GRILLA MENSUAL */}
        <Card className="lg:col-span-8">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>
                {MESES_AR[data.mes]} {data.anio}
              </CardTitle>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-warm" /> Cumpleaños / Evento
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-primary" /> Día cuentas ({data.diaAdministracion})
                </span>
                {data.tarjetasActivas.length > 0 ? (
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-blue-600" /> Tarjetas
                  </span>
                ) : null}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-muted-foreground mb-2">
              {DIAS_SEMANA.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((cell, idx) => {
                if (!cell.day || !cell.iso) {
                  return <div key={`empty-${idx}`} className="min-h-[72px] rounded-xl bg-secondary/20" />;
                }
                const esPasado = cell.iso < data.hoyISO;
                const esHoy = cell.iso === data.hoyISO;
                const evsDia = data.eventosMes.filter((e) => e.dia === cell.day);
                const esDiaAdmin = cell.day === data.diaAdministracion;
                const cierresDia = data.tarjetasActivas.filter(
                  (t) => t.diaCierre === cell.day
                );
                const vtosDia = data.tarjetasActivas.filter(
                  (t) => t.diaVencimiento === cell.day
                );

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={esPasado || !puedeEditar}
                    onClick={() => openModalForDate(cell.iso!)}
                    title={
                      esPasado
                        ? "Fecha pasada — no se puede agendar"
                        : puedeEditar
                          ? `Agendar en ${cell.day}/${data.mes}/${data.anio}`
                          : undefined
                    }
                    className={`min-h-[78px] rounded-xl border p-1.5 text-left flex flex-col justify-between transition-colors ${
                      esHoy
                        ? "border-2 border-primary bg-primary/10"
                        : esPasado
                          ? "border-border/50 bg-secondary/35 opacity-55 cursor-not-allowed"
                          : "border-border bg-background hover:border-primary/60 hover:bg-secondary/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-extrabold tabular-money ${
                          esHoy ? "text-primary" : "text-foreground"
                        }`}
                      >
                        {cell.day}
                      </span>
                      {esPasado ? (
                        <Lock className="h-2.5 w-2.5 text-muted-foreground/60" />
                      ) : null}
                    </div>
                    <div className="space-y-0.5 overflow-hidden">
                      {esDiaAdmin ? (
                        <div className="truncate rounded bg-primary/15 px-1 py-0.5 text-[9px] font-bold text-primary">
                          Cuentas
                        </div>
                      ) : null}
                      {evsDia.map((e) => (
                        <div
                          key={e.id}
                          className="truncate rounded bg-warm/15 px-1 py-0.5 text-[9px] font-bold text-warm"
                        >
                          {e.titulo}
                        </div>
                      ))}
                      {cierresDia.length > 0 ? (
                        <div className="truncate rounded bg-blue-100 dark:bg-blue-950/60 px-1 py-0.5 text-[9px] font-bold text-blue-700 dark:text-blue-300">
                          Cierre TC
                        </div>
                      ) : null}
                      {vtosDia.length > 0 ? (
                        <div className="truncate rounded bg-amber-100 dark:bg-amber-950/60 px-1 py-0.5 text-[9px] font-bold text-amber-800 dark:text-amber-300">
                          Vto TC
                        </div>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* AGENDA DEL MES */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Agenda de {MESES_AR[data.mes]}</CardTitle>
              <CardDescription>
                {puedeEditar && totalEstimadoMes > 0
                  ? `Previsión sugerida para factura: ${formatARS(totalEstimadoMes)}`
                  : "Fechas destacadas y recordatorios familiares"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {/* Hito Día Administración */}
              <div className="flex items-center justify-between rounded-xl border border-primary/25 bg-primary/5 p-3 text-xs">
                <div className="flex items-center gap-2">
                  <CalendarCheck className="h-4 w-4 text-primary shrink-0" />
                  <div>
                    <p className="font-bold">Día de Cuentas del Mes</p>
                    <p className="text-muted-foreground">Configuración del hogar</p>
                  </div>
                </div>
                <StatusBadge tone="teal" className="tabular-money">
                  Día {data.diaAdministracion}
                </StatusBadge>
              </div>

              {/* Eventos / cumpleaños */}
              {data.eventosMes.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">
                  No hay cumpleaños ni eventos cargados en {MESES_AR[data.mes]} {data.anio}.
                </p>
              ) : (
                data.eventosMes.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-border p-3 text-xs"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {ev.tipo === "cumpleanos" ? (
                        <Cake className="h-4 w-4 text-warm shrink-0 mt-0.5" />
                      ) : (
                        <CalendarHeart className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="font-bold truncate">{ev.titulo}</p>
                        <p className="text-muted-foreground">
                          {String(ev.dia).padStart(2, "0")}/{String(ev.mes).padStart(2, "0")}
                          {ev.anio ? `/${ev.anio}` : " (todos los años)"}
                          {puedeEditar && ev.montoEstimado
                            ? ` · Est. ${formatARS(ev.montoEstimado)}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    {puedeEditar ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                        disabled={busy}
                        onClick={() => void handleDeactivate(ev.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    ) : null}
                  </div>
                ))
              )}

              {/* Cierres y vencimientos de tarjetas (solo admin/cogestor) */}
              {data.tarjetasActivas.length > 0 ? (
                <div className="border-t border-border pt-3 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Tarjetas Familiares
                  </p>
                  {data.tarjetasActivas.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-xl bg-secondary/50 px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-1.5 font-semibold">
                        <CreditCard className="h-3.5 w-3.5 text-primary" />
                        {t.nombre}
                      </span>
                      <span className="text-muted-foreground tabular-money">
                        Cierre {t.diaCierre} · Vto {t.diaVencimiento}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* MODAL AGENDAR FECHA (bloquea fechas pasadas min={hoyISO}) */}
      <Dialog
        open={openNew}
        onOpenChange={(o) => {
          setOpenNew(o);
          if (!o) setModalError(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Agendar Cumpleaños o Evento Familiar</DialogTitle>
            <DialogDescription>
              Solo se pueden agendar fechas de hoy ({data.hoyISO}) en adelante.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cal-tit">Título</Label>
              <Input
                id="cal-tit"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej: Cumpleaños Abuela Rosa / Acto escolar"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cal-tipo">Tipo</Label>
                <select
                  id="cal-tipo"
                  value={tipo}
                  onChange={(e) =>
                    setTipo(
                      e.target.value as "cumpleanos" | "evento_familiar" | "recordatorio"
                    )
                  }
                  className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="cumpleanos">Cumpleaños (anual)</option>
                  <option value="evento_familiar">Evento familiar</option>
                  <option value="recordatorio">Recordatorio</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cal-fecha">Fecha (desde hoy)</Label>
                <Input
                  id="cal-fecha"
                  type="date"
                  required
                  min={data.hoyISO}
                  value={fechaElegida}
                  onChange={(e) => setFechaElegida(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cal-monto">Previsión estimada de gasto (opcional, para Factura)</Label>
              <MoneyInput
                id="cal-monto"
                valueCentavos={montoEstimado}
                onChangeCentavos={setMontoEstimado}
              />
            </div>
            <FormErrorBanner error={modalError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenNew(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Guardando..." : "Agendar Fecha"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Stack>
  );
}
