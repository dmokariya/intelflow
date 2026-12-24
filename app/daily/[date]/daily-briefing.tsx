"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export type DailyStory = { id: number; title: string; summary: string; source: string; sourceUrl: string; tags: string[]; age?: string; publishedAt?: string; role?: string; sourceRole?: string };

export default function DailyBriefing({ date, archivedStories, archivedAt }: { date: string; archivedStories?: DailyStory[]; archivedAt?: string }) {
  const fixed = Array.isArray(archivedStories) && archivedStories.length > 0;
  const [stories, setStories] = useState<DailyStory[]>(fixed ? archivedStories : []);
  const [state, setState] = useState<"loading" | "live" | "error">(fixed ? "live" : "loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (fixed) return;
    let active = true;
    setState("loading");
    fetch("/api/feed", { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<{ stories?: DailyStory[] }> : Promise.reject(new Error("Feed unavailable")))
      .then((data: { stories?: DailyStory[] }) => {
        if (!active) return;
        const pool = (data.stories || []).filter((story) => story.tags.some((tag) => ["India", "Markets", "Business", "Technology", "World"].includes(tag)));
        const isLight = (story: DailyStory) => story.sourceRole === "light" || story.role === "light";
        const essential = pool.filter((story) => !isLight(story));
        const light = pool.filter((story) => isLight(story));
        const next = [...essential.slice(0, 5), ...light.slice(0, 1)].slice(0, 5);
        setStories(next.length ? next : pool.slice(0, 5));
        setState("live");
      })
      .catch(() => { if (active) { setStories([]); setState("error"); } });
    return () => { active = false; };
  }, [attempt, fixed]);
  const url = typeof window === "undefined" ? "" : window.location.href;
  const title = `IntelFlow Daily Signal — ${date}`;
  return <main className="daily-post">
    <header><Link className="daily-logo" href="/"><span>IF</span><strong>IntelFlow</strong></Link><Link href="/daily">{fixed ? "Archive index" : "Today’s briefing"}</Link></header>
    <article>
      <div className="daily-mast"><span>THE DAILY SIGNAL · INDIA</span><h1>Five things worth knowing today.</h1><p>{date} · {fixed && archivedAt ? `Saved briefing from ${new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(archivedAt))}` : "A concise briefing drawn from attributed public news feeds."}</p></div>
      <div className="daily-share"><span>Share this briefing</span><a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">LinkedIn</a><a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">X</a><a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`}>Email</a></div>
      {state === "loading" && <div className="daily-loading">Preparing today’s live briefing…</div>}
      {state === "error" && <div className="daily-loading"><strong>The live briefing is unavailable.</strong><p>The publishers did not respond. Try again in a moment.</p><button type="button" onClick={() => setAttempt((value) => value + 1)}>Retry</button></div>}
      {state === "live" && !stories.length && <div className="daily-loading"><strong>No matching live stories yet.</strong><p>Try the full feed for the latest briefing.</p><Link href="/">Open the feed →</Link></div>}
      {state === "live" && stories.length > 0 && <ol>{stories.map((story) => <li key={story.id}><small>{[(story.sourceRole === "light" || story.role === "light") ? "LIGHT" : "ESSENTIAL", ...story.tags.slice(0, 2)].join(" · ")}</small><h2>{story.title}</h2><p>{story.summary}</p><a href={story.sourceUrl} target="_blank" rel="noreferrer">Source: {story.source} ↗</a></li>)}</ol>}
      <footer><strong>Context, not advice.</strong><p>IntelFlow automatically condenses attributed source material. It does not provide investment recommendations. Verify important information with the original publisher.</p><Link href="/">Personalise your IntelFlow briefing →</Link></footer>
    </article>
  </main>;
}
