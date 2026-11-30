import { jsonNoContent, withPublicApi } from "@/lib/http";
import { clearSessionCookie } from "@/lib/session";

export async function POST() {
  return withPublicApi(async () => {
    await clearSessionCookie();
    return jsonNoContent();
  });
}
