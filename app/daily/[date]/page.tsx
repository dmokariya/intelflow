import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { env } from "cloudflare:workers";
import DailyBriefing, { type DailyStory } from "./daily-briefing";

export const dynamic = "force-dynamic";

function todayInIndia() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function validDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T00:00:00Z`));
}

async function archivedBriefing(date: string): Promise<{ stories: DailyStory[]; generatedAt: string } | null> {
  const kv = (env as unknown as { SHARE_IMAGES?: KVNamespace }).SHARE_IMAGES;
  if (!kv) return null;
  try {
    const raw = await kv.get(`daily:${date}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { stories?: DailyStory[]; generatedAt?: string };
    if (!Array.isArray(parsed.stories) || !parsed.stories.length) return null;
    return { stories: parsed.stories, generatedAt: parsed.generatedAt || "" };
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ date: string }> }): Promise<Metadata> {
  const { date } = await params;
  const archived = validDate(date) ? await archivedBriefing(date) : null;
  const available = validDate(date) && (date === todayInIndia() || Boolean(archived));
  return {
    title: `Daily Signal — ${date}`,
    description: available
      ? `A short India-first news and markets briefing for ${date}, attributed to original publishers.`
      : "This dated briefing is not available. Open today's IntelFlow Daily Signal.",
    alternates: { canonical: `/daily/${date}` },
    robots: available ? undefined : { index: false, follow: false },
    openGraph: { type: "article", title: `IntelFlow Daily Signal — ${date}`, description: "Five short signals. Original sources. No noise.", url: `/daily/${date}` },
    twitter: { card: "summary", title: `IntelFlow Daily Signal — ${date}`, description: "Five short signals. Original sources. No noise." },
  };
}

export default async function DailyPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!validDate(date)) notFound();
  const archived = await archivedBriefing(date);
  if (archived) return <DailyBriefing date={date} archivedStories={archived.stories} archivedAt={archived.generatedAt} />;
  if (date !== todayInIndia()) {
    return <main className="daily-post">
      <header><Link className="daily-logo" href="/"><span>IF</span><strong>IntelFlow</strong></Link><Link href="/daily">Daily index</Link></header>
      <article>
        <div className="daily-mast"><span>THE DAILY SIGNAL · INDIA</span><h1>That briefing is not in the archive.</h1><p>IntelFlow stores each day’s briefing once it has been generated. This date has no saved briefing, so the app will not show today’s news under an older date.</p><Link className="daily-empty-link" href="/daily">Open today’s briefing →</Link></div>
      </article>
    </main>;
  }
  return <DailyBriefing date={date} />;
}
