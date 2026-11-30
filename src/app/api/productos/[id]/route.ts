import { jsonOk, parseJsonBody, parseNumericId, withAuthApi } from "@/lib/http";
import {
  actualizarProducto,
  obtenerProductoDetalle
} from "@/services/productos.service";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const productoId = parseNumericId(id, "Producto");
    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get("page") || "1");
    const pageSize = Number(searchParams.get("pageSize") || "20");
    const data = await obtenerProductoDetalle(user, productoId, page, pageSize);
    return jsonOk(data);
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const productoId = parseNumericId(id, "Producto");
    const body = await parseJsonBody(request);
    const data = await actualizarProducto(user, productoId, body);
    return jsonOk({ data });
  });
}
