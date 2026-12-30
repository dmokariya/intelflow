import { env } from "cloudflare:workers";
import { currentUser } from "../../../../lib/user-auth";
import { clientIp, rateLimit } from "../../../../lib/rate-limit";

export const dynamic = "force-dynamic";

type Prefs = { daily?: boolean; topics?: boolean; breaking?: boolean; streak?: boolean; dailyTime?: string; quietStart?: string; quietEnd?: string; platform?: string; tzOffsetMinutes?: number };

function timeValue(value: unknown, fallback: string) {
  const text = String(value || "");
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(text) ? text : fallback;
}

function clean(value: unknown, max: number) { return String(value || "").trim().slice(0, max); }

export async function POST(request: Request) {
  const limit = await rateLimit(`push-sub:${clientIp(request)}`, 20, 60);
  if (!limit.allowed) return Response.json({ error: "Too many requests." }, { status: 429 });
  const body = await request.json().catch(() => null) as { subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }; prefs?: Prefs; anonymousId?: string } | null;
  if (!body?.subscription?.endpoint || !body.subscription.keys?.p256dh || !body.subscription.keys?.auth) return Response.json({ error: "A valid push subscription is required." }, { status: 400 });
  const endpoint = clean(body.subscription.endpoint, 800);
  if (!/^https:\/\//.test(endpoint)) return Response.json({ error: "Push endpoint must be HTTPS." }, { status: 400 });
  const p256dh = clean(body.subscription.keys.p256dh, 160);
  const auth = clean(body.subscription.keys.auth, 80);
  const prefs = body.prefs || {};
  const platform = clean(prefs.platform, 10) === "android" ? "android" : "web";
  const tz = Number.isFinite(Number(prefs.tzOffsetMinutes)) ? Math.max(-720, Math.min(840, Math.round(Number(prefs.tzOffsetMinutes)))) : 330;
  const now = Date.now();
  const anonymousId = clean(body.anonymousId, 80) || null;
  try {
    const user = await currentUser(request).catch(() => null);
    const db = (env as unknown as { DB: D1Database }).DB;
    await db.prepare(`INSERT INTO push_subscriptions (endpoint, user_id, anonymous_id, p256dh, auth, platform, tz_offset_minutes, daily, topics, breaking, streak, daily_time, quiet_start, quiet_end, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(endpoint) DO UPDATE SET
        user_id = excluded.user_id, anonymous_id = excluded.anonymous_id, p256dh = excluded.p256dh, auth = excluded.auth,
        platform = excluded.platform, tz_offset_minutes = excluded.tz_offset_minutes, daily = excluded.daily,
        topics = excluded.topics, breaking = excluded.breaking, streak = excluded.streak,
        daily_time = excluded.daily_time, quiet_start = excluded.quiet_start, quiet_end = excluded.quiet_end, updated_at = excluded.updated_at`)
      .bind(
        endpoint, user?.id || null, anonymousId, p256dh, auth, platform, tz,
        prefs.daily === false ? 0 : 1, prefs.topics === false ? 0 : 1, prefs.breaking === false ? 0 : 1, prefs.streak ? 1 : 0,
        timeValue(prefs.dailyTime, "07:30"), timeValue(prefs.quietStart, "22:00"), timeValue(prefs.quietEnd, "07:00"), now, now,
      ).run();
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error(JSON.stringify({ level: "error", kind: "push_subscribe_failed", message: error instanceof Error ? error.message : String(error) }));
    return Response.json({ error: "Push subscription could not be saved." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => null) as { endpoint?: string } | null;
  const endpoint = clean(body?.endpoint, 800);
  if (!endpoint) return Response.json({ error: "Endpoint is required." }, { status: 400 });
  try {
    const db = (env as unknown as { DB: D1Database }).DB;
    await db.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").bind(endpoint).run();
  } catch { /* best effort */ }
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
