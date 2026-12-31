"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Power,
  AlertCircle,
  CheckCircle2
} from "lucide-react";
import {
  actualizarCategoriaAction,
  crearCategoriaAction
} from "@/actions/sigfaf.actions";
import { getMercaderiaMedia, MODULE_BANNERS } from "@/lib/mercaderia-media";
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
import { FormErrorBanner, PageHeader, Stack, StatusBadge } from "@/components/primitives";

interface CategoriaRow {
  id: number;
  nombre: string;
  orden: number;
  activa: boolean;
  cantidadProductosActivos: number;
}

export function CategoriasClient({
  categorias
}: {
  categorias: CategoriaRow[];
}) {
  const router = useRouter();
  const [openNew, setOpenNew] = React.useState(false);
  const [nombre, setNombre] = React.useState("");
  const [orden, setOrden] = React.useState(categorias.length + 1);
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalError, setModalError] = React.useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setModalError(null);
    const res = await crearCategoriaAction({ nombre, orden: Number(orden) });
    setBusy(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }
    setNombre("");
    setOpenNew(false);
    setFeedback({ type: "ok", text: "Categoría creada correctamente." });
    router.refresh();
  }

  async function toggleActiva(c: CategoriaRow) {
    setBusy(true);
    setFeedback(null);
    const res = await actualizarCategoriaAction(c.id, { activa: !c.activa });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setFeedback({
      type: "ok",
      text: c.activa ? `Categoría "${c.nombre}" desactivada.` : `Categoría "${c.nombre}" reactivada.`
    });
    router.refresh();
  }

  return (
    <Stack gap="lg">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/stock">
            <ArrowLeft className="h-4 w-4" /> Volver a Alacena
          </Link>
        </Button>
      </div>

      <PageHeader
        image={MODULE_BANNERS.categorias.src}
        imageAlt={MODULE_BANNERS.categorias.alt}
        eyebrow="RUBROS DE MERCADERÍA · ALACENA"
        title="Categorías de Alacena"
        description="Organizá los rubros de compra y stock. No se pueden desactivar categorías que posean productos activos."
        actions={
          <Button onClick={() => setOpenNew(true)}>
            <Plus className="h-4 w-4" /> Nueva Categoría
          </Button>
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

      {/* GALERÍA VISUAL FOTOGRÁFICA DE CATEGORÍAS DE MERCADERÍA */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger-children">
        {categorias.map((c) => {
          const media = getMercaderiaMedia(c.nombre, c.nombre);
          return (
            <Card
              key={c.id}
              className={`group overflow-hidden rounded-3xl transition-colors hover:border-primary/45 ${
                !c.activa ? "opacity-60" : ""
              }`}
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={media.src}
                  alt={c.nombre}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent"
                />
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-black/70 border border-white/15 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] text-[#DFB162]">
                    #{String(c.orden).padStart(2, "0")}
                  </span>
                  <StatusBadge tone={c.activa ? "green" : "neutral"} className="text-[10px]">
                    {c.activa ? "Activa" : "Inactiva"}
                  </StatusBadge>
                </div>
              </div>
              <CardContent className="px-5 pb-5 pt-2 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-editorial text-2xl leading-tight text-foreground truncate">
                    {c.nombre}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 tabular-money">
                    <strong className="text-foreground">{c.cantidadProductosActivos}</strong> producto(s) activo(s)
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => void toggleActiva(c)}
                  className="shrink-0"
                >
                  <Power className="h-3.5 w-3.5" />
                  {c.activa ? "Desactivar" : "Reactivar"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog
        open={openNew}
        onOpenChange={(o) => {
          setOpenNew(o);
          if (!o) setModalError(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva Categoría</DialogTitle>
            <DialogDescription>El nombre debe ser único dentro de la alacena familiar.</DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cat-nom">Nombre</Label>
              <Input
                id="cat-nom"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Congelados"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-ord">Orden de aparición</Label>
              <Input
                id="cat-ord"
                type="number"
                min={1}
                required
                value={orden}
                onChange={(e) => setOrden(Number(e.target.value))}
              />
            </div>
            <FormErrorBanner error={modalError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenNew(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                Crear Categoría
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Stack>
  );
}
