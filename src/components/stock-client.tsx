"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Minus,
  SlidersHorizontal,
  Tag,
  Package,
  AlertCircle,
  CheckCircle2,
  Info,
  ShoppingCart
} from "lucide-react";
import {
  crearProductoAction,
  movimientoStockAction
} from "@/actions/sigfaf.actions";
import { formatARS, getStockSemaforo } from "@/lib/format";
import { getMercaderiaMedia, MODULE_BANNERS } from "@/lib/mercaderia-media";
import type { ProductoDTO } from "@/services/productos.service";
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
  EmptyState,
  FormErrorBanner,
  MoneyInput,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";

interface CategoriaSimple {
  id: number;
  nombre: string;
  orden: number;
  activa: boolean;
  cantidadProductosActivos: number;
}

export function StockClient({
  productos,
  categorias,
  puedeGestionarCatalogo
}: {
  productos: ProductoDTO[];
  categorias: CategoriaSimple[];
  puedeGestionarCatalogo: boolean;
}) {
  const router = useRouter();
  const [localProductos, setLocalProductos] = React.useState<ProductoDTO[]>(productos);
  React.useEffect(() => {
    setLocalProductos(productos);
  }, [productos]);

  const [query, setQuery] = React.useState("");
  const deferredQuery = React.useDeferredValue(query);
  const [catId, setCatId] = React.useState<number | "all">("all");
  const [soloFaltantes, setSoloFaltantes] = React.useState(false);

  const [busyId, setBusyId] = React.useState<number | null>(null);
  const [busyModal, setBusyModal] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalError, setModalError] = React.useState<string | null>(null);

  // Modal Ajuste Rápido de Alacena
  const [ajusteTarget, setAjusteTarget] = React.useState<ProductoDTO | null>(null);
  const [nuevaExistencia, setNuevaExistencia] = React.useState(0);
  const [ajusteMotivo, setAjusteMotivo] = React.useState("Recuento físico en alacena");

  // Modal Nuevo Producto
  const [openNew, setOpenNew] = React.useState(false);
  const [newNombre, setNewNombre] = React.useState("");
  const [newCodigo, setNewCodigo] = React.useState("");
  const [newCatId, setNewCatId] = React.useState<number>(categorias[0]?.id ?? 0);
  const [newMin, setNewMin] = React.useState(2);
  const [newStockInit, setNewStockInit] = React.useState(0);
  const [newPrecio, setNewPrecio] = React.useState(0);
  const [newHabitual, setNewHabitual] = React.useState(true);

  const filtrados = React.useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return localProductos.filter((p) => {
      if (catId !== "all" && p.categoriaId !== catId) return false;
      if (soloFaltantes && p.semaforo !== "rojo") return false;
      if (
        q &&
        !p.nombre.toLowerCase().includes(q) &&
        !p.codigo.toLowerCase().includes(q) &&
        !p.categoriaNombre.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [localProductos, deferredQuery, catId, soloFaltantes]);

  const faltantesTotal = localProductos.filter((p) => p.semaforo === "rojo").length;

  async function handleConsumoRapido(p: ProductoDTO) {
    if (p.existencia <= 0) return;
    const prevSnapshot = localProductos;
    const nextExistencia = Math.max(0, p.existencia - 1);
    const nextSem = getStockSemaforo(nextExistencia, p.stockMinimo);

    // Actualización optimista 0ms: el usuario ve el descuento instantáneamente al tocar "-"
    setLocalProductos((prev) =>
      prev.map((item) =>
        item.id === p.id
          ? {
              ...item,
              existencia: nextExistencia,
              semaforo: nextSem.estado,
              semaforoLabel: nextSem.label
            }
          : item
      )
    );
    setBusyId(p.id);
    setFeedback(null);

    const res = await movimientoStockAction(p.id, {
      tipo: "consumo",
      cantidad: 1,
      motivo: "Consumo diario en cocina"
    });
    setBusyId(null);
    if (!res.ok) {
      setLocalProductos(prevSnapshot);
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setFeedback({
      type: "ok",
      text: `Se descontó 1 unidad de ${p.nombre}. Existencia actual: ${res.data.existenciaResultante}.`
    });
    router.refresh();
  }

  async function handleSumarRapido(p: ProductoDTO) {
    const prevSnapshot = localProductos;
    const nextExistencia = p.existencia + 1;
    const nextSem = getStockSemaforo(nextExistencia, p.stockMinimo);

    // Actualización optimista 0ms al tocar "+"
    setLocalProductos((prev) =>
      prev.map((item) =>
        item.id === p.id
          ? {
              ...item,
              existencia: nextExistencia,
              semaforo: nextSem.estado,
              semaforoLabel: nextSem.label
            }
          : item
      )
    );
    setBusyId(p.id);
    setFeedback(null);

    const res = await movimientoStockAction(p.id, {
      tipo: "ajuste_alacena",
      nuevaExistenciaReal: nextExistencia,
      motivo: "Reposición rápida en alacena (+1)"
    });
    setBusyId(null);
    if (!res.ok) {
      setLocalProductos(prevSnapshot);
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setFeedback({
      type: "ok",
      text: `Se sumó 1 unidad a ${p.nombre}. Existencia actual: ${res.data.existenciaResultante}.`
    });
    router.refresh();
  }

  function openAjuste(p: ProductoDTO) {
    setModalError(null);
    setAjusteTarget(p);
    setNuevaExistencia(p.existencia);
    setAjusteMotivo("Recuento físico en alacena");
  }

  async function handleSubmitAjuste(e: React.FormEvent) {
    e.preventDefault();
    if (!ajusteTarget) return;
    setBusyModal(true);
    setFeedback(null);
    setModalError(null);
    const res = await movimientoStockAction(ajusteTarget.id, {
      tipo: "ajuste_alacena",
      nuevaExistenciaReal: Number(nuevaExistencia),
      motivo: ajusteMotivo
    });
    setBusyModal(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }
    const nombre = ajusteTarget.nombre;
    setAjusteTarget(null);
    setFeedback({
      type: "ok",
      text: `Ajuste físico de ${nombre} aplicado (sin impacto financiero). Existencia actual: ${res.data.existenciaResultante}.`
    });
    router.refresh();
  }

  async function handleSubmitNuevo(e: React.FormEvent) {
    e.preventDefault();
    setBusyModal(true);
    setFeedback(null);
    setModalError(null);
    const payload: Record<string, unknown> = {
      nombre: newNombre,
      categoriaId: Number(newCatId),
      stockMinimo: Number(newMin),
      stockInicial: Number(newStockInit),
      ultimoPrecio: newPrecio,
      habitualSuper: newHabitual
    };
    if (newCodigo.trim()) {
      payload.codigo = newCodigo.trim();
    }
    const res = await crearProductoAction(payload);
    setBusyModal(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }
    setNewNombre("");
    setNewCodigo("");
    setNewStockInit(0);
    setNewPrecio(0);
    setOpenNew(false);
    setFeedback({ type: "ok", text: `Producto "${res.data.nombre}" creado correctamente.` });
    router.refresh();
  }

  return (
    <Stack gap="lg">
      <PageHeader
        image={MODULE_BANNERS.alacena.src}
        imageAlt={MODULE_BANNERS.alacena.alt}
        eyebrow="ALACENA FAMILIAR · CONTROL POR UNIDADES"
        title="Alacena y Stock Familiar"
        description="Registrá consumos diarios con un toque o realizá ajustes físicos sin afectar las finanzas del mes."
        badge={
          <StatusBadge tone={faltantesTotal > 0 ? "red" : "green"} className="tabular-money">
            {faltantesTotal} faltante(s)
          </StatusBadge>
        }
        actions={
          <>
            <Button asChild variant="warm" size="sm">
              <Link href="/supermercado">
                <ShoppingCart className="h-4 w-4" /> Modo Súper
              </Link>
            </Button>
            {puedeGestionarCatalogo ? (
              <>
                <Button asChild variant="outline" size="sm" className="bg-black/35 border-white/20 text-[#F1F5F2] hover:bg-white/15">
                  <Link href="/stock/categorias">
                    <Tag className="h-4 w-4" /> Categorías
                  </Link>
                </Button>
                <Button size="sm" onClick={() => setOpenNew(true)}>
                  <Plus className="h-4 w-4" /> Nuevo Producto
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

      {/* BUSCADOR + FILTROS TÁCTILES */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar producto por nombre o código (ej: Leche, Yerba, LAC-001)..."
              className="pl-9 h-11"
            />
          </div>
          <Button
            type="button"
            variant={soloFaltantes ? "destructive" : "outline"}
            className="h-11 shrink-0"
            onClick={() => setSoloFaltantes((v) => !v)}
          >
            Solo Faltantes ({faltantesTotal})
          </Button>
        </div>

        {/* CHIPS VISUALES SCROLLABLES DE CATEGORÍA CON MINIATURA */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setCatId("all")}
            className={`shrink-0 inline-flex items-center gap-2 rounded-full pl-3.5 pr-4 py-1.5 text-xs font-bold border transition-all active:scale-95 ${
              catId === "all"
                ? "bg-primary text-primary-foreground border-primary shadow-sm"
                : "bg-card text-muted-foreground border-border hover:bg-secondary hover:text-foreground"
            }`}
          >
            <span>Todas ({localProductos.length})</span>
          </button>
          {categorias.map((c) => {
            const catMedia = getMercaderiaMedia(c.nombre, c.nombre);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCatId(c.id)}
                className={`shrink-0 inline-flex items-center gap-2 rounded-full pl-1.5 pr-3.5 py-1 text-xs font-bold border transition-all active:scale-95 ${
                  catId === c.id
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-card text-muted-foreground border-border hover:bg-secondary hover:text-foreground"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={catMedia.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-6 w-6 rounded-full object-cover border border-white/20 shrink-0"
                />
                <span>
                  {c.nombre} ({c.cantidadProductosActivos})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* LISTA / GRILLA DE PRODUCTOS CON BOTONES TÁCTILES 44x44 */}
      {filtrados.length === 0 ? (
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title="No encontramos productos con esos filtros"
          description="Probá limpiar la búsqueda o cambiar la categoría seleccionada."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 stagger-children">
          {filtrados.map((p) => {
            const tone =
              p.semaforo === "rojo"
                ? "red"
                : p.semaforo === "amarillo"
                  ? "amber"
                  : "green";
            const isBusy = busyId === p.id;
            const media = getMercaderiaMedia(p.nombre, p.categoriaNombre);
            return (
              <Card key={p.id} className="overflow-hidden group hover:border-primary/40 transition-colors">
                <CardContent className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <Link
                      href={`/stock/${p.id}`}
                      className="relative h-16 w-16 sm:h-[70px] sm:w-[82px] shrink-0 rounded-2xl overflow-hidden border border-border/80 bg-secondary"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={media.src}
                        alt={p.nombre}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span
                        className={`absolute top-1.5 left-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-black/60 ${
                          p.semaforo === "rojo"
                            ? "bg-red-500"
                            : p.semaforo === "amarillo"
                              ? "bg-amber-400"
                              : "bg-emerald-400"
                        }`}
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/stock/${p.id}`}
                          className="font-bold text-sm text-foreground hover:text-primary hover:underline truncate"
                        >
                          {p.nombre}
                        </Link>
                        <StatusBadge tone={tone} className="text-[10px]">
                          {p.semaforoLabel}
                        </StatusBadge>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="font-mono text-[11px]">{p.codigo}</span>
                        <span>·</span>
                        <span className="truncate">{p.categoriaNombre}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground tabular-money">
                        Último: <strong className="text-foreground/90">{formatARS(p.ultimoPrecio)}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    {/* Botón táctil 44x44 px consumo -1 */}
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isBusy || p.existencia <= 0}
                      onClick={() => void handleConsumoRapido(p)}
                      className="h-11 w-11 p-0 rounded-xl"
                      title="Descontar 1 unidad (consumo diario)"
                      aria-label={`Descontar 1 unidad de ${p.nombre}`}
                    >
                      <Minus className="h-5 w-5" />
                    </Button>

                    <div className="min-w-[46px] text-center">
                      <p className="text-lg font-extrabold tabular-money leading-none">
                        {p.existencia}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 tabular-money">
                        mín {p.stockMinimo}
                      </p>
                    </div>

                    {/* Botón táctil 44x44 px sumar +1 directo (solo admin / cogestor) */}
                    {puedeGestionarCatalogo ? (
                      <>
                        <Button
                          type="button"
                          variant="default"
                          disabled={isBusy}
                          onClick={() => void handleSumarRapido(p)}
                          className="h-11 w-11 p-0 rounded-xl"
                          title="Sumar 1 unidad (ajuste rápido sin impacto financiero)"
                          aria-label={`Sumar 1 unidad a ${p.nombre}`}
                        >
                          <Plus className="h-5 w-5" />
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => openAjuste(p)}
                          className="h-11 w-9 sm:w-10 p-0 rounded-xl"
                          title="Ajuste manual de alacena (sin impacto financiero)"
                          aria-label={`Ajuste manual de ${p.nombre}`}
                        >
                          <SlidersHorizontal className="h-4 w-4" />
                        </Button>
                      </>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* MODAL AJUSTE RÁPIDO DE ALACENA (RF-S5 / Regla 3) */}
      <Dialog
        open={Boolean(ajusteTarget)}
        onOpenChange={(o) => !o && setAjusteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajuste Rápido de Alacena</DialogTitle>
            <DialogDescription>
              Producto: <strong>{ajusteTarget?.nombre}</strong> (sistema:{" "}
              <strong className="tabular-money">{ajusteTarget?.existencia}</strong> u.)
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleSubmitAjuste} className="space-y-4">
            <div className="flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/5 p-3 text-xs">
              <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <span>
                Este ajuste corrige exclusivamente las unidades físicas reales en tu casa.{" "}
                <strong>No genera ningún gasto ni afecta la Variable de Mercadería.</strong>
              </span>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ajuste-cant">Existencia física real contada</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-11 p-0"
                  onClick={() => setNuevaExistencia((v) => Math.max(0, v - 1))}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Input
                  id="ajuste-cant"
                  type="number"
                  min={0}
                  required
                  value={nuevaExistencia}
                  onChange={(e) => setNuevaExistencia(Math.max(0, Number(e.target.value)))}
                  className="h-11 text-center text-lg font-extrabold tabular-money"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-11 p-0"
                  onClick={() => setNuevaExistencia((v) => v + 1)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ajuste-motivo">Motivo del recuento</Label>
              <Input
                id="ajuste-motivo"
                required
                value={ajusteMotivo}
                onChange={(e) => setAjusteMotivo(e.target.value)}
                placeholder="Ej: Recuento de heladera / Paquete vencido"
              />
            </div>

            <FormErrorBanner error={modalError} />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAjusteTarget(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={busyModal}>
                {busyModal ? "Aplicando..." : "Guardar Ajuste Físico"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL NUEVO PRODUCTO */}
      <Dialog
        open={openNew}
        onOpenChange={(o) => {
          setOpenNew(o);
          if (!o) setModalError(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo Producto en Alacena</DialogTitle>
            <DialogDescription>
              Si cargás stock inicial, se registrará automáticamente como movimiento auditable.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleSubmitNuevo} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="np-nombre">Nombre del producto</Label>
              <Input
                id="np-nombre"
                required
                value={newNombre}
                onChange={(e) => setNewNombre(e.target.value)}
                placeholder="Ej: Aceite de Girasol 1.5 L"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="np-cat">Categoría</Label>
                <select
                  id="np-cat"
                  value={newCatId}
                  onChange={(e) => setNewCatId(Number(e.target.value))}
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
                <Label htmlFor="np-cod">Código (opcional)</Label>
                <Input
                  id="np-cod"
                  value={newCodigo}
                  onChange={(e) => setNewCodigo(e.target.value)}
                  placeholder="Automático si vacío"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="np-init">Stock inicial</Label>
                <Input
                  id="np-init"
                  type="number"
                  min={0}
                  value={newStockInit}
                  onChange={(e) => setNewStockInit(Math.max(0, Number(e.target.value)))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="np-min">Stock mínimo</Label>
                <Input
                  id="np-min"
                  type="number"
                  min={0}
                  value={newMin}
                  onChange={(e) => setNewMin(Math.max(0, Number(e.target.value)))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="np-precio">Precio ref.</Label>
                <MoneyInput
                  id="np-precio"
                  valueCentavos={newPrecio}
                  onChangeCentavos={setNewPrecio}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={newHabitual}
                onChange={(e) => setNewHabitual(e.target.checked)}
                className="h-4 w-4 rounded accent-primary"
              />
              <span>Incluir siempre en la lista habitual del Modo Supermercado</span>
            </label>
            <FormErrorBanner error={modalError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenNew(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busyModal}>
                {busyModal ? "Creando..." : "Crear Producto"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Stack>
  );
}
