# Google Play Store submission — IntelFlow (Android)

Status: **web/PWA ready and listing assets generated; Android AAB build, signing fingerprint, assetlinks and Play Console submission remain owner actions.** Run `npm run play:check` before every upload.

## 1. Product identity

| Field | Value |
|---|---|
| App name (Play, ≤30 chars) | `IntelFlow: Daily Briefing` |
| Package name | `in.intelflow.app` |
| Default language | English (India) `en-IN` |
| Category | News & Magazines |
| Price | Free (no in-app purchases in v1) |
| Website | https://intelflow.in |
| Privacy policy URL | https://intelflow.in/privacy |
| Terms of Service URL (App content) | https://intelflow.in/terms |
| Account deletion URL | https://intelflow.in/delete-account |
| Cookie & local storage notice | https://intelflow.in/cookies |
| News & summary disclosure | https://intelflow.in/disclosure |
| Support / grievance | https://intelflow.in/contact · hello@swarnimcapital.com |
| Legal docs effective date | 30 December 2026 |
| Content rating | News / reference, no objectionable content; complete IARC questionnaire |
| Ads | No ads, no advertising ID |
| Target audience | 13+ (not designed for children) |

### Store description drafts

**Short description (≤80):**
`India-first daily briefing: attributed news, Top 20, Quick read, Ask & Listen.`

**Full description:**
```
IntelFlow is a calmer, India-first daily briefing built on attribution.

Forty verified public sources — regulators like SEBI, RBI, PIB and TRAI, business press, world news, science, sport and culture — are cleaned, clustered and ranked into one briefing. Every card keeps the publisher, the time, the source tier and a link back to the original report.

WHAT YOU GET
• Today’s briefing — a clean feed with no invented summaries
• Headlines / Top 20 — what happened today, ranked by importance and coverage
• Quick read — publisher excerpt, extracted article context and clickable coverage from other publishers
• Ask IntelFlow — grounded answers quoted from the publisher excerpt or article text, with sources. If the answer is not in the source, it says so; no invented analysis
• Listen — read aloud headlines and excerpts with your device voice
• Daily 7, Light & Trending, Surprise Me and For You modes
• Save stories, search today and the archive, and follow or mute publishers
• Share cards — 1080×1350 images with your name in a faded identity band, plus four card themes
• Personalize — profile, appearance, card density, topic weights, sources, notification window
• Works offline — last successful briefing is cached

HONEST BY DESIGN
• No paid AI rewriting of news
• No fabricated stories, dates, confidence scores or source names
• Excerpts are labelled “Publisher excerpt”; extracted context says where it came from
• Publisher pages open directly on the publisher’s site (or in Chrome Custom Tabs on Android)

IntelFlow is a product of Swarnim Capital. Context, not advice.
```

## 2. Recommended Android shell: Trusted Web Activity

The web app is already a complete PWA (manifest, PNG/maskable icons, service worker, offline feed, history back handling, Web Share API, file upload, Google sign-in via Chrome, on-device TTS, in-app reader).

**Use a Trusted Web Activity (TWA) built with Bubblewrap.** It uses real Chrome, so Google sign-in, cookies, canvas share images, SpeechSynthesis and file pickers work without native rework.

- Publisher pages blocked from iframes are handled by the in-app Quick read / Ask / Listen experience; `Open original` opens Chrome Custom Tabs and Back returns to the app.
- Only switch to Capacitor if you later require the full publisher page inside a native WebView; that requires native Google Sign-In (Credential Manager) and adds Play-review and maintenance risk.

## 3. Build and signing steps

### 3.1 Deploy the web app first

```bash
npm ci
npm test
npm run lint
npx tsc --noEmit
npm run build
npx wrangler deploy --config dist/server/wrangler.json
```

Verify `https://intelflow.in`, `https://intelflow.in/site.webmanifest`,
`https://intelflow.in/sw.js`, `/delete-account` and `/privacy` are live before building the Android app.

### 3.2 Create a release keystore (never commit it)

```bash
keytool -genkeypair -v \
  -keystore ~/intelflow-release.keystore \
  -alias intelflow -keyalg RSA -keysize 2048 -validity 10000
```

