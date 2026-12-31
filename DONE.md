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

- Committed and pushed to `origin/main`; latest commit `64523d0`.
- Live was still on the August build after the first push, confirming there is
  no GitHub → Cloudflare deploy hook.
- Logged in to the correct Cloudflare account (`dmokariya@gmail.com`, account
  `fdb76aeb7daf1acdf2f8dd1bec6f1bd0`), applied the idempotent D1 migration and
  deployed Worker version `03cf5cc3-0ce7-473a-a637-3594fb75f292` with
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

## 2026-12-24 — sharper editorial engine, mobile UX, share card and offline pass

### Feed engine and editorial quality

- **T60** Added `lib/feed-quality.mjs` (cleaning, summary, relevance, ranking and
  clustering helpers), `scripts/feed-audit.mjs`, saved before/after fixtures
  under `tests/fixtures/feed/`, and `tests/editorial-quality.test.mjs`. Run:
  `node scripts/feed-audit.mjs --file tests/fixtures/feed/live-2026-12-24-after.json`.
- **T61** Source list rewritten in `app/api/feed/route.ts`: 40 verified feeds
  (17 essential, 19 specialist, 4 light), India-first; BBC cut from 8 to 4
  (India, World, Business, Technology); added PIB, TRAI, Indian Express,
  Business Standard, Inc42, Entrackr, YourStory, Deccan Herald, The Federal,
  The Guardian, Al Jazeera, ESPNcricinfo and India culture/sport feeds.
- **T62** APOD/nav chrome, fund-holdings and routine filler filtered; summaries
  cut at the last full sentence inside 68 words (clause boundary fallback).
  Fixture audit: chrome leaks 3 → 0, filler 2 → 0, summary sentence-boundary
  76% → 100% (80/80).
- **T63** Ranking v2: forced category sequence removed; threshold freshness
  (≤36h), score floor, source/publisher/category caps, India/global weighting
  and US-domestic demotion. Fixture audit: top-10 India share 60% → 100%,
  top-10 categories 9 → 6, max source in top 20 = 3, stale >36h = 0.
- **T64** Clustering v2 uses normalised tokens, entities, numbers and a 24–48h
  window; fixture audit clustered stories 8 → 10, related links 94, total
  reports 94 across 80 stories; `sourceHealth` carries roles.
- **T65/T66** Reader modes: Daily 7 = 5 essential + good-to-know + 1 light;
  Light pool prefers `sourceRole: light` sources; personas on onboarding with
  live sample cards; StoryArc fetches `/api/article-context` and shows a
  labelled “From the article” block only when it differs from the feed excerpt.
- **T67** Feed generation writes `daily:YYYY-MM-DD` snapshots and `daily:index`
  to KV (`app/api/feed/route.ts`); `/daily/[date]` serves archived briefings,
  `/daily` lists saved dates, and `/api/search` searches today + archive
  (rate-limited, max 30 results). Verified locally: `/daily`, `/daily/2026-12-24`,
  `/api/search?q=modi` returned 200.
- **T69** Explore gained archive search and a source follow/mute manager wired
  to `feedPreferences.sources`.

### Consumer app, share card and offline

- **T43/T44/T68** Deleted the hidden Pro/distributor surface and split the
  client: `app/page.tsx` 2,306 → 510 lines; new `app/consumer-components.tsx`,
  `lib/share-card.ts`, `lib/consumer-types.ts`; `?view=pro` falls back to feed.
- **Share card** `createShareImage` redesigned in `lib/share-card.ts`: 1080×1350
  canvas; top 80% (0–1080px) carries brand, topic, headline, publisher excerpt,
  age/host and attribution; bottom 20% (1080–1350px) is a faded gradient band
  with avatar, “Shared by”, name (2 lines), role and watermark.
- **T50/T52/T71** Added PNG icons (48–512 + maskable), scoped manifest with
  shortcuts/categories, `viewportFit: "cover"`, `/sw.js` (shell + last good
  `/api/feed` cache, skips auth/account/saves/shares/reader/events), worker
  headers for `sw.js`, and an “offline copy” suffix on cached feed updates.
- **T53/T54/T70/T42 (partial)** Modals (StoryArc, PersonalDetails,
  InterestEditor) push history state so hardware/gesture back closes them,
  trap/restore focus and close on Escape; readability CSS raises meta labels to
  12px, excerpts to 14–16px, reading text/StoryArc summary to 16px, touch
  targets to 44–48px, and adds safe-area padding for topbar, bottom nav, modals
  and onboarding footer.
