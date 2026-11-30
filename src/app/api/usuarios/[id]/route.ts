import { jsonOk, parseJsonBody, parseNumericId, withAuthApi } from "@/lib/http";
import { actualizarUsuario, eliminarUsuario } from "@/services/usuarios.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const targetId = parseNumericId(id, "Usuario");
    const body = await parseJsonBody(request);
    const updated = await actualizarUsuario(user, targetId, body);
    return jsonOk({ data: updated });
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAuthApi(async (user) => {
    const { id } = await context.params;
    const targetId = parseNumericId(id, "Usuario");
    const deleted = await eliminarUsuario(user, targetId);
    return jsonOk({ data: deleted });
  });
}
