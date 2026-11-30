import { jsonOk, parseNumericId, withAuthApi } from "@/lib/http";
import { obtenerDetalleFactura } from "@/services/facturas.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const facturaId = parseNumericId(id, "Factura");
    const data = await obtenerDetalleFactura(user, facturaId);
    return jsonOk(data);
  });
}
