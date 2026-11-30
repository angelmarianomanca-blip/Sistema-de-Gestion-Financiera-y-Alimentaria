import { jsonOk, parseJsonBody, parseNumericId, withAuthApi } from "@/lib/http";
import { actualizarEventoCalendario } from "@/services/calendario.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const eventoId = parseNumericId(id, "Evento");
    const body = await parseJsonBody(request);
    const data = await actualizarEventoCalendario(user, eventoId, body);
    return jsonOk({ data });
  });
}
