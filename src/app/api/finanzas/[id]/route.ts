import { jsonOk, parseJsonBody, parseNumericId, withAuthApi } from "@/lib/http";
import { actualizarEntidadFinanciera } from "@/services/finanzas.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const entidadId = parseNumericId(id, "Registro financiero");
    const body = await parseJsonBody(request);
    const data = await actualizarEntidadFinanciera(user, entidadId, body);
    return jsonOk({ data });
  });
}
