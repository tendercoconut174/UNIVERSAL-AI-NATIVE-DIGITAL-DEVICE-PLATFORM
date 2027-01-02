# Mastery exams — validity note (internal)

No public claims rest on this document yet. It records what the exam is,
why its pass standard is what it is, and what must be calibrated before
any credential relies on it.

## Blueprint

One form per course, framework generic across domains (AI first in
practice; networking and Linux courses build forms the same way).

- Length: roughly one item per lesson, bounded 12–24, so small courses
  still sample broadly and large ones stay sittable in one sitting.
- Stratified by chapter: round-robin sampling represents every chapter
  before any chapter repeats. The finished form is interleaved — no two
  neighbours share a chapter while an alternative remains.
- Mixed kinds, interleaved not blocked: mostly authored MCQ (the bank
  whose length cue was removed and binary items converted), about a
  quarter calculation with a randomly chosen authored number set, and
  explain-in-your-own-words items scored against a keyword rubric derived
  from the lesson's authored key words.
- Randomised: lesson sampling, item choice, option order and calculation
  number set all vary by attempt seed. The same seed rebuilds the same
  form, which is what makes an interrupted sitting resumable.

## Conditions

No hints, no tutor, no feedback until submission — the separation from
practice is the point. Time is guidance (about two minutes an item),
never a cutoff; extra time is always fine. Keyboard and screen-reader
operable (native radios, labels, progress, question navigation).

Signed-out learners take the identical form as practice. A recorded
attempt — the credential track — requires an account, so the result
belongs to somebody; learning and practice never require one. A failed
recorded attempt may be retaken after 24 hours with a fresh form; a
passed recorded attempt stands for 30 days before a fresh recorded form.
Practice forms are never blocked.

## Pass standard

70% overall, and every chapter with at least two items at 50% or better.

- 70% is far above the ~33% a guesser scores on three-option items; the
  chance of guessing to 70% on a 20-item form is well under 1%.
- It is below the 85% "mastered" bar for lesson evidence, because one
  sitting should not demand what repeated practice demonstrates.
- The chapter floor stops strength in one chapter compensating for
  absence in another — a course pass should mean the whole course.
- Per-chapter subscores come with repair routes to the missed lessons.

These are documented defaults, not measured constants.

## What it proves, and what it does not

It shows unaided understanding of the sampled course material at sitting
time, more strongly than lesson evidence (no hints, unseen sampling), so
exam items weigh double in the learner model and feed consented
analytics item aggregates (`exam-` buckets) for calibration.

It does not prove identity and is not proctored: nothing stops a learner
consulting material or another person, and we say so on the exam page.
Answers exist in authored content, as all lesson material does. That is
proportionate for a free, self-paced institute at this stage; the
credential, when it comes, must rest on exams plus capstone proof of
work, and its wording must match this reality.

## Limitations

- Explain items are keyword-rubric scored: transparent and conservative,
  but they reward naming the key ideas, not depth, and can be gamed by
  keyword stuffing. They are a minority of each form for this reason.
- Item difficulty and discrimination are unmeasured until analytics data
  accumulates (item n≥30 rough, n≥100 for ±10 points; see the analytics
  methodology). Forms may not yet be equal in difficulty.
- One sitting samples a course; it cannot cover every lesson.

## Calibration plan

1. Collect consented `exam-` item aggregates; review difficulty and
   discrimination per item, retire or repair items that misbehave.
2. Check form-to-form difficulty spread across seeds; adjust sampling
   weights if some chapters dominate failure.
3. Revisit 70%/50% against score distributions and later retention
   (do passers retain at 30/90 days?) before any credential decision.
4. Validate explain-rubric scores against capstone rubric outcomes in
   stage 2; consider model-judged scoring only with consent and audit.
