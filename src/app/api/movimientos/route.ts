import { jsonOk, withAuthApi } from "@/lib/http";
import { listarLibroMovimientos } from "@/services/finanzas.service";

export async function GET(request: Request) {
  return withAuthApi(async (user) => {
    const { searchParams } = new URL(request.url);
    const periodo = searchParams.get("periodo") || undefined;
    const modulo = searchParams.get("modulo") || undefined;
    const tipo = searchParams.get("tipo") || undefined;
    const q = searchParams.get("q") || undefined;
    const usuarioIdParam = searchParams.get("usuarioId");
    const usuarioId = usuarioIdParam ? Number(usuarioIdParam) : undefined;
    const page = Number(searchParams.get("page") || "1");
    const pageSize = Number(searchParams.get("pageSize") || "30");

    const data = await listarLibroMovimientos(user, {
      periodo,
      modulo,
      tipo,
      q,
      usuarioId: usuarioId && Number.isInteger(usuarioId) ? usuarioId : undefined,
      page,
      pageSize
    });
    return jsonOk(data);
  });
}
