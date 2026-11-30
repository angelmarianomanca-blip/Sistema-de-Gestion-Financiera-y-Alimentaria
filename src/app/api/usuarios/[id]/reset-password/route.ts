import { jsonOk, parseJsonBody, parseNumericId, withAuthApi } from "@/lib/http";
import { resetearPasswordUsuario } from "@/services/usuarios.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const targetId = parseNumericId(id, "Usuario");
    const body = await parseJsonBody(request);
    const res = await resetearPasswordUsuario(user, targetId, body);
    return jsonOk(res);
  });
}
