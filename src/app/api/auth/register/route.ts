import { jsonCreated, parseJsonBody, withPublicApi } from "@/lib/http";
import { setSessionCookie } from "@/lib/session";
import { registrarCuenta } from "@/services/auth.service";

export async function POST(request: Request) {
  return withPublicApi(async () => {
    const body = await parseJsonBody(request);
    const { token, usuario } = await registrarCuenta(body);
    await setSessionCookie(token);
    return jsonCreated({ usuario });
  });
}
