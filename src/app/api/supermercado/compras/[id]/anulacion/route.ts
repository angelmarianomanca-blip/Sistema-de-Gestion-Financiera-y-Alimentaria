import { jsonOk, parseJsonBody, parseNumericId, withAuthApi } from "@/lib/http";
import { anularCompraSupermercado } from "@/services/supermercado.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const compraId = parseNumericId(id, "Compra");
    const body = await parseJsonBody(request);
    const data = await anularCompraSupermercado(user, compraId, body);
    return jsonOk({ data });
  });
}
