"use client";

import { useEffect } from "react";
import Link from "next/link";
import { reportClientError } from "../lib/error-reporting";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportClientError({ message: error.message || "App boundary error", stack: error.stack || "", source: "web-boundary", severity: "error", context: { digest: error.digest || "" } });
  }, [error]);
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
