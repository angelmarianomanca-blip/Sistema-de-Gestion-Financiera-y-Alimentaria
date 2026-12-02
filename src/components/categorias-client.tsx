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

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-secondary/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-center font-bold">Orden</th>
                <th className="px-4 py-3 text-left font-bold">Categoría</th>
                <th className="px-4 py-3 text-center font-bold">Productos activos</th>
                <th className="px-4 py-3 text-left font-bold">Estado</th>
                <th className="px-4 py-3 text-right font-bold">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {categorias.map((c) => (
                <tr key={c.id} className={!c.activa ? "opacity-60" : undefined}>
                  <td className="px-4 py-3 text-center font-mono text-xs">{c.orden}</td>
                  <td className="px-4 py-3 font-bold">{c.nombre}</td>
                  <td className="px-4 py-3 text-center tabular-money font-semibold">
                    {c.cantidadProductosActivos}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={c.activa ? "green" : "neutral"}>
                      {c.activa ? "Activa" : "Inactiva"}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void toggleActiva(c)}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {c.activa ? "Desactivar" : "Reactivar"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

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
