import { jsonCreated, jsonOk, parseJsonBody, withAuthApi } from "@/lib/http";
import {
  confirmarCompraSupermercado,
  listarComprasSuper
} from "@/services/supermercado.service";

export async function GET(request: Request) {
  return withAuthApi(async (user) => {
    const { searchParams } = new URL(request.url);
    const periodo = searchParams.get("periodo") || undefined;
    const data = await listarComprasSuper(user, periodo);
    return jsonOk({ data });
  });
}

export async function POST(request: Request) {
  return withAuthApi(async (user) => {
    const body = await parseJsonBody(request);
    const data = await confirmarCompraSupermercado(user, body);
    return jsonCreated(data);
  });
}
