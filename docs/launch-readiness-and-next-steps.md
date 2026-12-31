# Launch readiness, decisions and next steps

This is the running record of **why** IntelFlow is built the way it is and
**what is left** before public production. Keep it current when a decision or
Play status changes. Companion docs:

- `docs/play-store-submission.md` — Play listing/content checklist
- `docs/play-console-setup.md` — answers entered in Play Console and build status
- `docs/remote-config.md` — what can be changed without a new APK/Play release
- `TODO.md` / `DONE.md` / `LATER.md` / `ARCHIVE.md` — work tracking

## 1. Current state (2026-12-31)

| Area | State |
|---|---|
| Website | **Live** at `https://intelflow.in` (Worker version `091a6b29`; later web deploys override) |
| Android app | **TWA v1.1.0 (2)** built with Bubblewrap (`android/`), package `in.intelflow.app`, targetSdk 36, minSdk 24, ~1.2 MB |
| Internal testing | **v1.1.0 (2) — internal** available to internal testers |
| Closed testing (Alpha) | **v1.1.0 (2) — closed testing** submitted with the 12-change review batch on 2026-12-31; status **Changes in review** |
| Policy status | Old rejection for version code 1 remains listed (News & Magazines contact page); new submission is in review |
| Production | **Not open yet** — requires 12 testers × 14 days on a Personal developer account, or a verified Organization account (Swarnim Capital / D-U-N-S) |
| Asset links | Live and valid for upload key + Play app signing key (`/.well-known/assetlinks.json`) |
| Fonts / app feel | Bundled Inter + Newsreader; mobile type scale, light/dark system bars/splash |
| Contact us | Visible on mobile top bar, account menu, feed footer, Personalize; `/contact` clearly labelled with email + website |

## 2. Decisions and why

### TWA + Bubblewrap, not Capacitor or native rewrite
The web app is already a complete PWA (manifest, icons, service worker, offline
feed, Web Share, canvas share cards, SpeechSynthesis, Google sign-in via Chrome,
Web Push). A TWA renders in real Chrome, so all of that works with no native
code, adds ~1.2 MB and no advertising ID or location permissions. Web deploys
update the app instantly. Capacitor was only considered if publisher pages must
be embedded in a WebView or native Play Billing/FCM is needed — publisher pages
block iframes, so the app uses in-app Quick read/Ask/Listen and opens full
articles in Chrome Custom Tabs. Native rewrite not justified.

### Data safety answers
Collected only (never shared) for: Name, Email, User IDs, Photos (optional
profile photo), Approximate location (GA IP inference), Crash logs,
Diagnostics, App interactions, In-app search history, Device or other IDs.
All "users can choose" because guest mode works and analytics/crash reports/
notifications are opt-out. Payment info, purchase history, web browsing
history, emails, contacts, precise location, health, address, phone, calendar
audio were explicitly **not** collected. Ads: none; no advertising ID. Trader
status Yes (Swarnim Capital, legal name/address/email/phone shown on listing).
Delete data without deleting account: No.

