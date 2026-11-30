import { jsonCreated, parseJsonBody, parseNumericId, withAuthApi } from "@/lib/http";
import { registrarMovimientoStock } from "@/services/stock.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const productoId = parseNumericId(id, "Producto");
    const body = await parseJsonBody(request);
    const data = await registrarMovimientoStock(user, productoId, body);
    return jsonCreated({ data });
  });
}
