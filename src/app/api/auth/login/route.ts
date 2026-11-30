import { jsonOk, parseJsonBody, withPublicApi } from "@/lib/http";
import { setSessionCookie } from "@/lib/session";
import { iniciarSesion } from "@/services/auth.service";

export async function POST(request: Request) {
  return withPublicApi(async () => {
    const body = await parseJsonBody(request);
    const { token, usuario } = await iniciarSesion(body);
    await setSessionCookie(token);
    return jsonOk({ usuario });
  });
}
