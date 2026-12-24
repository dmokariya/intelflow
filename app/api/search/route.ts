import { env } from "cloudflare:workers";
import { clientIp, rateLimit } from "../../../lib/rate-limit";

export const dynamic = "force-dynamic";

type SearchStory = {
  id?: number;
  title?: string;
  summary?: string;
  source?: string;
  sourceUrl?: string;
  publishedAt?: string;
  tags?: string[];
  age?: string;
  coverage?: number;
  sourceTier?: number;
  image?: string;
};

type Snapshot = { stories?: SearchStory[]; generatedAt?: string; date?: string };

export async function GET(request: Request) {
  const limit = await rateLimit(`search:${clientIp(request)}`, 40, 60);
  if (!limit.allowed) return Response.json({ error: "Too many searches. Try again shortly." }, { status: 429 });

  const query = (new URL(request.url).searchParams.get("q") || "").trim().toLowerCase().slice(0, 80);
  if (query.length < 2) return Response.json({ stories: [], dates: [], query }, { headers: { "Cache-Control": "public, max-age=60" } });

  const kv = (env as unknown as { SHARE_IMAGES?: KVNamespace }).SHARE_IMAGES;
  if (!kv) return Response.json({ stories: [], dates: [], query }, { headers: { "Cache-Control": "no-store" } });

  const dates: string[] = [];
  try {
    const index = JSON.parse((await kv.get("daily:index")) || "[]");
    if (Array.isArray(index)) {
      index.filter((item): item is string => typeof item === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item)).sort().reverse().slice(0, 14).forEach((item) => dates.push(item));
    }
  } catch {
    // An unreadable index simply yields no archive results.
  }

  const snapshots: Array<{ key: string; date: string }> = [{ key: "feed:latest", date: "today" }, ...dates.map((date) => ({ key: `daily:${date}`, date }))];
  const terms = query.split(/\s+/).filter(Boolean).slice(0, 5);
  const seen = new Set<string>();
  const matches: Array<SearchStory & { archivedDate: string }> = [];

  for (const snapshot of snapshots) {
    let parsed: Snapshot;
    try {
      const raw = await kv.get(snapshot.key);
      if (!raw) continue;
      parsed = JSON.parse(raw) as Snapshot;
    } catch {
      continue;
    }
    for (const story of parsed.stories || []) {
      const haystack = `${story.title || ""} ${story.summary || ""} ${story.source || ""} ${(story.tags || []).join(" ")}`.toLowerCase();
      if (!terms.every((term) => haystack.includes(term))) continue;
      const dedupe = story.sourceUrl || story.title || "";
      if (!dedupe || seen.has(dedupe)) continue;
      seen.add(dedupe);
      matches.push({
        id: story.id,
        title: story.title,
        summary: story.summary,
        source: story.source,
        sourceUrl: story.sourceUrl,
        publishedAt: story.publishedAt,
        tags: story.tags,
        age: story.age,
        coverage: story.coverage,
        sourceTier: story.sourceTier,
        image: story.image,
        archivedDate: snapshot.date,
      });
      if (matches.length >= 30) break;
    }
    if (matches.length >= 30) break;
  }

  return Response.json({ stories: matches, dates, query }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=120" } });
}
