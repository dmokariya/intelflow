# Later

Items deliberately deferred or still partial, with the reason and the condition
for revisiting.

## Partial in this pass

- **T10 — regulator relevance.** Navigation links such as “Distributor Corner”
  are filtered and dates are fixed, but listing-page scraping can still include
  older or low-value items. A per-authority classifier or a signed official
  feed would be better than HTML scraping.
- **T12 — feed cleaning.** Entity decoding, relative URL resolution, http(s)
  validation and common “Read more” chrome are handled. Publisher-specific
  navigation blocks still need fixtures and per-source cleaning.
- **T22 — dependency audit.** Next and sharp are patched. `npm audit` still
  reports advisories through `vinext@0.0.50` (`image-size`, `satori`,
  `@vercel/og`). `npm audit fix --force` would install `vinext@1.4.8`, a breaking
  upgrade; do that in a dedicated branch with a build/test pass.
- **T33 — share metrics.** Hosted-link creation now emits a D1 `share_started`
  and `share_completed`, so the conversion metric includes it. Views are still
  deduped only per browser session and can be POSTed by a client; a signed
  one-time view token is the proper fix.
- **T42 — accessibility.** Escape closes StoryArc, PersonalDetails and
  InterestEditor; content images have alt text. Focus trapping/restoration and a
  full contrast/zoom audit are still needed.

## Deferred product decisions

- **T43 — split `app/page.tsx`.** It is a 1,931-line client component. Splitting
  it safely requires moving state, effects and the feed/Pro contracts into
  modules, with tests first. Doing that in the same pass as correctness fixes
  would make both harder to review.
- **T44 — decide the Pro/distributor surface.** It is hidden from navigation and
  has no evidence of use, payments or customers. Deleting or reviving it is a
  product decision, not a mechanical fix.

## Conditions to revisit

- Split the page after the feed, sharing and analytics contracts are stable and
  regression tests exist.
- Decide Pro after checking whether any distributor has actually used a hosted
  share link or the client-note workflow.
- Try the `vinext` major upgrade separately and keep the rollback path.
