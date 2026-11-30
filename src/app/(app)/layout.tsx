import * as React from "react";
import { redirect } from "next/navigation";
import { getPeriodoActualAR } from "@/lib/format";
import { getCurrentUser } from "@/lib/session";
import { obtenerAlertasVisuales } from "@/services/alertas.service";
import { listarProductos } from "@/services/productos.service";
import { obtenerConfiguracionFamiliar } from "@/services/usuarios.service";
import { AppShell } from "@/components/app-shell";

export default async function ProtectedAppLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const periodoActual = getPeriodoActualAR();
  const [cfg, alertas, faltantes] = await Promise.all([
    obtenerConfiguracionFamiliar(user),
    obtenerAlertasVisuales(user, periodoActual),
    listarProductos(user, { soloFaltantes: true })
  ]);

  return (
    <AppShell
      user={user}
      nombreHogar={cfg.nombreHogar}
      periodoActual={periodoActual}
      alertasCount={alertas.length}
      faltantesCount={faltantes.length}
    >
      {children}
    </AppShell>
  );
}
