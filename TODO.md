# IntelFlow TODO

Status: `[ ]` open · `[~]` partial · `[x]` done. See `DONE.md` for evidence,
`LATER.md` for deferred work and `ARCHIVE.md` for retired/duplicate items.

Last updated: 2026-12-09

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
- [~] T22 Patch the critical/high dependency findings and re-run the suite.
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

## Deferred / product decisions

- [ ] T43 Split the 1,931-line `app/page.tsx` into modules (deferred; high-risk refactor).
- [ ] T44 Decide whether the hidden distributor/Pro surface stays or is deleted (deferred; product decision).
