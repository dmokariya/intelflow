import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

type FeedStory = { title?: string; summary?: string; source?: string; sourceUrl?: string; publishedAt?: string };

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  let stories: FeedStory[] = [];
  const kv = (env as unknown as { SHARE_IMAGES?: KVNamespace }).SHARE_IMAGES;
  if (kv) {
    try {
      const raw = await kv.get("feed:latest");
      if (raw) {
        const stored = JSON.parse(raw) as { stories?: FeedStory[] };
        stories = (stored.stories || []).slice(0, 20);
      }
    } catch {
      stories = [];
    }
  }
  const items = stories.length
    ? stories.map((story) => {
      const link = story.sourceUrl || `${origin}/daily/${date}`;
      const published = story.publishedAt ? new Date(story.publishedAt) : new Date();
      return `<item><title>${escapeXml(story.title || "IntelFlow story")}</title><link>${escapeXml(link)}</link><guid isPermaLink="true">${escapeXml(link)}</guid><pubDate>${Number.isNaN(published.getTime()) ? new Date().toUTCString() : published.toUTCString()}</pubDate><description>${escapeXml(story.summary || "")}</description><source url="${escapeXml(story.sourceUrl || origin)}">${escapeXml(story.source || "IntelFlow")}</source></item>`;
    }).join("")
    : `<item><title>IntelFlow Daily Signal — ${date}</title><link>${origin}/daily/${date}</link><guid>${origin}/daily/${date}</guid><pubDate>${new Date().toUTCString()}</pubDate><description>Five things worth knowing today.</description></item>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>IntelFlow Daily Signal</title><link>${origin}/</link><description>Attributed India-first daily briefings. Headlines link to the original publishers.</description><language>en-IN</language><lastBuildDate>${new Date().toUTCString()}</lastBuildDate>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=120, s-maxage=300" } });
}
