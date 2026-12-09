import { env } from "cloudflare:workers";
import { currentUser } from "../../../lib/user-auth";
export const dynamic = "force-dynamic";

function cleanStory(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const story = value as Record<string, unknown>;
  const id = Number(story.id);
  if (!Number.isFinite(id)) return null;
  const title = typeof story.title === "string" ? story.title.trim().slice(0, 300) : "";
  if (!title) return null;
  const normalized = {
    ...story,
    id,
    title,
    summary: typeof story.summary === "string" ? story.summary.slice(0, 2000) : "",
    source: typeof story.source === "string" ? story.source.slice(0, 120) : "Publisher",
    sourceUrl: typeof story.sourceUrl === "string" ? story.sourceUrl.slice(0, 1000) : "",
    age: typeof story.age === "string" ? story.age.slice(0, 40) : "Date unavailable",
    tags: Array.isArray(story.tags) ? story.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 10) : [],
    image: typeof story.image === "string" && /^(https:\/\/|\/)/i.test(story.image) ? story.image.slice(0, 1000) : "/brand/story-placeholder.svg",
    coverage: Number.isFinite(Number(story.coverage)) ? Number(story.coverage) : 1,
  };
  const json = JSON.stringify(normalized);
  if (json.length > 15000) return null;
  return { id: String(id), json };
}

export async function GET(request: Request) {
  const user = await currentUser(request); if (!user) return Response.json({ stories: [] }, { status: 401 });
  const db = (env as unknown as { DB: D1Database }).DB;
  const result = await db.prepare("SELECT story_json FROM user_saves WHERE user_id=? ORDER BY created_at DESC").bind(user.id).all<{ story_json: string }>();
  const stories = result.results.flatMap((row) => {
    try {
      const parsed = JSON.parse(row.story_json);
      if (!parsed || typeof parsed !== "object") return [];
      const source = String((parsed as { source?: unknown }).source || "");
      if (/^(Technology|Markets|Science|Startup|Sports|Health|India|Culture) briefing$|^Markets desk$/.test(source)) return [];
      return [parsed];
    } catch {
      return [];
    }
  });
  return Response.json({ stories });
}

export async function POST(request: Request) {
  const user = await currentUser(request); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const body = await request.json().catch(() => ({})) as { story?: unknown };
  const story = cleanStory(body.story);
  if (!story) return Response.json({ error: "A valid story is required." }, { status: 400 });
  const db = (env as unknown as { DB: D1Database }).DB;
  await db.prepare("INSERT OR REPLACE INTO user_saves (user_id, story_id, story_json, created_at) VALUES (?, ?, ?, ?)").bind(user.id, story.id, story.json, Date.now()).run();
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const user = await currentUser(request); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("storyId") || "";
  if (!id) return Response.json({ error: "Story required." }, { status: 400 });
  const db = (env as unknown as { DB: D1Database }).DB;
  await db.prepare("DELETE FROM user_saves WHERE user_id=? AND story_id=?").bind(user.id, id.slice(0, 80)).run();
  return Response.json({ ok: true });
}
