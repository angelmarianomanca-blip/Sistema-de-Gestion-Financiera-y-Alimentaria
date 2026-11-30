import { jsonCreated, jsonOk, parseJsonBody, withAuthApi } from "@/lib/http";
import { emitirFacturaMensual, listarFacturas } from "@/services/facturas.service";

export async function GET() {
  return withAuthApi(async (user) => {
    const data = await listarFacturas(user);
    return jsonOk({ data });
  });
}

export async function POST(request: Request) {
  return withAuthApi(async (user) => {
    const body = await parseJsonBody(request);
    const data = await emitirFacturaMensual(user, body);
    return jsonCreated(data);
  });
}
