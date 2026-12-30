import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

export async function GET() {
  const pushEnv = env as unknown as { VAPID_SERVER_PUBLIC_KEY?: string; VAPID_SERVER_PRIVATE_KEY?: string };
  const publicKey = pushEnv.VAPID_SERVER_PUBLIC_KEY || "";
  const configured = Boolean(publicKey && pushEnv.VAPID_SERVER_PRIVATE_KEY);
  return Response.json({ configured, publicKey: configured ? publicKey : "" }, { headers: { "Cache-Control": "no-store" } });
}
