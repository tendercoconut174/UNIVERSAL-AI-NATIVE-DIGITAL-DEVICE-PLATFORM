# Analytics and outcomes methodology (internal)

Status: internal draft. No public claims are made from this data yet.
When outcomes are published, they publish with this method, denominators
included.

## Consent basis

- Sign-up is optional; local-only learning is permanent and unmeasured.
- Learning analytics count **only** learners who switched analytics on
  (stored account consent and payload consent must both say yes).
  Switching off stops counting immediately; already-counted aggregates
  hold nothing that names a learner and cannot be un-counted.
- Under-18 accounts are excluded unless guardian analytics consent was
  recorded at sign-up, separately from guardian account consent.
- No name, email, address, free text, answer text or per-learner row is
  stored in analytics tables. Events name a lesson slug and a fixed
  bucket only; the server refuses anything else, whole-batch.
- Active learners are counted with a day-scoped HMAC of the account id;
  the hash rotates daily and cannot link days.
- No third-party trackers.

## What is counted

The browser aggregates its own evidence log into counted deltas
(deduplicated per browser; seed/reconstructed events excluded) and sends
counts, not events. Daily aggregate rows: day × kind × domain × slug ×
bucket.

- **Funnel**: lesson started / completed / mastered transitions.
  "Mastered" here means mean mark ≥ 0.85 over ≥2 kinds — an internal
  proxy, not a credential standard.
- **Items**: attempts by outcome and coarse ability band (low/mid/high
  from overall marks), first-try, hint use. Difficulty = share right
  with a Wilson 95% interval. Discrimination proxy = high-band share
  right minus low-band share right. This is not IRT and bands are
  contemporaneous, so treat it as a flag for review, not a verdict.
- **Misconceptions**: tag counts on wrong answers. Tag coverage is
  partial (~40% specific), so absence of a tag is not absence of the
  misconception.
- **Retention**: later mark-level attempts ≥1 day after the previous
  attempt on the same lesson+kind, by gap band (1–6d, 7–29d, 30–89d,
  90d+); success = outcome ≥ 0.5. Self-selected: learners who return
  differ from those who do not.
- **Placement**: probe attempts and share right. Placement is assumed
  knowledge, never mastery.
- **AI use**: feature × cache outcome (memory/redis/semantic/miss/off)
  for consented learners; cache hit rate is a cost proxy, not quality.

## Suppression and uncertainty

- Small-cell suppression: any cell with n < 10 is hidden, including in
  admin views. Suppressed is shown as "suppressed", never as 0.
- Every rate carries n; item difficulty carries a Wilson interval.
- Discrimination is shown only when both bands have n ≥ 10.

## Limitations (say these out loud)

- **Selection bias is structural.** Only account holders who opted in
  are measured; sign-up is optional by design. Numbers describe that
  group, never "learners" in general.
- Cross-device double counting is possible if the same account syncs
  from a browser that has not sent those deltas before.
- Ability bands, mastery proxy and retention success are heuristics
  with documented thresholds, not validated instruments.
- Item statistics confound lesson quality, item quality and who
  attempted; hardest ≠ worst.

## How much data before numbers mean anything

- Item difficulty: n ≥ 30 attempts for a rough read (interval ≈ ±18
  points), n ≥ 100 for ±10. Below that, suppression already hides most.
- Discrimination proxy: n ≥ 30 per band before acting on it.
- Retention by gap: n ≥ 50 per band; 90d+ needs a quarter of real use.
- Funnel rates: ≥ 100 started transitions per lesson.
- Any public outcome claim: pre-registered denominator, ≥ 100 learners
  in the cohort, methodology published alongside, limitations stated.

## Evaluation harness

`npm run eval` in `apps/web` runs fixed tutor/practice/goal cases
against property validators (grounding, whitelist actions, no answer
leakage, hint-first). Fixtures by default; live provider only when
`TUTOR_API_KEY` + `TUTOR_MODEL` are set. It checks guardrails, not
teaching quality. Results are local and never auto-published.