Store the keystore and passwords offline / in a password manager. `.gitignore` excludes `*.keystore`, `*.jks`, `*.aab` and `*.apk`.

### 3.3 Install Android build dependencies

- JDK 17+ (`java -version`)
- Android SDK command-line tools + platform/build-tools matching Play’s current target API requirement (check Play Console at submission time)
- Bubblewrap CLI:

```bash
npm install -g @bubblewrap/cli
bubblewrap doctor
```

### 3.4 Initialize and build the TWA

```bash
bubblewrap init --manifest=https://intelflow.in/site.webmanifest
# package: in.intelflow.app · display: standalone · include Chrome Custom Tabs support
bubblewrap build
```

- Output: `android/app-release-bundle.aab` (upload AAB, not APK).
- Enroll in **Play App Signing** in Play Console; keep the upload key locally.
- When prompted, point Bubblewrap to `~/intelflow-release.keystore`.

### 3.5 Digital Asset Links (required before production)

After Play App Signing is set up, copy the **SHA-256 certificate fingerprint** from Play Console → Test and release → Setup → App integrity (add the upload-key fingerprint too if testing a locally built build):

```bash
node scripts/make-assetlinks.mjs in.intelflow.app "AA:BB:CC:..." "11:22:33:..."
# writes public/.well-known/assetlinks.json
npm run build && npx wrangler deploy --config dist/server/wrangler.json
curl -i https://intelflow.in/.well-known/assetlinks.json
```

The Worker serves it with `application/json`. Verification fails if the fingerprint or package name is wrong, or if the file is not live.

## 4. Play Console setup checklist

1. **Create app**: name, default language `en-IN`, app (not game), free, declare no ads, category News & Magazines.
2. **App content**:
   - Privacy policy URL: `https://intelflow.in/privacy`
   - Terms of Service URL: `https://intelflow.in/terms`
   - Data deletion URL: `https://intelflow.in/delete-account` (in-app path: Personal details → Delete account)
   - Cookie/local storage notice: `https://intelflow.in/cookies` (linked from in-app Personalize → Legal & privacy)
   - Editorial disclosure: `https://intelflow.in/disclosure` · support/grievance: `https://intelflow.in/contact`
   - Ads: **No ads**
   - Content rating: complete IARC; News/Reference, no user-to-user content or objectionable material
   - Target audience: 13+; not designed for children
   - Government / financial features: no government affiliation; not a financial service requiring licensing; content is news/context, not advice
   - News app declaration: attribution-first aggregator; ownership disclosed (Swarnim Capital); contact published
   - App access: **Guest mode available** — reviewers can use all free features without signing in; Google sign-in is optional for sync/delete
3. **Data safety** (review current Play wording before submitting):
   - **Collected**:
     - Personal info: name, email address, user IDs (if Google sign-in) — account management / personalization
     - Photos: optional profile photo uploaded for share cards
     - App activity: story views, saves, shares, searches/modes — analytics and personalization (only after analytics consent)
     - Device or other IDs: random anonymous ID and Google Analytics client ID when analytics is allowed
     - Approximate location: inferred by Google Analytics from IP when analytics is allowed (declare as optional analytics collection)
     - Push subscription data (endpoint and encryption keys), timezone offset, daily briefing time and quiet-hours preferences — only if the user enables device notifications; used solely to deliver Daily 7 notifications and deleted when disabled.
     - App info and performance: **Crash logs and diagnostics** — error message, stack trace, page path (no query strings), release, platform, app/browser version, anonymous/session IDs. On by default with opt-out in Personalize → “Anonymous crash reports”; retained up to 90 days. See `docs/observability-and-crash-reporting.md`.
   - **Not collected**: precise location, financial info, health/fitness, messages, contacts, calendar, browsing history of other apps
   - **Security**: data encrypted in transit (HTTPS/TLS); users can request deletion in-app and at `/delete-account`; crash reports never include query strings, cookies, story text or emails (emails in error text are redacted)
   - **No ads / no advertising ID**; no sale of personal data
   - Google Analytics 4 / Tag Manager act as service providers; scripts load only after the user taps “Allow analytics”
