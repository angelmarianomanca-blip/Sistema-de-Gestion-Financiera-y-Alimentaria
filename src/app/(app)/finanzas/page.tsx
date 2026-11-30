import { getPeriodoActualAR } from "@/lib/format";
import { requireCurrentUser } from "@/lib/session";
import { obtenerPanelFinanzas } from "@/services/finanzas.service";
import { ForbiddenView } from "@/components/primitives";
import { FinanzasClient } from "@/components/finanzas-client";

export const metadata = {
  title: "Finanzas"
};

export default async function FinanzasPage({
  searchParams
}: {
  searchParams: Promise<{ periodo?: string; tab?: string }>;
}) {
  const user = await requireCurrentUser();
  if (user.rol === "integrante") {
    return (
      <ForbiddenView
        modulo="Finanzas Familiares"
        rolesRequeridos="Administrador y Co-gestor"
      />
    );
  }

  const sp = await searchParams;
  const periodo =
    sp.periodo && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.periodo)
      ? sp.periodo
      : getPeriodoActualAR();
  const validTabs = ["ingresos", "fijos", "varios", "ahorros"] as const;
  const initialTab = validTabs.includes(sp.tab as (typeof validTabs)[number])
    ? (sp.tab as (typeof validTabs)[number])
    : "ingresos";

  const panel = await obtenerPanelFinanzas(user, periodo);

  return <FinanzasClient data={panel} initialTab={initialTab} />;
}
