import { jsonOk, withAuthApi } from "@/lib/http";
import { obtenerInsumosNuevaFactura } from "@/services/facturas.service";

export async function GET(request: Request) {
  return withAuthApi(async (user) => {
    const { searchParams } = new URL(request.url);
    const periodo = searchParams.get("periodo") || undefined;
    const data = await obtenerInsumosNuevaFactura(user, periodo);
    return jsonOk(data);
  });
}
