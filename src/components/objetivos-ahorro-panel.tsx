"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Plane,
  Home,
  Car,
  Shield,
  Laptop,
  Gift,
  GraduationCap,
  Heart,
  Target,
  Plus,
  Edit3,
  Trash2,
  Sparkles,
  CheckCircle2,
  Calendar,
  PiggyBank
} from "lucide-react";
import {
  actualizarObjetivoAhorroAction,
  crearObjetivoAhorroAction,
  eliminarObjetivoAhorroAction
} from "@/actions/sigfaf.actions";
import { formatARS, formatDateAR } from "@/lib/format";
import type { ObjetivoColor, ObjetivoIcono } from "@/schemas/objetivos.schema";
import type { ObjetivoAhorroDTO } from "@/services/objetivos.service";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  MoneyInput,
  StatusBadge
} from "@/components/primitives";

const ICON_OPTIONS: Array<{
  id: ObjetivoIcono;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "plane", label: "Vacaciones", Icon: Plane },
  { id: "home", label: "Casa / Hogar", Icon: Home },
  { id: "car", label: "Auto / Moto", Icon: Car },
  { id: "shield", label: "Emergencia", Icon: Shield },
  { id: "laptop", label: "Tecnología", Icon: Laptop },
  { id: "gift", label: "Regalo", Icon: Gift },
  { id: "graduation", label: "Estudios", Icon: GraduationCap },
  { id: "heart", label: "Salud / Familia", Icon: Heart },
  { id: "target", label: "Meta General", Icon: Target }
];

const COLOR_STYLES: Record<
  ObjetivoColor,
  {
    label: string;
    swatch: string;
    badgeBg: string;
    barGradient: string;
    glow: string;
  }
> = {
  emerald: {
    label: "Esmeralda",
    swatch: "#1E9E76",
    badgeBg: "bg-emerald-500/15 text-emerald-500 dark:text-emerald-300",
    barGradient: "from-[#1E9E76] via-[#27B88A] to-[#4ADE80]",
    glow: "shadow-[0_0_24px_-4px_rgba(30,158,118,0.65)]"
  },
  gold: {
    label: "Oro Champán",
    swatch: "#DFB162",
    badgeBg: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
    barGradient: "from-[#C68E35] via-[#DFB162] to-[#F4D28A]",
    glow: "shadow-[0_0_24px_-4px_rgba(223,177,98,0.65)]"
  },
  ocean: {
    label: "Océano",
    swatch: "#2B8A9E",
    badgeBg: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
    barGradient: "from-[#1D6B82] via-[#2B8A9E] to-[#56C2D6]",
    glow: "shadow-[0_0_24px_-4px_rgba(43,138,158,0.65)]"
  },
  terracotta: {
    label: "Terracota",
    swatch: "#D86928",
    badgeBg: "bg-orange-500/15 text-orange-600 dark:text-orange-300",
    barGradient: "from-[#B94E18] via-[#D86928] to-[#F2965C]",
    glow: "shadow-[0_0_24px_-4px_rgba(216,105,40,0.65)]"
  },
  violet: {
    label: "Ciruela",
    swatch: "#8B5CF6",
    badgeBg: "bg-violet-500/15 text-violet-600 dark:text-violet-300",
    barGradient: "from-[#6D28D9] via-[#8B5CF6] to-[#C084FC]",
    glow: "shadow-[0_0_24px_-4px_rgba(139,92,246,0.65)]"
  }
};

export function getObjetivoIconComponent(icono: string) {
  return ICON_OPTIONS.find((i) => i.id === icono)?.Icon ?? Target;
}

export function getObjetivoColorStyle(color: string) {
  return COLOR_STYLES[(color as ObjetivoColor) || "emerald"] ?? COLOR_STYLES.emerald;
}

/**
 * Tarjeta visual reutilizable de un Objetivo de Ahorro con barra animada de porcentaje.
 */
