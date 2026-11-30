import { jsonCreated, jsonOk, parseJsonBody, withAuthApi } from "@/lib/http";
import { crearCategoria, listarCategorias } from "@/services/categorias.service";

export async function GET(request: Request) {
  return withAuthApi(async (user) => {
    const { searchParams } = new URL(request.url);
    const soloActivas = searchParams.get("soloActivas") === "true";
    const data = await listarCategorias(user, soloActivas);
    return jsonOk({ data });
  });
}

export async function POST(request: Request) {
  return withAuthApi(async (user) => {
    const body = await parseJsonBody(request);
    const data = await crearCategoria(user, body);
    return jsonCreated({ data });
  });
}