- **T55 (partial)** Added public `app/delete-account/page.tsx` with in-app and
  email instructions, linked from the privacy policy, legal footer and sitemap.
  Play Data Safety form remains for the Android packaging pass.
- **T22** `npm audit --omit=dev` reports 0 vulnerabilities.
- **T72 (partial)** First rubric audit pass completed against the after
  fixture; weekly cadence and the Android front remain gated by T51–T59.

### Text, card and share-card polish (same day)

- Feed header: date-led eyebrow, `Today’s briefing.` headline, publisher/time
  subtitle (`30 publishers · updated …`) and byline moved to a footer.
- Unified CTAs (`Quick read`, `Read on <publisher> ↗`, `Share image`); card
  meta shows relative age only, absolute time lives in Quick read.
- Category chips use reader labels (`Policy`, `Markets`, `Money`, `Tech`,
  `Culture`, `Sport` …); coverage reads `Covered by N reports`; cards label
  `Publisher excerpt` and collapse neutral fallbacks to “open original”.
- Quick read: removed the generic “What remains open” block; related coverage
  is now a clickable source list; “From the article” kept.
- Lead card styled (`.consumer-story.featured`); onboarding and empty-library
  copy tightened.
- Share card: `SHARED VIA INTELFLOW`, `Full story at <host>`, light-story header
  `DAILY BRIEFING`, excerpt 29px → 32px with dynamic line clamp, source row
  enlarged.
- True near-black dark theme (`#071012` / `#0e1a1c`, cream text) replacing the
  grey `#292d32` theme, plus dark overrides for buttons and cards.

### Reader handoff (same day)

- Confirmed publishers block framing (`X-Frame-Options: SAMEORIGIN` /
  `frame-ancestors 'self'` on The Hindu, Livemint, Economic Times, Indian
  Express, BBC). Removed the false in-app iframe promise.
- Card headline now opens Quick read; `Read on <publisher> ↗`, related
  coverage and the Quick read CTA open the publisher directly in a new
  tab/Custom Tab.
- `/reader` is now a trusted handoff page: title, publisher host, optional
  `/api/article-context` excerpt and an `Open on <publisher> ↗` button.
- `lib/trusted-publishers.ts` extended to cover all 40 current sources
  (PIB, TRAI, Business Standard, Business Today, Deccan Herald, The Federal,
  Inc42, Entrackr, YourStory, The Guardian, Al Jazeera, ESPNcricinfo).

### In-app reading and swipe navigation (same day)

- Confirmed publisher pages block framing, so the app now keeps readers in
  IntelFlow using its own reader view: Quick read shows the card excerpt plus a
  longer publisher excerpt extracted server-side (capped ~180 words, labelled
  "From the article · publisher excerpt") from `app/api/article-context/route.ts`.
- StoryArc supports swipe left/right between feed stories, swipe right on the
  first story to close, ArrowLeft/ArrowRight/Escape, prev/next controls and an
  `N / total` counter; hardware back still closes via history state.
- Card headline opens Quick read; related coverage opens the in-app `/reader`
  page (same tab, swipe right / back to return) showing the extracted excerpt;
  "Open original ↗" remains as a secondary external fallback.
- `/reader` is now an in-app reader page with excerpt, theme toggle, back
  button, swipe-right back gesture and Open original button.
- Trusted publisher fetch normalises http regulator links to https for
  TRAI/PIB/SEBI/RBI.

### 2026-12-30 — full visual redesign (editorial, responsive, dynamic)

- Added `app/redesign.css` (imported after `globals.css`) with a new
  warm-editorial light palette, true near-black dark theme, display serif +
  UI sans typography, responsive grid (3 columns desktop / 2 tablet / 1 phone),
  featured lead card, skeleton loaders, toasts, safe-area mobile bottom dock,
  swipe-friendly Quick read modal, onboarding layout, profile drawer and
  reader handoff styles. Uses `lucide-react` (MIT) icons instead of unicode
  glyphs; design patterns referenced from shadcn/ui, Magic UI and Cult UI.
- Redesigned `app/consumer-components.tsx` and `app/page.tsx`: editorial
  header, segmented feed modes, redesigned story cards with category accent
  colors and reading time, search results, publisher source manager, new
  onboarding with progress indicator + live sample cards, Quick read swipe
  navigation, and a richer profile sheet.
- Share cards now support four user-selectable themes (Midnight, Paper,
  Saffron, Emerald) stored on the profile (`shareTheme`) while preserving the
  80% story / 20% faded identity band layout and 1080×1350 output.
