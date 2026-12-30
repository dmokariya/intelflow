# Observability, crash reporting & bug triage

One place to answer: **what broke, where, for whom, on which build — and what are we doing about it?**

## 1. Surfaces and what gets captured

| Surface | What is captured | Where it lands |
|---|---|---|
| Web app (browser) | Uncaught JS errors (`window.error`), unhandled promise rejections, React error boundary (`app/error.tsx`), root boundary (`app/global-error.tsx`), feed load failures | `POST /api/client-errors` → D1 `client_errors` + Cloudflare Worker logs |
| Web / TWA “Android” app | The Android TWA runs the same Chrome web app, so JS errors, feed failures and boundary errors use the same `platform: "android"` payload | D1 `client_errors` |
| Native Android (TWA/Capacitor) | Native crashes, ANRs, startup time, battery, jank, Play pre-launch report | Google Play Console → Android vitals + Pre-launch report |
| Worker / API | Unhandled Worker exceptions (`worker/index.ts` catch) + structured JSON `console.error` | D1 `client_errors` (`source: "worker"`) + Cloudflare Workers Logs |
| Feed & sources | Per-source health (`live`/`timeout`/`empty`/unavailable) in `/api/feed`; feed failures reported client-side (`source: "feed"`) | Feed response + D1 diagnostics |
| SEO / discoverability | Indexing, mobile usability, structured data | Google Search Console |
| User feedback | Contact form, replies to support email, Play reviews | `app/contact`, hello@swarnimcapital.com, Play Console |
| Product behaviour | `POST /api/events` allow-listed events (consent-gated) | D1 `user_events` (admin dashboard) |

No third-party crash SDK is bundled in v1 (keeps bundle small and privacy simple). If volume grows, Sentry/GlitchTip can be added behind an env DSN without changing the `reportClientError` call sites.

## 2. Client pipeline

- `lib/error-reporting.ts` — `reportClientError()` and `installGlobalErrorReporting()`.
  - Dedupes identical `source + message + route` per session (max 40 reports/session).
  - Redacts emails from messages; strips query strings; maps `/share/<id>` to `/share/[id]`.
  - Sends with `navigator.sendBeacon` (fallback `fetch(keepalive)`).
  - Respects the **Anonymous crash reports** toggle in Personalize (`localStorage` key `intelflow:crash-reports`, default on).
  - Payload fields: source, severity, message, stack, component stack (if any), route, release (`web-0.3.0`), platform (`web`/`android`), user agent, anonymous ID, session ID, small context object.
  - Never sends: query strings, cookies, story text, emails, tokens.
- `app/error-reporter.tsx` — mounted in `app/layout.tsx`; installs global listeners.
- `app/error.tsx` / `app/global-error.tsx` — report boundary errors then show retry UI.
- `app/page.tsx` feed catch — reports feed failures with `severity: "warning"` and `offline` context.
- `app/consumer-components.tsx` Personalize — crash-report opt-out toggle.

## 3. Server pipeline

- `POST /api/client-errors` (`app/api/client-errors/route.ts`):
  - Rate limit 30/min per IP; rejects bodies > 16 KB; validates source/severity allow-lists.
  - Computes a short fingerprint `sha256(source|message|route)` (first 8 bytes hex).
  - Attaches `user_id` only if signed in; stores anonymous/session IDs.
  - Returns `202` even if D1 ingest fails (logs a structured `client_error_ingest_failed` line instead of breaking the client).
- `worker/index.ts`: any unhandled Worker exception logs structured JSON and attempts a `client_errors` insert (`source: "worker"`, `severity: "fatal"`), then returns a safe 500.
- Cloudflare dashboard → Workers Logs / Observability should be checked for JSON lines with `"level":"error"`.

## 4. Data model

Migration `drizzle/0002_client_errors.sql`:

```sql
CREATE TABLE client_errors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT, anonymous_id TEXT, session_id TEXT,
  source TEXT NOT NULL,          -- web | web-boundary | global-boundary | feed | android | worker | api
  severity TEXT NOT NULL DEFAULT 'error', -- warning | error | fatal
  message TEXT NOT NULL, stack TEXT DEFAULT '', route TEXT DEFAULT '',
  release TEXT DEFAULT '', platform TEXT DEFAULT 'web', user_agent TEXT DEFAULT '',
  context TEXT DEFAULT '{}', fingerprint TEXT DEFAULT '', occurred_at INTEGER NOT NULL
);
```

**Apply migration before deploying the endpoint that writes it**:

```bash
npx wrangler d1 migrations apply intelflow-shares --remote
```

Retention: keep **90 days**. Run from time to time (or add to a scheduled task):

