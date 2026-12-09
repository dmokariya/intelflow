# Done

Completed work is recorded here with the item ID, what changed and how it was
verified. `TODO.md` keeps only the open or partial list.

## 2026-12-09 — trust, correctness and deployment audit pass

### Truth and fallback content

- **T01** Removed the ten fabricated `demoStories`, replaced them with a neutral
  `emptyStory` placeholder and an explicit feed state. `app/page.tsx`.
- **T02** Added `feedState` (`loading` / `live` / `error`), a visible
  `feed-status` banner, source count and a retry action. `app/page.tsx`.
- **T03** Pro output is disabled when no live story exists; `allowOutput()` and
  `publishHostedShare()` guard `story.id === 0`; Pro shows a no-live-stories
  notice. `app/page.tsx`.
- **T13** Replaced the single Unsplash fallback with
  `public/brand/story-placeholder.svg`. Live check: 0 Unsplash URLs in the feed.
- **T14** Coverage now reads “N reports”, not “N sources”. `app/page.tsx`.
- **T15** “WHY IT MATTERS” and “IN PLAIN ENGLISH” now read
  “PUBLISHER EXCERPT”. `app/page.tsx`.
- **T16** Company Impact now uses “Direct mention” / “Thematic mention”, not
  “High confidence”; alias matching uses word boundaries; “reliance” and bare
  “indigo” were removed; the UI explains it is keyword-based. `app/page.tsx`.
- **T17** `/daily/[date]` validates dates, 404s invalid dates, serves only
  today’s IST date and shows an explicit “not in the archive” page otherwise.
  `app/daily/[date]/page.tsx`; the briefing has loading/error/retry states.
- **T18** `/feed.xml` now returns up to 20 live stories with publisher links and
  published dates. Local check: 20 `<item>` elements.

### Claims, legal and discovery

- **T04** README updated: cache description, interest sync, client-authored share
  wording, 61-commit history, status date, work-log links and deploy note.
- **T05** Legal pages now say “Effective 9 December 2026”; the draft label is
  gone. `app/legal-layout.tsx`.
- **T06** Privacy, terms, disclosure and contact declare their own canonical URL;
  the reader has a noindex layout and `/reader` canonical.
- **T07** OG/Twitter images use `/og-intelflow.jpg`; local check shows
  `https://intelflow.in/og-intelflow.jpg`.
- **T34** Added a consent banner; GA/GTM load only after “Allow analytics”;
  product events are also gated. Privacy discloses GTM and consent.
  `app/analytics-consent.tsx`, `app/layout.tsx`, `app/page.tsx`.
- **T35** Privacy/terms document the soft-delete behaviour, retained Google
  identifier and hosted-share revocation limits.

### Feed and regulator correctness

- **T08** Duplicated SEBI origins are normalised in both feed and regulator
  routes. Local check: 0 doubled regulator URLs.
- **T09** Dates such as `09 Dec, 2026` parse; SEBI items now carry dates and sort
  correctly. Local check: SEBI dates present.
- **T11** Numeric/hex/named HTML entities are decoded in feed text. Live local
  check: 0 summaries with leftover `&#…;` entities.
- **T12** Relative links/images are resolved, story links are restricted to
  http(s), known page chrome is stripped and images are normalised.

### Security, abuse and dependencies

- **T19** Worker responses now carry HSTS, nosniff, frame protection, referrer
  policy, permissions policy and a CSP report-only header. Verified locally.
- **T20** `/reader` only accepts trusted HTTPS publisher URLs; tested
  `https://example.com` → “couldn’t open”.
- **T21** Public shares require same-origin, are rate-limited and derive the
  publisher name from the validated source URL. Local test: fake “sourceName”
  input was ignored; page showed “BBC”; missing `Origin` → 403; revoke → 200.
- **T22** `next` and `sharp` updated via `npm audit fix`; `npm audit --omit=dev`
  now reports **0 vulnerabilities**. The full dev audit still reports 8 through
  `vinext@0.0.50` (`image-size`/`satori`); the force fix is a breaking `vinext`
  major and is recorded as partial.
- **T23** Added `@cloudflare/workers-types`, Worker env augmentation,
  `allowImportingTsExtensions`; `npx tsc --noEmit` passes.
- **T32** Added rate limits to feed, regulators, article-context,
  regulator-document, events, sign-in and share events.

### Data and persistence

- **T24** Added users, user_saves and user_events to `db/schema.ts`; regenerated
  `drizzle/0001_consumer_accounts.sql`, its snapshot and the journal. The SQL is
  idempotent (`IF NOT EXISTS`). Verified on a fresh SQLite database.
