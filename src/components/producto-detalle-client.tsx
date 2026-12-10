"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Minus,
  Plus,
  SlidersHorizontal,
  Edit3,
  Power,
  AlertCircle,
  CheckCircle2
} from "lucide-react";
import {
  actualizarProductoAction,
  movimientoStockAction
} from "@/actions/sigfaf.actions";
import { formatARS, formatDateTimeAR } from "@/lib/format";
import { getMercaderiaMedia } from "@/lib/mercaderia-media";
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
  Grid,
  MoneyInput,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";

interface ProductoDetalleProps {
  producto: {
    id: number;
    codigo: string;
    nombre: string;
    categoriaId: number;
    categoriaNombre: string;
    existencia: number;
    stockMinimo: number;
    ultimoPrecio: number;
    habitualSuper: boolean;
    activo: boolean;
    semaforo: "rojo" | "amarillo" | "verde";
    semaforoLabel: string;
  };
  movimientos: {
    data: Array<{
      id: number;
      fecha: string;
      tipo: string;
      cantidad: number;
      existenciaResultante: number;
      motivo: string;
      usuarioNombre: string;
    }>;
    page: number;
    pageSize: number;
    total: number;
  };
  categorias: Array<{ id: number; nombre: string }>;
  puedeEditar: boolean;
}

const TIPO_LABEL: Record<string, { label: string; tone: "green" | "amber" | "red" | "teal" | "neutral" }> = {
  compra_super: { label: "Compra Súper", tone: "green" },
  consumo: { label: "Consumo diario", tone: "amber" },
  ajuste_alacena: { label: "Ajuste alacena", tone: "teal" },
  stock_inicial: { label: "Stock inicial", tone: "neutral" },
  anulacion_compra: { label: "Anulación compra", tone: "red" }
};

