import { jsonOk, withAuthApi } from "@/lib/http";
import {
  listarMovimientosStock,
  type TipoMovimientoStock
} from "@/services/stock.service";

export async function GET(request: Request) {
  return withAuthApi(async (user) => {
    const { searchParams } = new URL(request.url);
    const prodParam = searchParams.get("productoId");
    const productoId = prodParam ? Number(prodParam) : undefined;
    const tipo = (searchParams.get("tipo") || undefined) as
      | TipoMovimientoStock
      | undefined;
    const page = Number(searchParams.get("page") || "1");
    const pageSize = Number(searchParams.get("pageSize") || "25");

    const res = await listarMovimientosStock(user, {
      productoId: productoId && Number.isInteger(productoId) ? productoId : undefined,
      tipo,
      page,
      pageSize
    });
    return jsonOk(res);
  });
}
