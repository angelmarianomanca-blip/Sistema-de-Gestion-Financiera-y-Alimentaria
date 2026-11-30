import { jsonOk, parseNumericId, withAuthApi } from "@/lib/http";
import { cerrarVariableMercaderia } from "@/services/facturas.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const facturaId = parseNumericId(id, "Factura");
    let body: unknown = {};
    try {
      const text = await request.text();
      if (text.trim()) body = JSON.parse(text);
    } catch {
      body = {};
    }
    const data = await cerrarVariableMercaderia(user, facturaId, body);
    return jsonOk(data);
  });
}
