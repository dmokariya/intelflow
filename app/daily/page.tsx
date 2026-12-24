import type { Metadata } from "next";
import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Daily Signals", description: "IntelFlow’s short, attributed daily India briefing.", alternates: { canonical: "/daily" } };

async function archivedDates(): Promise<string[]> {
  const kv = (env as unknown as { SHARE_IMAGES?: KVNamespace }).SHARE_IMAGES;
  if (!kv) return [];
  try {
    const parsed = JSON.parse((await kv.get("daily:index")) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item))
      .sort()
      .reverse()
      .slice(0, 30);
  } catch {
    return [];
  }
}

export default async function DailyIndex() {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const dates = await archivedDates();
  const archive = dates.filter((item) => item !== date);
  return <main className="daily-index">
    <span>INTELFLOW DAILY</span>
    <h1>Today’s signal is ready.</h1>
    <p>A short, attributed briefing generated from IntelFlow’s live sources — without paid AI.</p>
    <a href={`/daily/${date}`}>Read the {date} briefing →</a>
    {archive.length > 0 && <div className="daily-archive-list">
      <strong>Recent briefings</strong>
      <div>{archive.map((item) => <a key={item} href={`/daily/${item}`}>{item}</a>)}</div>
    </div>}
    <small>{archive.length > 0 ? `${archive.length} saved briefing${archive.length === 1 ? "" : "s"} in the archive.` : "Dated briefings are saved automatically as each day’s briefing is generated."}</small>
  </main>;
}
