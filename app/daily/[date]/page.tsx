import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DailyBriefing from "./daily-briefing";

function todayInIndia() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function validDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T00:00:00Z`));
}

export async function generateMetadata({ params }: { params: Promise<{ date: string }> }): Promise<Metadata> {
  const { date } = await params;
  const available = validDate(date) && date === todayInIndia();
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
  if (date !== todayInIndia()) {
    return <main className="daily-post">
      <header><Link className="daily-logo" href="/"><span>IF</span><strong>IntelFlow</strong></Link><Link href="/daily">Daily index</Link></header>
      <article>
        <div className="daily-mast"><span>THE DAILY SIGNAL · INDIA</span><h1>That briefing is not in the archive.</h1><p>IntelFlow publishes today’s live briefing only. Dated archive pages are not stored yet, so the app will not show today’s news under an older date.</p><Link className="daily-empty-link" href="/daily">Open today’s briefing →</Link></div>
      </article>
    </main>;
  }
  return <DailyBriefing date={date} />;
}
