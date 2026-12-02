"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Plus,
  ShieldCheck,
  ArrowRight,
  Power,
  AlertCircle,
  CheckCircle2,
  CalendarClock,
  Edit3,
  Trash2
} from "lucide-react";
import {
  actualizarTarjetaAction,
  crearTarjetaAction,
  eliminarTarjetaAction
} from "@/actions/sigfaf.actions";
import { formatARS } from "@/lib/format";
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
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";
import { GastoTarjetaModal } from "@/components/gasto-tarjeta-modal";

interface TarjetaRow {
  id: number;
  nombre: string;
  marca: "Visa" | "Mastercard" | "Amex" | "Naranja" | "Otra";
  ultimos4: string | null;
  diaCierre: number;
  diaVencimiento: number;
  activa: boolean;
  periodoResumen: string;
  totalResumenActual: number;
  cantidadCuotasActual: number;
  periodoProximo: string;
  totalResumenProximo: number;
  cantidadCuotasProximo: number;
}

export function TarjetasClient({
  tarjetas,
  esAdmin,
  periodoActual
}: {
  tarjetas: TarjetaRow[];
  esAdmin: boolean;
  periodoActual: string;
}) {
  const router = useRouter();
  const [openNew, setOpenNew] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<TarjetaRow | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<TarjetaRow | null>(null);
  const [openGasto, setOpenGasto] = React.useState(false);
  const [gastoTarjetaId, setGastoTarjetaId] = React.useState<number | undefined>(undefined);
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalError, setModalError] = React.useState<string | null>(null);

  const tarjetasActivas = React.useMemo(
    () => tarjetas.filter((t) => t.activa),
    [tarjetas]
  );

  const [nombre, setNombre] = React.useState("");
  const [marca, setMarca] = React.useState<"Visa" | "Mastercard" | "Amex" | "Naranja" | "Otra">("Visa");
  const [ultimos4, setUltimos4] = React.useState("");
  const [diaCierre, setDiaCierre] = React.useState(28);
  const [diaVencimiento, setDiaVencimiento] = React.useState(8);

  function abrirCrear() {
    setEditTarget(null);
    setModalError(null);
    setNombre("");
    setMarca("Visa");
    setUltimos4("");
    setDiaCierre(28);
    setDiaVencimiento(8);
    setOpenNew(true);
  }

  function abrirEditar(t: TarjetaRow) {
    setEditTarget(t);
    setModalError(null);
    setNombre(t.nombre);
    setMarca(t.marca);
    setUltimos4(t.ultimos4 ?? "");
    setDiaCierre(t.diaCierre);
    setDiaVencimiento(t.diaVencimiento);
    setOpenNew(true);
  }

  async function handleSaveTarjeta(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setModalError(null);

    const trimmed4 = ultimos4.trim();
    const payload = {
      nombre,
      marca,
      ultimos4: trimmed4 ? trimmed4 : null,
      diaCierre: Number(diaCierre),
      diaVencimiento: Number(diaVencimiento)
    };

    const res = editTarget
      ? await actualizarTarjetaAction(editTarget.id, payload)
      : await crearTarjetaAction(payload);

    setBusy(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }

    setNombre("");
    setUltimos4("");
    setDiaCierre(28);
    setDiaVencimiento(8);
    setOpenNew(false);
    setEditTarget(null);
    setFeedback({
      type: "ok",
      text: editTarget
        ? "Tarjeta actualizada correctamente."
        : "Tarjeta familiar agregada correctamente."
    });
    router.refresh();
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setBusy(true);
    setFeedback(null);
    const res = await eliminarTarjetaAction(deleteTarget.id);
    setBusy(false);
    if (!res.ok) {
      setDeleteTarget(null);
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    const deletedName = deleteTarget.nombre;
    setDeleteTarget(null);
    setFeedback({ type: "ok", text: `Tarjeta "${deletedName}" eliminada definitivamente.` });
    router.refresh();
  }

  async function toggleActiva(t: TarjetaRow) {
    setBusy(true);
    setFeedback(null);
    const res = await actualizarTarjetaAction(t.id, { activa: !t.activa });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    router.refresh();
  }

  const totalResumenMes = tarjetas
    .filter((t) => t.activa)
    .reduce((a, t) => a + t.totalResumenActual, 0);

  return (
    <Stack gap="lg">
      <PageHeader
        title="Tarjetas de Crédito"
        description={`Resúmenes del período ${periodoActual} y proyección automática de cuotas.`}
        badge={
          <StatusBadge tone="teal" className="tabular-money">
            Total resúmenes {periodoActual}: {formatARS(totalResumenMes)}
          </StatusBadge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {tarjetasActivas.length > 0 ? (
              <Button
                variant="warm"
                onClick={() => {
                  setGastoTarjetaId(tarjetasActivas[0]?.id);
                  setOpenGasto(true);
                }}
              >
                <Plus className="h-4 w-4" /> Registrar Gasto con Tarjeta
              </Button>
            ) : null}
            {esAdmin ? (
              <Button onClick={abrirCrear}>
                <Plus className="h-4 w-4" /> Nueva Tarjeta
              </Button>
            ) : null}
          </div>
        }
      />

      {/* BANNER REGLA CORTE DÍA 28 + PRIVACIDAD */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="flex items-start gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-4 text-xs">
          <CalendarClock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-foreground">Regla de Corte Día 28 (Hora Argentina)</p>
            <p className="text-muted-foreground mt-0.5">
              Las compras realizadas hasta el <strong>día 28 inclusive</strong> ingresan su Cuota 1 en el período actual. A partir del <strong>día 29</strong>, pasan automáticamente al resumen del mes siguiente.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 text-xs">
          <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-foreground">Seguridad y Privacidad Financiera</p>
            <p className="text-muted-foreground mt-0.5">
              SIGFAF nunca solicita ni almacena números completos (PAN), códigos de seguridad (CVV) ni claves bancarias; solo alias y hasta los últimos 4 dígitos.
            </p>
          </div>
        </div>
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

      {tarjetas.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-5 w-5" />}
          title="Todavía no hay tarjetas cargadas"
          description="El administrador puede registrar las tarjetas familiares para prorratear cuotas automáticamente."
          action={
            esAdmin ? (
              <Button onClick={abrirCrear}>
                <Plus className="h-4 w-4" /> Cargar primera tarjeta
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Grid cols={2}>
          {tarjetas.map((t) => (
            <Card key={t.id} className={!t.activa ? "opacity-65" : undefined}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle>{t.nombre}</CardTitle>
                      <StatusBadge tone={t.activa ? "green" : "neutral"}>
                        {t.activa ? "Activa" : "Inactiva"}
                      </StatusBadge>
                    </div>
                    <CardDescription className="mt-1">
                      {t.marca} {t.ultimos4 ? `· terminada en •••• ${t.ultimos4}` : ""} · Cierre día {t.diaCierre} · Vence día {t.diaVencimiento}
                    </CardDescription>
                  </div>
                  <CreditCard className="h-5 w-5 text-primary shrink-0" />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-secondary/50 p-3">
                  <div>
                    <p className="text-[11px] text-muted-foreground font-semibold">
                      Resumen {t.periodoResumen}
                    </p>
                    <p className="text-lg font-extrabold tabular-money text-foreground">
                      {formatARS(t.totalResumenActual)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {t.cantidadCuotasActual} cuota(s) imputada(s)
                    </p>
                  </div>
                  <div className="border-l border-border pl-3">
                    <p className="text-[11px] text-muted-foreground font-semibold">
                      Proyección {t.periodoProximo}
                    </p>
                    <p className="text-lg font-extrabold tabular-money text-warm">
                      {formatARS(t.totalResumenProximo)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {t.cantidadCuotasProximo} cuota(s) proyectada(s)
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild size="sm">
                      <Link href={`/tarjetas/${t.id}?periodo=${t.periodoResumen}`}>
                        Ver resumen y cuotas <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    {t.activa ? (
                      <Button
                        size="sm"
                        variant="warm"
                        onClick={() => {
                          setGastoTarjetaId(t.id);
                          setOpenGasto(true);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" /> Cargar Gasto
                      </Button>
                    ) : null}
                  </div>
                  {esAdmin ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => abrirEditar(t)}
                        title="Editar tarjeta"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Editar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => void toggleActiva(t)}
                      >
                        <Power className="h-3.5 w-3.5" />
                        {t.activa ? "Desactivar" : "Reactivar"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        disabled={busy}
                        onClick={() => setDeleteTarget(t)}
                        title="Eliminar tarjeta"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </Grid>
      )}

      {/* MODAL NUEVA / EDITAR TARJETA */}
      <Dialog
        open={openNew}
        onOpenChange={(o) => {
          setOpenNew(o);
          if (!o) setEditTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editTarget ? `Editar Tarjeta · ${editTarget.nombre}` : "Nueva Tarjeta Familiar"}
            </DialogTitle>
            <DialogDescription>
              Nunca ingreses los 16 dígitos ni el código de seguridad; solo un alias y los últimos 4 dígitos opcionales.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleSaveTarjeta} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="tc-nombre">Alias / Banco</Label>
              <Input
                id="tc-nombre"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Visa Banco Nación"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tc-marca">Marca</Label>
                <select
                  id="tc-marca"
                  value={marca}
                  onChange={(e) =>
                    setMarca(
                      e.target.value as "Visa" | "Mastercard" | "Amex" | "Naranja" | "Otra"
                    )
                  }
                  className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="Visa">Visa</option>
                  <option value="Mastercard">Mastercard</option>
                  <option value="Amex">Amex</option>
                  <option value="Naranja">Naranja</option>
                  <option value="Otra">Otra</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tc-u4">Últimos 4 dígitos (opcional)</Label>
                <Input
                  id="tc-u4"
                  maxLength={4}
                  inputMode="numeric"
                  pattern="\d{4}"
                  value={ultimos4}
                  onChange={(e) => setUltimos4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="4821"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tc-cierre">Día de cierre (default 28)</Label>
                <Input
                  id="tc-cierre"
                  type="number"
                  min={1}
                  max={28}
                  required
                  value={diaCierre}
                  onChange={(e) => setDiaCierre(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tc-vto">Día de vencimiento</Label>
                <Input
                  id="tc-vto"
                  type="number"
                  min={1}
                  max={31}
                  required
                  value={diaVencimiento}
                  onChange={(e) => setDiaVencimiento(Number(e.target.value))}
                />
              </div>
            </div>
            <FormErrorBanner error={modalError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenNew(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                {busy
                  ? "Guardando..."
                  : editTarget
                    ? "Guardar Cambios"
                    : "Crear Tarjeta"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIÁLOGO CONFIRMAR ELIMINACIÓN DE TARJETA */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`¿Eliminar "${deleteTarget?.nombre ?? ""}"?`}
        description="Esta acción elimina definitivamente la tarjeta si no tiene gastos ni cuotas registradas. Si ya tiene historial, el sistema te indicará que la desactives para no perder registros."
        confirmLabel="Sí, eliminar tarjeta"
        destructive
        loading={busy}
        onConfirm={handleDeleteConfirm}
      />

      {/* MODAL REGISTRAR GASTO EXTERNO CON TARJETA (CON O SIN INTERÉS) */}
      <GastoTarjetaModal
        open={openGasto}
        onOpenChange={setOpenGasto}
        tarjetasActivas={tarjetasActivas.map((t) => ({
          id: t.id,
          nombre: t.nombre,
          marca: t.marca,
          ultimos4: t.ultimos4,
          diaCierre: t.diaCierre
        }))}
        defaultTarjetaId={gastoTarjetaId}
        onSuccess={(msg) => setFeedback({ type: "ok", text: msg })}
      />
    </Stack>
  );
}
