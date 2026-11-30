import { jsonCreated, parseJsonBody, withAuthApi } from "@/lib/http";
import { registrarGastoTarjeta } from "@/services/tarjetas.service";

export async function POST(request: Request) {
  return withAuthApi(async (user) => {
    const body = await parseJsonBody(request);
    const created = await registrarGastoTarjeta(user, body);
    return jsonCreated(created);
  });
}
