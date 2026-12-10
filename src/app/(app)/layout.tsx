import * as React from "react";
import { redirect } from "next/navigation";
import { getPeriodoActualAR } from "@/lib/format";
import { getCurrentUser } from "@/lib/session";
import { obtenerResumenShell } from "@/services/alertas.service";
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
  const shell = await obtenerResumenShell(user, periodoActual);

  return (
    <AppShell
      user={user}
      nombreHogar={shell.nombreHogar}
      periodoActual={periodoActual}
      alertasCount={shell.alertasCount}
      faltantesCount={shell.faltantesCount}
    >
      {children}
    </AppShell>
  );
}
