# IntelFlow TODO

Status: `[ ]` open · `[~]` partial · `[x]` done. See `DONE.md` for evidence,
`LATER.md` for deferred work and `ARCHIVE.md` for retired/duplicate items.

Last updated: 2026-12-24

## Truth and fallback content

- [x] T01 Remove the ten fabricated demo stories from production state, Pro fallbacks and public sharing.
- [x] T02 Add explicit feed loading, live, error and retry states; show source health instead of silently keeping stale content.
- [x] T03 Guard Pro/output surfaces against an empty or unavailable feed.
- [x] T14 Change the coverage badge from "sources" to "reports" unless distinct publishers are counted.
- [x] T15 Relabel the publisher-extract block; stop presenting a repeated first sentence as "Why it matters" or "In plain English".
- [x] T16 Remove false confidence from Company Impact, tighten alias matching, and label the heuristic clearly.
- [x] T17 Fix `/daily/[date]`: validate dates, remove the fake archive behaviour and add an error state.
- [x] T18 Make `/feed.xml` a real story feed (or clearly a daily-only feed).
- [x] T13 Replace the single Unsplash fallback used for 23/80 stories with a neutral IntelFlow placeholder.

## Claims, legal and discovery

- [x] T04 Correct README claims about cache, interest sync, client-authored shares, commit count and status.
- [x] T05 Remove "Draft for pre-launch review" from live legal pages; set a current effective date.
- [x] T06 Give every legal page and the reader their own canonical URL; keep the homepage canonical on `/`.
- [x] T07 Use the local `public/og-intelflow.jpg` instead of hotlinking raw.githubusercontent.com.
- [x] T34 Add analytics consent and disclose GTM (not only GA) in the privacy policy.
- [x] T35 Document or fix the soft-delete/account-deletion semantics.
- [x] T45 Update README, PRODUCT_NOTES and the new project AGENTS notes after implementation.

## Feed and regulator correctness

- [x] T08 Normalise the duplicated SEBI origin (`https://www.sebi.gov.in/https://www.sebi.gov.in/...`).
- [x] T09 Parse SEBI dates such as `09 Dec, 2026`.
- [~] T10 Filter regulator navigation links and stale items; do not call scrape success "current".
- [x] T11 Decode numeric and named HTML entities (`&#8377;`, `&nbsp;`, `&rsquo;`, …).
- [~] T12 Clean known feed chrome, resolve relative image/link URLs and accept only http(s) story links.

## Security, abuse and dependencies

- [x] T19 Add security headers (HSTS, nosniff, frame protection, referrer policy, CSP report-only).
- [x] T20 Restrict `/reader` to HTTPS trusted publishers instead of framing any site.
- [x] T21 Add rate limits and server-side source-name validation for public shares.
- [x] T22 Patch the critical/high dependency findings and re-run the suite (audit reports 0 vulnerabilities as of 2026-12-24).
- [x] T23 Fix TypeScript and Cloudflare Worker types; run `tsc --noEmit` in CI.
- [x] T32 Add abuse protection to `/api/events` and other public write endpoints.

## Data and persistence

- [x] T24 Repair the D1 migration journal/schema so a fresh deployment can create users, saves and events.
- [x] T25 Implement interests sync across devices (server read + write).
- [x] T26 Make guest saves durable instead of storing only IDs.
- [x] T27 Avoid injecting older server-saved stories into the main feed with stale ages.
- [x] T28 Resize/validate profile photos and make localStorage writes quota-safe.
- [x] T29 Cache feed/regulator responses so every page view does not fan out to 30 publishers.
- [x] T30 Cache Google token verification and tighten issuer/email checks.
- [x] T31 Merge anonymous and signed-in identities, use IST days and fix empty session IDs in analytics.
- [~] T33 Clarify or fix share view/click counting and the share-conversion event source.
- [x] T36 Stop truncating saved-story JSON into invalid JSON; validate saved story shapes.
- [~] T37 Add safe parsing/error boundary behaviour for stored and server-returned stories.

## Quality, tests and packaging

- [x] T38 Remove dead code, template files and the tracked `tsconfig.tsbuildinfo`.
- [x] T39 Add a licence file.
- [x] T40 Add a CI workflow (lint, type-check, tests, audit).
- [x] T41 Add regression tests for entities, SEBI URLs/dates, fallback removal, canonical URLs and share validation.
- [~] T42 Improve modal keyboard handling and content-image alt text.
- [x] T46 Final verification: build, tests, lint, type-check, audit, live smoke test.

## Provider and UI refresh (from the second audit)

- [x] T47 Replace empty/stale feeds, add verified India sources, cap per-source dominance and fix NASA/RBI/SEBI date handling.
- [x] T48 Add absolute published time, source tier, contributing-source count, image fallbacks, onboarding skip and readability fixes.
- [x] T49 Document the real GitHub → Cloudflare deployment path and the missing Git-based deploy hook in `DEPLOY.md`.

## Sharpen to 9/10 across all fronts (see `docs/sharpened-product-plan.md`)

