import { jsonCreated, jsonOk, parseJsonBody, withAuthApi } from "@/lib/http";
import {
  crearEventoCalendario,
  obtenerCalendarioMensual
} from "@/services/calendario.service";

export async function GET(request: Request) {
  return withAuthApi(async (user) => {
    const { searchParams } = new URL(request.url);
    const anio = searchParams.get("anio") ? Number(searchParams.get("anio")) : undefined;
    const mes = searchParams.get("mes") ? Number(searchParams.get("mes")) : undefined;
    const data = await obtenerCalendarioMensual(user, anio, mes);
    return jsonOk(data);
  });
}

export async function POST(request: Request) {
  return withAuthApi(async (user) => {
    const body = await parseJsonBody(request);
    const data = await crearEventoCalendario(user, body);
    return jsonCreated({ data });
  });
}
