> Timeline note: `docs/sharpened-product-plan.md` now governs sequencing. The
> TWA packaging tasks T50–T58 below remain valid; Play production is gated on
> all six fronts in the sharpened plan scoring ≥ 9/10.

# Android / Play Store launch plan (target week of 28 Dec 2026)

Decision: ship IntelFlow as a Trusted Web Activity (TWA) packaged from the
existing PWA. No native rewrite. Keep one codebase and web updates.

Scope for one week: **Play Store internal/closed testing track**, not public
production. Public production follows only when the open gates below are green.

## Status 2026-12-30

Push code shipped (T59): requires migration 0003, VAPID secrets, deploy; see `docs/play-store-submission.md` §5.

Web/PWA and store listing assets are ready. `store/` has icon, feature graphic and six phone screenshots; `scripts/play-readiness-check.mjs` reports 15 pass / 1 warning (assetlinks). Remaining owner actions: generate release keystore, build AAB with Bubblewrap, add Play App Signing SHA-256 via `scripts/make-assetlinks.mjs`, deploy web, upload to Internal/Closed testing. See `docs/play-store-submission.md`.

## Reading experience note (2026-12-24)

Publisher pages block iframe embedding (`X-Frame-Options: SAMEORIGIN` /
`frame-ancestors 'self'`), so the app keeps readers inside IntelFlow with its
own Quick read + `/reader` excerpt view and swipe navigation. If the full
publisher page must stay inside the Android app, TWA cannot do that; switch the
shell to Capacitor with an in-app WebView reader and native Google Sign-In
(Credential Manager), keeping Custom Tabs as fallback. TWA + Custom Tabs
otherwise keeps the app flow with a Chrome sheet for full articles.

## Decisions needed before starting (owner: Dinesh)

1. **Play Console account type** — organization (Swarnim Capital, with D-U-N-S)
   avoids the personal-account rule of 12 testers for 14 days continuous closed
   testing. Personal account = 14-day clock starts the day testing begins.
2. **Package id** — proposed `in.intelflow.app`. Cannot be changed after upload.
3. **Push notifications** — implement in week 2 (before production) or now?
   Recommendation: closed testing without push, add Web Push/FCM in week 2,
   then promote to production.
4. **Pro/distributor surface (T44)** — recommend hiding/deleting it for the
   Android build so review sees a single consumer product.
5. **Signing key custody** — generate keystore locally, store outside the repo
   (never commit). Use Play App Signing.

## Day 1 — PWA and packaging surface (T50, T51)

- `public/site.webmanifest`: add `id: "/"`, `scope: "/"`, PNG icons 48/72/96/144/192/512,
  maskable 192/512, `display_override`, `categories: ["news","magazines"]`,
  `orientation: "portrait"`, shortcuts (Today, Saved, Daily).
- Generate PNG icons from `public/brand/intelflow-mark.svg` into `public/icons/`.
- `app/layout.tsx`: add `viewportFit: "cover"`, PNG `apple-touch-icon`, splash
  metadata; keep theme colour `#071012`.
- Add `public/.well-known/assetlinks.json` placeholder (filled with the real
  SHA-256 fingerprint after key generation).
- Verify manifest + icons with Chrome DevTools Application panel and Lighthouse.

Done when: installable PWA on Android Chrome reports zero manifest errors, and
launches full-screen from the home screen.

## Day 2 — Offline service worker and Android back button (T52, T53)

- New `public/sw.js` + registration:
  - precache app shell and offline fallback page;
  - network-first for `/api/*`; cache last successful `/api/feed` with an
    "offline — showing last briefing" notice;
  - never cache `/api/auth/*`, `/api/saves`, `/api/account`, `/api/shares/*`.
  - versioned cache name + cleanup on activate.
- `app/page.tsx`: push history state when StoryArc, PersonalDetails and quick
  drawer open; close the modal on back (`popstate`) instead of leaving the app.
- Check external publisher links open in Chrome/Custom Tabs, not in the TWA.

Done when: airplane mode shows the last feed + offline notice; back closes
each sheet; tapping a publisher link opens the browser.

## Day 3 — Mobile UX and accessibility pass (T54)

- `app/globals.css`: bring body copy and labels to >= 12px, primary reading
  text >= 16px, and interactive targets to >= 44–48px. Reprioritise the
  7–10px rules used on mobile.
- `app/layout.tsx`/`globals.css`: verify safe-area insets under status bar and
  gesture nav on Android 15 edge-to-edge.
- Finish T42 leftovers relevant to Android: focus trap/restore in modals,
  Escape/back, image alt text.
- Quick check at 320px, 360px, 412px widths and 200% font zoom.

Done when: no clipped controls, no text below 12px in the main consumer flow,
modal focus is trapped and restored.

## Day 4 — Play compliance and listing (T55, T56)

- New `app/delete-account/page.tsx`: public web deletion instructions + link
  from privacy policy and in-app account sheet. Align with API behaviour; decide
  hard-delete vs documented soft-delete (`app/api/account/route.ts`).
- Privacy policy: add Android app section (data collected, Google sign-in,
  analytics consent, deletion URL, contact).
- Data Safety answers: account info (email, name, photo, user id), app
  activity/interactions, analytics; no ads, no advertising ID.
- Content rating: news/reference, no objectionable content.
- Play listing assets in `store/`: 512×512 icon, 1024×500 feature graphic,
  min 2 phone screenshots (Today, Saved/Share), short + full description.
- Update README/PRODUCT_NOTES with Android packaging notes; keep secrets out.

Done when: Play Console "App content" checklist has no unanswered items and
the deletion URL loads logged-out.

## Day 5 — Build, device tests and upload (T57, T58)

- Bubblewrap init + build AAB (target SDK per Play's current requirement),
  configure `assetlinks.json` with release fingerprint, host on
  `https://intelflow.in/.well-known/assetlinks.json` (content-type `application/json`).
- Run `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm audit --omit=dev`.
- Device test matrix: Android 10/13/15 (or emulators): install, edge-to-edge,
  Google sign-in, guest mode, save/sync, photo upload, share image, offline,
  back button, deep link to `/share/[id]`.
- Upload to Internal testing, then Closed testing. Do not promote to production
  yet unless push notifications are in.

Done when: internal testers install and complete the smoke checklist on the
build from Play.

## Open gates after this week

- Push notifications for the daily briefing (Web Push/FCM + VAPID, subscriptions
  in D1, Worker scheduled handler, deep links, Android 13 permission).
- Decide production promotion after closed-test feedback.
- Week 2+: T43 page split, T44 Pro surface, accessibility audit completion.

## Commands

```bash
npm ci
npm test
npm run lint
npx tsc --noEmit
npm audit --omit=dev
npm run build
npx wrangler deploy --config dist/server/wrangler.json   # only after tests pass
```

## Out of scope this week

- Native rewrite (React Native/Capacitor).
- Play Billing / paid Pro.
- Home-screen widget.
- Dated daily archive persistence.
