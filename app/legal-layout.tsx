import type { ReactNode } from "react";
import Link from "next/link";

export function LegalLayout({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) {
  return (
    <main className="legal-shell">
      <script dangerouslySetInnerHTML={{ __html: "try{if(JSON.parse(localStorage.getItem('intelflow:dark-mode')||'false'))document.documentElement.dataset.theme='dark'}catch(e){}" }} />
      <header className="legal-header"><Link className="legal-brand" href="/">Intel<strong>Flow</strong></Link><Link href="/">← Back to briefing</Link></header>
      <article className="legal-content"><span className="kicker">{kicker}</span><h1>{title}</h1><p className="updated">Effective 30 December 2026</p>{children}</article>
      <footer className="legal-footer"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/disclosure">Disclosure</a><a href="/contact">Contact us</a><a href="/cookies">Cookies</a><a href="/delete-account">Delete account</a><span>© 2026 IntelFlow · A product of Swarnim Capital</span></footer>
    </main>
  );
}
