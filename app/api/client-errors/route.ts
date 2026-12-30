import { env } from "cloudflare:workers";
import { currentUser } from "../../../lib/user-auth";
import { clientIp, rateLimit } from "../../../lib/rate-limit";

export const dynamic = "force-dynamic";

const allowedSources = new Set(["web", "web-boundary", "global-boundary", "feed", "android", "worker", "api"]);
const allowedSeverities = new Set(["warning", "error", "fatal"]);

function clean(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

async function fingerprint(source: string, message: string, route: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${source}|${message}|${route}`));
  return Array.from(new Uint8Array(digest).slice(0, 8), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function POST(request: Request) {
  const limit = await rateLimit(`client-errors:${clientIp(request)}`, 30, 60);
  if (!limit.allowed) return Response.json({ ok: false }, { status: 429, headers: { "Cache-Control": "no-store" } });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 16_000) return Response.json({ ok: false, error: "Payload too large." }, { status: 413 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return Response.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  const source = clean(body.source, 24);
  if (!allowedSources.has(source)) return Response.json({ ok: false, error: "Unsupported source." }, { status: 400 });
  const message = clean(body.message, 500);
  if (!message) return Response.json({ ok: false, error: "Message is required." }, { status: 400 });
  const severity = allowedSeverities.has(clean(body.severity, 12)) ? clean(body.severity, 12) : "error";
  const route = clean(body.route, 180).replace(/\/share\/[^/?#]+/, "/share/[id]");
  const context = body.context && typeof body.context === "object" ? JSON.stringify(body.context).slice(0, 1500) : "{}";
  const result = await fingerprint(source, message, route);
  try {
    const user = await currentUser(request).catch(() => null);
    const db = (env as unknown as { DB: D1Database }).DB;
    await db.prepare(`INSERT INTO client_errors (user_id, anonymous_id, session_id, source, severity, message, stack, route, release, platform, user_agent, context, fingerprint, occurred_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(
        user?.id || null,
        clean(body.anonymousId, 80) || null,
        clean(body.sessionId, 80) || null,
        source,
        severity,
        message,
        clean(body.stack, 4000),
        route,
        clean(body.release, 40),
        clean(body.platform, 20) || "web",
        clean(body.userAgent, 300),
        context,
        result,
        Date.now(),
      ).run();
  } catch (error) {
    console.error(JSON.stringify({ level: "error", kind: "client_error_ingest_failed", source, message, error: error instanceof Error ? error.message : String(error) }));
  }
  return Response.json({ ok: true }, { status: 202, headers: { "Cache-Control": "no-store" } });
}