export function ObjetivoProgressCard({
  objetivo,
  onAportar,
  onEditar,
  onEliminar,
  compact = false
}: {
  objetivo: ObjetivoAhorroDTO;
  onAportar?: (obj: ObjetivoAhorroDTO) => void;
  onEditar?: (obj: ObjetivoAhorroDTO) => void;
  onEliminar?: (obj: ObjetivoAhorroDTO) => void;
  compact?: boolean;
}) {
  const Icon = getObjetivoIconComponent(objetivo.icono);
  const style = getObjetivoColorStyle(objetivo.color);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    const raf = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const barWidth = mounted ? Math.max(objetivo.porcentajeBarra > 0 ? 4 : 0, objetivo.porcentajeBarra) : 0;

  return (
    <Card
      className={`group overflow-hidden rounded-3xl transition-all duration-300 hover:-translate-y-0.5 ${
        objetivo.completado
          ? "border-[#DFB162]/60 ring-1 ring-[#DFB162]/25"
          : "border-border/80"
      }`}
    >
      <CardContent className={compact ? "p-4 space-y-3.5" : "p-5 space-y-4"}>
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105 ${style.badgeBg}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="font-editorial text-xl sm:text-2xl leading-tight text-foreground truncate">
                  {objetivo.nombre}
                </h3>
                {objetivo.completado ? (
                  <StatusBadge tone="green" className="text-[10px]">
                    <Sparkles className="h-3 w-3" /> ¡Meta cumplida!
                  </StatusBadge>
                ) : null}
              </div>
              {objetivo.descripcion ? (
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {objetivo.descripcion}
                </p>
              ) : objetivo.fechaLimite ? (
                <p className="text-[11px] text-muted-foreground mt-0.5 inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-warm" /> Meta:{" "}
                  {formatDateAR(objetivo.fechaLimite)}
                </p>
              ) : null}
            </div>
          </div>

          {/* Porcentaje grande destacado */}
          <div className="text-right shrink-0">
            <div
              className={`font-editorial text-2xl sm:text-3xl leading-none tabular-money ${
                objetivo.completado ? "text-[#DFB162]" : "text-foreground"
              }`}
            >
              {objetivo.porcentaje.toFixed(objetivo.porcentaje % 1 === 0 ? 0 : 1)}%
            </div>
            <div className="eyebrow-mono text-muted-foreground mt-1">
              COMPLETADO
            </div>
          </div>
        </div>

        {/* BARRA DE CARGA DE PORCENTAJE ANIMADA */}
        <div className="space-y-2">
          <div className="relative h-3.5 w-full rounded-full bg-secondary/90 overflow-hidden border border-border/60 p-[2px]">
            <div
              className={`goal-bar-fill h-full rounded-full bg-gradient-to-r ${style.barGradient} ${
                objetivo.porcentajeBarra > 0 ? style.glow : ""
              }`}
              style={{ width: `${barWidth}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-money">
            <span className="font-bold text-foreground">
              {formatARS(objetivo.montoAcumulado)}{" "}
              <span className="font-normal text-muted-foreground">
                de {formatARS(objetivo.montoObjetivo)}
              </span>
            </span>
            <span className="text-muted-foreground">
              {objetivo.completado ? (
                <span className="text-emerald-500 font-semibold inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Objetivo alcanzado
                </span>
              ) : (
                <>Faltan {formatARS(objetivo.faltante)}</>
              )}
            </span>
          </div>
        </div>

        {/* Acciones (solo cuando se proveen callbacks CRUD / Aporte) */}
        {onAportar || onEditar || onEliminar ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
            {onAportar ? (
              <Button
                type="button"
                size="sm"
                variant="default"
                onClick={() => onAportar(objetivo)}
                className="rounded-full"
              >
                <PiggyBank className="h-3.5 w-3.5" /> Destinar ahorro
              </Button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-1">
              {onEditar ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => onEditar(objetivo)}
                  className="h-8 px-2.5 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Editar
                </Button>
              ) : null}
              {onEliminar ? (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => onEliminar(objetivo)}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  title="Eliminar objetivo"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

/**
 * Panel CRUD completo de Objetivos de Ahorro (Crear, Editar, Eliminar + Destinar Ahorro).
 */
export function ObjetivosAhorroPanel({
  objetivos,
  onAportarObjetivo,
  onFeedback
}: {
  objetivos: ObjetivoAhorroDTO[];
  onAportarObjetivo?: (objetivo: ObjetivoAhorroDTO) => void;
  onFeedback?: (msg: { type: "ok" | "err"; text: string }) => void;
}) {
  const router = useRouter();
  const [openModal, setOpenModal] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<ObjetivoAhorroDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<ObjetivoAhorroDTO | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [modalError, setModalError] = React.useState<string | null>(null);

  const [nombre, setNombre] = React.useState("");
  const [descripcion, setDescripcion] = React.useState("");
  const [icono, setIcono] = React.useState<ObjetivoIcono>("plane");
  const [color, setColor] = React.useState<ObjetivoColor>("emerald");
  const [montoObjetivo, setMontoObjetivo] = React.useState(0);
  const [fechaLimite, setFechaLimite] = React.useState("");

  function abrirCrear() {
    setEditTarget(null);
    setModalError(null);
    setNombre("");
    setDescripcion("");
    setIcono("plane");
    setColor("emerald");
    setMontoObjetivo(0);
    setFechaLimite("");
    setOpenModal(true);
  }

  function abrirEditar(obj: ObjetivoAhorroDTO) {
    setEditTarget(obj);
    setModalError(null);
    setNombre(obj.nombre);
    setDescripcion(obj.descripcion ?? "");
    setIcono(obj.icono);
    setColor(obj.color);
    setMontoObjetivo(obj.montoObjetivo);
    setFechaLimite(obj.fechaLimite ?? "");
    setOpenModal(true);
  }

  async function handleGuardar(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    setBusy(true);

    const payload = {
      nombre,
      descripcion: descripcion.trim() || null,
      icono,
      color,
      montoObjetivo,
      fechaLimite: fechaLimite.trim() || null
    };

    const res = editTarget
      ? await actualizarObjetivoAhorroAction(editTarget.id, payload)
      : await crearObjetivoAhorroAction(payload);

    setBusy(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }

    setOpenModal(false);
    setEditTarget(null);
    onFeedback?.({
      type: "ok",
      text: editTarget
        ? `Objetivo "${nombre}" actualizado correctamente.`
        : `Objetivo de ahorro "${nombre}" creado. Ya podés seleccionarlo al ahorrar.`
    });
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    const res = await eliminarObjetivoAhorroAction(deleteTarget.id);
    setBusy(false);
    if (!res.ok) {
      setDeleteTarget(null);
      onFeedback?.({ type: "err", text: res.error.message });
      return;
    }
    const deletedName = deleteTarget.nombre;
    setDeleteTarget(null);
    onFeedback?.({
      type: "ok",
      text: `Objetivo "${deletedName}" eliminado. Sus aportes anteriores se conservaron en tu Fondo General.`
    });
    router.refresh();
  }

  const totalMetas = objetivos.reduce((a, o) => a + o.montoObjetivo, 0);
  const totalAcumuladoMetas = objetivos.reduce((a, o) => a + o.montoAcumulado, 0);
  const pctGlobal =
    totalMetas > 0 ? Math.min(100, Math.round((totalAcumuladoMetas / totalMetas) * 1000) / 10) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-warm" />
            <span className="eyebrow-mono text-warm">
              METAS PERSONALES Y FAMILIARES
            </span>
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-normal text-foreground mt-0.5">
            Objetivos de Ahorro
          </h2>
          <p className="text-xs text-muted-foreground">
            Creá todos los objetivos que quieras (ej. Vacaciones, Auto, Fondo de Emergencia) y elegí a cuál destinar tu ahorro cada mes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {objetivos.length > 0 ? (
            <StatusBadge tone="teal" className="tabular-money">
              Progreso global: {pctGlobal}%
            </StatusBadge>
          ) : null}
          <Button size="sm" variant="warm" onClick={abrirCrear}>
            <Plus className="h-4 w-4" /> Nuevo Objetivo
          </Button>
        </div>
      </div>

      {objetivos.length === 0 ? (
        <EmptyState
          icon={<Target className="h-5 w-5 text-warm" />}
          title="Todavía no creaste objetivos de ahorro"
          description="Creá tu primera meta (por ejemplo: Vacaciones, Auto o Renovación de casa) para ver tu barra de progreso porcentual cargarse mes a mes."
          action={
            <Button onClick={abrirCrear} variant="warm">
              <Plus className="h-4 w-4" /> Crear mi primer objetivo
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
          {objetivos.map((obj) => (
            <ObjetivoProgressCard
              key={obj.id}
              objetivo={obj}
              onAportar={onAportarObjetivo}
              onEditar={abrirEditar}
              onEliminar={(o) => setDeleteTarget(o)}
            />
          ))}
        </div>
      )}

      {/* MODAL CREAR / EDITAR OBJETIVO */}
      <Dialog
        open={openModal}
        onOpenChange={(o) => {
          setOpenModal(o);
          if (!o) setModalError(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editTarget ? `Editar Objetivo · ${editTarget.nombre}` : "Nuevo Objetivo de Ahorro"}
            </DialogTitle>
            <DialogDescription>
              Definí cuánto querés juntar y elegí un ícono y color. Al ahorrar cada mes podrás seleccionar este destino.
            </DialogDescription>
          </DialogHeader>

          <form noValidate onSubmit={handleGuardar} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="obj-nom">Nombre del objetivo</Label>
              <Input
                id="obj-nom"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Vacaciones en Bariloche"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="obj-meta">Monto meta (ARS)</Label>
                <MoneyInput
                  id="obj-meta"
                  valueCentavos={montoObjetivo}
                  onChangeCentavos={setMontoObjetivo}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="obj-fecha">Fecha objetivo (opcional)</Label>
                <Input
                  id="obj-fecha"
                  type="date"
                  value={fechaLimite}
                  onChange={(e) => setFechaLimite(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="obj-desc">Descripción corta (opcional)</Label>
              <Input
                id="obj-desc"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Ej: Pasajes, cabaña y excursiones en verano"
              />
            </div>

            {/* Selector de ícono */}
            <div className="space-y-1.5">
              <Label>Ícono</Label>
              <div className="grid grid-cols-3 gap-1.5">
                {ICON_OPTIONS.map((opt) => {
                  const Ic = opt.Icon;
                  const active = icono === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setIcono(opt.id)}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
                        active
                          ? "border-primary bg-primary/15 text-foreground"
                          : "border-border bg-background/60 text-muted-foreground hover:bg-secondary"
                      }`}
                    >
                      <Ic className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selector de color de la barra */}
            <div className="space-y-1.5">
              <Label>Color de la barra de progreso</Label>
              <div className="flex flex-wrap items-center gap-2">
                {(Object.keys(COLOR_STYLES) as ObjetivoColor[]).map((cKey) => {
                  const c = COLOR_STYLES[cKey];
                  const active = color === cKey;
                  return (
                    <button
                      key={cKey}
                      type="button"
                      onClick={() => setColor(cKey)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                        active
                          ? "border-foreground bg-secondary text-foreground"
                          : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: c.swatch }}
                      />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <FormErrorBanner error={modalError} />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpenModal(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                {busy
                  ? "Guardando..."
                  : editTarget
                    ? "Guardar Cambios"
                    : "Crear Objetivo"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIÁLOGO CONFIRMAR ELIMINACIÓN */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`¿Eliminar "${deleteTarget?.nombre ?? ""}"?`}
        description="El objetivo se quitará de tu lista. Toda la plata que ya hayas ahorrado en él se conserva intacta en tu Fondo de Ahorros General."
        confirmLabel="Sí, eliminar objetivo"
        destructive
        loading={busy}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
