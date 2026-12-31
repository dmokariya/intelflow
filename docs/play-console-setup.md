# Play Console setup — answers entered on 2026-12-31

Durable record of what was filled in Play Console for IntelFlow, and what the
Android build (T51/T57/T58) must implement to stay consistent with it. If the
app changes, update this file, `docs/play-store-submission.md`, the privacy
page and the Data safety form together.

## Create app

| Field | Value |
|---|---|
| App name | `IntelFlow: Daily Briefing` |
| Package name | `in.intelflow.app` (must match Bubblewrap + assetlinks) |
| Default language | English (India) `en-IN` |
| App or game | App |
| Paid/free | Free (no in-app purchases in v1) |
| Account type assumption | Organization (Swarnim Capital, D-U-N-S) to avoid the personal-account 12-tester rule |

## App content

- Privacy policy: `https://intelflow.in/privacy`
- Terms of Service: `https://intelflow.in/terms`
- Account deletion URL: `https://intelflow.in/delete-account`
- Sign in details: guest mode available; Google sign-in optional; no reviewer credentials needed
- Ads: **No ads**, no advertising ID (`AD_ID` permission must not be present in the TWA manifest)
- Content rating: IARC, News & Magazines, no objectionable content
- Target audience: 13+, not for children
- Government apps: No
- Financial features: No (news/context, not advice)
- Health: No
- Trader status: **Yes** (Swarnim Capital; legal name/address/email/phone shown publicly on listing)
- Data deletion without deleting account: **No**

## Data safety (final answer set)

Collects data = Yes. Encrypted in transit = Yes. Account creation = **OAuth**
(Google). Delete account URL above. Delete data without account = **No**
(not the 90-day option — only crash logs expire in 90 days).

Collected only (never Shared), processed ephemerally = No, users can choose
(guest mode + analytics/crash/notification opt-outs):

| Data type | Purposes |
|---|---|
| Personal info / Name | App functionality, Account management, Personalization |
| Personal info / Email address | App functionality, Account management |
| Personal info / User IDs | App functionality, Account management, Analytics |
| Photos and videos / Photos | App functionality, Personalization |
| Location / Approximate location | Analytics |
| App info and performance / Crash logs | App functionality, Analytics |
| App info and performance / Diagnostics | App functionality, Analytics |
| App activity / App interactions | App functionality, Analytics, Personalization |
| App activity / In-app search history | Analytics, Personalization |
| Device or other IDs / Device or other IDs | App functionality, Analytics |

Explicitly **not** collected: payment info, purchase history, web browsing
history, emails/messages, contacts, precise location, health/fitness, address,
phone number, calendar, audio recordings, other app performance data.
Independent security review and UPI badges left blank. Outside-app accounts
left blank.

Completed import file: `~/Desktop/data_safety_export_completed.csv` (same
5-column schema as the Play export). Summary table:
`~/Desktop/data_safety_answers.csv`.

## Android build requirements to match the above

1. **Package id** `in.intelflow.app` in `bubblewrap init`/`twa-manifest.json`; no
   other package name, no extra permissions (notably no `AD_ID`).
2. **No ad SDKs, no advertising ID, no payments/Play Billing** in v1.
3. **Google sign-in via OAuth** — needs Chrome/Chrome Custom Tabs working in the
   TWA; guest mode must keep working cold.
4. **Assetlinks** after Play App Signing: copy SHA-256 → `node scripts/make-assetlinks.mjs in.intelflow.app "AA:..." "11:..."`, deploy, verify
   `https://intelflow.in/.well-known/assetlinks.json` (T51).
5. **Delete account** must work in-app (Personalize/Personal details → Delete
   account) and the public page must match behaviour. Fix stale "hidden Pro
   studio" sentence in `app/delete-account/page.tsx` line 24 before review.
6. **Opt-outs must work in the TWA**: analytics consent before GA/GTM loads,
   "Anonymous crash reports" toggle in Personalize, device-notification toggle
   removes the push subscription.
7. **Approximate location** comes only from GA IP inference; never request
   Android location permissions.
8. **Profile photo** is optional, user-chosen, resized locally; never request
   contacts/photos library permissions beyond the picker.
9. **Data deletion semantics** used in the form: deleting the account removes
   saves, blanks profile, unlinks events/crash reports, keeps deactivated
   Google ID; crash logs retained ≤ 90 days.
10. **Closed testing**: upload AAB to internal track first (T57 device matrix on
    Android 10/13/15), then closed testing 12 testers × 14 days unless
    organization account exemption applies; production after push (T59 secrets
    + migration 0003) is live.

## Android build status (2026-12-31)

- Toolchain: Homebrew `openjdk@17` (bubblewrap requires 17), `android-commandlinetools`
  with `platforms;android-36` + `build-tools;36.0.0`, `@bubblewrap/cli`.
  Bubblewrap config: `~/.bubblewrap/config.json` (jdkPath bundle, androidSdkPath).
