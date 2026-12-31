"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  ReceiptText,
  Sparkles,
  AlertCircle
} from "lucide-react";
import { emitirFacturaAction } from "@/actions/sigfaf.actions";
import { formatARS, formatPeriodoLabel } from "@/lib/format";
import { MODULE_BANNERS } from "@/lib/mercaderia-media";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  FamilyLogo,
  MoneyInput,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";

export interface InsumosFacturaDTO {
  periodo: string;
  facturaActivaExistente: { id: number; numeroFormateado: string } | null;
  presupuestoMercaderiaDefault: number;
  ingresos: Array<{ id: number; descripcion: string; fuente: string; importe: number }>;
  totalIngresos: number;
  gastosFijosPlantilla: Array<{ id: number; nombre: string; categoria: string; importeBase: number }>;
  resumenTarjetas: Array<{
    tarjetaId: number;
    nombre: string;
    ultimos4: string | null;
    total: number;
    cantidadCuotas: number;
  }>;
  gastosVariosContado: Array<{ id: number; descripcion: string; medioContado: string | null; importe: number }>;
  totalTarjetasYVarios: number;
  eventosMes: Array<{ id: number; titulo: string; dia: number; mes: number; montoEstimado: number | null }>;
  sugeridoCumpleanos: number;
  objetivosAhorro: Array<{
    id: number;
    nombre: string;
    porcentaje: number;
    montoAcumulado: number;
    montoObjetivo: number;
  }>;
  alertaExcesoAnterior: { id: number; periodoOrigen: string; montoExceso: number } | null;
}

