import { jsonOk, withAuthApi } from "@/lib/http";
import { obtenerEstadoSupermercado } from "@/services/supermercado.service";

export async function GET(request: Request) {
  return withAuthApi(async (user) => {
    const { searchParams } = new URL(request.url);
    const periodo = searchParams.get("periodo") || undefined;
    const data = await obtenerEstadoSupermercado(user, periodo);
    return jsonOk(data);
  });
}
