import { getPeriodoActualAR } from "@/lib/format";
import { requireCurrentUser } from "@/lib/session";
import { listarTarjetas } from "@/services/tarjetas.service";
import { ForbiddenView } from "@/components/primitives";
import { TarjetasClient } from "@/components/tarjetas-client";

export const metadata = {
  title: "Tarjetas"
};

export default async function TarjetasPage({
  searchParams
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const user = await requireCurrentUser();
  if (user.rol === "integrante") {
    return (
      <ForbiddenView
        modulo="Tarjetas de Crédito"
        rolesRequeridos="Administrador y Co-gestor"
      />
    );
  }

  const sp = await searchParams;
  const periodo =
    sp.periodo && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.periodo)
      ? sp.periodo
      : getPeriodoActualAR();

  const tarjetas = await listarTarjetas(user, periodo);

  return (
    <TarjetasClient
      tarjetas={tarjetas}
      esAdmin={user.rol === "admin"}
      periodoActual={periodo}
    />
  );
}
