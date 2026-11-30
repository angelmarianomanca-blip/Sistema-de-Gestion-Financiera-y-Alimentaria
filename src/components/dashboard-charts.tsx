"use client";

import * as React from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatARSCompact } from "@/lib/format";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

interface EvolucionItem {
  periodo: string;
  label: string;
  ingresos: number;
  gastosTotales: number;
  ahorroNeto: number;
}

interface DistribucionItem {
  label: string;
  valor: number;
  color: string;
}

export function DashboardCharts({
  evolucion,
  distribucion,
  periodoLabel
}: {
  evolucion: EvolucionItem[];
  distribucion: DistribucionItem[];
  periodoLabel: string;
}) {
  const barData = {
    labels: evolucion.map((e) => e.label),
    datasets: [
      {
        label: "Ingresos",
        data: evolucion.map((e) => Math.round(e.ingresos / 100)),
        backgroundColor: "#2d6a57",
        borderRadius: 6
      },
      {
        label: "Gastos",
        data: evolucion.map((e) => Math.round(e.gastosTotales / 100)),
        backgroundColor: "#c2653c",
        borderRadius: 6
      },
      {
        label: "Ahorro",
        data: evolucion.map((e) => Math.round(e.ahorroNeto / 100)),
        backgroundColor: "#3b82f6",
        borderRadius: 6
      }
    ]
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: { boxWidth: 12, font: { size: 12 }, color: "#9ca3af" }
      },
      tooltip: {
        callbacks: {
          label: (ctx: { dataset: { label?: string }; parsed: { y: number | null } }) =>
            `${ctx.dataset.label}: $ ${(ctx.parsed.y ?? 0).toLocaleString("es-AR")}`
        }
      }
    },
    scales: {
      x: {
        ticks: { color: "#9ca3af" },
        grid: { color: "rgba(148, 163, 184, 0.12)" }
      },
      y: {
        ticks: {
          color: "#9ca3af",
          callback: (val: string | number) =>
            `$ ${Math.round(Number(val) / 1000).toLocaleString("es-AR")}k`
        },
        grid: { color: "rgba(148, 163, 184, 0.12)" }
      }
    }
  };

  const distActivos = distribucion.filter((d) => d.valor > 0);
  const totalDist = distActivos.reduce((a, d) => a + d.valor, 0);

  const doughnutData = {
    labels: distActivos.map((d) => d.label),
    datasets: [
      {
        data: distActivos.map((d) => Math.round(d.valor / 100)),
        backgroundColor: distActivos.map((d) => d.color),
        borderWidth: 2,
        borderColor: "#ffffff"
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "62%",
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx: { label?: string; parsed: number }) =>
            `${ctx.label}: $ ${ctx.parsed.toLocaleString("es-AR")}`
        }
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle>Evolución últimos 6 meses</CardTitle>
          <CardDescription>
            Comparativo de ingresos, gastos totales y ahorro neto sin huecos mensuales
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <Bar data={barData} options={barOptions} />
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle>Distribución de {periodoLabel}</CardTitle>
          <CardDescription>
            Composición de gastos fijos, tarjetas, mercadería contado, varios y ahorro
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {distActivos.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-muted-foreground">
              Sin movimientos registrados para este período.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-48 relative">
                <Doughnut data={doughnutData} options={doughnutOptions} />
              </div>
              <div className="space-y-2">
                {distActivos.map((item) => {
                  const pct =
                    totalDist > 0
                      ? Math.round((item.valor / totalDist) * 100)
                      : 0;
                  return (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate font-medium text-foreground">
                          {item.label}
                        </span>
                      </span>
                      <span className="tabular-money font-bold shrink-0">
                        {formatARSCompact(item.valor)}{" "}
                        <span className="text-muted-foreground font-normal">
                          ({pct}%)
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
