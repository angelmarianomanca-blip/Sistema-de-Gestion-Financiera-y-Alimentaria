import { jsonCreated, jsonOk, parseJsonBody, withAuthApi } from "@/lib/http";
import { crearTarjeta, listarTarjetas } from "@/services/tarjetas.service";

export async function GET(request: Request) {
  return withAuthApi(async (user) => {
    const { searchParams } = new URL(request.url);
    const periodo = searchParams.get("periodo") || undefined;
    const data = await listarTarjetas(user, periodo);
    return jsonOk({ data });
  });
}

export async function POST(request: Request) {
  return withAuthApi(async (user) => {
    const body = await parseJsonBody(request);
    const data = await crearTarjeta(user, body);
    return jsonCreated({ data });
  });
}
