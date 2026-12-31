import { currentUser, isAdmin } from "../../../../lib/user-auth";
import { readAppConfig, writeAppConfig } from "../../../../lib/app-config";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await currentUser(request);
  if (!user || !isAdmin(user)) return Response.json({ error: "Administrator access required." }, { status: 403 });
  return Response.json({ config: await readAppConfig() }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  const user = await currentUser(request);
  if (!user || !isAdmin(user)) return Response.json({ error: "Administrator access required." }, { status: 403 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  try {
    const config = await writeAppConfig((body as { config?: unknown })?.config ?? body);
    return Response.json({ config }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not save config." }, { status: 503 });
  }
}
