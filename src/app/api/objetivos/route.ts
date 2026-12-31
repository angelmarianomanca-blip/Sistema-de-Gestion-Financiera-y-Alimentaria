import { jsonCreated, jsonOk, parseJsonBody, withAuthApi } from "@/lib/http";
import {
  crearObjetivoAhorro,
  listarObjetivosAhorro
} from "@/services/objetivos.service";

export async function GET() {
  return withAuthApi(async (user) => {
    const data = await listarObjetivosAhorro(user, false);
    return jsonOk(data);
  });
}

export async function POST(request: Request) {
  return withAuthApi(async (user) => {
    const body = await parseJsonBody(request);
    const created = await crearObjetivoAhorro(user, body);
    return jsonCreated(created);
  });
}