### App feel without full redesign
The visual language was already strong; the "Chrome website" feel came from
tiny 8–11 px labels, hover lifts on touch, text selection/tap highlights,
scrollbars/overscroll/pull-to-refresh, overflowing Headlines actions, legacy
dark `/daily` and legal pages, and system-font inconsistency. Fixed with mobile
type scale (body 15 px, labels 11–13 px, 44 px targets), no-select chrome / no
scrollbars / `overscroll-behavior: none`, `100dvh`, bundled Inter + Newsreader,
app-themed legal/contact pages, and TWA manifest colours (#f4efe5 light /
#070d0d dark). Inherent TWA limits: one-time "Running in Chrome" notice and
Custom Tabs for external publisher links.

### News & Magazines rejection (version code 1)
Google rejected the first closed-testing/store-listing batch because the in-app
contact page was not easy to find (mobile topbar contact link was hidden) and the
website/homepage lacked a clear Contact us. Fixed in web (not just APK): `/contact`
renamed **Contact us** with highlighted `hello@swarnimcapital.com` +
`intelflow.in`; Contact us added to mobile topbar, account menu, feed footer and
Personalize legal card; legal pages restyled to the app shell. Store listing
contact details already had website + email; declaration contact URL already
`https://intelflow.in/contact`. Other policy points (fresh content, original
publishers, category/declaration) were already satisfied.

### Why email/website contact rather than phone
Google accepts an email address or a phone number related to the app/developer.
Email `hello@swarnimcapital.com` plus operator details (Swarnim Capital, address,
grievance officer) is sufficient; phone is optional and can now be added at any
time via remote config.

### Personal developer account vs Organization
The Play account is a **Personal** developer account. Since Aug 2023 personal
accounts must run closed testing with **12 real testers opted in for 14
continuous days** before applying for production access. Organization accounts
(D-U-N-S verified for Swarnim Capital) are exempt. Internal testing (up to 100
testers) has no such wait. Decision: keep internal/closed testing now; user to
decide between recruiting 10 more real testers (total 12) or switching to an
Organization account. Do not use bought/duplicate accounts.

### Remote config instead of rebuilding the app for content/ops changes
Because the app is a TWA, web content already updates without an APK. For
non-code operational changes (announcements, contact details, feature toggles),
a KV-backed remote config editable at `/admin` was added. See
`docs/remote-config.md`. Limits: package/permissions/manifest colours/splash/
icon and Play listing metadata still need a new AAB/Play release or Console
edit.

## 3. What needs to be done next

### Immediate (waiting on Google)
1. **Wait for review result** of the submitted 12 changes (typically up to 7
   days). Publishing overview currently: "Changes in review".
2. On approval: verify Closed testing Alpha shows `v1.1.0 (2) — closed testing`
   and is available to the `Family` email list (`dmokariya@gmail.com`,
   `mk.mokariya@gmail.com`) for India.
3. If rejected again, **appeal** referencing the earlier version-code-1
   rejection and attach screenshots of `/contact` (Contact us + email) and the
   in-app mobile topbar Contact us link. Do not start unrelated changes first.

### Production gate (owner)
4. Reach **12 testers opted in for 14 continuous days** on closed testing, or
   switch to a verified **Organization account** for Swarnim Capital (D-U-N-S).
   Current testers: 2 → 10 more needed for personal-account route.
5. Apply for production access in Play Console after the criteria are met.
6. Production rollout: 20% → 100%; watch pre-launch report and Android vitals.

### Optional quality items
7. Refresh Play phone screenshots to the v1.1.0 look (current screenshots are
   pre-font/theme polish; not blocking).
8. Test on Android 10 and 13 devices/emulators — only Android 16 (RMX3853)
   smoke-tested so far.
9. Re-verify offline label (`· offline copy`) with airplane mode after a fresh
   navigation; cached content itself works.
10. When testing on the phone with the local upload-key APK, uninstall
    `in.intelflow.app` before installing the Play-signed build (signature
    differs).

### Useful commands
```bash
npm run lint && npx tsc --noEmit && npm test
npm run play:check
npx wrangler deploy --config dist/server/wrangler.json   # web update (no APK)
npm run android:build                                    # new AAB only for shell/manifest changes
curl -s https://intelflow.in/api/app-config              # remote config
```

## 4. Things to keep in mind
- Never commit keystores, passwords, `.env*`, VAPID private keys or service
  account JSON. Keystore at `~/intelflow-release.keystore`; password at
  `~/.config/intelflow/keystore-password` (chmod 600).
- Data honesty rules in `AGENTS.md`: no invented news/summaries/dates/confidence;
  coverage = reports not publishers; analytics are identity proxies.
- Contact info in remote config updates `/contact` but **not** Play Console
  Store settings — update both when the email/website changes.
