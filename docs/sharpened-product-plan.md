# Sharpened IntelFlow plan — target 9/10 on every front

Direction (locked): **attribution-first, extractive, India-first daily briefing**
— "what changed today in India and the world, where it came from, and why you
should care." No AI-rewritten news, no invented analysis, no clickbait. Quality
and entertainment come from curation, variety, presentation and sourced
context — not from rewriting publishers.

This plan supersedes the timeline in `docs/android-launch-plan.md` (the TWA
packaging items T50–T58 still apply; production is gated on all six fronts
below scoring ≥ 9/10).

**Status 2026-12-24:** T60–T71 completed and evidenced in `DONE.md`; T43/T44
also completed. Remaining before Android packaging: T55 Play Data Safety form,
T72 recurring audit cadence, then T51/T56–T59 packaging, listing and push.

## The six fronts and what 9/10 means

| Front | 9/10 is true when (measured, not asserted) |
|---|---|
| **1. Editorial quality** | Top 10 has 0 chrome leaks, 0 routine filler (fund-holdings, APOD, press-release boilerplate), 0 stories older than 36h unless clearly a long-read; ≥ 70% of top 10 is India-relevant or globally material to Indians; ≥ 5 categories naturally present; ≤ 3 stories per source in top 20; excerpt ends on a sentence boundary for ≥ 90% of stories; clustering catches ≥ 60% of cross-publisher duplicates; 28+/30 sources live. |
| **2. Entertainment & reader fit** | Every reader mode (For You, Daily 7, Light & Trending, Surprise Me, and persona feeds) has a quality floor; Daily 7 = 5 essential + 1 good-to-know + 1 light; manual 10-story review scores ≥ 9/10 for "I'd read this" and "I'd share this"; onboarding persona → feed match ≥ 80% in manual check; share/save rate and Daily 7 completion tracked weekly. |
| **3. Trust & transparency** | Every card shows publisher, absolute time, source tier, "Publisher excerpt", report count only when clustered; sourced context labelled with its origin; no fabricated or model-written copy; source health public; consent-gated analytics; privacy/terms/disclosure/contact current and linked. |
| **4. App experience** | Body copy ≥ 12px, reading text ≥ 16px, targets ≥ 48dp; onboarding with live sample cards and persona pick; search + archive; source follow/mute; saved stories sync + offline; modal back handling; dark mode default/consistent; cold start on 4G < 2s cached; no hidden Pro surface. |
| **5. Android readiness** | Installable TWA with PNG/maskable icons, `assetlinks.json`, edge-to-edge safe areas, back button correct, share sheet works, push notifications for Daily 7, Play Data Safety/content rating/account deletion URL complete, internal + closed testing passed on Android 10/13/15. |
| **6. Reliability** | Feed cached p95 < 2.5s; 28+/30 sources live; explicit loading/live/error/empty states; `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm audit --omit=dev` green; daily snapshot job writes archival copy; no regressions in existing audit tests. |

**Rule:** a front scores 9 only when the audit script passes its checks **and** a
manual 10-story review agrees. Any front below 9 blocks Play production.

## Phase A — Editorial engine (Week 1, ~5 working days)

Goal: fix today's failures seen in the live feed (NASA APOD nav chrome,
BBC/UK/US skew, category-forced Zoella/Norwich/England-flu in top 10, HDFC
fund-holdings filler, mid-sentence excerpts, weak clustering).

1. **Audit harness first (T60).** New `scripts/feed-audit.mjs` that takes a live
   `/api/feed` snapshot or saved fixture and prints the rubric metrics:
   source concentration, India share, category mix, chrome-leak hits, stale
   count, filler hits, summary sentence-end ratio, cluster coverage, placeholder
   rate. Save snapshots under `tests/fixtures/feed/`. Add
   `tests/editorial-quality.test.mjs` asserting thresholds on the fixture.