export function ProductoDetalleClient({
  producto,
  movimientos,
  categorias,
  puedeEditar
}: ProductoDetalleProps) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalError, setModalError] = React.useState<string | null>(null);

  const [openEdit, setOpenEdit] = React.useState(false);
  const [nombre, setNombre] = React.useState(producto.nombre);
  const [categoriaId, setCategoriaId] = React.useState(producto.categoriaId);
  const [stockMinimo, setStockMinimo] = React.useState(producto.stockMinimo);
  const [ultimoPrecio, setUltimoPrecio] = React.useState(producto.ultimoPrecio);
  const [habitualSuper, setHabitualSuper] = React.useState(producto.habitualSuper);

  const [openAjuste, setOpenAjuste] = React.useState(false);
  const [nuevaExistencia, setNuevaExistencia] = React.useState(producto.existencia);
  const [motivoAjuste, setMotivoAjuste] = React.useState("Recuento físico en alacena");

  const semTone =
    producto.semaforo === "rojo"
      ? "red"
      : producto.semaforo === "amarillo"
        ? "amber"
        : "green";

  async function descontarUno() {
    setBusy(true);
    setFeedback(null);
    const res = await movimientoStockAction(producto.id, {
      tipo: "consumo",
      cantidad: 1,
      motivo: "Consumo diario registrado desde ficha"
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setFeedback({ type: "ok", text: "Consumo registrado correctamente." });
    router.refresh();
  }

  async function guardarAjuste(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setModalError(null);
    const res = await movimientoStockAction(producto.id, {
      tipo: "ajuste_alacena",
      nuevaExistenciaReal: Number(nuevaExistencia),
      motivo: motivoAjuste
    });
    setBusy(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }
    setOpenAjuste(false);
    setFeedback({ type: "ok", text: "Ajuste físico guardado sin impacto financiero." });
    router.refresh();
  }

  async function guardarMetadatos(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setModalError(null);
    // Nunca enviamos `existencia` (Regla 2)
    const res = await actualizarProductoAction(producto.id, {
      nombre,
      categoriaId: Number(categoriaId),
      stockMinimo: Number(stockMinimo),
      ultimoPrecio,
      habitualSuper
    });
    setBusy(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }
    setOpenEdit(false);
    setFeedback({ type: "ok", text: "Metadatos del producto actualizados." });
    router.refresh();
  }

  async function toggleActivo() {
    setBusy(true);
    setFeedback(null);
    const res = await actualizarProductoAction(producto.id, {
      activo: !producto.activo
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setFeedback({
      type: "ok",
      text: producto.activo ? "Producto dado de baja lógica." : "Producto reactivado."
    });
    router.refresh();
  }

  const totalPages = Math.max(1, Math.ceil(movimientos.total / movimientos.pageSize));
  const media = getMercaderiaMedia(producto.nombre, producto.categoriaNombre);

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
        image={media.src}
        imageAlt={producto.nombre}
        eyebrow={`FICHA DE MERCADERÍA · ${producto.codigo}`}
        title={producto.nombre}
        description={`Categoría ${producto.categoriaNombre} · ${producto.habitualSuper ? "Habitual de Súper" : "Ocasional"}`}
        badge={<StatusBadge tone={semTone}>{producto.semaforoLabel}</StatusBadge>}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              className="bg-black/35 border-white/20 text-[#F1F5F2] hover:bg-white/15"
              disabled={busy || producto.existencia <= 0}
              onClick={() => void descontarUno()}
            >
              <Minus className="h-4 w-4" /> Consumir 1
            </Button>
            {puedeEditar ? (
              <>
                <Button
                  variant="warm"
                  size="sm"
                  onClick={() => {
                    setNuevaExistencia(producto.existencia);
                    setOpenAjuste(true);
                  }}
                >
                  <SlidersHorizontal className="h-4 w-4" /> Ajuste Rápido
                </Button>
                <Button size="sm" onClick={() => setOpenEdit(true)}>
                  <Edit3 className="h-4 w-4" /> Editar ficha
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="bg-black/35 border-white/20 text-[#F1F5F2] hover:bg-white/15"
                  disabled={busy}
                  onClick={() => void toggleActivo()}
                >
                  <Power className="h-4 w-4" />{" "}
                  {producto.activo ? "Dar de baja" : "Reactivar"}
                </Button>
              </>
            ) : null}
          </>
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

      <Grid cols={3}>
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <span className="eyebrow-mono text-muted-foreground">01 · Existencia actual</span>
            <CardTitle className="font-editorial text-4xl font-normal tabular-money pt-1">
              {producto.existencia} u.
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <span className="eyebrow-mono text-muted-foreground">02 · Stock mínimo</span>
            <CardTitle className="font-editorial text-4xl font-normal tabular-money text-warm pt-1">
              {producto.stockMinimo} u.
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <span className="eyebrow-mono text-muted-foreground">03 · Último precio ref.</span>
            <CardTitle className="font-editorial text-4xl font-normal tabular-money text-primary pt-1">
              {formatARS(producto.ultimoPrecio)}
            </CardTitle>
          </CardHeader>
        </Card>
      </Grid>

      <Card>
        <CardHeader>
          <CardTitle>Historial Auditable de Movimientos ({movimientos.total})</CardTitle>
          <CardDescription>
            La suma de todos los movimientos coincide siempre exactamente con la existencia actual (Invariante Stock).
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-y border-border bg-secondary/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-bold">Fecha y hora</th>
                <th className="px-4 py-3 text-left font-bold">Tipo</th>
                <th className="px-4 py-3 text-left font-bold">Motivo</th>
                <th className="px-4 py-3 text-left font-bold">Usuario</th>
                <th className="px-4 py-3 text-right font-bold">Delta</th>
                <th className="px-4 py-3 text-right font-bold">Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {movimientos.data.map((m) => {
                const meta = TIPO_LABEL[m.tipo] ?? { label: m.tipo, tone: "neutral" as const };
                return (
                  <tr key={m.id}>
                    <td className="px-4 py-2.5 text-xs tabular-money text-muted-foreground">
                      {formatDateTimeAR(m.fecha)}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                    </td>
                    <td className="px-4 py-2.5 text-xs">{m.motivo}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {m.usuarioNombre}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-bold tabular-money ${
                        m.cantidad >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-warm"
                      }`}
                    >
                      {m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold tabular-money">
                      {m.existenciaResultante}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {totalPages > 1 ? (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border text-xs">
              <span>
                Página {movimientos.page} de {totalPages}
              </span>
              <div className="flex gap-2">
                {movimientos.page > 1 ? (
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/stock/${producto.id}?page=${movimientos.page - 1}`}>
                      Anterior
                    </Link>
                  </Button>
                ) : null}
                {movimientos.page < totalPages ? (
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/stock/${producto.id}?page=${movimientos.page + 1}`}>
                      Siguiente
                    </Link>
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* MODAL AJUSTE */}
      <Dialog open={openAjuste} onOpenChange={setOpenAjuste}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajuste Rápido de Alacena</DialogTitle>
            <DialogDescription>
              Corrige el stock físico sin generar movimiento financiero.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={guardarAjuste} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="det-aj">Nueva existencia real</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-10 p-0"
                  onClick={() => setNuevaExistencia((v) => Math.max(0, v - 1))}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Input
                  id="det-aj"
                  type="number"
                  min={0}
                  value={nuevaExistencia}
                  onChange={(e) => setNuevaExistencia(Math.max(0, Number(e.target.value)))}
                  className="text-center font-bold tabular-money"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-10 p-0"
                  onClick={() => setNuevaExistencia((v) => v + 1)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="det-aj-mot">Motivo</Label>
              <Input
                id="det-aj-mot"
                required
                value={motivoAjuste}
                onChange={(e) => setMotivoAjuste(e.target.value)}
              />
            </div>
            <FormErrorBanner error={modalError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenAjuste(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                Guardar Ajuste
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL EDITAR FICHA */}
      <Dialog
        open={openEdit}
        onOpenChange={(o) => {
          setOpenEdit(o);
          if (!o) setModalError(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Metadatos del Producto</DialogTitle>
            <DialogDescription>
              Las existencias solo se modifican mediante consumos, compras o ajustes auditables.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={guardarMetadatos} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ed-nom">Nombre</Label>
              <Input
                id="ed-nom"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ed-cat">Categoría</Label>
                <select
                  id="ed-cat"
                  value={categoriaId}
                  onChange={(e) => setCategoriaId(Number(e.target.value))}
                  className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ed-min">Stock mínimo</Label>
                <Input
                  id="ed-min"
                  type="number"
                  min={0}
                  value={stockMinimo}
                  onChange={(e) => setStockMinimo(Math.max(0, Number(e.target.value)))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-pre">Último precio de referencia</Label>
              <MoneyInput
                id="ed-pre"
                valueCentavos={ultimoPrecio}
                onChangeCentavos={setUltimoPrecio}
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={habitualSuper}
                onChange={(e) => setHabitualSuper(e.target.checked)}
                className="h-4 w-4 rounded accent-primary"
              />
              <span>Habitual en Modo Supermercado</span>
            </label>
            <FormErrorBanner error={modalError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenEdit(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                Guardar Cambios
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Stack>
  );
}
