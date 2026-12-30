# Video audit — 49s competitor screen recording (CuriousCats.ai / CuriousCats)

Source: `WhatsApp Video 2026-12-30 at 4.55.58 PM.mp4`
Format: 386×850 portrait, 49.3s, H.264/AAC (audio track is silent: peak 0).
Method: frames extracted every 0.75s (66 frames) and reviewed as contact sheets plus full-size key frames.

## Timeline

- **0:00–0:08 — Local news feed.** Persistent header "LIVE MONITORING OF THE INTERNET, FOR YOU" + headphone/audio icon. Section label `LOCAL NEWS · 11`. Card: large photo, source avatar/name and age (`26m ago`), headline, publisher-style snippet with `Read more`, reaction controls (thumbs up/down), `ASK`, bookmark, share. Sticky bottom: `LIVE` audio pill + `BRIEFINGS` toggle, `1/∞ PRO` badge, 5-tab nav (For You, Headlines, Search, Library, Personalize).
- **0:08–0:15 — Trending + local mix.** `TRENDING 15M AGO` block with startup/funding cards; political story card with Hindi thumbnail; same reaction/ASK/share controls; live audio chip persists.
- **0:15–0:22 — Ask The Cats bottom sheet.** Pro banner ("You can ask unlimited questions to CuriousCats"), story preview, five suggested questions, "Explain like I'm 5", `Your question about this report…` input.
- **0:22–0:30 — AI answer view.** Q/A layout ("Explain like I'm 5", "Asked by you"), multi-paragraph rewritten answer, citations/source cards ("Explore the CuriousCats deep dive", "Read original sources"), next-question input.
- **0:30–0:36 — What happened today / Top 20 teaser.** Topic stats with publisher source chips (Reuters, The Times of India, etc.), `TOP 20` carousel, `TRENDING 40M AGO`, video news cards, "Skip to: …" toast, persistent `N/∞ PRO`.
- **0:36–0:42 — Daily Top 20 / video digest.** "DINESH'S TOP 20" personalized heading, story cards with source tags/timestamps, large video/interview cards with play buttons.
- **0:42–0:44 — Library.** `YOUR LIBRARY`, search field "Search topics you follow…", mostly blank screen with loading dots; bottom nav still visible.
- **0:44–0:49 — Personalize my experience.** Pro row (`You are a pro user! Manage on Google Play`), Display & Feel (Sepia / Classic / Modern / Dynamic / Dark), AI Agents model picker (Curious Fast / Slow), Language, topic weighting ("HyperTune"), Sources for agents (News / Videos / X Posts), Topic Preferences cards (Global Citizen, Market Watcher, Startups, etc.), Locations + repeated country chips (India / Canada / US / UK) for each topic, `All Topics (50/92)`, Usage & Notifications (Breaking, Your Topics 8AM–11PM, Streak Reminders toggle).

## Strengths

- Deep personalization controls: topic weights, source toggles, notification windows, display themes, language.
- Contextual Q&A ("Ask") tied to the current story with suggested questions and reading-level options.
- Multiple formats: text cards, video news, live audio/radio, personalized daily Top 20 digest.
- Good engagement surface: reactions, ASK, bookmark, share, streaks, reminders; personalized section headings.
- Citation/source chips and "read original" links make the AI answer look accountable.
- Clear Pro upsell tied to Google Play.

## Audit issues

1. **Visual density and hierarchy** — cards carry tags, age, source, headline, long snippet, multiple action rows and floating chips. Tiny grey-on-black text (~8–10px) and low contrast hurt readability.
2. **Bottom-bar clutter** — live audio pill, briefings toggle, progress/PRO badge, skip toast, bottom nav and home indicator all compete with content; cards are partially obscured.
3. **AI trust risk** — "Explain like I'm 5", "5Ws", "Opposite side" rewrite the report without clear inline grounding; citations are detached from claims. High hallucination risk and conflicts with IntelFlow's attribution-first/no-invented-analysis rules. "Unlimited AI" Pro also has uncontrolled inference cost.
4. **Settings overload** — Pro billing, display, AI model, language, topics, sources, locations, notifications all on one long screen; HyperTune sliders and model choices are implementation details exposed to readers.
5. **State handling** — Library screen sits as blank/spinner with no skeleton, empty-state copy or retry; some cards show truncated titles/snippets and crowded overlay labels.
6. **Media weight** — autoplay-video style cards and heavy thumbnails are expensive on Indian mobile data/battery.
7. **Source/transparency gaps** — no source-health panel, no clarity on what is publisher text vs AI text, relative timestamps only.
8. **Platform risk** — monitoring X/Twitter posts requires paid API/compliance; video ingestion is bandwidth-heavy.

