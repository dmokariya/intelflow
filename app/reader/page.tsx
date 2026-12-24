"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { trustedPublisherUrl } from "../../lib/trusted-publishers";

type ReaderState = { url: string; title: string; source: string; host: string };

export default function ReaderPage() {
  const [article, setArticle] = useState<ReaderState | null>(null);
  const [excerpt, setExcerpt] = useState<string>("");
  const [darkMode, setDarkMode] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawUrl = params.get("url") || "";
    try {
      const parsed = new URL(rawUrl);
      if (!trustedPublisherUrl(parsed)) return;
      setArticle({
        url: parsed.toString(),
        title: params.get("title") || "Original article",
        source: params.get("source") || parsed.hostname.replace(/^www\./, ""),
        host: parsed.hostname.replace(/^www\./, ""),
      });
    } catch {
      setArticle(null);
    }
    try { setDarkMode(JSON.parse(localStorage.getItem("intelflow:dark-mode") || "false")); } catch { setDarkMode(false); }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    localStorage.setItem("intelflow:dark-mode", JSON.stringify(darkMode));
  }, [darkMode]);

  useEffect(() => {
    if (!article) return;
    let active = true;
    fetch(`/api/article-context?url=${encodeURIComponent(article.url)}`)
      .then((response) => response.ok ? response.json() as Promise<{ context?: string; excerpt?: string }> : null)
      .then((data) => { if (active) setExcerpt(data?.excerpt || data?.context || ""); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [article]);

  const goBack = () => {
    if (window.history.length > 1) window.history.back();
    else window.location.assign("/");
  };
  const onTouchStart = (event: React.TouchEvent<HTMLElement>) => { const touch = event.touches[0]; touchStart.current = { x: touch.clientX, y: touch.clientY }; };
  const onTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const start = touchStart.current; touchStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x; const dy = touch.clientY - start.y;
    if (dx > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) goBack();
  };

  return (
    <main className="reader-shell">
      <header className="reader-header">
        <button className="reader-back" onClick={goBack} aria-label="Back to briefing">←</button>
        <Link className="reader-logo" href="/"><img src="/brand/intelflow-mark.svg" alt="" /><span>Intel<strong>Flow</strong></span></Link>
        <div className="reader-actions"><button className="theme-toggle" aria-label={darkMode ? "Use light mode" : "Use dark mode"} aria-pressed={darkMode} onClick={() => setDarkMode((value) => !value)}>{darkMode ? "☀" : "☾"}</button>{article ? <a className="reader-external" href={article.url} target="_blank" rel="noreferrer">Open original ↗</a> : <span />}</div>
      </header>
      {article ? (
        <section className="reader-handoff" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <span>READING ON INTELFLOW · {article.source.toUpperCase()}</span>
          <h1>{article.title}</h1>
          <p className="reader-handoff-note">This in-app reader shows an excerpt extracted from the publisher’s article page. Swipe right or use back to return to your briefing.</p>
          <div className="reader-handoff-context">
            <span>FROM THE ARTICLE · PUBLISHER EXCERPT</span>
            {excerpt ? <p>{excerpt}</p> : <p className="reader-handoff-loading">Checking the publisher’s page for the article excerpt…</p>}
          </div>
          <div className="reader-handoff-actions">
            <Link className="reader-open-primary" href="/">← Back to briefing</Link>
            <a href={article.url} target="_blank" rel="noreferrer">Open on {article.source} ↗</a>
          </div>
          <p className="reader-handoff-meta">Publisher: {article.host} · Excerpt only. IntelFlow links out and does not republish the full article.</p>
        </section>
      ) : (
        <section className="reader-error"><h1>We couldn’t open this article.</h1><p>The source address is missing or invalid.</p><Link href="/">Return to IntelFlow</Link></section>
      )}
    </main>
  );
}
