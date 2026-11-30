import { jsonOk, parseJsonBody, parseNumericId, withAuthApi } from "@/lib/http";
import { anularFacturaMensual } from "@/services/facturas.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const facturaId = parseNumericId(id, "Factura");
    const body = await parseJsonBody(request);
    const data = await anularFacturaMensual(user, facturaId, body);
    return jsonOk({ data });
  });
}