## How to use this in IntelFlow

### Adopt (high value, fits our rules)

| Idea | IntelFlow version |
|---|---|
| **Ask** on every story | **Ask IntelFlow — grounded/exractive first:** suggested questions generated from the story's publisher excerpt + `/api/article-context`, answers only from those sources with inline citations and an "Open original" link; if the source doesn't contain the answer, say so. No invented analysis. |
| **Listen / audio** | **Listen to Daily 7 / story**: device SpeechSynthesis reading headlines + verbatim publisher excerpts (labels "Read aloud by device"); persistent mini-player with queue, pause, next; works offline/PWA. |
| **Top 20 / What happened today** | **Headlines tab**: Daily 7 + Top 20 grouped by theme; category chips, cluster counts, save/share; reuse KV archive and `/daily`. |
| **Personalize screen** | Add **Personalize** tab/sheet: source follow/mute (already exists in Explore), **topic weight sliders** mapped to existing `feedPreferences.tags`, display density + theme (Paper/Midnight/Sepia/Classic), notification window/quiet hours (with T59 push), streak/reminders opt-in. |
| **Library search** | Move search into Library too, with saved-story filter chips and a proper skeleton/empty state. |
| **Share sheet preview** | Show a preview sheet with our four share-card themes before sharing/downloading; add share target row. We already have theme picker in profile — surface it in the share modal. |
| **Quick reactions** | Visible 👍/👎 on cards feeding `FeedPreferences` (currently hidden in `•••` menu), plus a visible `Ask`/`Quick read` action. |
| **Suggested searches** | Prompt chips on Explore ("What changed in GST this week?", "RBI circulars today") mapped to `/api/search`. |
| **Nav** | Consider 4–5 tabs: For You, Headlines, Explore/Search, Library, Personalize. Keep our clean bottom dock; no persistent PRO badge. |

### Adapt carefully

- **Country filters:** skip the per-topic India/Canada/US/UK matrix; keep India-first with an optional `India / Global / US` toggle for relevant topics.
- **Video/media cards:** only add if we have a legal, low-bandwidth source; no autoplay, no heavy video backgrounds.
- **Streaks/reminders:** opt-in only, no guilt mechanics.
- **Pro:** one simple supporter/pro plan, no model-selection settings, no "pro user" label confusion.

### Avoid

- AI-rewritten "explain like I'm 5" / "opposite side" answers without claim-level citations; violates IntelFlow's data-honesty rules and existing no-paid-AI tests.
- X/Twitter ingestion (API cost, ToS, verification).
- Neon tiny-text dark UI, stacked sticky bars, persistent PRO pill, settings walls.
- Unlimited AI with no rate limit/cost control.

## Prioritized roadmap for IntelFlow

1. **Now (1–2 days):** Listen/TTS on Daily 7 + Quick read mini-player; Library search/filter + skeleton; visible quick reactions + Ask action; Headlines tab (Daily 7 + Top 20); share preview sheet with theme picker; Personalize panel with topic weights and theme/density.
2. **Next (3–5 days):** Ask IntelFlow extractive Q&A with suggested questions + inline citations; Explore prompt chips; notification windows/quiet hours scaffold for T59.
3. **Later:** Optional grounded AI agent with strict citations + AI label + rate limits behind Pro; audio queue/playlists; video/source expansion only if rights and bandwidth allow.

## Cross-check with second audit (2026-12-30)

Agreements: chrome overload/bottom bars, tiny low-contrast text, AI hallucination risk, settings overload, stuck/empty Library state, heavy media, X/video sourcing risk, value of Ask, Top 20, Listen/audio, Hypertune weights and personalized digest.

Added by the second audit that we adopted into our plan: duplicate-story clustering failure inside the local carousel (a reminder to audit our own cluster output), unpredictable `X/∞ PRO` counter (we avoid metered badges entirely), >10s dwell-time “go deeper” entity pills (future idea, not built yet), inline multi-source expansion (we already show clickable coverage + Ask quotes), typo/loading polish (skeleton + empty states shipped), source-tier badges (we already show Official/source tier), tonal mismatch of playful branding vs serious news (we keep neutral “Ask IntelFlow”), matrixed country-topic routing (deliberately simplified to India-first/Global), exportable Hypertune profiles and cross-story StoryArc timeline as P2.

Disagreement: the second audit treats agentic “searching the web” steps as trust-building; we keep Ask extractive-only because generated answers still risk unsupported claims. We also cannot verify company/account-history claims from a silent screen recording and treat them as unverified.
