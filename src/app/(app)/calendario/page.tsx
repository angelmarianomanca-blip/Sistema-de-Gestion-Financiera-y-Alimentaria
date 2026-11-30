import { requireCurrentUser } from "@/lib/session";
import { obtenerCalendarioMensual } from "@/services/calendario.service";
import { CalendarioClient } from "@/components/calendario-client";

export const metadata = {
  title: "Calendario Familiar"
};

export default async function CalendarioPage({
  searchParams
}: {
  searchParams: Promise<{ anio?: string; mes?: string }>;
}) {
  const user = await requireCurrentUser();
  const sp = await searchParams;
  const anio = sp.anio ? Number(sp.anio) : undefined;
  const mes = sp.mes ? Number(sp.mes) : undefined;

  const data = await obtenerCalendarioMensual(user, anio, mes);

  return (
    <CalendarioClient
      data={data}
      puedeEditar={user.rol !== "integrante"}
    />
  );
}