```sql
DELETE FROM client_errors WHERE occurred_at < (strftime('%s','now') - 90*86400) * 1000;
```

## 5. Triage workflow (weekly + on release)

### Dashboards / queries

Top new fingerprints (last 24h):

```sql
SELECT fingerprint, source, severity, COUNT(*) AS n, MIN(occurred_at) AS first_seen, MAX(occurred_at) AS last_seen, message, route, release
FROM client_errors
WHERE occurred_at > (strftime('%s','now') - 86400) * 1000
GROUP BY fingerprint
ORDER BY n DESC LIMIT 20;
```

Recent fatal/worker errors:

```sql
SELECT datetime(occurred_at/1000,'unixepoch') AS at, source, severity, message, route, release
FROM client_errors WHERE severity IN ('error','fatal')
ORDER BY occurred_at DESC LIMIT 30;
```

Error count by release / platform (regression check after deploy):

```sql
SELECT release, platform, source, COUNT(*) AS n FROM client_errors
WHERE occurred_at > (strftime('%s','now') - 7*86400) * 1000
GROUP BY release, platform, source ORDER BY n DESC;
```

### Process

1. **Triage daily after launch (first 2 weeks), then weekly:** check Play Console → Android vitals / Pre-launch report, D1 top fingerprints, Worker logs, support email/contact form, Play reviews.
2. **Classify:** `P0` crash/data loss/payment/login broken → fix now; `P1` broken core flow (feed empty, share fail, ask fail) → same-week fix; `P2` visual/copy → batch; `P3` idea/feature request → TODO.
3. **Record every real bug** in `TODO.md` (new `T##`) with fingerprint or Play issue ID; evidence goes in `DONE.md` after fix. Do not silently delete a failing report.
4. **Reproduce locally** with the reported route/context/UA; add a regression test (unit for pure logic, fixture test for feed/cleaners, smoke test for UI).
5. **Ship:** bump release string in `lib/error-reporting.ts`, run `tsc`, `lint`, `npm test`, `npm run play:check`, deploy with `npx wrangler deploy --config dist/server/wrangler.json` (or upload new Android build), then watch error fingerprints for the new release for 24h.
6. **Close the loop:** mark the report resolved in the triage sheet / TODO; if user-impacting, note it in release notes or reply to support.

### Play Console specifics

- **Android vitals**: crashes, ANRs, slow starts, excessive wakeups — review after each release; Play may surface “bad behaviour” warnings.
- **Pre-launch report**: run on every internal/closed release; it exercises the TWA on real devices and reports JS/HTML issues (in addition to our own reporter).
- **Play reviews & contact**: respond to crash reports in reviews; ask users to email `hello@swarnimcapital.com` for account/data issues.
- **App info & performance** in Data Safety: declare Crash logs + Diagnostics (collected, optional, app functionality/analytics, encrypted in transit, deletable via `/delete-account`).
- Gradle/Android native deobfuscation: if Capacitor is used later, upload the `mapping.txt` with each release; TWA has no native code of its own.

### Testing the pipeline

- In a browser console on the live/local app: `throw new Error("test crash")` (global listener) or trigger a rejected promise; check `POST /api/client-errors` returns 202 and a row appears in D1.
- Simulate a boundary: temporarily throw in a component in local dev; confirm `web-boundary` report and retry UI.
- Opt-out: turn off “Anonymous crash reports” in Personalize, trigger an error, confirm no request is sent.

## 6. Privacy & compliance

- Disclosed in `app/privacy/page.tsx` (“Diagnostics and crash reports”).
- Reporting is on by default, with an opt-out in Personalize; no analytics scripts load before consent, and crash payloads never include emails/query strings/cookies/story text.
- 90-day retention; deletion via account deletion clears user link and events (`user_id` set null; errors keyed only by anonymous/session after deletion — include `UPDATE client_errors SET user_id=NULL WHERE user_id=?` in the account deletion batch when ready).
- Update `docs/play-store-submission.md` Data Safety answers whenever new fields are added.

## 7. Owned runbook (for the laptop-can-close rule)

If something breaks while away:
1. Check `https://intelflow.in` and `GET /api/feed` status.
2. Query recent `client_errors` fingerprints (SQL above) or Worker logs.
3. Check Play Console → Android vitals → latest release.
4. If feed is down: check `sourceHealth` in `/api/feed`; disable a dead source in `app/api/feed/route.ts` and redeploy; the feed error state already tells readers the feed is unavailable.
5. If login/API broken: check `/api/auth/google`, D1 binding, `ADMIN_EMAILS`; roll back Worker via Cloudflare dashboard if needed.
6. Write the incident + fix as a TODO/DONE entry so the next session resumes from disk.
