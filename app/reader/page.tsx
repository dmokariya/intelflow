"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { trustedPublisherUrl } from "../../lib/trusted-publishers";

type ReaderState = { url: string; title: string; source: string; host: string };

export default function ReaderPage() {
  const [article, setArticle] = useState<ReaderState | null>(null);
  const [context, setContext] = useState<string>("");
  const [darkMode, setDarkMode] = useState(false);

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
      .then((response) => response.ok ? response.json() as Promise<{ context?: string; method?: string }> : null)
      .then((data) => { if (active && data?.context) setContext(data.context); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [article]);

  return (
    <main className="reader-shell">
      <header className="reader-header">
        <Link className="reader-back" href="/" aria-label="Back to IntelFlow">←</Link>
        <Link className="reader-logo" href="/"><img src="/brand/intelflow-mark.svg" alt="" /><span>Intel<strong>Flow</strong></span></Link>
        <div className="reader-actions"><button className="theme-toggle" aria-label={darkMode ? "Use light mode" : "Use dark mode"} aria-pressed={darkMode} onClick={() => setDarkMode((value) => !value)}>{darkMode ? "☀" : "☾"}</button>{article ? <a className="reader-external" href={article.url} target="_blank" rel="noreferrer">Open original ↗</a> : <span />}</div>
      </header>
      {article ? (
        <section className="reader-handoff">
          <span>READ ON {article.source.toUpperCase()}</span>
          <h1>{article.title}</h1>
          <p className="reader-handoff-note">Publisher pages cannot be embedded reliably because most publishers block framing. Open the original on {article.host} to read the full report under their own terms.</p>
          {context && <div className="reader-handoff-context"><span>FROM THE ARTICLE</span><p>{context}</p></div>}
          <div className="reader-handoff-actions">
            <a className="reader-open-primary" href={article.url} target="_blank" rel="noreferrer">Open on {article.source} ↗</a>
            <Link href="/">Back to briefing</Link>
          </div>
          <p className="reader-handoff-meta">Publisher: {article.host} · IntelFlow links out and does not republish the full article.</p>
        </section>
      ) : (
        <section className="reader-error"><h1>We couldn’t open this article.</h1><p>The source address is missing or invalid.</p><Link href="/">Return to IntelFlow</Link></section>
      )}
    </main>
  );
}
