import { getPeriodoActualAR } from "@/lib/format";
import { requireCurrentUser } from "@/lib/session";
import { obtenerEstadoSupermercado } from "@/services/supermercado.service";
import { SupermercadoClient } from "@/components/supermercado-client";

export const metadata = {
  title: "Modo Supermercado"
};

export default async function SupermercadoPage() {
  const user = await requireCurrentUser();
  const estado = await obtenerEstadoSupermercado(user, getPeriodoActualAR());
  return <SupermercadoClient data={estado} />;
}
