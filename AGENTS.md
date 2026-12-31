# IntelFlow project instructions

These instructions apply inside `/Users/dinesh/Documents/Apps/IntelFlow` in
addition to the workspace-level `AGENTS.md`.

## Product

IntelFlow is an attribution-first daily news briefing. It reads public RSS/Atom
feeds, clusters repeated coverage, tags stories, and shows a short extract from
the publisher's own description. It must never invent news, summaries, dates,
coverage counts, confidence scores or source names.

## Source of truth for work

- `TODO.md` — numbered open work (`T01`…).
- `DONE.md` — completed items with evidence and commands.
- `LATER.md` — deliberately deferred items and the reason.
- `ARCHIVE.md` — superseded/retired items and audit snapshots.
- This file — build rules and architecture notes.

When a task is completed, tick it in `TODO.md`, move the evidence to `DONE.md`,
and leave a short pointer. Do not silently drop an item.

## Commands

```bash
npm ci                 # install from the lockfile
npm run dev            # local vinext dev server
npm run build          # build the Worker
npm test               # build + rendered-HTML tests
npm run lint           # ESLint
npx tsc --noEmit       # type-check (must stay clean)
npm audit --omit=dev   # dependency audit
npx drizzle-kit generate  # generate a migration from db/schema.ts
```

## Architecture

- `app/redesign.css` — latest visual layer imported after `globals.css`; new UI work belongs here or in `globals.css` consumer rules with responsive checks at 380/700/900/1100px.
- `app/page.tsx` — the consumer shell after the split;
  shared types/helpers live in `lib/consumer-types.ts`, modals and feed views in
  `app/consumer-components.tsx`.
- `app/api/feed/route.ts` — 40-source India-first ingestion, cleaning, clustering, ranking, balance and KV daily snapshots (`lib/feed-quality.mjs` helpers).
- `app/consumer-components.tsx` + `lib/share-card.ts` + `lib/consumer-types.ts` — consumer UI modules split out of `app/page.tsx`; share card is 80% story / 20% faded identity band.
- `app/api/search/route.ts` + `app/daily/*` — archive search over KV briefings and dated archive pages.
- `lib/ask-intelflow.ts` — grounded extractive Q&A helpers (no model calls; quoted answers only from publisher excerpt/extracted article text).
- `lib/app-config-shared.ts` + `lib/app-config.ts` + `app/api/app-config/route.ts` + `app/api/admin/config/route.ts` + `/admin` editor — KV-backed remote config (announcement banner, Contact us details, feature switches) so web/TWA update without a new APK; see `docs/remote-config.md`.
- `docs/launch-readiness-and-next-steps.md` — decisions, Play status, and what remains before production (read this first when resuming).
- `lib/error-reporting.ts` + `app/api/client-errors/route.ts` + `db/schema.ts` (`client_errors`) + `docs/observability-and-crash-reporting.md` — crash/error capture for web/TWA/worker, triage SQL and runbook.
- `lib/push.ts` + `lib/push-client.ts` + `app/api/notifications/*` + `push_subscriptions` (migration 0003) + `scripts/generate-vapid-keys.mjs` — Web Push Daily 7 notifications; requires VAPID Worker secrets and cron trigger before use.
- `lib/art-data.ts` + `app/brand-art.tsx` + `public/brand/ + public/art/` + `docs/brand-art-inventory.md` — logo system, 12 category glyphs, 5 spot illustrations and share-card motifs; run `node scripts/export-art.mjs` after editing glyphs.
- `store/` + `scripts/make-assetlinks.mjs` + `scripts/play-readiness-check.mjs` + `docs/play-store-submission.md` — Play Store assets, TWA/assetlinks setup and submission checklist (`npm run play:check`).
- `public/sw.js` + `public/site.webmanifest` + `public/icons/*` — offline shell/last-feed cache and installable PWA metadata.
- `app/api/regulators/route.ts` — official RSS + listing-page inbox.
- `app/api/article-context/route.ts` + `lib/trusted-publishers.ts` — the only
  server-side publisher fetches; keep the allow-list and bounds.
- `app/api/shares/*` + `lib/share-store.ts` — expiring public share pages,
  hashed owner tokens, KV images, D1 counters.
- `app/api/events/route.ts` + `app/api/admin/metrics/route.ts` — product
  analytics and the private dashboard. Metrics are identity-level unless a task
  explicitly changes them.
- `db/schema.ts` + `drizzle/` — D1 schema and migrations. Keep the journal,
  snapshots and SQL in sync.
- `worker/index.ts` — Worker entry, canonicalisation, image endpoint and
  security headers.

## Data honesty rules

1. No demo/fake story may render as live news. Use an empty/error state or a
   clearly labelled sample behind an explicit flag.
2. Do not label the publisher's first sentence as analysis. Label it as a
   publisher excerpt, or add genuinely sourced analysis.
3. Do not present keyword matches as confidence. Use neutral wording such as
   "direct mention" or "thematic mention", and say it is a heuristic.
4. Coverage is the number of clustered reports, not necessarily publishers.
5. Never derive a public share attribution from free-text input. Derive the
   publisher name from the validated source URL.
6. Analytics must say what they measure. DAU/retention are identity proxies
   until identity merging is implemented.

## Secrets and deployment

- No secret values in the repository. Local values live in ignored `.env*`.
- `ADMIN_EMAILS` is a comma-separated Worker variable; only those emails may
  read `/api/admin/metrics`.
- Bindings: `DB` (D1) and `SHARE_IMAGES` (KV). The worker also references an
  optional `IMAGES` binding for `/_vinext/image`; the app currently does not use
  `next/image`.
- Run `npm test`, `npm run lint` and `npx tsc --noEmit` before reporting work.

## Deployment

- `git push` does **not** deploy the live site. See `DEPLOY.md`.
- The production target is the Cloudflare Worker `intelflow`; the Worker config
  is generated at `dist/server/wrangler.json` by `npm run build`.
- Deploy with `npx wrangler deploy --config dist/server/wrangler.json` after
  `npm run build`, or publish the OpenAI hosting project if that is the active
  path. Apply D1 migrations separately.
- Never put secrets in the repo. `ADMIN_EMAILS` is a Worker variable; re-check it
  after a config deploy.

## Backups

Follow the workspace backup rules in `/Users/dinesh/Documents/Apps/AGENTS.md`
and `~/Dashboard/TradingBackups/BACKUP-RULES.md`. Never include `.env*` files or
secret values in an archive.
