# Deployment

Last verified: 2026-12-30 — deployed Worker version `5792f302-a226-4d83-b029-6f548491923b` (redesign + crash reporting + push trigger).

**GitHub push still does not deploy by itself.** The live site was rebuilt and
deployed manually with Wrangler after the token/account mismatch was fixed.

## Current path

- Target: Cloudflare Worker `intelflow`, custom domains `intelflow.in` and
  `www.intelflow.in`.
- Build: `vinext` (Next.js App Router on Vite) → `dist/`.
- Bindings: D1 `DB` (`intelflow-shares`) and KV `SHARE_IMAGES`.
- The Worker config is generated at build time as `dist/server/wrangler.json`.
- There is **no Git-based deploy hook** in the repository and none was visible on
  GitHub (no webhooks, deployments, check-runs, Pages, or Actions).
- `.openai/hosting.json` shows the project came from the OpenAI hosting
  template. Before 2026-12-09 the live site was still on the August build. It was then
  deployed manually with Wrangler. The legacy OpenAI hosting path is no longer
  used; replace it with a Wrangler login or a GitHub Actions deploy.

**Pushing to GitHub does not update intelflow.in.** `git push origin main`
updates the repository only. Before the 2026-12-09 manual deploy, live was still
serving the 17 August 2026 build while `main` already contained December commits.

## After the work is finished

```bash
npm ci
npm run typecheck
npm run lint
npm test

git add -A
git commit -m "Harden IntelFlow trust, data and deployment"
git push origin main
```

Then deploy using whichever path published the previous build:

```bash
npm run build
npx wrangler login
npx wrangler deploy --config dist/server/wrangler.json --dry-run --keep-vars
npx wrangler deploy --config dist/server/wrangler.json --keep-vars
```

`--keep-vars` preserves dashboard variables such as `ADMIN_EMAILS`. If the old
OpenAI hosting project is still the deployer, publish it there once; otherwise
use Wrangler or the GitHub Actions workflow described below. The OpenAI path is
being retired and is not required.

## Migrations

Deploys do not run D1 migrations. Apply the schema once to a fresh database, or
verify the existing tables:

```bash
npx wrangler d1 execute intelflow-shares --remote \
  --file drizzle/0000_busy_famine.sql
npx wrangler d1 execute intelflow-shares --remote --yes \
  --file drizzle/0001_consumer_accounts.sql

npx wrangler d1 execute intelflow-shares --remote \
  --command "select name from sqlite_master where type='table'"
```

The 0001 migration uses `IF NOT EXISTS`, so it is safe to re-run. The generated
`dist/server/wrangler.json` points at a `migrations/` directory that does not
exist; use `--file` as above or pass `--migrations-dir drizzle`.

Migrations 0002 and 0003 are applied on remote as of 2026-12-30:

```bash
npx wrangler d1 execute intelflow-shares --remote --yes --file drizzle/0002_client_errors.sql
npx wrangler d1 execute intelflow-shares --remote --yes --file drizzle/0003_push_subscriptions.sql
```

After deploying the worker with cron trigger `*/15 * * * *`, configure VAPID
secrets for push notifications (see `docs/play-store-submission.md` §5). Until
then `/api/notifications/config` reports `configured: false`.

## GitHub auto-deploy

`git push origin main` runs CI (`.github/workflows/ci.yml`) and, once the
Cloudflare repository secrets are configured, `Deploy web`
(`.github/workflows/deploy.yml`). The deploy workflow runs verification, applies
idempotent D1 migrations 0001–0003, builds and deploys with
`--keep-vars`. It needs GitHub Actions secrets:

- `CLOUDFLARE_ACCOUNT_ID` (set: `fdb76aeb7daf1acdf2f8dd1bec6f1bd0`)
- `CLOUDFLARE_API_TOKEN` — create a scoped Cloudflare API token with Workers
  Scripts edit, D1 edit, KV edit, Workers Routes edit and Account read; add it
  in GitHub repo Settings → Secrets and variables → Actions.

Until `CLOUDFLARE_API_TOKEN` exists, the deploy job skips with a warning after
passing CI. Do not commit tokens.

## Verify

```bash
curl -s https://intelflow.in/ | grep -o 'loading-hero'      # expect one hit
curl -s https://intelflow.in/ | grep -o '<h1>[^<]*'         # expect the briefing headline
curl -s https://intelflow.in/api/feed | head -c 200          # 200, fresh generatedAt
curl -sI https://intelflow.in/ | grep -i 'strict-transport'  # security headers
```

Compare the asset filenames with `dist/client/assets` to confirm the new build
is live.

## Risks

- Wrangler auth was expired on the audit machine. Run `wrangler login` or supply
  a scoped `CLOUDFLARE_API_TOKEN`; never commit it.
- The generated Worker config contains `vars: {}`. If `ADMIN_EMAILS` was set as a
  dashboard variable, a config deploy may remove it; re-check after deploy or set
  it in the deploy config.
- Hosted share links are not linked to a user row. Apply the D1 migration before
  deploying code that writes saves/events/interests.
- Roll back from Cloudflare → Workers & Pages → `intelflow` → Deployments, or
  `npx wrangler rollback --config dist/server/wrangler.json`.
- `npm run start`/`vinext start` is not used: it does not resolve
  `cloudflare:workers` outside the Cloudflare Vite plugin. Use `npm run dev` for
  local work; the production Worker is deployed, not run with `start`.