2. **Source list rewrite (T61).** Keep 30–40 verified live feeds, India-first:
   - Keep: SEBI, RBI, PIB, PRS India, MeitY, TRAI, IRDAI/PFRDA (verify feed
     URLs), ET, Livemint, BusinessLine, The Hindu, HT, TOI, NDTV, Moneycontrol,
     Business Standard, Financial Express, Inc42/Entrackr (startup/tech),
     ISRO/ICMR/DST (science/health).
   - Reduce BBC from 8 feeds to 3–4 (India, World, Business, Technology); drop
     BBC Sport/Culture/Health UK-domestic feeds or make them explicit "Light"
     sources only.
   - Keep a small curated global set (BBC World/Business/Tech, Guardian World,
     Al Jazeera or similar verified feed, NASA but filtered).
   - Add culture/sport/entertainment sources that are India-relevant or clearly
     global (Cricbuzz/ESPNcricinfo, Film Companion/Scroll culture etc. — verify
     RSS before adding).
   - Every source must have a category, tier, maxItems and a defined role
     (essential / specialist / light). Record feed health check results.
3. **Per-source cleaning + summary quality (T62).** Add fixture-based cleaners
   for APOD/nav chrome, search/footer boilerplate, "Read more" fragments and
   routine filler patterns (monthly fund holdings, daily photo features,
   administrative circulars with no public impact). Excerpts cut at the last
   full sentence inside the 68-word budget, else the last clause; strip trailing
   fragments; never show raw feed chrome. Handle missing description with a
   neutral "Read the original report" card and a lower score.
4. **Ranking v2 (T63).** Replace the fixed-category opening loop in
   `balanceTopStories` with threshold-based balancing:
   - hard floors: no chrome/filler, freshness ≤ 36h, source cap 3 (top 20) / 4 (rest);
   - relevance score = India relevance + reader interest match + source tier +
     freshness + public-impact keywords + coverage bonus − promotional/routine penalty;
   - category reserve only when the candidate clears a minimum score; fill the
     rest by rank;
   - demote US-domestic stories unless they affect India (Fed, tariffs, big tech).
5. **Clustering v2 (T64).** Improve `isNearDuplicate` with normalized entities,
   numbers and key nouns, a 24–48h window, and title + excerpt overlap; keep
   the best-scoring item as primary, list reports from other publishers, and
   only show "N reports" when ≥ 2 distinct reports truly belong together.
6. **Daily snapshot persistence (T67a).** Worker cron/scheduled handler at
   ~06:00 IST writes the day's feed to D1/KV (`daily_briefings`), and
   `/daily/[date]` serves real archives; old dates 404 only when truly absent.

**Gate A:** audit script shows all editorial thresholds green on two
consecutive days; manual 10-story review ≥ 9/10 on relevance and excerpt
readability.

## Phase B — Entertainment and unique value (Week 1–2, overlaps Phase A)

Goal: make the briefing enjoyable for any reader without inventing anything.

1. **Reader modes with guaranteed floors (T65).**
   - **For You** — persona + learned interests.
   - **Daily 7** — exactly 5 essential + 1 "good to know" + 1 light (sport,
     culture, science, feel-good) with sources named; completion state exists.
   - **Light & Trending** — entertainment/culture/sport/lifestyle only, with the
     same cleanliness rules; no serious-story dilution.
   - **Surprise Me** — diversity-weighted (one per category, unseen stories).
   - **Personas at onboarding** — Markets & Money, Policy & World, Tech &
     Science, Culture & Sport, Just Headlines. Each persona has a curated
     weight set and at least one source per category.
2. **Onboarding with live sample cards + persona pick (T69).** Replace abstract
   chips-only onboarding: pick persona → show 3 real live stories from that
   persona → confirm/edit topics. Skip stays.
3. **Sourced context, not invented analysis (T66).**
   - "Key fact" block: a verbatim sentence or number pulled from the trusted
     publisher article context endpoint, labelled "From the article" with link;
     if unavailable, omit — never substitute a guess.
   - "What happened" thread: for clustered stories, list the publisher
     headlines verbatim with links (already partially exists in `related`).
   - Absolute published time everywhere (already stored); relative age as
     secondary.
   - Optional later: "Numbers today" strip (Nifty/Sensex, rupee, gold, Brent)
     from official/public data with timestamps — only if sourced reliably.
4. **Share cards + one-tap actions.** Keep personal share image; add "Open
   publisher", "Save", "Share link" in the card footer; verify Android share
   sheet receives the image. Add one "Today's quote" or "Story of the day"
   card only when a clear, sourced candidate exists; otherwise skip.
5. **Search + archive (T67).** `/search` over today + archived D1/KV snapshots
   (title, source, tags, date), `/daily` index of real archived briefings;
   source follow/mute screen (T69b) using existing `FeedPreferences`.

