"use client";

import { useEffect } from "react";
import { reportClientError } from "../lib/error-reporting";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportClientError({ message: error.message || "Global boundary error", stack: error.stack || "", source: "global-boundary", severity: "fatal", context: { digest: error.digest || "" } });
  }, [error]);
  return <html lang="en-IN"><body>
    <main className="loading-shell">
      <section className="loading-hero">
        <span>INTELFLOW COULD NOT LOAD</span>
        <h1>Something stopped the app from starting.</h1>
        <p>Your saved stories and interests are still on this device. Try reloading the briefing.</p>
        <div className="error-actions"><button type="button" onClick={reset}>Try again</button></div>
      </section>
    </main>
  </body></html>;
}
