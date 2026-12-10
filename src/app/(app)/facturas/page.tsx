import Link from "next/link";
import {
  ReceiptText,
  Plus,
  FileText,
  CheckCircle2,
  XCircle,
  Clock
} from "lucide-react";
import { formatARS, formatDateAR, formatPeriodoLabel } from "@/lib/format";
import { MODULE_BANNERS } from "@/lib/mercaderia-media";
import { requireCurrentUser } from "@/lib/session";
import { listarFacturas } from "@/services/facturas.service";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  EmptyState,
  ForbiddenView,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";

export const metadata = {
  title: "Facturas Mensuales"
};

export default async function FacturasPage() {
  const user = await requireCurrentUser();
  if (user.rol === "integrante") {
    return (
      <ForbiddenView
        modulo="Facturas Mensuales Familiares"
        rolesRequeridos="Administrador y Co-gestor"
      />
    );
  }

  const facturas = await listarFacturas(user);
  const esAdmin = user.rol === "admin";

  return (
    <Stack gap="lg">
      <PageHeader
        image={MODULE_BANNERS.facturas.src}
        imageAlt={MODULE_BANNERS.facturas.alt}
        eyebrow="COMPROBANTES MENSUALES · ARCHIVO PDF A4"
        title="Facturas Mensuales Familiares"
        description="Comprobantes mensuales congelados con descarga en PDF (CR-01), seguimiento aislado de Variable de Mercadería y cierre de sobrantes o excesos."
        actions={
          esAdmin ? (
            <Button asChild>
              <Link href="/facturas/nueva">
                <Plus className="h-4 w-4" /> Emitir Nueva Factura
              </Link>
            </Button>
          ) : null
        }
      />

      {facturas.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="h-5 w-5" />}
          title="Aún no se emitieron facturas mensuales"
          description="El administrador puede emitir el primer comprobante mensual para congelar los compromisos del mes y fijar la Variable de Mercadería."
          action={
            esAdmin ? (
              <Button asChild>
                <Link href="/facturas/nueva">
                  <Plus className="h-4 w-4" /> Emitir primera factura
                </Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-secondary/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-bold">Comprobante</th>
                  <th className="px-4 py-3 text-left font-bold">Período</th>
                  <th className="px-4 py-3 text-left font-bold">Estado</th>
                  <th className="px-4 py-3 text-left font-bold">Mercadería</th>
                  <th className="px-4 py-3 text-right font-bold">Ingresos</th>
                  <th className="px-4 py-3 text-right font-bold">Ahorro Plan.</th>
                  <th className="px-4 py-3 text-right font-bold">Sobrante Neto</th>
                  <th className="px-4 py-3 text-right font-bold">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {facturas.map((f) => (
                  <tr
                    key={f.id}
                    className={
                      f.estado === "anulada"
                        ? "opacity-65 bg-destructive/5"
                        : "hover:bg-secondary/30"
                    }
                  >
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold text-foreground">
                        {f.numeroFormateado}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {formatDateAR(f.fechaEmision)} · {f.usuarioNombre}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {formatPeriodoLabel(f.periodo, false)}
                      <div className="text-[11px] font-mono text-muted-foreground">
                        {f.periodo}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {f.estado === "emitida" ? (
                        <StatusBadge tone="green">
                          <CheckCircle2 className="h-3 w-3" /> Emitida
                        </StatusBadge>
                      ) : (
                        <StatusBadge tone="red">
                          <XCircle className="h-3 w-3" /> Anulada
                        </StatusBadge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {f.estado === "anulada" ? (
                        <span className="text-xs text-muted-foreground">—</span>
                      ) : f.cierreMercaderiaEstado === "cerrado" && f.cierreMercaderia ? (
                        <StatusBadge
                          tone={
                            f.cierreMercaderia.resultado === "sobrante_a_ahorro"
                              ? "green"
                              : f.cierreMercaderia.resultado === "exceso_alerta"
                                ? "red"
                                : "neutral"
                          }
                        >
                          {f.cierreMercaderia.resultado === "sobrante_a_ahorro"
                            ? `Cerrada (+${formatARS(f.cierreMercaderia.diferencia)} ahorro)`
                            : f.cierreMercaderia.resultado === "exceso_alerta"
                              ? `Exceso (${formatARS(Math.abs(f.cierreMercaderia.diferencia))})`
                              : "Cerrada equilibrada"}
                        </StatusBadge>
                      ) : (
                        <StatusBadge tone="amber">
                          <Clock className="h-3 w-3" /> Abierta ({formatARS(f.presupuestoMercaderia)})
                        </StatusBadge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-money font-semibold">
                      {formatARS(f.totalIngresos)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-money text-emerald-700 dark:text-emerald-400 font-semibold">
                      {formatARS(f.ahorroPlanificado)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right tabular-money font-extrabold ${
                        f.sobranteNeto < 0 ? "text-destructive" : "text-primary"
                      }`}
                    >
                      {formatARS(f.sobranteNeto)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/facturas/${f.id}`}>
                          <FileText className="h-3.5 w-3.5" /> Ver / PDF
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </Stack>
  );
}
