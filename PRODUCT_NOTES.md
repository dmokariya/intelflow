# Product notes

- The distributor/Pro workspace and its client-side components were deleted on 2026-12-24. The share-record APIs and ARN/EUIN fields remain only for existing hosted links.
- Consumer sharing is the active direction: a simple, attribution-first story image using the signed-in user's name, title and profile photo.
- The fabricated fallback stories were removed on 2026-12-09. When the live feed is unavailable the app now shows an error and retry state, not invented news.
- Publisher excerpts are labelled as publisher excerpts. The keyword-based Company Impact surface is labelled as a heuristic, not research.
- Dated daily briefings are snapshotted to KV (`daily:YYYY-MM-DD` plus `daily:index`) every time the feed is generated. `/daily` lists saved dates, `/daily/[date]` serves the archive, and Explore search covers today plus saved briefings. Old dates without a snapshot show a clear “not in the archive” page.
- Analytics and Tag Manager load only after the reader chooses “Allow analytics”.
