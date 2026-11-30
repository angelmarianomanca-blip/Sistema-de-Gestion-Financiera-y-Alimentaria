import { jsonOk, parseJsonBody, withAuthApi } from "@/lib/http";
import { cambiarPasswordPropia } from "@/services/auth.service";

export async function PUT(request: Request) {
  return withAuthApi(async (user) => {
    const body = await parseJsonBody(request);
    const res = await cambiarPasswordPropia(user, body);
    return jsonOk(res);
  });
}
