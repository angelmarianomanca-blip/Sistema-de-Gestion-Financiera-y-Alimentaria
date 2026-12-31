import { jsonOk, parseJsonBody, parseNumericId, withAuthApi } from "@/lib/http";
import {
  actualizarObjetivoAhorro,
  eliminarObjetivoAhorro
} from "@/services/objetivos.service";

export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await ctx.params;
    const objetivoId = parseNumericId(id, "Objetivo de ahorro");
    const body = await parseJsonBody(request);
    const updated = await actualizarObjetivoAhorro(user, objetivoId, body);
    return jsonOk(updated);
  });
}

export async function DELETE(
  _request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await ctx.params;
    const objetivoId = parseNumericId(id, "Objetivo de ahorro");
    const res = await eliminarObjetivoAhorro(user, objetivoId);
    return jsonOk(res);
  });
}