- `app/api/article-context/route.ts` normalises missing sentence spacing in
  extracted publisher text.
- Added `tests/redesign.test.mjs`.

### 2026-12-30 — competitor audit follow-through and Play Store kit

- Added grounded **Ask IntelFlow** (`lib/ask-intelflow.ts`, integrated in Quick
  read): suggested questions, extractive answers quoted from publisher excerpt
  or extracted article text, citations, and an honest “not in the excerpt”
  fallback. No model calls.
- Added **Listen** read-aloud using device SpeechSynthesis with a persistent
  mini-player (Daily 7, Top 20, Quick read); labelled device voice.
- Added **Headlines** tab (personalized Top 20 with lead cards + ranked list)
  and **Personalize** tab (profile, appearance, card density, share-card
  themes, topic weight sliders, sources shortcut, notification/quiet-hours
  preferences saved locally with honest push-disabled note).
- Added Library search/filter, share preview sheet (`ShareSheet`) with theme
  picker/download, visible Ask + thumbs up/down actions, Explore prompt chips.
- Fixed modal back/history stacking, Quick read automatic scroll to Ask, mobile
  bottom nav (5 tabs), compact density styles and 16px-ish mobile reading sizes.
- Added Play Store readiness kit: `store/images/icon-512.png`,
  `store/images/feature-graphic.png` (1024×500),
  `store/screenshots/01-feed.png … 06-feed-dark.png` (1082×2402),
  `scripts/make-assetlinks.mjs`, `scripts/play-readiness-check.mjs`,
  `docs/play-store-submission.md` (listing copy, Data Safety answers, TWA build
  steps, assetlinks, testing tracks). `npm run play:check` reports 15 pass,
  1 warning (assetlinks pending keystore/Play App Signing fingerprint).
- Added `tests/ask-intelflow.test.mjs` and `tests/product-features.test.mjs`.
  Full suite: 32/32 pass; lint & type-check clean; audit 0 vulnerabilities.

### 2026-12-30 — brand, logo and artwork system

- Refined primary mark (`public/brand/intelflow-mark.svg`): ink tile, subtle
  inner border, emerald vertical bar + cream/lime/emerald signal strokes;
  added currentColor mono mark and 512px maskable/adaptive SVG; regenerated
  all PNG icons (`icon-48…512`, `maskable-192/512`) and updated manifest,
  favicon and Apple touch icon.
- Added bespoke art data (`lib/art-data.ts`) and renderer (`app/brand-art.tsx`):
  12 category line glyphs (Policy, Markets, Global markets, Money, Economy,
  Business, Tech, World, Culture, Health, Sport, Science) and 5 spot
  illustrations (briefing, library, offline, ask, listen). Exported standalone
  SVGs to `public/art/categories/` and `public/art/spots/` via
  `scripts/export-art.mjs`.
- Integrated glyphs into card chips, Quick read pills, headline rows and empty
  states; onboarding and empty screens use spot illustrations.
- Added theme-aware signal rings/accent bars to share cards while keeping the
  80/20 layout.
- Added `docs/brand-art-inventory.md` (palette, type, logo rules, glyph map,
  spots, share-card contract, Play assets, export commands) and refreshed
  store icon/feature graphic/screenshots.

### 2026-12-30 — artwork follow-up and promotional Play graphics

- Expanded spot art to 12 illustrations (`briefing`, `library`, `offline`, `ask`,
  `listen`, `sources`, `markets`, `policy`, `tech`, `culture`, `share`,
  `search`); used in topic hubs, section headings, onboarding step 2 and empty
  states.
- Added animated CSS equalizer beside the Listen mini-player (paused offline /
  respects reduced-motion) and refreshed standalone SVG exports in
  `public/art/` (`node scripts/export-art.mjs`).
- Created six 1080×1920 device-frame promo graphics in `store/promo/` using
  the new logo, palette and screenshots; `npm run play:check` now verifies them.
- Refreshed `store/screenshots/` and `store/images/` after the art changes.

### 2026-12-30 — crash reporting, retention docs and monetization plan

