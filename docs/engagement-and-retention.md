# Engagement & retention playbook — learning from InShorts without clickbait

## What makes InShorts sticky (honest breakdown)

| InShorts mechanic | Why it works | IntelFlow equivalent (without violating trust rules) |
|---|---|---|
| 60-word summaries | Zero-friction scan; always “a complete thought” | We already cut publisher excerpts at the last full sentence inside 68 words; card shows reading time. Keep the 3-line clamp + Quick read expansion. |
| Swipeable card feed | One decision per screen; thumb-native | Quick read already swipes left/right between stories; add feed-level swipe later only if it doesn’t hurt scannability. |
| “Read more” inline expansion | Curiosity gap closed in-app | Quick read modal (excerpt + extracted article context + coverage). Add inline expansion on card if user taps excerpt. |
| Daily push digest | Habit anchor (morning/evening) | Notification preferences in Personalize already saved; connect Web Push/FCM (T59) with a 7am IST Daily 7 digest + quiet hours. |
| Visual, image-first cards | Fast bite, visual reward | Category accent art, full-bleed images, 80/20 share cards already done. |
| “Top stories” / short list | Clear finish line (“caught up”) | Headlines / Top 20 + Daily 7 completion state. |
| Shareable image cards | Social loop; identity | Share preview sheet + 4 themes + user name/role band. |
| Personalization channels | Feels “made for me” | Persona onboarding, topic weights, source follow/mute, More/Less reactions. |
| Fluidity/speed | Instant feel | Prefetched offline feed, skeletons, instant filters; avoid heavy iframes/videos. |
| Streaks / reminders | Light loss aversion, habit | **Opt-in** reading streak (implemented in Personalize stats, 3 unique stories = day counted; no guilt notifications by default). |

## What NOT to copy

- Sensational headlines, outrage loops, misleading thumbnails, clickbait YouTube embeds.
- Endless autoplay video / infinite scroll designed to trap; we keep Daily 7 and a “caught up” finish.
- AI-rewritten summaries that hide the source.
- Fake urgency, fake exclusivity, or dark patterns for streaks.

## What we already added (2026-12-30)

- Haptic-like micro-interactions: card lift, staggered entry, audio equalizer, live status dot, animated category art.
- Swipeable Quick read with `N / total` progress bar and swipe hints.
- Share card preview sheet with themes and download.
- Daily 7 progress + calm **reading streak** and **read today** counts in Daily 7 / Personalize.
- Listen read-aloud mini-player (device voice) for audio-like consumption without hosting cost.
- Grounded Ask IntelFlow for “I want to know more” moments without hallucination.
- Headlines / Top 20 digest for a finite, completable session.

## Status 2026-12-30 — all six roadmap items implemented

1. Push notifications scaffolded and ready (T59) — enable with VAPID secrets + migration 0003.
2. Bite mode swipe deck shipped (feed toolbar).
3. Inline Read more shipped.
4. Follow-topic pills shipped in Quick read.
5. Share loops shipped: Top 3 recap card, theme analytics, WhatsApp caption.
6. Lighter read card shipped on Headlines; Daily 7 light slot retained.

## Original roadmap (for reference)

1. **Push notifications (T59):** daily 7am IST Daily 7 digest, breaking/official regulator alerts, quiet hours; deep link into Daily 7; permission requested in context after first completed Daily 7.
2. **Feed swipe mode (optional):** toggle “Bite mode” that presents one story per screen, vertical swipe, 60-word excerpt, swipe up for next; keep Quick read available. Gate behind user setting, disabled by default.
3. **Inline excerpt expansion** on cards (“Read more” toggles full publisher excerpt / extracted context) — keeps users in feed.
4. **Story of the day / “One good thing”** sourced positive story (sports/culture/science) to balance hard news; label source, no AI.
5. **Follow entities** (companies/regulators/parties) from story tags; show “Following” chips; alert on matching stories. (True version of CuriousCats “Go deeper” without gesture surveillance.)
6. **Share loop enhancements:** WhatsApp-first caption templates, “share 3-story briefing card” weekly recap image, share reaction analytics (consent-gated).
7. **Retention analytics:** add events for daily-7 completion, streak start/extend, listen play/pause, ask answer, share preview theme; review weekly in admin dashboard (T72).
8. **Personalization profiles:** saved profiles like “Market hours”, “Evening world”, “Weekend culture” (exportable weights).

## Measurement (what to watch weekly)

- D1/7/30 return rate; stories read per session; Daily 7 completion rate; streak adoption.
- Ask usage & unmatched-rate; Listen start/completion; share preview → share conversion; saved stories.
- Source health and feed error rate; crash reports (see `docs/observability-and-crash-reporting.md`).
- Guardrail: engagement must not come from misleading headlines — review top shared stories for accuracy/complaints.

## Tone guardrail

We are the calm, attributed briefing — the dopamine should come from **finishing a short briefing, discovering a useful story, hearing it read, or sharing a beautiful card**, not from outrage or infinite scroll.
