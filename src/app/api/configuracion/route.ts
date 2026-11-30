import { jsonOk, parseJsonBody, withAuthApi } from "@/lib/http";
import {
  actualizarConfiguracionFamiliar,
  obtenerConfiguracionFamiliar
} from "@/services/usuarios.service";

export async function GET() {
  return withAuthApi(async (user) => {
    const data = await obtenerConfiguracionFamiliar(user);
    return jsonOk({ data });
  });
}

export async function PATCH(request: Request) {
  return withAuthApi(async (user) => {
    const body = await parseJsonBody(request);
    const data = await actualizarConfiguracionFamiliar(user, body);
    return jsonOk({ data });
  });
}