- **T25** Interests now round-trip: `currentUser` returns them; sign-in hydrates
  them; `updateInterests` PATCHes the account; profile saves still persist.
- **T26** Guest saves now store story snapshots in
  `intelflow:saved-stories`, not only IDs. Library survives feed rotation.
- **T27** Server saves are merged into the library, not injected into the main
  feed with stale ages.
- **T28** Profile photos are resized to 512 px JPEG client-side; server validates
  data URLs/HTTPS URLs and caps size; `storage.set` catches quota errors.
- **T29** Feed and regulator responses use the Worker Cache API (60 s / 900 s).
  Local cache hits: feed ~17 ms, regulators ~15 ms; `?refresh` bypasses.
- **T30** Google token verification is cached by hashed credential until token
  expiry (max 5 min); issuer and verified-email checks added.
- **T31** Admin metrics merge anonymous and signed-in identities via a links CTE,
  use IST activity days and exclude empty session IDs from session depth.
- **T36** Saved stories are validated and serialised safely; oversize input is
  rejected instead of storing truncated JSON.
- **T37** Added `/app/error.tsx` and tolerant story parsing/short-context
  fallback.

### Provider and UI refresh

- **T47** Removed the empty Indian Express feed, two sloppy Economic Times
  sections (Industry and Wealth) and the stale NYT US feed; added verified Livemint News/Markets,
  The Hindu BusinessLine, Hindustan Times India and NDTV; restored ET Mutual
  Funds for personal-finance coverage; fixed NASA’s URL; capped a single source
  at four of the 80 stories. Local feed: 30/30 live, 28 contributing, 4 max per
  source. `app/api/feed/route.ts`.
- **T48** Feed cards now show absolute IST time, official-source tier, a
  contributing-source count, failed-source count and tooltip; image errors fall
  back to the placeholder; onboarding has “Skip for now”; meta/tap sizes and
  dark-mode contrast were raised. `app/page.tsx`, `app/globals.css`.
- **T49** `DEPLOY.md` records that `git push` does not deploy, that the live site
  is on the August build, the Worker build command, D1 migration step and
  verification.

### Quality, tests and packaging

- **T38** Removed `app/chatgpt-auth.ts`, `examples/d1/`, template SVGs and the
  tracked `tsconfig.tsbuildinfo`; added `*.tsbuildinfo` to `.gitignore`.
- **T39** Added an MIT `LICENSE`.
- **T40** Added `.github/workflows/ci.yml` (type-check, lint, build/test,
  advisory audit).
- **T41** Added `tests/audit-regressions.test.mjs`; `npm test` is 11/11 passing.
- **T45** Updated `README.md`, `PRODUCT_NOTES.md`, `AGENTS.md`, `DEPLOY.md`,
  `docs/analytics-event-contract.md`.
- **T46** Verification: `npx tsc --noEmit` pass; `npm run lint` pass; `npm test`
  11/11; local smoke tests for feed (30/30, 80 stories), regulators (35, SEBI
  dates, 0 doubled URLs), feeds XML (20 items), share create/revoke, canonical
  URLs, security headers and error states.

## Commit and deployment check

- Committed and pushed to `origin/main`; latest source commit `bd5397f`.
- Live was still on the August build after the first push, confirming there is
  no GitHub → Cloudflare deploy hook.
- Logged in to the correct Cloudflare account (`dmokariya@gmail.com`, account
  `fdb76aeb7daf1acdf2f8dd1bec6f1bd0`), applied the idempotent D1 migration and
  deployed Worker version `aff449bc-0ce7-473a-a637-3594fb75f292` with
  `--keep-vars`.
- Live verification: `loading-hero` present, local/live asset hash match
  (`framework-BH5EkAH6.js`), feed 30/30/27/80, RSS 20 items, SEBI dates present,
  0 duplicated SEBI URLs, privacy canonical correct, admin 403 and saves 401.
- See `DEPLOY.md` for the exact commands.

## Verification snapshots

```text
Local feed:        30 sources, 30 active, 80 stories, 0 entity leaks
Local regulators:  35 updates, SEBI dates present, 0 doubled SEBI URLs
Local feed.xml:    20 items
Local share:       create 201, source derived from BBC URL, delete 200
Local headers:     HSTS, CSP-RO, X-Frame-Options, nosniff, referrer, permissions
Type-check:        pass
Lint:              pass (0 warnings after img rule disabled)
Tests:             11/11 pass
Production audit:  0 vulnerabilities (npm audit --omit=dev)
Dev audit:         8 advisories via vinext 0.0.50 (documented in LATER.md)
```
