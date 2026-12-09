# Archive

Superseded or retired items, plus the audit snapshot that created the current
TODO list.

## Audit snapshot — 2026-12-09

- Cloned `dmokariya/intelflow` (61 commits, latest `4476a7c`).
- Live checks: `/api/feed` 30/30 sources, 80 stories; `/api/regulators` 35
  updates with 5/5 health; homepage SSR contained only the loading shell;
  `/privacy` canonical pointed at `/`; `/daily/2020-01-01` returned 200;
  `npm test` 3/3 passed; lint 0 errors/18 warnings; `tsc` failed; audit found
  1 critical, 2 high and 1 moderate vulnerability.
- The full findings were delivered in chat and converted into `TODO.md`.
- Deployment finding: `git push` does not deploy. GitHub had no webhook,
  deployment, check-run, Pages or Actions record for this repo; the live site was
  still serving the 17 August 2026 build while `main` had the December commit
  `4476a7c`. This was fixed by a manual Wrangler deploy on 2026-12-09. See
  `DEPLOY.md`.
- This audit is the baseline; later changes should not reintroduce fabricated
  demo stories, false confidence labels or unvalidated share attribution.

## Retired items

_None yet._
