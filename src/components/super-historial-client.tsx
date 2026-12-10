"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Receipt,
  Ban,
  Eye,
  AlertCircle,
  CheckCircle2
} from "lucide-react";
import { anularCompraSuperAction } from "@/actions/sigfaf.actions";
import { formatARS, formatDateTimeAR } from "@/lib/format";
import { MODULE_BANNERS } from "@/lib/mercaderia-media";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";

interface CompraSuperRow {
  id: number;
  numeroFormateado: string;
  periodo: string;
  fecha: string;
  comercio: string;
  total: number;
  modalidadPago: "contado" | "credito";
  medioContado: string | null;
  tarjetaNombre: string | null;
  cantidadCuotas: number;
  estado: "confirmada" | "anulada";
  motivoAnulacion: string | null;
  usuarioNombre: string;
  items: Array<{
    id: number;
    descripcion: string;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
  }>;
}

export function SuperHistorialClient({
  compras,
  esAdmin
}: {
  compras: CompraSuperRow[];
  esAdmin: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = React.useState<CompraSuperRow | null>(null);
  const [anularTarget, setAnularTarget] = React.useState<CompraSuperRow | null>(null);
  const [motivo, setMotivo] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleAnular() {
    if (!anularTarget) return;
    if (motivo.trim().length < 5) {
      setFeedback({ type: "err", text: "Indicá un motivo de al menos 5 caracteres." });
      return;
    }
    setBusy(true);
    setFeedback(null);
    const res = await anularCompraSuperAction(anularTarget.id, { motivo: motivo.trim() });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setAnularTarget(null);
    setMotivo("");
    setFeedback({
      type: "ok",
      text: `Compra ${anularTarget.numeroFormateado} anulada con reversión atómica de stock y cuotas.`
    });
    router.refresh();
  }

  return (
    <Stack gap="lg">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/supermercado">
            <ArrowLeft className="h-4 w-4" /> Volver al Modo Supermercado
          </Link>
        </Button>
      </div>

      <PageHeader
        image={MODULE_BANNERS.historialSuper.src}
        imageAlt={MODULE_BANNERS.historialSuper.alt}
        eyebrow="ARCHIVO DE TICKETS · SUPERMERCADO"
        title="Historial de Compras de Supermercado"
        description="Tickets con precios unitarios históricos congelados. El administrador puede anular compras con reversión de stock si aún no fue consumido."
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

      {compras.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-5 w-5" />}
          title="Todavía no hay compras registradas"
          description="Confirmá tu primera compra desde el Modo Supermercado para ver el ticket aquí."
        />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-secondary/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-bold">Ticket</th>
                  <th className="px-4 py-3 text-left font-bold">Comercio</th>
                  <th className="px-4 py-3 text-left font-bold">Modalidad</th>
                  <th className="px-4 py-3 text-left font-bold">Estado</th>
                  <th className="px-4 py-3 text-right font-bold">Total</th>
                  <th className="px-4 py-3 text-right font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {compras.map((c) => (
                  <tr
                    key={c.id}
                    className={
                      c.estado === "anulada"
                        ? "opacity-60 bg-destructive/5"
                        : "hover:bg-secondary/30"
                    }
                  >
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold">{c.numeroFormateado}</p>
                      <p className="text-[11px] text-muted-foreground tabular-money">
                        {formatDateTimeAR(c.fecha)} · {c.usuarioNombre}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {c.comercio}
                      <p className="text-[11px] text-muted-foreground font-normal">
                        {c.items.length} ítem(s)
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {c.modalidadPago === "contado" ? (
                        <StatusBadge tone="green">
                          Contado ({c.medioContado})
                        </StatusBadge>
                      ) : (
                        <StatusBadge tone="teal">
                          {c.tarjetaNombre ?? "Tarjeta"} ({c.cantidadCuotas}c)
                        </StatusBadge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={c.estado === "confirmada" ? "green" : "red"}>
                        {c.estado === "confirmada" ? "Confirmada" : "Anulada"}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold tabular-money">
                      {formatARS(c.total)}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelected(c)}
                      >
                        <Eye className="h-3.5 w-3.5" /> Ticket
                      </Button>
                      {esAdmin && c.estado === "confirmada" ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setAnularTarget(c)}
                        >
                          <Ban className="h-3.5 w-3.5" /> Anular
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* MODAL DETALLE TICKET CONGELADO */}
      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Ticket {selected?.numeroFormateado} — {selected?.comercio}
            </DialogTitle>
            <DialogDescription>
              {selected ? formatDateTimeAR(selected.fecha) : ""} · Precios congelados al momento de la compra.
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="space-y-3">
              {selected.motivoAnulacion ? (
                <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                  <strong>Motivo de anulación:</strong> {selected.motivoAnulacion}
                </div>
              ) : null}
              <div className="rounded-xl border border-border overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-secondary/50 border-b border-border">
                    <tr>
                      <th className="px-3 py-2 text-left font-bold">Producto</th>
                      <th className="px-3 py-2 text-center font-bold">Cant.</th>
                      <th className="px-3 py-2 text-right font-bold">P. Unit.</th>
                      <th className="px-3 py-2 text-right font-bold">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {selected.items.map((it) => (
                      <tr key={it.id}>
                        <td className="px-3 py-2 font-medium">{it.descripcion}</td>
                        <td className="px-3 py-2 text-center tabular-money">{it.cantidad}</td>
                        <td className="px-3 py-2 text-right tabular-money">
                          {formatARS(it.precioUnitario)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-money font-bold">
                          {formatARS(it.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-secondary/40 border-t border-border">
                    <tr>
                      <td colSpan={3} className="px-3 py-2.5 text-right font-extrabold">
                        Total Ticket
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold tabular-money text-primary">
                        {formatARS(selected.total)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* DIÁLOGO ANULAR COMPRA */}
      <ConfirmDialog
        open={Boolean(anularTarget)}
        onOpenChange={(o) => !o && setAnularTarget(null)}
        title={`Anular Compra ${anularTarget?.numeroFormateado ?? ""}`}
        description="Se revertirá atómicamente el stock ingresado (si aún no se consumió), se anularán las cuotas de tarjeta si correspondiere y se asentará en el Libro Diario."
        confirmLabel="Confirmar Anulación"
        destructive
        loading={busy}
        onConfirm={handleAnular}
      >
        <div className="space-y-1.5 pt-2">
          <Label htmlFor="sup-anular-mot">Motivo de anulación (obligatorio)</Label>
          <Input
            id="sup-anular-mot"
            required
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ej: Carga duplicada del ticket"
          />
        </div>
      </ConfirmDialog>
    </Stack>
  );
}
