"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Info, Percent, Calculator } from "lucide-react";
import { registrarGastoTarjetaAction } from "@/actions/sigfaf.actions";
import {
  addMonthsToPeriodo,
  formatARS,
  getTodayISOAR
} from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { MoneyInput } from "@/components/primitives";

export interface TarjetaOpcion {
  id: number;
  nombre: string;
  marca: string;
  ultimos4: string | null;
  diaCierre: number;
}

export function GastoTarjetaModal({
  open,
  onOpenChange,
  tarjetasActivas,
  defaultTarjetaId,
  onSuccess
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tarjetasActivas: TarjetaOpcion[];
  defaultTarjetaId?: number;
  onSuccess?: (message: string) => void;
}) {
  const router = useRouter();
  const [tarjetaId, setTarjetaId] = React.useState<number>(
    defaultTarjetaId ?? tarjetasActivas[0]?.id ?? 0
  );
  const [descripcion, setDescripcion] = React.useState("");
  const [fecha, setFecha] = React.useState(getTodayISOAR());
  const [precioContado, setPrecioContado] = React.useState(0);
  const [cantidadCuotas, setCantidadCuotas] = React.useState(3);
  const [conInteres, setConInteres] = React.useState(false);
  const [modoInteres, setModoInteres] = React.useState<"porcentaje" | "cuota">("porcentaje");
  const [porcentajeInteres, setPorcentajeInteres] = React.useState("25");
  const [valorCuotaManual, setValorCuotaManual] = React.useState(0);

  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTarjetaId(defaultTarjetaId ?? tarjetasActivas[0]?.id ?? 0);
      setError(null);
    }
  }, [open, defaultTarjetaId, tarjetasActivas]);

  const tarjetaObj = tarjetasActivas.find((t) => t.id === tarjetaId);
  const diaCierre = tarjetaObj?.diaCierre ?? 28;
  const diaCompra = Number(fecha.split("-")[2] || "1");
  const periodoCompra = fecha.slice(0, 7);
  const pasaAlProximoMes = diaCompra > diaCierre;
  const primerPeriodoCuota = pasaAlProximoMes
    ? addMonthsToPeriodo(periodoCompra, 1)
    : periodoCompra;

  // Cálculos en vivo
  const pctNum = Math.max(0, Number(porcentajeInteres.replace(",", ".")) || 0);
  const totalFinanciado = !conInteres
    ? precioContado
    : modoInteres === "porcentaje"
      ? Math.round(precioContado * (1 + pctNum / 100))
      : valorCuotaManual * cantidadCuotas;

  const recargoCentavos = Math.max(0, totalFinanciado - precioContado);
  const cuotaEstimada =
    cantidadCuotas > 0 ? Math.round(totalFinanciado / cantidadCuotas) : totalFinanciado;
  const pctEfectivo =
    precioContado > 0 && recargoCentavos > 0
      ? Math.round((recargoCentavos / precioContado) * 1000) / 10
      : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (conInteres && modoInteres === "cuota" && totalFinanciado < precioContado) {
      setError("El total de cuotas no puede ser menor al precio contado.");
      return;
    }

    setBusy(true);
    const payload: Record<string, unknown> = {
      tarjetaId,
      fecha: `${fecha}T12:00:00-03:00`,
      descripcion,
      precioContado,
      cantidadCuotas,
      conInteres,
      porcentajeInteres: conInteres ? pctEfectivo : 0
    };
    if (conInteres) {
      payload.importeTotalFinanciado = totalFinanciado;
    }

    const res = await registrarGastoTarjetaAction(payload);
    setBusy(false);

    if (!res.ok) {
      setError(res.error.message);
      return;
    }

    const msg = `Compra "${descripcion}" registrada en ${tarjetaObj?.nombre ?? "tarjeta"} (${cantidadCuotas} cuota/s ${
      conInteres ? `con interés +${pctEfectivo}%` : "sin interés"
    }, Cuota 1 en ${res.data.resumenCalculo.primerPeriodoResumen}).`;

    setDescripcion("");
    setPrecioContado(0);
    setCantidadCuotas(3);
    setConInteres(false);
    setValorCuotaManual(0);
    onOpenChange(false);
    onSuccess?.(msg);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-primary" />
            <DialogTitle>Registrar Gasto con Tarjeta</DialogTitle>
          </div>
          <DialogDescription>
            Cargá compras externas al supermercado (electrodomésticos, ropa, servicios) con cuotas con o sin interés. Se imputan directo a los resúmenes y a la Factura Mensual.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="gt-tarjeta">Tarjeta</Label>
              <select
                id="gt-tarjeta"
                value={tarjetaId}
                onChange={(e) => setTarjetaId(Number(e.target.value))}
                className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                {tarjetasActivas.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre} {t.ultimos4 ? `(*${t.ultimos4})` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gt-fecha">Fecha de compra</Label>
              <Input
                id="gt-fecha"
                type="date"
                required
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="gt-desc">Producto o concepto</Label>
            <Input
              id="gt-desc"
              required
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej: Licuadora Philips 800W"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="gt-precio">Precio contado (ARS)</Label>
              <MoneyInput
                id="gt-precio"
                valueCentavos={precioContado}
                onChangeCentavos={setPrecioContado}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gt-cuotas">Cantidad de cuotas</Label>
              <select
                id="gt-cuotas"
                value={cantidadCuotas}
                onChange={(e) => setCantidadCuotas(Number(e.target.value))}
                className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                {[1, 2, 3, 6, 9, 12, 18, 24].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "pago" : "cuotas"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* SIN INTERÉS VS CON INTERÉS */}
          <div className="space-y-2.5">
            <Label>Financiación</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConInteres(false)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                  !conInteres
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary/50"
                }`}
              >
                Sin interés (0%)
              </button>
              <button
                type="button"
                onClick={() => setConInteres(true)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                  conInteres
                    ? "border-warm bg-warm/10 text-warm"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary/50"
                }`}
              >
                Con interés
              </button>
            </div>

            {conInteres ? (
              <div className="rounded-xl border border-border bg-secondary/40 p-3 space-y-3">
                <div className="flex gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setModoInteres("porcentaje")}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-bold ${
                      modoInteres === "porcentaje"
                        ? "bg-card text-foreground shadow-sm border border-border"
                        : "text-muted-foreground"
                    }`}
                  >
                    <Percent className="h-3.5 w-3.5" /> Por % recargo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModoInteres("cuota");
                      if (valorCuotaManual === 0 && cuotaEstimada > 0) {
                        setValorCuotaManual(cuotaEstimada);
                      }
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 font-bold ${
                      modoInteres === "cuota"
                        ? "bg-card text-foreground shadow-sm border border-border"
                        : "text-muted-foreground"
                    }`}
                  >
                    <Calculator className="h-3.5 w-3.5" /> Por valor de cuota
                  </button>
                </div>

                {modoInteres === "porcentaje" ? (
                  <div className="space-y-1">
                    <Label htmlFor="gt-pct" className="text-xs">
                      Porcentaje total de recargo (%)
                    </Label>
                    <Input
                      id="gt-pct"
                      type="number"
                      step="0.1"
                      min="0"
                      max="500"
                      value={porcentajeInteres}
                      onChange={(e) => setPorcentajeInteres(e.target.value)}
                      placeholder="Ej: 25"
                    />
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Label htmlFor="gt-cuota-man" className="text-xs">
                      Importe de cada cuota informada por el comercio (ARS)
                    </Label>
                    <MoneyInput
                      id="gt-cuota-man"
                      valueCentavos={valorCuotaManual}
                      onChangeCentavos={setValorCuotaManual}
                    />
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* RESUMEN EN VIVO DE CUOTAS Y CORTE DÍA 28 */}
          <div className="rounded-xl border border-primary/25 bg-primary/5 p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                Valor de cada cuota ({cantidadCuotas}x)
              </span>
              <strong className="text-sm tabular-money text-primary">
                {formatARS(cuotaEstimada)}
              </strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                Interés / recargo total
              </span>
              <span className="tabular-money font-semibold">
                {conInteres && recargoCentavos > 0
                  ? `${formatARS(recargoCentavos)} (+${pctEfectivo}%)`
                  : "$ 0,00 (Sin interés)"}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-primary/20 pt-2">
              <span className="font-bold">Total financiado a pagar</span>
              <strong className="text-sm tabular-money">
                {formatARS(totalFinanciado)}
              </strong>
            </div>
            <div className="flex items-start gap-1.5 pt-1 text-[11px] text-muted-foreground">
              <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
              <span>
                Compra día <strong>{diaCompra}</strong> (cierre día{" "}
                <strong>{diaCierre}</strong>): Cuota 1/{cantidadCuotas} entra en el resumen{" "}
                <strong className="font-mono text-foreground">{primerPeriodoCuota}</strong>
                {pasaAlProximoMes ? " (pasa al próximo mes)." : " (mes actual)."}
              </span>
            </div>
          </div>

          {error ? (
            <p className="text-xs font-semibold text-destructive">{error}</p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={busy || !tarjetaId || precioContado <= 0 || totalFinanciado <= 0}
            >
              {busy ? "Registrando..." : "Guardar Gasto en Tarjeta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
