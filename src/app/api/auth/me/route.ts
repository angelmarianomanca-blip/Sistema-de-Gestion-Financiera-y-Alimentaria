import { jsonOk, withAuthApi } from "@/lib/http";

export async function GET() {
  return withAuthApi(async (user) => jsonOk({ usuario: user }));
}
