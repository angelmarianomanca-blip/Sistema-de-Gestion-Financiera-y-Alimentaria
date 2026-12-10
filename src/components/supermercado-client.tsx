"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  History,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Banknote,
  Info,
  Sparkles
} from "lucide-react";
import {
  confirmarCompraSuperAction,
  crearProductoAction
} from "@/actions/sigfaf.actions";
import {
  addMonthsToPeriodo,
  formatARS,
  formatARSCompact,
  getTodayISOAR
} from "@/lib/format";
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
import {
  FormErrorBanner,
  MoneyInput,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";

interface SuperProducto {
  id: number;
  codigo: string;
  nombre: string;
  categoriaId: number;
  categoriaNombre: string;
  existencia: number;
  stockMinimo: number;
  ultimoPrecio: number;
  habitualSuper: boolean;
  semaforo: "rojo" | "amarillo" | "verde";
  semaforoLabel: string;
}

interface EstadoSuperDTO {
  periodo: string;
  puedeConfirmarCompra: boolean;
  productos: SuperProducto[];
  categorias: Array<{ id: number; nombre: string }>;
  tarjetasActivas: Array<{
    id: number;
    nombre: string;
    marca: string;
    ultimos4: string | null;
    diaCierre: number;
    diaVencimiento: number;
  }>;
  mercaderia: {
    presupuestoMercaderia: number;
    gastadoContado: number;
    disponibleMercaderia: number;
    porcentajeUso: number;
  } | null;
}

interface CartEntry {
  cantidad: number;
  precioUnitario: number;
}

export function SupermercadoClient({ data }: { data: EstadoSuperDTO }) {
  const router = useRouter();
  const [productosLocal, setProductosLocal] = React.useState<SuperProducto[]>(data.productos);
  React.useEffect(() => {
    setProductosLocal(data.productos);
  }, [data.productos]);

  const [query, setQuery] = React.useState("");
  const deferredQuery = React.useDeferredValue(query);
  const [filtro, setFiltro] = React.useState<"todos" | "faltantes" | "carrito">("todos");
  const [catFiltro, setCatFiltro] = React.useState<number | "all">("all");
  const [cart, setCart] = React.useState<Record<number, CartEntry>>({});

  // Modal checkout
  const [openCheckout, setOpenCheckout] = React.useState(false);
  const [comercio, setComercio] = React.useState("Coto");
  const [fechaCompra, setFechaCompra] = React.useState(getTodayISOAR());
  const [modalidad, setModalidad] = React.useState<"contado" | "credito">("contado");
  const [medioContado, setMedioContado] = React.useState<"debito" | "efectivo" | "transferencia" | "billetera_virtual">("debito");
  const [tarjetaId, setTarjetaId] = React.useState<number>(data.tarjetasActivas[0]?.id ?? 0);
  const [cuotas, setCuotas] = React.useState(1);

  // Modal alta rápida sin perder carrito (RF-SM1)
  const [openQuickAdd, setOpenQuickAdd] = React.useState(false);
  const [qaNombre, setQaNombre] = React.useState("");
  const [qaCatId, setQaCatId] = React.useState<number>(data.categorias[0]?.id ?? 0);
  const [qaPrecio, setQaPrecio] = React.useState(0);
  const [qaCant, setQaCant] = React.useState(1);
  const [qaHabitual, setQaHabitual] = React.useState(false);

  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [modalError, setModalError] = React.useState<string | null>(null);

  function addOrInc(p: SuperProducto) {
    setCart((prev) => {
      const existing = prev[p.id];
      if (existing) {
        return {
          ...prev,
          [p.id]: { ...existing, cantidad: existing.cantidad + 1 }
        };
      }
      const sugerida = Math.max(1, p.stockMinimo - p.existencia + 1);
      return {
        ...prev,
        [p.id]: {
          cantidad: p.semaforo === "rojo" ? Math.min(4, sugerida) : 1,
          precioUnitario: p.ultimoPrecio
        }
      };
    });
  }

  function decOrRemove(prodId: number) {
    setCart((prev) => {
      const existing = prev[prodId];
      if (!existing) return prev;
      if (existing.cantidad <= 1) {
        const next = { ...prev };
        delete next[prodId];
        return next;
      }
      return {
        ...prev,
        [prodId]: { ...existing, cantidad: existing.cantidad - 1 }
      };
    });
  }

  function updatePrecio(prodId: number, centavos: number) {
    setCart((prev) => {
      const existing = prev[prodId];
      if (!existing) return prev;
      return {
        ...prev,
        [prodId]: { ...existing, precioUnitario: centavos }
      };
    });
  }

  const cartItems = Object.entries(cart).map(([idStr, entry]) => {
    const id = Number(idStr);
    const prod = productosLocal.find((p) => p.id === id);
    return {
      productoId: id,
      nombre: prod?.nombre ?? `#${id}`,
      cantidad: entry.cantidad,
      precioUnitario: entry.precioUnitario,
      subtotal: entry.cantidad * entry.precioUnitario
    };
  });

  const totalCarrito = cartItems.reduce((a, i) => a + i.subtotal, 0);
  const totalUnidades = cartItems.reduce((a, i) => a + i.cantidad, 0);

  // Barra cromática Variable de Mercadería en vivo
  const presupuesto = data.mercaderia?.presupuestoMercaderia ?? 0;
  const gastadoBase = data.mercaderia?.gastadoContado ?? 0;
  const proyectadoContado =
    modalidad === "contado" ? gastadoBase + totalCarrito : gastadoBase;
  const pctProyectado =
    presupuesto > 0 ? Math.round((proyectadoContado / presupuesto) * 1000) / 10 : 0;
  const disponibleProyectado = presupuesto - proyectadoContado;
  const barColor =
    pctProyectado > 100
      ? "bg-destructive"
      : pctProyectado >= 80
        ? "bg-amber-500"
        : "bg-primary";

  const filtrados = React.useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return productosLocal.filter((p) => {
      if (filtro === "faltantes" && p.semaforo !== "rojo") return false;
      if (filtro === "carrito" && !cart[p.id]) return false;
      if (catFiltro !== "all" && p.categoriaId !== catFiltro) return false;
      if (
        q &&
        !p.nombre.toLowerCase().includes(q) &&
        !p.categoriaNombre.toLowerCase().includes(q) &&
        !p.codigo.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [productosLocal, deferredQuery, filtro, catFiltro, cart]);

  const tarjetaObj = data.tarjetasActivas.find((t) => t.id === tarjetaId);
  const diaCompra = Number(fechaCompra.split("-")[2] || "1");
  const periodoCompra = fechaCompra.slice(0, 7);
  const diaCierre = tarjetaObj?.diaCierre ?? 28;
  const primerPeriodoCuota =
    diaCompra > diaCierre ? addMonthsToPeriodo(periodoCompra, 1) : periodoCompra;

  async function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setModalError(null);
    const res = await crearProductoAction({
      nombre: qaNombre,
      categoriaId: Number(qaCatId),
      stockMinimo: qaHabitual ? 1 : 0,
      stockInicial: 0,
      ultimoPrecio: qaPrecio,
      habitualSuper: qaHabitual
    });
    setBusy(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }
    const created: SuperProducto = {
      id: res.data.id,
      codigo: res.data.codigo,
      nombre: res.data.nombre,
      categoriaId: res.data.categoriaId,
      categoriaNombre: res.data.categoriaNombre,
      existencia: res.data.existencia,
      stockMinimo: res.data.stockMinimo,
      ultimoPrecio: res.data.ultimoPrecio,
      habitualSuper: res.data.habitualSuper,
      semaforo: res.data.semaforo,
      semaforoLabel: res.data.semaforoLabel
    };
    setProductosLocal((prev) => [created, ...prev]);
    setCart((prev) => ({
      ...prev,
      [created.id]: {
        cantidad: Math.max(1, qaCant),
        precioUnitario: qaPrecio
      }
    }));
    setQaNombre("");
    setQaPrecio(0);
    setQaCant(1);
    setOpenQuickAdd(false);
    setFeedback({
      type: "ok",
      text: `"${created.nombre}" agregado al catálogo y cargado en tu carrito actual.`
    });
  }

  async function handleConfirmCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cartItems.length === 0) return;
    setBusy(true);
    setFeedback(null);
    setModalError(null);

    const payload = {
      fecha: `${fechaCompra}T12:00:00-03:00`,
      comercio,
      items: cartItems.map((i) => ({
        productoId: i.productoId,
        cantidad: i.cantidad,
        precioUnitario: i.precioUnitario
      })),
      pago:
        modalidad === "contado"
          ? { modalidad: "contado", medioContado }
          : { modalidad: "credito", tarjetaId, cuotas: Number(cuotas) }
    };

    const res = await confirmarCompraSuperAction(payload);
    setBusy(false);
    if (!res.ok) {
      setModalError(res.error.message);
      return;
    }

    setCart({});
    setOpenCheckout(false);
    setFeedback({
      type: "ok",
      text: `Compra ${res.data.compra.numeroFormateado} confirmada por ${formatARS(res.data.compra.total)}. Stock, precios y finanzas actualizados atómicamente.`
    });
    router.refresh();
  }

  return (
    <Stack gap="lg" className="pb-28">
      <PageHeader
        image={MODULE_BANNERS.supermercado.src}
        imageAlt={MODULE_BANNERS.supermercado.alt}
        eyebrow={`MODO SUPERMERCADO · PERÍODO ${data.periodo}`}
        title="Modo Supermercado"
        description="Lista inteligente priorizando faltantes en rojo. Armá el carrito en góndola y confirmá la compra en un solo paso."
        actions={
          <>
            {data.puedeConfirmarCompra ? (
              <>
                <Button asChild variant="outline" size="sm" className="bg-black/35 border-white/20 text-[#F1F5F2] hover:bg-white/15">
                  <Link href="/supermercado/historial">
                    <History className="h-4 w-4" /> Historial
                  </Link>
                </Button>
                <Button size="sm" variant="warm" onClick={() => setOpenQuickAdd(true)}>
                  <Plus className="h-4 w-4" /> Producto Ocasional
                </Button>
              </>
            ) : null}
          </>
        }
        footer={
          data.mercaderia ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#E4ECE8]">
                <span className="font-mono uppercase tracking-[0.14em] text-[#DFB162]">
                  Variable Mercadería ({pctProyectado}%)
                </span>
                <span className="tabular-money">
                  {disponibleProyectado >= 0
                    ? `Disponible: ${formatARS(disponibleProyectado)}`
                    : `Exceso: ${formatARS(Math.abs(disponibleProyectado))}`}{" "}
                  · Tope {formatARS(presupuesto)}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${barColor}`}
                  style={{ width: `${Math.min(100, Math.max(0, pctProyectado))}%` }}
                />
              </div>
            </div>
          ) : undefined
        }
      />

      {!data.puedeConfirmarCompra ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-primary/25 bg-primary/5 p-3.5 text-xs">
          <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <span>
            Estás viendo la lista inteligente en modo <strong>Integrante</strong>: podés revisar faltantes y armar el carrito de consulta, pero solo <strong>Administrador</strong> o <strong>Co-gestor</strong> pueden confirmar pagos.
          </span>
        </div>
      ) : null}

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

      {/* BUSCADOR Y FILTROS */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar en la lista del súper..."
            className="pl-9 h-11"
          />
        </div>
        <div className="flex gap-1.5">
          {(
            [
              { k: "todos", label: "Lista Inteligente" },
              {
                k: "faltantes",
                label: `Faltantes (${productosLocal.filter((p) => p.semaforo === "rojo").length})`
              },
              { k: "carrito", label: `Carrito (${cartItems.length})` }
            ] as const
          ).map((f) => (
            <Button
              key={f.k}
              type="button"
              size="sm"
              className="h-11"
              variant={filtro === f.k ? "default" : "outline"}
              onClick={() => setFiltro(f.k)}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      {/* FILTROS RÁPIDOS POR CATEGORÍA (chips con miniatura, scroll horizontal táctil) */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar -mx-1 px-1">
        <button
          type="button"
          onClick={() => setCatFiltro("all")}
          className={`shrink-0 inline-flex items-center rounded-full px-4 h-9 text-xs font-bold border transition-all active:scale-95 ${
            catFiltro === "all"
              ? "bg-primary text-primary-foreground border-primary shadow-sm"
              : "bg-card text-muted-foreground border-border hover:bg-secondary hover:text-foreground"
          }`}
        >
          Todas ({productosLocal.length})
        </button>
        {data.categorias.map((c) => {
          const count = productosLocal.filter((p) => p.categoriaId === c.id).length;
          if (count === 0) return null;
          const media = getMercaderiaMedia(c.nombre, c.nombre);
          const active = catFiltro === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatFiltro(active ? "all" : c.id)}
              className={`shrink-0 inline-flex items-center gap-2 rounded-full pl-1.5 pr-3.5 h-9 text-xs font-bold border transition-all active:scale-95 ${
                active
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card text-muted-foreground border-border hover:bg-secondary hover:text-foreground"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={media.src}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-6 w-6 rounded-full object-cover border border-white/20 shrink-0"
              />
              <span>
                {c.nombre} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* LISTA DE PRODUCTOS TÁCTIL CON FOTOS DE MERCADERÍA */}
      <div className="space-y-2.5">
        {filtrados.map((p) => {
          const inCart = cart[p.id];
          const semTone =
            p.semaforo === "rojo"
              ? "red"
              : p.semaforo === "amarillo"
                ? "amber"
                : "green";
          const media = getMercaderiaMedia(p.nombre, p.categoriaNombre);

          return (
            <Card
              key={p.id}
              className={
                inCart
                  ? "border-primary bg-primary/5"
                  : p.semaforo === "rojo"
                    ? "border-red-400/50 dark:border-red-900/70"
                    : undefined
              }
            >
              <CardContent className="p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="relative h-14 w-16 sm:h-16 sm:w-20 shrink-0 rounded-xl overflow-hidden border border-border/80 bg-secondary">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={media.src}
                        alt={p.nombre}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-sm truncate">{p.nombre}</span>
                        <StatusBadge tone={semTone} className="text-[10px]">
                          {p.semaforoLabel} ({p.existencia}/{p.stockMinimo})
                        </StatusBadge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {p.categoriaNombre} · Ref:{" "}
                        <span className="tabular-money font-semibold">
                          {formatARS(p.ultimoPrecio)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Controles táctiles 44x44 */}
                  {inCart ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11 w-11 p-0 rounded-xl"
                        onClick={() => decOrRemove(p.id)}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-8 text-center font-extrabold text-base tabular-money">
                        {inCart.cantidad}
                      </span>
                      <Button
                        type="button"
                        variant="default"
                        className="h-11 w-11 p-0 rounded-xl"
                        onClick={() => addOrInc(p)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant={p.semaforo === "rojo" ? "warm" : "outline"}
                      className="h-11 px-4 rounded-xl shrink-0"
                      onClick={() => addOrInc(p)}
                    >
                      <Plus className="h-4 w-4" /> Agregar
                    </Button>
                  )}
                </div>

                {/* Precio unitario editable cuando está en carrito */}
                {inCart ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground font-semibold">
                        Precio góndola (u.):
                      </span>
                      <MoneyInput
                        valueCentavos={inCart.precioUnitario}
                        onChangeCentavos={(v) => updatePrecio(p.id, v)}
                        className="w-32"
                      />
                    </div>
                    <div className="font-extrabold tabular-money text-sm text-primary">
                      Subtotal: {formatARS(inCart.cantidad * inCart.precioUnitario)}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* BARRA INFERIOR STICKY DEL CARRITO + VARIABLE DE MERCADERÍA EN VIVO (§8) */}
      <div className="no-print fixed bottom-[84px] lg:bottom-0 left-3 right-3 lg:left-64 lg:right-0 z-20 rounded-2xl lg:rounded-none border border-primary/35 lg:border-0 lg:border-t-2 bg-popover px-4 py-3 shadow-2xl">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <ShoppingCart className="h-4 w-4 text-primary" />
                Carrito: <span className="tabular-money">{totalUnidades} u.</span> ({cartItems.length} ítems)
              </span>
              <span className="text-base font-extrabold tabular-money text-primary">
                {formatARS(totalCarrito)}
              </span>
            </div>

            {data.mercaderia ? (
              <div className="space-y-1">
                <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${barColor}`}
                    style={{ width: `${Math.min(100, Math.max(0, pctProyectado))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-money">
                  <span>
                    Variable Mercadería ({pctProyectado}%):{" "}
                    {disponibleProyectado >= 0
                      ? `quedan ${formatARSCompact(disponibleProyectado)}`
                      : `exceso ${formatARSCompact(Math.abs(disponibleProyectado))}`}
                  </span>
                  <span>Tope {formatARSCompact(presupuesto)}</span>
                </div>
              </div>
            ) : null}
          </div>

          {data.puedeConfirmarCompra ? (
            <Button
              size="lg"
              variant="warm"
              disabled={cartItems.length === 0}
              onClick={() => setOpenCheckout(true)}
              className="shrink-0 font-bold"
            >
              <Sparkles className="h-4 w-4" />
              Finalizar Compra
            </Button>
          ) : null}
        </div>
      </div>

      {/* MODAL CHECKOUT ATÓMICO CONTADO VS CRÉDITO */}
      <Dialog open={openCheckout} onOpenChange={setOpenCheckout}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Confirmar Compra de Supermercado</DialogTitle>
            <DialogDescription>
              Total del carrito: <strong className="tabular-money text-foreground">{formatARS(totalCarrito)}</strong> ({totalUnidades} unidades).
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleConfirmCheckout} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="chk-com">Comercio / Supermercado</Label>
                <Input
                  id="chk-com"
                  required
                  value={comercio}
                  onChange={(e) => setComercio(e.target.value)}
                  placeholder="Ej: Coto / Carrefour"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="chk-fecha">Fecha</Label>
                <Input
                  id="chk-fecha"
                  type="date"
                  required
                  value={fechaCompra}
                  onChange={(e) => setFechaCompra(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setModalidad("contado")}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold ${
                  modalidad === "contado"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                <Banknote className="h-4 w-4" /> Contado (Mercadería)
              </button>
              <button
                type="button"
                onClick={() => setModalidad("credito")}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold ${
                  modalidad === "credito"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                <CreditCard className="h-4 w-4" /> Tarjeta de Crédito
              </button>
            </div>

            {modalidad === "contado" ? (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="chk-medio">Medio de pago al contado</Label>
                  <select
                    id="chk-medio"
                    value={medioContado}
                    onChange={(e) =>
                      setMedioContado(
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
                <div className="rounded-xl border border-primary/25 bg-primary/5 p-3 text-xs">
                  Esta compra descuenta <strong>{formatARS(totalCarrito)}</strong> de la{" "}
                  <strong>Variable de Mercadería</strong> del mes. Saldo proyectado:{" "}
                  <strong className={disponibleProyectado < 0 ? "text-destructive" : "text-primary"}>
                    {formatARS(disponibleProyectado)}
                  </strong>
                  .
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="chk-tarj">Tarjeta</Label>
                    <select
                      id="chk-tarj"
                      value={tarjetaId}
                      onChange={(e) => setTarjetaId(Number(e.target.value))}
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
                    <Label htmlFor="chk-cuo">Cuotas</Label>
                    <select
                      id="chk-cuo"
                      value={cuotas}
                      onChange={(e) => setCuotas(Number(e.target.value))}
                      className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                    >
                      {[1, 2, 3, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "pago" : "cuotas"}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="rounded-xl border border-warm/30 bg-warm/10 p-3 text-xs">
                  <strong>No descuenta de la Variable de Mercadería</strong> (Regla 6). Se imputará en{" "}
                  <strong>{tarjetaObj?.nombre}</strong> con Cuota 1/{cuotas} en el resumen{" "}
                  <strong className="font-mono">{primerPeriodoCuota}</strong> (corte día {diaCierre}).
                </div>
              </div>
            )}

            <FormErrorBanner error={modalError} />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenCheckout(false)}>
                Revisar carrito
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Confirmando compra..." : "Confirmar y Sumar Stock"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL ALTA RÁPIDA DE PRODUCTO OCASIONAL */}
      <Dialog
        open={openQuickAdd}
        onOpenChange={(o) => {
          setOpenQuickAdd(o);
          if (!o) setModalError(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Agregar Producto Nuevo / Ocasional</DialogTitle>
            <DialogDescription>
              Se crea en el catálogo y se suma directo a tu carrito sin perder los demás ítems.
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={handleQuickAdd} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="qa-nom">Nombre del producto</Label>
              <Input
                id="qa-nom"
                required
                value={qaNombre}
                onChange={(e) => setQaNombre(e.target.value)}
                placeholder="Ej: Budín de limón"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="qa-cat">Categoría</Label>
                <select
                  id="qa-cat"
                  value={qaCatId}
                  onChange={(e) => setQaCatId(Number(e.target.value))}
                  className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {data.categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qa-cant">Cantidad a llevar</Label>
                <Input
                  id="qa-cant"
                  type="number"
                  min={1}
                  value={qaCant}
                  onChange={(e) => setQaCant(Math.max(1, Number(e.target.value)))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qa-pre">Precio unitario en góndola</Label>
              <MoneyInput
                id="qa-pre"
                valueCentavos={qaPrecio}
                onChangeCentavos={setQaPrecio}
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={qaHabitual}
                onChange={(e) => setQaHabitual(e.target.checked)}
                className="h-4 w-4 rounded accent-primary"
              />
              <span>Guardar como producto habitual de próximas compras</span>
            </label>
            <FormErrorBanner error={modalError} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenQuickAdd(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                Crear y Agregar al Carrito
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Stack>
  );
}