- TWA project: `android/` (`twa-manifest.json`, package `in.intelflow.app`,
  targetSdk 36, minSdk 24, versionCode/Name 1, notifications delegation enabled,
  shortcuts Today + Daily 7). Build with `npm run android:build`.
- Keystore: `~/intelflow-release.keystore` (alias `intelflow`, PKCS12, RSA 2048,
  10000 days). Password in `~/.config/intelflow/keystore-password` (chmod 600).
  Local upload-key SHA-256: `F7:C9:0D:BC:07:56:31:B0:22:17:CB:86:E8:97:9D:3A:5B:36:C1:CF:69:90:F0:A2:82:03:A5:89:8D:80:C6:6A`.
- Outputs: `android/app-release-bundle.aab` and `android/app-release-signed.apk`,
  1.2 MB each. Permissions: only `POST_NOTIFICATIONS` plus the AndroidX internal
  `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`; no `AD_ID`, no location.
- Play App Signing is active. App-signing SHA-256 (from Protected with Play →
  App signing): `3E:86:46:98:8D:A7:B7:4B:D6:4B:41:A7:6C:59:7F:3D:7D:E5:E2:66:A4:52:EE:03:12:95:80:F4:D1:EB:A1:30`.
  Both fingerprints are in `public/.well-known/assetlinks.json` (package
  `in.intelflow.app`) and deployed; `https://intelflow.in/.well-known/assetlinks.json`
  returns 200 `application/json`. Stale `/delete-account` sentence also deployed.
- Closed testing Alpha track configured and submitted for review on 2026-12-31:
  release `v1.0.0 (1) — closed testing` (same AAB, versionCode 1), country India,
  email list `Family` (dmokariya@gmail.com, mk.mokariya@gmail.com). News &
  Magazines declaration completed: entity Swarnim, contact
  `https://intelflow.in/contact`, category Commercial/private, aggregator Yes,
  no credentials required. Store listing, App content and Data safety changes
  were submitted in the same review batch (14 changes).
- Personal developer account, so production access needs 12 testers opted in for
  14 continuous days — currently 2 in list. Opt-in link:
  `https://play.google.com/apps/testing/in.intelflow.app`.
- TWA v1.1.0 (2) built with light/dark chrome (`themeColor #f4efe5`,
  `themeColorDark #070d0d`, splash `#f4efe5`), bundled Inter + Newsreader
  fonts (`/fonts/*.woff2`, preloaded, SW v3 shell cache), app-feel/mobile type
  CSS layer. Published to Internal testing on 2026-12-31 (available to internal
  testers).
- Device smoke test (Android 16, RMX3853): pass for theme toggle, share card
  preview + Save PNG (1080×1350), photo picker, notifications permission + Web
  Push subscription, deep links, and cached feed in airplane mode. Remaining:
  Android 10/13 devices, 10 more testers for closed testing, then production.

## News & Magazines rejection fixes (2026-12-31)

Rejection: no easy-to-find in-app/website Contact page with developer email.
Play Console Store settings already had website `https://intelflow.in/` and
email `hello@swarnimcapital.com`; the declaration contact URL was already
`https://intelflow.in/contact`. App fixes deployed:

- `/contact` title/heading changed to **Contact us** with a highlighted card
  showing `hello@swarnimcapital.com` and `intelflow.in`.
- Mobile topbar now shows **Contact us** (was hidden on phones); account menu,
  feed footer and Personalize legal card also link "Contact us".
- Legal page footers renamed Contact → Contact us.
- Not yet resubmitted for review (owner wants to hold the release). When ready:
  Publishing overview → Send changes for review.
- 2026-12-31 prep before resubmission: discarded rejected closed-testing release
  v1.0.0 (1); created draft closed-testing release `v1.1.0 (2) — closed testing`
  using bundle 2 (1.1.0) with updated notes; short description changed to
  `India-first briefing: attributed news, headlines, Quick read, Ask & Listen.`
  to clear the "Top 20" store-performance keyword warning. Publishing overview
  showed 12 changes ready to submit. **Submitted for review on 2026-12-31**
  (Publishing overview: "Changes in review") — includes closed testing
  v1.1.0 (2), short description fix, store listing, App content, Data safety,
  trader status, category and the corrected News & Magazines declaration.
- Offline copy indicator already exists in `app/page.tsx` (`lastUpdated` appends
  "· offline copy" when `/api/feed` is served from the service-worker cache
  with `X-IntelFlow-Offline: 1`).

## Optional later data collection (safe to add, not yet implemented)

If implemented, declare/update privacy page and Data safety in the same change:
device context (platform, app version, device model, OS version, locale,
timezone), engagement depth (session length, dwell, scroll depth, read
completion, Ask/Listen usage counts, notification opens, streaks), feed quality
signals (impressions, CTR by rank/topic, negative feedback reasons), performance
timings, first-party campaign tags (UTM/referrer, no ad ID). Never collect
contacts, SMS, installed apps, precise location, clipboard, keystrokes, ad ID,
hardware IDs, health/financial, or message/story contents in events.
