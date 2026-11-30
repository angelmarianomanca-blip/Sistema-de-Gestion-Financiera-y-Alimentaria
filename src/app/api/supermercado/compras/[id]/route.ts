import { jsonOk, parseNumericId, withAuthApi } from "@/lib/http";
import { obtenerDetalleCompraSuper } from "@/services/supermercado.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const compraId = parseNumericId(id, "Compra");
    const data = await obtenerDetalleCompraSuper(user, compraId);
    return jsonOk(data);
  });
}
