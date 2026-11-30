import { jsonOk, parseJsonBody, parseNumericId, withAuthApi } from "@/lib/http";
import { actualizarCategoria } from "@/services/categorias.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const categoriaId = parseNumericId(id, "Categoría");
    const body = await parseJsonBody(request);
    const data = await actualizarCategoria(user, categoriaId, body);
    return jsonOk({ data });
  });
}
