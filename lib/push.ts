import { buildPushPayload, type PushSubscription, type VapidKeys } from "@block65/webcrypto-web-push";

type PushEnv = {
  DB?: D1Database;
  SHARE_IMAGES?: KVNamespace;
  VAPID_SERVER_PUBLIC_KEY?: string;
  VAPID_SERVER_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
};

type PushRow = {
  endpoint: string; p256dh: string; auth: string; platform: string;
  tz_offset_minutes: number; daily: number; quiet_start: string; quiet_end: string;
  daily_time: string; last_daily_date: string;
};

type FeedStory = { title: string; source: string };

function toMinutes(value: string, fallback: number) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value || "");
  if (!match) return fallback;
  return Math.max(0, Math.min(1439, Number(match[1]) * 60 + Number(match[2])));
}

function inQuietHours(minutes: number, startText: string, endText: string) {
  const start = toMinutes(startText, 22 * 60);
  const end = toMinutes(endText, 7 * 60);
  if (start === end) return false;
  return start < end ? minutes >= start && minutes < end : minutes >= start || minutes < end;
}

async function latestStories(env: PushEnv): Promise<{ stories: FeedStory[]; date: string }> {
  const kv = env.SHARE_IMAGES;
  if (!kv) return { stories: [], date: "" };
  const read = async (key: string) => {
    try {
      const raw = await kv.get(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { stories?: FeedStory[]; date?: string };
      return parsed.stories?.length ? parsed : null;
    } catch { return null; }
  };
  const latest = await read("feed:latest");
  if (latest) return { stories: latest.stories || [], date: latest.date || "" };
  try {
    const index = JSON.parse((await kv.get("daily:index")) || "[]");
    if (Array.isArray(index) && index.length) {
      const date = [...index].sort().reverse()[0];
      const daily = await read(`daily:${date}`);
      if (daily) return { stories: daily.stories || [], date };
    }
  } catch { /* no snapshot yet */ }
  return { stories: [], date: "" };
}

export async function sendDueNotifications(env: PushEnv, now = Date.now()) {
  const publicKey = env.VAPID_SERVER_PUBLIC_KEY || "";
  const privateKey = env.VAPID_SERVER_PRIVATE_KEY || "";
  const db = env.DB;
  if (!publicKey || !privateKey || !db) return { attempted: 0, sent: 0, removed: 0 };
  const vapid: VapidKeys = { subject: env.VAPID_SUBJECT || "mailto:hello@swarnimcapital.com", publicKey, privateKey };
  const { stories, date: snapshotDate } = await latestStories(env);
  if (!stories.length) return { attempted: 0, sent: 0, removed: 0 };

  let rows: PushRow[] = [];
  try {
    const result = await db.prepare("SELECT endpoint, p256dh, auth, platform, tz_offset_minutes, daily, quiet_start, quiet_end, daily_time, last_daily_date FROM push_subscriptions WHERE daily = 1 AND last_daily_date != ? LIMIT 200").bind(new Date(now).toISOString().slice(0, 10)).all<PushRow>();
    rows = result.results || [];
  } catch {
    return { attempted: 0, sent: 0, removed: 0 };
  }

  let attempted = 0; let sent = 0; let removed = 0;
  for (const row of rows) {
    const local = new Date(now + (Number(row.tz_offset_minutes) || 330) * 60_000);
    const localDate = local.toISOString().slice(0, 10);
    const localMinutes = local.getUTCHours() * 60 + local.getUTCMinutes();
    const target = toMinutes(row.daily_time || "07:30", 7 * 60 + 30);
    if (row.last_daily_date === localDate) continue;
    if (localMinutes < target || localMinutes >= target + 15) continue;
    if (inQuietHours(localMinutes, row.quiet_start, row.quiet_end)) continue;
    attempted += 1;
    const top = stories.slice(0, 3).map((story) => story.title).join(" · ");
    const body = top.length > 185 ? `${top.slice(0, 182).trimEnd()}…` : top;
    const url = `/?view=headlines&edition=${snapshotDate || localDate}`;
    const subscription: PushSubscription = {
      endpoint: row.endpoint,
      expirationTime: null,
      keys: { p256dh: row.p256dh, auth: row.auth },
    };
    try {
      const payload = await buildPushPayload({ data: { title: "Your Daily 7 is ready", body, url, tag: `daily-${localDate}` }, options: { ttl: 3600, urgency: "normal" } }, subscription, vapid);
      const response = await fetch(row.endpoint, payload);
      if (response.status === 404 || response.status === 410) {
        await db.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").bind(row.endpoint).run().catch(() => undefined);
        removed += 1;
        continue;
      }
      if (response.ok) {
        await db.prepare("UPDATE push_subscriptions SET last_daily_date = ?, updated_at = ? WHERE endpoint = ?").bind(localDate, now, row.endpoint).run().catch(() => undefined);
        sent += 1;
      } else {
        console.error(JSON.stringify({ level: "error", kind: "push_send_failed", status: response.status, platform: row.platform }));
      }
    } catch (error) {
      console.error(JSON.stringify({ level: "error", kind: "push_send_error", message: error instanceof Error ? error.message : String(error) }));
    }
  }
  return { attempted, sent, removed };
}
