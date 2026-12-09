# Product notes

- The professional distributor workspace, regulator tools and client-action tooling are intentionally hidden from the consumer navigation. They remain in the codebase for a later, deliberate reintroduction. The 2026-12-09 audit recommends deciding whether to keep or delete them; see `LATER.md`.
- Consumer sharing is the active direction: a simple, attribution-first story image using the signed-in user's name, title and profile photo.
- The fabricated fallback stories were removed on 2026-12-09. When the live feed is unavailable the app now shows an error and retry state, not invented news.
- Publisher excerpts are labelled as publisher excerpts. The keyword-based Company Impact surface is labelled as a heuristic, not research.
- Dated daily archive pages are not stored yet; only today’s briefing is available and old dates return a clear “not in the archive” page.
- Analytics and Tag Manager load only after the reader chooses “Allow analytics”.