export function NuevaFacturaClient({
  initialData,
  nombreHogar
}: {
  initialData: InsumosFacturaDTO;
  nombreHogar: string;
}) {
  const router = useRouter();
  const [data, setData] = React.useState<InsumosFacturaDTO>(initialData);
  const [periodo, setPeriodo] = React.useState(initialData.periodo);
  const [loadingPeriodo, setLoadingPeriodo] = React.useState(false);

  const [gastosFijosEdit, setGastosFijosEdit] = React.useState<
    Array<{ gastoFijoId: number; descripcion: string; importe: number }>
  >(() =>
    initialData.gastosFijosPlantilla.map((g) => ({
      gastoFijoId: g.id,
      descripcion: g.nombre,
      importe: g.importeBase
    }))
  );
  const [partidaCumpleanos, setPartidaCumpleanos] = React.useState(
    initialData.sugeridoCumpleanos
  );
  const [presupuestoMercaderia, setPresupuestoMercaderia] = React.useState(
    initialData.presupuestoMercaderiaDefault
  );
  const [aplicarDescuentoExceso, setAplicarDescuentoExceso] = React.useState(
    Boolean(initialData.alertaExcesoAnterior)
  );
  const [ahorroPlanificado, setAhorroPlanificado] = React.useState(15000000);
  const [objetivoAhorroId, setObjetivoAhorroId] = React.useState<string>(
    initialData.objetivosAhorro[0] ? String(initialData.objetivosAhorro[0].id) : ""
  );

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function cambiarPeriodo(nuevoPeriodo: string) {
    setPeriodo(nuevoPeriodo);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(nuevoPeriodo)) return;
    setLoadingPeriodo(true);
    setError(null);
    try {
      const res = await fetch(`/api/facturas/insumos?periodo=${nuevoPeriodo}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message || "No pudimos cargar los insumos de ese período.");
      } else {
        const d: InsumosFacturaDTO = json.data;
        setData(d);
        setGastosFijosEdit(
          d.gastosFijosPlantilla.map((g) => ({
            gastoFijoId: g.id,
            descripcion: g.nombre,
            importe: g.importeBase
          }))
        );
        setPartidaCumpleanos(d.sugeridoCumpleanos);
        setPresupuestoMercaderia(d.presupuestoMercaderiaDefault);
        setAplicarDescuentoExceso(Boolean(d.alertaExcesoAnterior));
      }
    } catch {
      setError("Error de red al consultar los insumos del período.");
    } finally {
      setLoadingPeriodo(false);
    }
  }

  const totalGastosFijos = gastosFijosEdit.reduce((a, g) => a + g.importe, 0);
  const descuentoExceso =
    aplicarDescuentoExceso && data.alertaExcesoAnterior
      ? data.alertaExcesoAnterior.montoExceso
      : 0;
  const totalCompromisos =
    totalGastosFijos +
    data.totalTarjetasYVarios +
    partidaCumpleanos +
    presupuestoMercaderia +
    descuentoExceso +
    ahorroPlanificado;
  const sobranteNeto = data.totalIngresos - totalCompromisos;

  async function handleEmitir() {
    setSubmitting(true);
    setError(null);
    const res = await emitirFacturaAction({
      periodo: data.periodo,
      gastosFijos: gastosFijosEdit,
      partidaCumpleanos,
      presupuestoMercaderia,
      aplicarDescuentoExcesoAnterior: aplicarDescuentoExceso,
      ahorroPlanificado,
      objetivoAhorroId: objetivoAhorroId ? Number(objetivoAhorroId) : null
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error.message);
      return;
    }

    router.push(`/facturas/${res.data.factura.id}`);
    router.refresh();
  }

  return (
    <Stack gap="lg">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/facturas">
            <ArrowLeft className="h-4 w-4" /> Volver a Facturas
          </Link>
        </Button>
      </div>

      <PageHeader
        image={MODULE_BANNERS.facturas.src}
        imageAlt={MODULE_BANNERS.facturas.alt}
        eyebrow="EMISIÓN DE COMPROBANTE · CONGELAMIENTO MENSUAL"
        title="Emitir Factura Mensual Familiar"
        description="Ajustá los gastos fijos del mes, la previsión de cumpleaños, la Variable de Mercadería y el ahorro planificado. Al emitir se congelan los renglones."
        actions={
          <div className="flex items-center gap-2 rounded-full bg-black/45 border border-white/20 px-3 py-1.5 text-[#F1F5F2]">
            <Label htmlFor="fac-periodo" className="text-[10px] text-[#DFB162]">
              Período:
            </Label>
            <Input
              id="fac-periodo"
              type="month"
              value={periodo}
              onChange={(e) => void cambiarPeriodo(e.target.value)}
              className="w-36 h-8 bg-transparent border-0 text-[#F1F5F2] px-1"
            />
          </div>
        }
      />

      {data.facturaActivaExistente ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm">
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>
              Ya existe la factura emitida{" "}
              <strong className="font-mono">
                {data.facturaActivaExistente.numeroFormateado}
              </strong>{" "}
              para el período {data.periodo}. Para reemitir, primero debés anularla desde su comprobante.
            </span>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href={`/facturas/${data.facturaActivaExistente.id}`}>
              Ver factura existente
            </Link>
          </Button>
        </div>
      ) : null}

      {error ? (
        <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* SPLIT VIEW DE 2 COLUMNAS EN ESCRITORIO (§8) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUMNA IZQUIERDA: FORMULARIO EDITABLE */}
        <div className="lg:col-span-7 space-y-4">
          {data.alertaExcesoAnterior ? (
            <Card className="border-red-300 bg-red-50/70 dark:bg-red-950/30">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                  <CardTitle className="text-sm text-destructive">
                    Alerta de Descuento por Exceso Anterior ({data.alertaExcesoAnterior.periodoOrigen})
                  </CardTitle>
                </div>
                <CardDescription>
                  En el cierre de mercadería de {data.alertaExcesoAnterior.periodoOrigen} hubo un exceso al contado de{" "}
                  <strong className="tabular-money">
                    {formatARS(data.alertaExcesoAnterior.montoExceso)}
                  </strong>
                  .
                </CardDescription>
              </CardHeader>
              <CardContent>
                <label className="flex items-center gap-2.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aplicarDescuentoExceso}
                    onChange={(e) => setAplicarDescuentoExceso(e.target.checked)}
                    className="h-4 w-4 rounded accent-primary"
                  />
                  <span>
                    Aplicar descuento de {formatARS(data.alertaExcesoAnterior.montoExceso)} en esta factura mensual
                  </span>
                </label>
              </CardContent>
            </Card>
          ) : null}

          {/* 1. Ingresos precargados */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle>1. Ingresos del Mes ({data.periodo})</CardTitle>
                <StatusBadge tone="green" className="tabular-money">
                  {formatARS(data.totalIngresos)}
                </StatusBadge>
              </div>
              <CardDescription>
                Precargados automáticamente desde el módulo Finanzas.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              {data.ingresos.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No hay ingresos cargados para {data.periodo}. Podés cargarlos en{" "}
                  <Link href={`/finanzas?periodo=${data.periodo}`} className="text-primary underline">
                    Finanzas
                  </Link>
                  .
                </p>
              ) : (
                data.ingresos.map((i) => (
                  <div
                    key={i.id}
                    className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2 text-xs"
                  >
                    <span className="font-medium">
                      {i.descripcion}{" "}
                      <span className="text-muted-foreground">({i.fuente})</span>
                    </span>
                    <span className="font-bold tabular-money text-primary">
                      {formatARS(i.importe)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* 2. Gastos fijos editables para esta factura */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle>2. Gastos Fijos del Mes</CardTitle>
                <StatusBadge tone="neutral" className="tabular-money">
                  {formatARS(totalGastosFijos)}
                </StatusBadge>
              </div>
              <CardDescription>
                Podés ajustar los importes exactos de las boletas de este mes antes de congelar la factura.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {gastosFijosEdit.map((g, idx) => (
                <div
                  key={g.gastoFijoId}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <div className="col-span-7 text-xs font-semibold truncate">
                    {g.descripcion}
                  </div>
                  <div className="col-span-5">
                    <MoneyInput
                      valueCentavos={g.importe}
                      onChangeCentavos={(val) => {
                        setGastosFijosEdit((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, importe: val } : item
                          )
                        );
                      }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* 3. Tarjetas y Varios Contado */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle>3. Resúmenes de Tarjetas y Varios Contado</CardTitle>
                <StatusBadge tone="teal" className="tabular-money">
                  {formatARS(data.totalTarjetasYVarios)}
                </StatusBadge>
              </div>
              <CardDescription>
                Calculados según la regla de corte día 28 + gastos varios al contado del período.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs">
              {data.resumenTarjetas.map((t) => (
                <div
                  key={t.tarjetaId}
                  className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2"
                >
                  <span className="font-semibold">
                    Resumen {t.nombre} {t.ultimos4 ? `(*${t.ultimos4})` : ""}{" "}
                    <span className="text-muted-foreground font-normal">
                      ({t.cantidadCuotas} cuota/s)
                    </span>
                  </span>
                  <span className="font-bold tabular-money">{formatARS(t.total)}</span>
                </div>
              ))}
              {data.gastosVariosContado.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2"
                >
                  <span>
                    {v.descripcion}{" "}
                    <span className="text-muted-foreground">({v.medioContado})</span>
                  </span>
                  <span className="font-bold tabular-money">{formatARS(v.importe)}</span>
                </div>
              ))}
              {data.resumenTarjetas.length === 0 &&
              data.gastosVariosContado.length === 0 ? (
                <p className="text-muted-foreground">
                  Sin cuotas de tarjetas ni gastos varios al contado en este período.
                </p>
              ) : null}
            </CardContent>
          </Card>

          {/* 4. Partidas Variables */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>4. Cumpleaños, Variable de Mercadería y Ahorro</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="fac-cumple">
                  Previsión Cumpleaños y Eventos ({data.eventosMes.length} fecha/s en el calendario)
                </Label>
                <MoneyInput
                  id="fac-cumple"
                  valueCentavos={partidaCumpleanos}
                  onChangeCentavos={setPartidaCumpleanos}
                />
                {data.eventosMes.length > 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    {data.eventosMes
                      .map((e) => `${e.dia}/${e.mes} ${e.titulo}`)
                      .join(" · ")}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fac-merc">
                  Presupuesto Variable de Mercadería (tope de compras Súper al contado)
                </Label>
                <MoneyInput
                  id="fac-merc"
                  valueCentavos={presupuestoMercaderia}
                  onChangeCentavos={setPresupuestoMercaderia}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fac-ahorro">
                  Ahorro Planificado (se acredita automáticamente al Fondo de Ahorros al emitir)
                </Label>
                <MoneyInput
                  id="fac-ahorro"
                  valueCentavos={ahorroPlanificado}
                  onChangeCentavos={setAhorroPlanificado}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fac-obj-ahorro">
                  ¿A qué objetivo destinás el ahorro de este mes?
                </Label>
                <select
                  id="fac-obj-ahorro"
                  value={objetivoAhorroId}
                  onChange={(e) => setObjetivoAhorroId(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="">Fondo General (sin objetivo específico)</option>
                  {data.objetivosAhorro.map((obj) => (
                    <option key={obj.id} value={String(obj.id)}>
                      {obj.nombre} ({obj.porcentaje}% · {formatARS(obj.montoAcumulado)} /{" "}
                      {formatARS(obj.montoObjetivo)})
                    </option>
                  ))}
                </select>
                {data.objetivosAhorro.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    Podés crear metas como <strong>Vacaciones</strong> desde{" "}
                    <Link href="/finanzas?tab=ahorros" className="text-primary font-semibold underline">
                      Finanzas → Fondo de Ahorros
                    </Link>
                    .
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* COLUMNA DERECHA: VISTA PREVIA EN VIVO DEL COMPROBANTE */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <Card className="border-2 border-primary/25 shadow-md">
            <CardHeader className="border-b border-border bg-secondary/40 rounded-t-2xl">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <FamilyLogo size={36} />
                  <div>
                    <CardTitle className="text-base">{nombreHogar}</CardTitle>
                    <CardDescription className="text-xs">
                      Vista Previa · {formatPeriodoLabel(data.periodo, false)}
                    </CardDescription>
                  </div>
                </div>
                <StatusBadge tone="teal">
                  <Sparkles className="h-3 w-3" /> En vivo
                </StatusBadge>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between font-bold text-primary">
                <span>Total Ingresos del Mes</span>
                <span className="tabular-money">{formatARS(data.totalIngresos)}</span>
              </div>

              <div className="border-t border-dashed border-border pt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">− Gastos Fijos</span>
                  <span className="tabular-money font-semibold">
                    {formatARS(totalGastosFijos)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">− Tarjetas y Varios Contado</span>
                  <span className="tabular-money font-semibold">
                    {formatARS(data.totalTarjetasYVarios)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">− Previsión Cumpleaños</span>
                  <span className="tabular-money font-semibold">
                    {formatARS(partidaCumpleanos)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">− Variable de Mercadería</span>
                  <span className="tabular-money font-semibold">
                    {formatARS(presupuestoMercaderia)}
                  </span>
                </div>
                {descuentoExceso > 0 ? (
                  <div className="flex justify-between text-destructive font-semibold">
                    <span>− Descuento Exceso Anterior</span>
                    <span className="tabular-money">{formatARS(descuentoExceso)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                  <span>
                    − Ahorro Planificado
                    {objetivoAhorroId
                      ? ` (${data.objetivosAhorro.find((o) => String(o.id) === objetivoAhorroId)?.nombre ?? "Objetivo"})`
                      : ""}
                  </span>
                  <span className="tabular-money">{formatARS(ahorroPlanificado)}</span>
                </div>
              </div>

              <div className="border-t-2 border-border pt-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Sobrante Neto del Mes
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {sobranteNeto >= 0
                      ? "Presupuesto equilibrado"
                      : "Atención: compromisos superan ingresos"}
                  </p>
                </div>
                <p
                  className={`text-xl font-extrabold tabular-money ${
                    sobranteNeto < 0 ? "text-destructive" : "text-primary"
                  }`}
                >
                  {formatARS(sobranteNeto)}
                </p>
              </div>

              <div className="pt-3">
                <Button
                  size="lg"
                  className="w-full font-bold"
                  disabled={
                    submitting ||
                    loadingPeriodo ||
                    Boolean(data.facturaActivaExistente)
                  }
                  onClick={() => void handleEmitir()}
                >
                  {submitting ? (
                    "Emitiendo y congelando renglones..."
                  ) : (
                    <>
                      <ReceiptText className="h-4 w-4" /> Emitir Factura Mensual
                    </>
                  )}
                </Button>
                <p className="text-[11px] text-center text-muted-foreground mt-2 flex items-center justify-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                  Asigna numeración correlativa y acredita el ahorro planificado.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Stack>
  );
}
