import { readAppConfig } from "../../../lib/app-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = await readAppConfig();
  return Response.json(config, { headers: { "Cache-Control": "no-store" } });
}
