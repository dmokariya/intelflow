# Remote updates: what changes without a new APK or store release

IntelFlow is published as a **Trusted Web Activity (TWA)**. The Android app is a
thin shell around the live web app at `https://intelflow.in`, so most changes
ship by deploying the Worker — no AAB rebuild, no Play review, no new version
code.

## Already live without an APK update

| Change | How it reaches the app |
|---|---|
| News stories / feed / briefings | Live `/api/feed`, KV daily snapshots |
| Copy, layout, CSS, JS, routes | Cloudflare Worker deploy; app and TWA load it on next open/resume |
| Fonts, icons, brand art | Web assets from `public/` |
| Contact page details | Now server-rendered from remote config (KV) — see below |
| Announcement banner | Remote config (KV) |
| Feature on/off switches | Remote config (KV) |
| Share-card themes / sizes | Web bundle |
| Analytics/crash consent UI | Web bundle |

## What still needs a new TWA build + Play release

Only things baked into the Android shell or Play metadata:

- package name, permissions, notification delegation, service-worker support
- TWA manifest colours / splash / launcher icon / shortcuts (`android/twa-manifest.json` + `android/app/build.gradle`)
- native status-bar/splash appearance, version code/name
- Play Console store listing text/graphics, Data safety, declarations, contact details
- anything that removes/renames app capabilities in `AndroidManifest.xml`

## Remote config (no build, no Play release)

Stored in KV key `app:config` (same `SHARE_IMAGES` namespace used for share images).
Read by the public app via `GET /api/app-config` and edited by an administrator.

### How to edit

1. Sign in to the app at `https://intelflow.in` with an email listed in the
   Worker `ADMIN_EMAILS` variable (same account that can open `/admin`).
2. Open `https://intelflow.in/admin` → **Remote config → Live app settings**.
3. Change fields and press **Save live config**.
4. Reopen or resume the app (Android TWA) or reload the browser tab. The client
   fetches config on mount and whenever the page becomes visible/focused.

KV is eventually consistent — allow up to ~60 seconds for edge caches to update.
Saving again with new values is the rollback path; defaults are in
`lib/app-config-shared.ts`.

### Fields

| Field | Effect |
|---|---|
| `announcement.enabled` / `text` / `label` / `href` | Banner shown under the top bar in the app. `href` may be `/path`, `https://…`, `mailto:` or `tel:` |
| `contact.email` | Email shown on `/contact` and `/delete-account`, and used by the contact form draft |
| `contact.phone` | Optional phone number shown on `/contact` |
| `contact.website` | Website link shown on `/contact` |
| `contact.responseTime` | Support response note shown on `/contact` |
| `features.ask` | Show/hide Ask IntelFlow actions |
| `features.listen` | Show/hide Listen actions, player and audio bar |
| `features.shareCards` | Show/hide Share image / Share Top 3 actions |
| `features.biteMode` | Show/hide Bite mode |
| `features.notifications` | Show/hide the Device notifications control in Personalize |

Contact changes update the live `/contact` page immediately and do **not**
change the Play Store listing contact fields — update those in Play Console
(Store settings → Store listing contact details) when the contact email/website
changes, because Google Play reviewers read them there too.

### Architecture

- `lib/app-config-shared.ts` — types, defaults, validation/normalisation (client-safe)
- `lib/app-config.ts` — KV read/write (server-only, `cloudflare:workers` env)
- `app/api/app-config/route.ts` — public, read-only GET, `Cache-Control: no-store`
- `app/api/admin/config/route.ts` — admin-only GET/PUT (`currentUser` + `isAdmin`)
- `app/page.tsx` — fetches config on mount + visibility/focus, caches in
  `localStorage["intelflow:remote-config"]` for offline, renders announcement,
  sets `data-flag-*` attributes on `.app-shell`
- `app/redesign.css` — hides switched-off UI via `[data-flag-*="off"]` selectors
- `app/contact/page.tsx` / `app/delete-account/page.tsx` — read config server-side
- `app/admin/page.tsx` — admin metrics + remote config editor

### CLI fallback (if `/admin` sign-in is unavailable)

```bash
# write a full JSON config (see DEFAULT_APP_CONFIG for shape)
npx wrangler kv key put --namespace-id e3e145603b2d4d5f8ed47468bb0573f2 \
  "app:config" '{"announcement":{"enabled":false,"text":"","label":"Read more","href":""},"contact":{"email":"hello@swarnimcapital.com","phone":"","website":"https://intelflow.in","responseTime":"We usually reply within 2 working days."},"features":{"ask":true,"listen":true,"shareCards":true,"biteMode":true,"notifications":true}}' --remote

# rollback to defaults
npx wrangler kv key delete --namespace-id e3e145603b2d4d5f8ed47468bb0573f2 "app:config" --remote
```

### Verification

```bash
curl -s https://intelflow.in/api/app-config
curl -s https://intelflow.in/contact | grep -o "Contact us\|hello@swarnimcapital.com"
curl -s -o /dev/null -w "%{http_code}\n" https://intelflow.in/api/admin/config   # 403 without admin session
```