- Added privacy-safe crash/error reporting:
  - `lib/error-reporting.ts` + `app/error-reporter.tsx` (global errors,
    unhandled rejections, dedupe, email redaction, query-string stripping,
    sendBeacon/fetch, opt-out via `intelflow:crash-reports`).
  - `app/error.tsx` and `app/global-error.tsx` report boundary errors;
    feed failures report with `source: "feed"`.
  - `app/api/client-errors/route.ts` (rate limit 30/min, 16 KB cap,
    allow-lists, SHA fingerprint, D1 insert, user link if signed in).
  - `worker/index.ts` catches unhandled Worker exceptions, logs structured
    JSON and attempts a `client_errors` insert before returning a safe 500.
  - D1 schema `clientErrors` + migration `drizzle/0002_client_errors.sql`.
  - Personalize toggle “Anonymous crash reports; no query strings or personal
    data”; privacy policy “Diagnostics and crash reports” section; Data Safety
    updated.
  - `docs/observability-and-crash-reporting.md` covers all surfaces (web,
    TWA/Android, Play vitals, Worker logs, feed health), SQL triage queries,
    process, retention, testing and runbook.
- Added calm retention stats: Daily 7 progress + reading streak
  (`intelflow:reading-streak`, 3 unique stories/day) and Personalize
  day streak / read today / saved stats.
- Added `docs/monetization-plan.md` (free launch; Play Billing + Razorpay later
  after demand gate) and `docs/engagement-and-retention.md` (InShorts lessons,
  what to copy/avoid, roadmap).
- Added `tests/error-reporting.test.mjs`.

### 2026-12-30 — engagement roadmap items (1–6) and push notifications

- **Push notifications (T59):** `@block65/webcrypto-web-push` (MIT, Workers
  compatible) in `lib/push.ts`; D1 `push_subscriptions` migration
  `0003_push_subscriptions.sql`; `/api/notifications/config` and
  `/api/notifications/subscribe` (upsert/delete, validation, rate limit);
  client `lib/push-client.ts`; service worker `push` + `notificationclick`;
  Worker `scheduled` cron `*/15 * * * *` sends Daily 7 at each user's local
  time respecting quiet hours; server removes expired (404/410) subscriptions;
  Personalize push enable/disable + daily briefing time + quiet hours; VAPID
  generator `scripts/generate-vapid-keys.mjs`. Requires VAPID secrets,
  migration 0003 and deploy to activate (documented in
  `docs/play-store-submission.md`).
- **Bite mode:** full-screen swipe deck (`BiteMode`) with vertical/horizontal
  swipe, keyboard, progress, Read more & ask, save, share; opened from feed.
- **Inline Read more:** cards expand full publisher excerpt in-place.
- **Follow topics:** Quick read follow pills mapped to interest tags; updates
  For You weights/Daily 7 and emits `topic_followed`.
- **Share loops:** Top 3 recap share card (`createRecapImage`, `ShareSheet`
  recap mode) on Headlines, share preview/theme events, event allow-list
  extended; WhatsApp-ready recap caption with links.
- **A lighter read:** Headlines surfaces one lighter/positive sourced story
  after Top 20 when available (no AI rewriting).
- Privacy policy “Notifications” section; Data Safety privacy updated; push
  deployment runbook in play submission doc.

### 2026-12-30 — legal, terms and privacy completion

- Rewrote `privacy` (device storage, accounts, analytics/consent, product
  events, Ask IntelFlow/extraction, notifications, diagnostics/90-day
  retention, cookies, processors, retention/deletion, rights, Android,
  children, security) effective 30 December 2026.
- Rewrote `terms` (service, acceptable use, no advice, profiles/share images,
  hosted links, notifications/diagnostics, future paid plans, age 13,
  third-party links, accuracy, copyright/complaints, liability, governing law);
  removed stale ARN/EUIN distributor language.
- Refreshed `disclosure` (sources, extractive excerpts, Ask, clustering,
  images, corrections, no paid AI rewriting) and `contact` (grievance,
  acknowledgement/resolution targets, legal links).
- Added `/cookies` page (necessary storage, consent-gated GA/GTM, push
  subscription, third-party sites, clearing data).
- Legal footer now links Privacy, Terms, Disclosure, Cookies, Contact, Delete
  account; date updated to 30 December 2026; sitemap includes `/cookies`;
  Personalize has a visible “Legal & privacy” card with all six links.
- Play Store submission doc now lists every legal URL including Terms of
  Service URL for App content, Cookie notice, Disclosure and Grievance page.

### Verification

```bash
npx tsc --noEmit           # clean
npm run lint               # clean
npm test                   # 22/22 pass (build + tests)
npm audit --omit=dev       # 0 vulnerabilities
node scripts/feed-audit.mjs --file tests/fixtures/feed/live-2026-12-24-after.json
```

