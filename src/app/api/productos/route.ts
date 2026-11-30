import { jsonCreated, jsonOk, parseJsonBody, withAuthApi } from "@/lib/http";
import { crearProducto, listarProductos } from "@/services/productos.service";

export async function GET(request: Request) {
  return withAuthApi(async (user) => {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || undefined;
    const catParam = searchParams.get("categoriaId");
    const categoriaId = catParam ? Number(catParam) : undefined;
    const soloFaltantes = searchParams.get("soloFaltantes") === "true";
    const soloHabituales = searchParams.get("soloHabituales") === "true";
    const incluirInactivos = searchParams.get("incluirInactivos") === "true";

    const data = await listarProductos(user, {
      q,
      categoriaId: categoriaId && Number.isInteger(categoriaId) ? categoriaId : undefined,
      soloFaltantes,
      soloHabituales,
      incluirInactivos
    });
    return jsonOk({ data });
  });
}

export async function POST(request: Request) {
  return withAuthApi(async (user) => {
    const body = await parseJsonBody(request);
    const data = await crearProducto(user, body);
    return jsonCreated({ data });
  });
}
