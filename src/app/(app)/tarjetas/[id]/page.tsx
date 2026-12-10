import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CreditCard, Calendar } from "lucide-react";
import {
  formatARS,
  formatDateAR,
  formatPeriodoCorto,
  formatPeriodoLabel,
  getPeriodoActualAR
} from "@/lib/format";
import { MODULE_BANNERS } from "@/lib/mercaderia-media";
import { ApiError } from "@/lib/errors";
import { requireCurrentUser } from "@/lib/session";
import { obtenerDetalleTarjeta } from "@/services/tarjetas.service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  EmptyState,
  ForbiddenView,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";
import {
  AgregarGastoEnTarjetaButton,
  EliminarGastoTarjetaButton
} from "@/components/tarjeta-detalle-actions";

export const metadata = {
  title: "Detalle de Tarjeta"
};

export default async function TarjetaDetallePage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ periodo?: string }>;
}) {
  const user = await requireCurrentUser();
  if (user.rol === "integrante") {
    return (
      <ForbiddenView
        modulo="Detalle de Tarjeta"
        rolesRequeridos="Administrador y Co-gestor"
      />
    );
  }

  const { id } = await params;
  const sp = await searchParams;
  const tarjetaId = Number(id);
  if (!Number.isInteger(tarjetaId) || tarjetaId <= 0) {
    notFound();
  }

  const periodo =
    sp.periodo && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.periodo)
      ? sp.periodo
      : getPeriodoActualAR();

  let detalle;
  try {
    detalle = await obtenerDetalleTarjeta(user, tarjetaId, periodo);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    throw err;
  }

  const maxProy = Math.max(1, ...detalle.proyeccion.map((p) => p.total));

  return (
    <Stack gap="lg">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/tarjetas">
            <ArrowLeft className="h-4 w-4" /> Volver a Tarjetas
          </Link>
        </Button>
      </div>

      <PageHeader
        image={MODULE_BANNERS.tarjetas.src}
        imageAlt={MODULE_BANNERS.tarjetas.alt}
        eyebrow={`${detalle.tarjeta.marca.toUpperCase()} · CORTE DÍA ${detalle.tarjeta.diaCierre}`}
        title={`${detalle.tarjeta.nombre}${detalle.tarjeta.ultimos4 ? ` (•••• ${detalle.tarjeta.ultimos4})` : ""}`}
        description={`Vencimiento día ${detalle.tarjeta.diaVencimiento} · Resumen ${formatPeriodoLabel(detalle.periodo, false)}`}
        badge={
          <StatusBadge tone="teal" className="text-xs tabular-money bg-black/55 border-[#1E9E76]/50 text-[#86EFCE]">
            Total {detalle.periodo}: {formatARS(detalle.totalResumen)}
          </StatusBadge>
        }
        actions={
          detalle.tarjeta.activa ? (
            <AgregarGastoEnTarjetaButton
              tarjeta={{
                id: detalle.tarjeta.id,
                nombre: detalle.tarjeta.nombre,
                marca: detalle.tarjeta.marca,
                ultimos4: detalle.tarjeta.ultimos4,
                diaCierre: detalle.tarjeta.diaCierre
              }}
            />
          ) : null
        }
      />

      {/* PROYECCIÓN 6 PERÍODOS */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            <CardTitle>Proyección de Resúmenes por Período</CardTitle>
          </div>
          <CardDescription>
            Hacé clic en cualquier período para inspeccionar sus cuotas imputadas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {detalle.proyeccion.map((p) => {
              const active = p.periodo === detalle.periodo;
              const pct = Math.round((p.total / maxProy) * 100);
              return (
                <Link
                  key={p.periodo}
                  href={`/tarjetas/${detalle.tarjeta.id}?periodo=${p.periodo}`}
                  className={`rounded-xl border p-3 transition-colors space-y-1.5 ${
                    active
                      ? "border-primary bg-primary/10"
                      : "border-border bg-background hover:bg-secondary/60"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{formatPeriodoCorto(p.periodo)}</span>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {p.cantidadCuotas}c
                    </span>
                  </div>
                  <p className="text-sm font-extrabold tabular-money">
                    {formatARS(p.total)}
                  </p>
                  <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                    <div
                      className={`h-full rounded-full ${active ? "bg-primary" : "bg-warm"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* DETALLE DE CUOTAS DEL PERÍODO */}
      <Card>
        <CardHeader>
          <CardTitle>
            Cuotas imputadas a {formatPeriodoLabel(detalle.periodo, false)}
          </CardTitle>
          <CardDescription>
            Cada compra realizada del día 29 en adelante se difiere automáticamente al período siguiente.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {detalle.cuotas.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<CreditCard className="h-5 w-5" />}
                title="Sin cuotas en este resumen"
                description={`No hay cuotas activas imputadas al período ${detalle.periodo} para esta tarjeta.`}
              />
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-y border-border bg-secondary/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-bold">Fecha compra</th>
                  <th className="px-4 py-3 text-left font-bold">Concepto</th>
                  <th className="px-4 py-3 text-left font-bold">Origen</th>
                  <th className="px-4 py-3 text-center font-bold">Cuota</th>
                  <th className="px-4 py-3 text-right font-bold">Importe cuota</th>
                  <th className="px-4 py-3 text-right font-bold">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {detalle.cuotas.map((c) => (
                  <tr key={c.id} className="hover:bg-secondary/30">
                    <td className="px-4 py-3 text-xs tabular-money text-muted-foreground">
                      {formatDateAR(c.fechaCompra)}
                    </td>
                    <td className="px-4 py-3 font-semibold">{c.descripcion}</td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={c.compraSuperId ? "warm" : "teal"}>
                        {c.compraSuperId ? "Supermercado" : "Externo Tarjeta"}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <StatusBadge tone="teal" className="tabular-money">
                        {c.numeroCuota} / {c.totalCuotas}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-money">
                      {formatARS(c.importeCuota)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!c.compraSuperId ? (
                        <EliminarGastoTarjetaButton
                          gastoVarioId={c.gastoVarioId}
                          tarjetaId={detalle.tarjeta.id}
                          descripcion={c.descripcion}
                        />
                      ) : (
                        <span className="text-[11px] text-muted-foreground">Súper</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-border bg-secondary/40">
                <tr>
                  <td colSpan={4} className="px-4 py-3 font-extrabold text-right">
                    Total resumen {detalle.periodo}
                  </td>
                  <td className="px-4 py-3 text-right font-extrabold tabular-money text-primary">
                    {formatARS(detalle.totalResumen)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}
