# Monetization timing & payment architecture

## Recommendation

**Launch free. Do not integrate paid plans or a payment gateway for v1.**

Reasons:
1. No audience/retention proof yet — free users are the top of funnel; paywalls now would cap growth before the habit exists.
2. Play policy and billing add real complexity: digital subscriptions inside Android must use **Google Play Billing**; web subscriptions use **Razorpay** (UPI/cards, India-first). Doing both at once doubles compliance/testing.
3. We need retention data (Daily 7 completion, streaks, repeat reads, shares) before deciding what is worth paying for.

## When to turn on paid

Ship payments only after a **demand gate**:
- 500+ weekly active readers or 1,000+ email/WhatsApp subscribers, AND
- 5–10 people have paid for a manual pilot (invoice/Razorpay payment link) or joined a paid waitlist with deposit, AND
- a clear paid feature list that does not weaken the free trust promise.

## Free vs paid proposal (for later)

**Free forever**
- Today’s briefing, Top 20, Daily 7, Quick read, Listen (device voice), Ask IntelFlow extractive Q&A, save up to 50 stories, archive search (last 7 days), share cards (4 themes), crash-safe offline last briefing.

**Supporter / Pro (₹79–₹99/month or ₹599–₹799/year on web; Play Billing on Android)**
- Unlimited archive search + full 60-day archive
- Unlimited saved stories + saved searches
- Custom topic weights export/import + more share-card themes/watermarks
- Email/WhatsApp morning digest + quiet-hours alerts
- Unlimited Ask IntelFlow history (extractive; no per-answer AI cost)
- Priority source requests and early features

**B2B / Professional (₹999–₹2,999/month per seat, invoiced/Razorpay)**
- Company/regulator watchlists + webhook/email alerts
- Team seats, PDF brief export, API access (metadata/links/excerpts only)
- Priority source monitoring; no financial advice/recommendations.

## Payment architecture (when approved)

- **Web:** Razorpay Checkout / Payment Links → webhook → D1 `subscriptions` table (`user_id`, `plan`, `status`, `provider`, `provider_subscription_id`, `current_period_end`, `created_at`, `cancelled_at`). Entitlement checked server-side in API routes; never trust the client.
- **Android:** Google Play Billing (via TWA Digital Goods API / Play Billing bridge or Capacitor plugin) → verify purchase token server-side with Google Play Developer API → same `subscriptions` table. Do not link to external web checkout for digital goods inside the Play app unless current Play policy/Reader program permits it.
- **Pricing test order:** ₹99/month + ₹599/year consumer; B2B ₹1,499/month pilot. Add GST/invoice details, refund/cancellation terms to `/terms` before selling.
- **No ads / no financial affiliate** in v1 (keeps trust and Data Safety simple).

## What to do now (zero-cost)

- Keep the free app; add a "Support / Pro waitlist" CTA in Personalize later (collects email interest).
- Track retention metrics already in `/api/events` + admin dashboard; add a weekly review (T72).
- Do not build payment code until the demand gate is met.
