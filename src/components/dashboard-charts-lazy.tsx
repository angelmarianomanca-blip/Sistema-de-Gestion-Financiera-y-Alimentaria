"use client";

import dynamic from "next/dynamic";

const DashboardChartsDynamic = dynamic(
  () => import("./dashboard-charts").then((m) => m.DashboardCharts),
  {
    ssr: false,
    loading: () => (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 h-72 rounded-2xl border border-border/70 bg-card animate-pulse" />
        <div className="lg:col-span-5 h-72 rounded-2xl border border-border/70 bg-card animate-pulse" />
      </div>
    )
  }
);

export function DashboardChartsLazy(
  props: React.ComponentProps<typeof DashboardChartsDynamic>
) {
  return <DashboardChartsDynamic {...props} />;
}