4. **Store listing and developer page assets** (already in `store/`):
   - App icon 512×512: `store/images/icon-512.png`
   - Feature graphic 1024×500: `store/images/feature-graphic.png`
   - Developer page icon 512×512 (opaque 24-bit RGB PNG): `store/images/developer-icon-512.png`
   - Developer page header 4096×2304 (opaque JPEG): `store/images/developer-header-4096x2304.jpg`
   - Developer page promotional text (≤140 chars, 133 used): `Attributed, India-first daily briefings from 40 public sources. Top 20, Quick read, Ask, Listen and share cards. Context, not advice.`
   - Phone screenshots (1082×2402): `store/screenshots/01-feed.png` … `06-feed-dark.png`
   - Marketing/device-frame graphics (1080×1920): `store/promo/01-briefing.png` … `06-dark.png`
   - Short + full description from section 1; contact email and website
   - Regenerate the developer page images with `node scripts/make-developer-page-assets.mjs`; `npm run play:check` validates exact dimensions, opacity and size limits.
5. **Release tracks**:
   - Upload AAB to **Internal testing** first; install via Play internal link on Android 10/13/15 (or emulators).
   - Smoke test: guest feed, Headlines, Quick read/Ask/Listen, Share preview, Save/Library search, Personalize weights/theme/density, Google sign-in, photo upload, account deletion, offline last briefing, external publisher link → Custom Tab → back.
   - **Closed testing**: personal Play accounts need 12 testers for 14 continuous days before production; an organization account (Swarnim Capital, D-U-N-S verified) avoids that rule.
   - Promote to **Production**; roll out 20% → 100%; watch pre-launch report and Android vitals.
6. **Post-install checks**:
   - `/.well-known/assetlinks.json` passes Play/Chrome verification (no browser address bar in TWA)
   - Deep links to `https://intelflow.in/share/...` and `/daily` open correctly
   - Back gesture closes modals and returns from reader handoff
   - Safe areas on gesture nav/cutouts, dark/light theme, offline state, share image saved to gallery

## 5. Push notifications setup (T59 — code shipped, requires owner secrets)

1. Apply migrations: `npx wrangler d1 migrations apply intelflow-shares --remote`
2. Generate VAPID keys: `node scripts/generate-vapid-keys.mjs` (do not commit the private key).
3. Store secrets:
   ```bash
   npx wrangler secret put VAPID_SERVER_PUBLIC_KEY
   npx wrangler secret put VAPID_SERVER_PRIVATE_KEY
   npx wrangler secret put VAPID_SUBJECT   # mailto:hello@swarnimcapital.com
   ```
4. Deploy (`npm run build && npx wrangler deploy --config dist/server/wrangler.json`). The Worker now exports a `scheduled` handler with cron `*/15 * * * *` (see `vite.config.ts`); verify the generated `dist/server/wrangler.json` contains the trigger.
5. On a phone/Chrome: Personalize → Device notifications → Enable; allow permission; confirm `/api/notifications/config` shows `configured: true` and the row appears in D1 `push_subscriptions`.
6. At the chosen local `Daily briefing time` (default 07:30), the cron sends the top 3 headlines; plays inside Chrome/TWA. Test by temporarily setting `dailyTime` to the next 15-minute window.
7. Android TWA uses the same Web Push via Chrome — no FCM project required. If moving to Capacitor later, add native FCM and keep this as fallback.

## 6. Deferred for a later update

- Optional grounded AI agent (requires claim-level citations, AI label, rate limits and paid budget).
- Play Billing / supporter plan (see `docs/monetization-plan.md`).
- Play Billing / supporter plan (no paid features in v1).
- Weekly feed rubric review (T72) after production launch.

## 6. Known Play policy guardrails

- Keep “Context, not advice”; do not present investment recommendations.
- Keep publisher excerpts short, attributed and linked; do not republish full articles or strip attribution.
- Do not add ads or financial affiliate links without revisiting Data Safety and content claims.
- Never commit keystores, Play service-account JSON, Cloudflare tokens or the release signing password.
