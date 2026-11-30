import { jsonOk, withAuthApi } from "@/lib/http";
import { obtenerTablero } from "@/services/tablero.service";

export async function GET(request: Request) {
  return withAuthApi(async (user) => {
    const { searchParams } = new URL(request.url);
    const periodo = searchParams.get("periodo") || undefined;
    const data = await obtenerTablero(user, periodo);
    return jsonOk(data);
  });
}