**Gate B:** all modes pass manual quality review; persona onboarding lands
≥ 80% relevant stories; Daily 7 completion and share rate tracked with events.

## Phase C — App experience to 9/10 (Week 2)

1. **Remove hidden Pro surface (T68, closes T44)** and split/lazy-load
   `app/page.tsx` (T43) enough to keep the consumer bundle lean; keep tests
   green. Do the split before adding new consumer features to avoid conflicts.
2. **Mobile UX pass (T70):** typography ≥ 12px labels / ≥ 16px reading text,
   48dp targets, edge-to-edge `viewportFit: "cover"` and safe areas, focus
   trap/restore, reduced motion, contrast check; verify at 320/360/412px and
   200% zoom.
3. **Offline + last briefing (T71):** service worker caches shell and last
   `/api/feed`; offline banner "Showing last saved briefing from HH:MM";
   network-only for auth/saves/shares/account.
4. **Back navigation (T53):** hardware/gesture back closes StoryArc, personal
   details, interest editor and quick drawer via history state.
5. **Performance:** server-cache feed as now; add `Cache-Control`/etag for
   static assets, preload shell, measure cold start on throttled 4G; target
   < 2s to readable feed.

**Gate C:** UX checklist green on real Android hardware; bundle/perf targets met.

## Phase D — Android 9/10 + launch (Week 3)

Carry out T50–T58 from `docs/android-launch-plan.md`, with these changes:

- **Packaging:** manifest `id`/`scope`, PNG + maskable icons, splash,
  `assetlinks.json`, Bubblewrap AAB, target SDK per Play's current rule, Play
  App Signing.
- **Compliance:** public `/delete-account` page, privacy Android section, Data
  Safety (account info, app interactions, analytics; no ads/AD_ID), content
  rating, listing assets (512 icon, 1024×500 feature graphic, ≥ 2 screenshots
  from the sharpened feed — not a generic page).
- **Push notifications (T59):** Web Push/FCM + VAPID, D1 subscription table,
  Worker scheduled send at the user's chosen IST time, deep link to Daily 7;
  Android 13+ notification permission requested in context, not on first load.
- **Testing:** Android 10/13/15 matrix — install, edge-to-edge, guest mode,
  Google sign-in, save/sync, upload, share image, offline, back, `/share/[id]`
  deep link, push deep link.
- **Launch sequence:** internal testing → closed testing (14-day clock if
  personal Play account; organization account avoids it) → production only
  after the full rubric is ≥ 9 on every front.

**Gate D:** Play Console checklist empty, smoke test passed on real devices,
rubric ≥ 9/10 on all six fronts, no open critical bugs.

## Phase E — Measure and keep at 9/10 (ongoing)

- Run `node scripts/feed-audit.mjs` weekly against the live feed; save the
  report to `docs/audits/feed-YYYY-MM-DD.md`.
- Weekly manual 10-story review (two personas) with a one-line verdict; log
  failures as new `TODO.md` items.
- Analytics to watch (existing `/api/events` + GA): mode usage, Daily 7
  completion, story opens per session, save rate, share rate, source opens,
  return next day; plus source-health status per feed.
- Go/no-go rule: any front < 9 blocks production or triggers a fix item.

## What the audit script must report (T60)

```text
sources live / total; contributing sources
stories total; top-10 and top-20 breakdown
India-relevant share of top 10 (keyword+source rule)
category mix of top 10
max stories from one source in top 20
chrome-leak hits (regex list incl. APOD, "Today's APOD", "Read more")
filler hits (fund holdings, daily photo, routine circulars)
stories older than 36h in top 20
summary sentence-boundary ratio
placeholder image count
publisher-only coverage count vs clustered
```

## Commands

```bash
npm ci
node scripts/feed-audit.mjs
npm test
npm run lint
npx tsc --noEmit
npm audit --omit=dev
npm run build
npx wrangler deploy --config dist/server/wrangler.json   # after tests pass
```

## Non-negotiables

- No AI-rewritten headlines, summaries or "why it matters".
- No fake stories, fake confidence, fake counts, fake dates or invented source
  names.
- Every added source is verified live and has a defined role and cap.
- Publisher excerpts stay verbatim and labelled; sourced context says where it
  came from.
- Entertainment = variety, relevance, clean presentation and shareable cards,
  never clickbait or outrage bait.
