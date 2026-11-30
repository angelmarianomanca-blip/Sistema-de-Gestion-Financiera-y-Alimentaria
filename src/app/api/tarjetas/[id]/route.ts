import { jsonOk, parseJsonBody, parseNumericId, withAuthApi } from "@/lib/http";
import {
  actualizarTarjeta,
  eliminarTarjeta,
  obtenerDetalleTarjeta
} from "@/services/tarjetas.service";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const tarjetaId = parseNumericId(id, "Tarjeta");
    const { searchParams } = new URL(request.url);
    const periodo = searchParams.get("periodo") || undefined;
    const data = await obtenerDetalleTarjeta(user, tarjetaId, periodo);
    return jsonOk(data);
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const tarjetaId = parseNumericId(id, "Tarjeta");
    const body = await parseJsonBody(request);
    const data = await actualizarTarjeta(user, tarjetaId, body);
    return jsonOk({ data });
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const tarjetaId = parseNumericId(id, "Tarjeta");
    const data = await eliminarTarjeta(user, tarjetaId);
    return jsonOk({ data });
  });
}
