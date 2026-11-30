import { jsonCreated, jsonOk, parseJsonBody, withAuthApi } from "@/lib/http";
import { crearUsuario, listarUsuarios } from "@/services/usuarios.service";

export async function GET() {
  return withAuthApi(async (user) => {
    const data = await listarUsuarios(user);
    return jsonOk({ data });
  });
}

export async function POST(request: Request) {
  return withAuthApi(async (user) => {
    const body = await parseJsonBody(request);
    const creado = await crearUsuario(user, body);
    return jsonCreated({ data: creado });
  });
}
