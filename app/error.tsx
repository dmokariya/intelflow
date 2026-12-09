"use client";

import Link from "next/link";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="loading-shell">
    <section className="loading-hero">
      <span>SOMETHING WENT WRONG</span>
      <h1>IntelFlow could not finish that page.</h1>
      <p>The live feed or a stored story was incomplete. You can retry, or return to the briefing.</p>
      <div className="error-actions">
        <button type="button" onClick={reset}>Try again</button>
        <Link href="/">Open the briefing</Link>
      </div>
    </section>
  </main>;
}
