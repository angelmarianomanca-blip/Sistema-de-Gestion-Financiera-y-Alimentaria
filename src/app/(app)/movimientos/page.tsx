import Link from "next/link";
import { BookOpen, Search, Filter } from "lucide-react";
import { formatARS, formatDateTimeAR } from "@/lib/format";
import { MODULE_BANNERS } from "@/lib/mercaderia-media";
import { requireCurrentUser } from "@/lib/session";
import { listarLibroMovimientos } from "@/services/finanzas.service";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  EmptyState,
  ForbiddenView,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";

export const metadata = {
  title: "Libro Diario Auditable"
};

const MODULOS = ["all", "Finanzas", "Tarjetas", "Facturas", "Supermercado", "Ahorros"];

export default async function MovimientosPage({
  searchParams
}: {
  searchParams: Promise<{
    periodo?: string;
    modulo?: string;
    q?: string;
    page?: string;
  }>;
}) {
  const user = await requireCurrentUser();
  if (user.rol === "integrante") {
    return (
      <ForbiddenView
        modulo="Libro Diario de Movimientos"
        rolesRequeridos="Administrador y Co-gestor"
      />
    );
  }

  const sp = await searchParams;
  const periodo = sp.periodo?.trim() || "";
  const modulo = sp.modulo || "all";
  const q = sp.q?.trim() || "";
  const page = Math.max(1, Number(sp.page) || 1);

  const resultado = await listarLibroMovimientos(user, {
    periodo: periodo || undefined,
    modulo: modulo === "all" ? undefined : modulo,
    q: q || undefined,
    page,
    pageSize: 30
  });

  const totalPages = Math.max(1, Math.ceil(resultado.total / resultado.pageSize));

  function buildUrl(nextPage: number) {
    const params = new URLSearchParams();
    if (periodo) params.set("periodo", periodo);
    if (modulo && modulo !== "all") params.set("modulo", modulo);
    if (q) params.set("q", q);
    params.set("page", String(nextPage));
    return `/movimientos?${params.toString()}`;
  }

  return (
    <Stack gap="lg">
      <PageHeader
        image={MODULE_BANNERS.movimientos.src}
        imageAlt={MODULE_BANNERS.movimientos.alt}
        eyebrow="TRAZABILIDAD CONTABLE · LIBRO DIARIO"
        title="Libro Diario Auditable"
        description="Registro cronológico e inmutable de todos los movimientos financieros, facturas, ahorros, compras de supermercado y anulaciones."
        badge={
          <StatusBadge tone="teal" className="tabular-money bg-black/55 border-[#1E9E76]/50 text-[#86EFCE]">
            {resultado.total} asiento(s)
          </StatusBadge>
        }
      />

      {/* FILTROS GET */}
      <Card>
        <CardContent className="p-4">
          <form method="GET" action="/movimientos" className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5 relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                name="q"
                defaultValue={q}
                placeholder="Buscar por concepto o tipo..."
                className="pl-9"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                name="modulo"
                defaultValue={modulo}
                className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                {MODULOS.map((m) => (
                  <option key={m} value={m}>
                    {m === "all" ? "Todos los módulos" : m}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <Input
                name="periodo"
                type="month"
                defaultValue={periodo}
                aria-label="Filtrar por período"
              />
            </div>
            <div className="sm:col-span-2 flex gap-1.5">
              <Button type="submit" className="flex-1">
                <Filter className="h-4 w-4" /> Filtrar
              </Button>
              {(periodo || modulo !== "all" || q) ? (
                <Button asChild variant="outline" size="sm" className="h-10">
                  <Link href="/movimientos">Limpiar</Link>
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      {resultado.data.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="Sin asientos para los filtros elegidos"
          description="Ajustá el módulo, período o texto buscado para ver otros movimientos."
        />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-secondary/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-bold">Fecha y hora</th>
                  <th className="px-4 py-3 text-left font-bold">Período</th>
                  <th className="px-4 py-3 text-left font-bold">Módulo</th>
                  <th className="px-4 py-3 text-left font-bold">Descripción</th>
                  <th className="px-4 py-3 text-left font-bold">Usuario</th>
                  <th className="px-4 py-3 text-right font-bold">Importe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {resultado.data.map((m) => (
                  <tr key={m.id} className="hover:bg-secondary/30">
                    <td className="px-4 py-2.5 text-xs tabular-money text-muted-foreground whitespace-nowrap">
                      {formatDateTimeAR(m.fecha)}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-mono">{m.periodo}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge
                        tone={
                          m.modulo === "Ahorros"
                            ? "green"
                            : m.modulo === "Supermercado"
                              ? "warm"
                              : m.modulo === "Tarjetas"
                                ? "teal"
                                : "neutral"
                        }
                      >
                        {m.modulo}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      <p className="font-semibold text-foreground">{m.descripcion}</p>
                      <p className="text-[11px] font-mono text-muted-foreground">
                        {m.tipo}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">
                      {m.usuarioNombre}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-bold tabular-money whitespace-nowrap ${
                        m.importe > 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : m.importe < 0
                            ? "text-warm"
                            : "text-muted-foreground"
                      }`}
                    >
                      {formatARS(m.importe, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {totalPages > 1 ? (
              <div className="flex items-center justify-between px-4 py-3 border-t border-border text-xs">
                <span>
                  Página {resultado.page} de {totalPages} ({resultado.total} asientos)
                </span>
                <div className="flex gap-2">
                  {resultado.page > 1 ? (
                    <Button asChild size="sm" variant="outline">
                      <Link href={buildUrl(resultado.page - 1)}>Anterior</Link>
                    </Button>
                  ) : null}
                  {resultado.page < totalPages ? (
                    <Button asChild size="sm" variant="outline">
                      <Link href={buildUrl(resultado.page + 1)}>Siguiente</Link>
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}
    </Stack>
  );
}