Local dev smoke checks: `/api/feed` (40/40 sources, 80 stories), `/daily`,
`/daily/2026-12-24`, `/delete-account`, `/sw.js`, `/api/search?q=modi` all 200.

### 2026-12-30 — Play developer page assets (T87)

- Added `scripts/make-developer-page-assets.mjs` to generate both developer page
  images from the IntelFlow mark and palette.
- `store/images/developer-icon-512.png` — 512×512, opaque 24-bit RGB PNG (no
  alpha), circular-crop-safe mark, 59.1 KB (limit 1 MB).
- `store/images/developer-header-4096x2304.jpg` — 4096×2304 opaque JPEG
  (773.7 KB, limit 2 MB); centred lockup survives narrower Play crops, with
  decorative briefing cards in the outer thirds and a suggested 133-character
  developer promotional text in `docs/play-store-submission.md`.
- `scripts/play-readiness-check.mjs` now validates exact dimensions, RGB/JPEG
  opacity and byte limits; inventory and submission docs updated.

Verification:

```bash
node scripts/make-developer-page-assets.mjs
npm run play:check   # 18 passed, 1 warning (assetlinks pending), 0 failed
```

### 2026-12-31 — TWA build, Play App Signing fingerprints, assetlinks deploy (T51)

- Installed toolchain (Homebrew `openjdk@17`, Android cmdline-tools +
  `platforms;android-36` + `build-tools;36.0.0`, `@bubblewrap/cli`) and
  generated `~/intelflow-release.keystore` (alias `intelflow`; password in
  `~/.config/intelflow/keystore-password`, chmod 600; upload-key SHA-256
  `F7:C9:0D:BC:...:C6:6A`).
- `android/` Bubblewrap project: package `in.intelflow.app`, targetSdk 36,
  minSdk 24, version 1, notifications delegation on, shortcuts Today + Daily 7.
  `npm run android:build` produced `android/app-release-bundle.aab` (1.2 MB,
  permissions: `POST_NOTIFICATIONS` + AndroidX internal only, no `AD_ID`).
- Imported Play App Signing SHA-256 `3E:86:46:98:...:A1:30` (plus upload key)
  with `scripts/make-assetlinks.mjs`; deployed Worker; assetlinks live 200
  `application/json`; stale "Pro studio" sentence removed from `/delete-account`.

Verification:

```bash
npm run lint && npx tsc --noEmit && npm test   # 38 pass
npm run play:check                             # 19 passed, 0 warnings, 0 failed
curl -i https://intelflow.in/.well-known/assetlinks.json   # 200 application/json
```

### 2026-12-31 — App-feel pass and TWA v1.1.0 (2)

- Appended the app-feel layer to `app/redesign.css`: mobile type scale,
  44 px touch targets, no text selection on chrome / tap highlight / scrollbars,
  no overscroll pull-to-refresh, `100dvh`, press-scale feedback, wrapped
  Headlines actions; replaced the legacy `/daily` styles that made the index
  headline cream-on-cream.
- Bundled `public/fonts/inter-latin-var.woff2` and
  `newsreader-latin-var.woff2` (OFL, latin subset), preloaded in
  `app/layout.tsx`, cached in `public/sw.js` v3 shell.
- Rebuilt TWA v1.1.0 (2) with light/dark system bars and splash
  (`#f4efe5` / `#070d0d`); uploaded and published to Internal testing.
- Device smoke test on Android 16 (RMX3853): theme toggle, share preview +
  Save PNG 1080×1350, photo picker, notification permission + Web Push
  subscription, deep links, cached feed offline all passed; reader back closes
  the sheet.

### 2026-12-31 — Remote config so web/TWA changes ship without a new APK

- Added KV-backed remote config (`app:config`): announcement banner, Contact us
  details, feature switches (Ask, Listen, Share cards, Bite mode, notifications).
- Public `GET /api/app-config`; admin-only `GET/PUT /api/admin/config`; editor at
  `/admin` → Remote config → Live app settings. Consumer fetches on mount and on
  visibility/focus, caches in localStorage for offline, hides features via
  `data-flag-*` on `.app-shell`. `/contact` and `/delete-account` read config
  server-side (`force-dynamic`).
- Docs: `docs/remote-config.md`, `docs/launch-readiness-and-next-steps.md`;
  `tests/remote-config.test.mjs`. Deployed Worker `091a6b29`; verified
  `/api/app-config` returns defaults and `/api/admin/config` returns 403 without
  admin session.