- [x] T60 Build `scripts/feed-audit.mjs` rubric metrics + saved feed snapshots + `tests/editorial-quality.test.mjs`.
- [x] T61 Rewrite the source list India-first (40 verified feeds: 17 essential, 19 specialist, 4 light; BBC cut to 4).
- [x] T62 Per-source cleaners + fixture tests (APOD/nav chrome, fund-holdings filler, sentence-boundary excerpts).
- [x] T63 Ranking v2: threshold-based balance, remove forced category slots, source caps, India/interest weighting.
- [x] T64 Clustering v2: entity/keyword similarity, 24–48h window, honest "N reports".
- [x] T65 Reader-mode floors: Daily 7 = 5 essential + 1 good-to-know + 1 light; Light, Surprise, persona modes.
- [x] T66 Sourced context blocks (`From the article` key fact, verbatim "what happened" thread); never invented analysis.
- [x] T67 Search + real `/daily/[date]` archive backed by KV snapshots written on feed generation.
- [x] T68 Delete hidden Pro surface (closes T44) and split `app/page.tsx` (2,306 → 510 lines; modules in `app/consumer-components.tsx`, `lib/share-card.ts`, `lib/consumer-types.ts`).
- [x] T69 Persona onboarding with live sample cards + source follow/mute screen.
- [x] T70 Mobile UX: ≥12px labels/≥16px reading, 44–48px targets, edge-to-edge safe areas, modal focus/back handling.
- [x] T71 Offline service worker with last-briefing cache and offline notice.
- [~] T72 Run weekly rubric review; production gate = all six fronts ≥9/10 (first audit pass green; weekly cadence and Android front still pending).

## Post-audit features (2026-12-30 competitor video audit; see `docs/curiouscats-video-audit.md`)

- [x] T74 Ask IntelFlow — grounded extractive Q&A with suggested questions, source citations and honest “not in excerpt” fallback (`lib/ask-intelflow.ts`).
- [x] T75 Listen — on-device read-aloud mini-player for Daily 7, Top 20 and Quick read (SpeechSynthesis, no paid AI).
- [x] T76 Headlines tab — Top 20 with lead cards, ranked list, save/open, Listen.
- [x] T77 Personalize tab — profile summary, appearance, card density, share-card themes, topic weight sliders, sources shortcut, notification window/quiet-hours preferences.
- [x] T78 Library search/filter, share-card preview sheet with theme picker, quick Ask/👍/👎 actions, Explore search prompts.
- [x] T79 Play readiness kit — `store/images`, `store/screenshots`, `scripts/make-assetlinks.mjs`, `scripts/play-readiness-check.mjs`, `docs/play-store-submission.md`.
- [x] T80 Cross-check competitor video audit against second audit and record adopted/adapted/avoided items.
- [x] T81 Brand & art system — refined logo/mono/adaptive marks, 12 category glyphs, 5 spot illustrations, share-card theme motifs, exported SVGs, art inventory and refreshed Play assets.
- [x] T82 Extended artwork — 12 spot illustrations, topic-hub/heading art, animated audio equalizer, and six 1080×1920 device-frame Play promo graphics.
- [x] T83 Crash & error observability — client reporter (global/boundary/feed), `/api/client-errors`, D1 `client_errors` migration, worker catch, opt-out toggle, privacy + Data Safety + `docs/observability-and-crash-reporting.md`.
- [x] T84 Calm retention mechanics — reading streak + read-today stats in Daily 7/Personalize and `docs/engagement-and-retention.md`.
- [x] T85 Monetization timing + payment architecture documented (`docs/monetization-plan.md`): free launch, Play Billing/Razorpay later after demand gate.
- [x] T86 Engagement features — Bite mode swipe deck, inline Read more, follow-topic pills in Quick read, lighter read card, Top 3 recap share card, push notifications client/opt-out, share events; docs updated in `docs/engagement-and-retention.md`.

## Android / Play Store launch (packaging can start week of 28 Dec; production gated on T60–T72; see `docs/android-launch-plan.md`)

- [x] T50 Complete PWA manifest/icons and viewport (`site.webmanifest`, PNG maskable icons, `viewportFit: "cover"`).
- [x] T51 TWA/Bubblewrap project in `android/`, signed AAB, Play App Signing fingerprint and live `/.well-known/assetlinks.json` (deployed 2026-12-31).
- [x] T52 Add a service worker with offline shell, cached last feed and network-only auth/saves/shares.
- [x] T53 Make Android back close StoryArc/PersonalDetails/InterestEditor via history state.
- [x] T54 Mobile typography, 44–48px tap targets, safe-area and modal accessibility pass.
- [x] T55 Add public account-deletion page, privacy Android section and Data Safety inventory (`docs/play-store-submission.md`; Play Console form submission remains part of T58).
- [x] T56 Create Play listing assets (512 icon, 1024×500 feature graphic, 6 phone screenshots in `store/`).
- [x] T87 Add Play developer page assets — 512×512 opaque 24-bit PNG icon, 4096×2304 opaque JPEG header, generator script and `play:check` validation.
- [~] T57 Device test matrix: Android 16 (RMX3853) pass on TWA v1.1.0 (2): launch, light/dark theme + system bars, live feed, Google profile, Headlines, Quick read, Android back closes reader, deep link verified, share card preview + Save PNG (1080×1350 in Downloads), photo picker opens from Change photo, notifications permission granted + Web Push subscribed, cached briefing loads in airplane mode. Offline copy label is appended in `app/page.tsx` when cached feed is served (re-verify on device next session). Remaining: Android 10/13 devices.
- [ ] T88 Implement the Android build to match the Play Console answers recorded in `docs/play-console-setup.md` (package `in.intelflow.app`, no ad ID/permissions, OAuth + guest mode, delete account page fix, opt-outs, Data safety alignment).
- [ ] T58 Upload to internal/closed testing; hold production until push notifications ship (T59).
- [x] T59 Add daily-briefing push notifications (Web Push + VAPID via @block65/webcrypto-web-push, D1 `push_subscriptions`, `/api/notifications/config|subscribe`, SW push/click handlers, Worker `scheduled` cron; activate with VAPID secrets + migration 0003).

## Deferred / product decisions

- [x] T43 Split `app/page.tsx` into modules (`app/consumer-components.tsx`, `lib/share-card.ts`, `lib/consumer-types.ts`).
- [x] T44 Remove the hidden distributor/Pro surface (deleted in T68).
