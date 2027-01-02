# Capstone assessment — validity note (internal)

No public claims rest on this document yet. It records how automated
capstone assessment works, why its pass standard is what it is, what it
cannot prove, and what must be calibrated before any credential relies
on it. Companion to `docs/exam-validity.md`: exams show unaided
understanding in one sitting, capstones show proof of work over days,
and a credential must rest on both, worded to match this reality.

There are no human reviewers. That is the design constraint everything
below answers: a result is only as trustworthy as the checks around the
model judge, so the judge is the *last* step, the most bounded one, and
never the place where the decision is made.

## How an assessment runs

`POST /api/capstone/assess` (recorded only; drafting and
self-assessment never need it). In order:

1. **Brief resolved server-side.** The rubric always comes from the
   authored `CAPSTONE_BRIEFS`, never from the client — a
   learner-supplied rubric could be trivial. The link deliverable is
   not fetched (pasted work counts the same; fetching learner URLs
   would be an SSRF and privacy problem) and never reaches the judge.
2. **Account and consent.** A recorded result needs a signed-in
   account so it belongs to somebody; sign-up stays optional for
   learning. The declaration (own work, AI assistance declared) and
   explicit consent to send the submission to the assessment provider
   are required before anything is sent. For under-18 accounts the age
   band comes from the account, never the client, and a parent or
   guardian must additionally agree to the provider send
   (`guardianProviderConsent` in the request body) — the account's
   guardian consent covered the account and sync, not this new
   processing. Without it the answer is 403 and self-assessment is
   offered; nothing is sent or recorded.
3. **Deterministic checks first** (`src/lib/capstone-assess.ts`):
   required sections present and at the brief's length floors,
   quantitative sanity (a report with no numbers is flagged; briefs may
   require specific reported numbers in sane ranges), static code
   checks (shape only — **submission code is never executed on the
   server**, and every surface says so), assessable-length cap (work
   over 48,000 characters is sent back to trim rather than silently
   truncated), and anti-gaming heuristics: template/brief echo
   (exact 8-word-run overlap), repetition, keyword density,
   instruction-like text. Heuristics are labelled heuristics everywhere
   they surface: they prompt scrutiny, they prove nothing. A hard-gate
   failure (missing work, mostly-echoed work, oversized work) is a
   revise with the gaps named, at zero provider cost, and is **not**
   recorded as a fail.
4. **LLM rubric scoring second**, temperature 0, structured JSON only:
   one anchored level per criterion (not-yet / developing / proficient
   / exemplary), a verbatim evidence quote, and specific feedback. The
   judge sees the same level descriptors the learner read. The
   submission is delimited data with copies of the delimiters
   neutralised, and the judge is told to ignore instructions inside
   it. The reply is whitelist-validated before anything is believed:
   criterion ids must match the rubric exactly, levels are integers in
   range, feedback is plain and bounded, and the weighted score and
   the pass/revise decision are computed by our code — a total or
   verdict in the reply is ignored. Evidence quotes are verified
   against the submission text; an unverifiable quote, an
   instruction-like quote, or a claim with no corroborating terms caps
   that criterion at "developing", with the reason kept in the result.
   A malformed reply is retried once, then fails plainly with nothing
   recorded — never a guessed result.
5. **Borderline is revise, and is judged twice.** Any score within
   15 points of the pass mark, on either side, gets a second
   independent judgement with the criteria in reverse order, merged
   conservatively: the lower level stands per criterion, and
   disagreements are reported in the response. A close pass the second
   judge cannot confirm is not recorded as a pass. Outcomes are
   `pass`, `revise` (near the line, named gaps, resubmit) and
   `not-yet` (further away, same specific feedback). No outcome is a
   silent fail; every non-pass names what to strengthen.
6. **Offline / no provider:** self-assessment against the same
   anchored levels plus the deterministic checks, running locally
   (`selfAssess` in `src/lib/capstone-assess.ts`, and the UI's own
   form). It is a distinct kind, `recorded: false`, and its note says
   in words that it is not marked, not recorded and not a pass. With
   no provider configured the endpoint answers 501 and says the same.

## Pass standard

Score is `scoreFromCriteria` (levels earn 0 / 50 / 80 / 100% of a
criterion's weight) against the brief's pass mark, 65% for every
current brief. Passing additionally requires:

- every essential criterion (weight ≥ 25%) at "proficient" or better —
  a strong average cannot compensate for a missing core skill, the
  same principle as the exam chapter floor;
- no criterion at "not-yet";
- deterministic gates clear.

65% with level fractions means a pass is built on proficient work:
all-proficient scores 80%, and 65% is reachable only with most of the
rubric proficient and the rest at least developing — but the essential
gate then still revises work whose core criteria are merely
developing, whatever the average says. This is deliberately
conservative because there is no human reviewer to catch a generous
judge, and the cost of conservatism is a revise-and-resubmit with
specific feedback, not a failed learner. `result.passed` reflects the
full standard; `result.score` remains the plain weighted score, so
the portfolio, UI and engine agree on the number while the pass means
more than the number. These are documented defaults, not measured
constants.

## Cost, caching, privacy

- **Personal submissions are never cached** — not in the shared tutor
  cache, not anywhere. An identical resubmission is judged afresh;
  a test pins this. Cost is protected instead by the deterministic
  pre-gate (incomplete or echoed work never reaches the provider),
  size caps, temperature 0, bounded output, the second judge only near
  the line, and a tight rate limit (6 recorded assessments per hour
  per address; a capstone is days of work). The provider's own spend
  cap remains the hard ceiling.
- Submission text is never logged or stored by the assessment code.
  It is sent to the configured provider only after consent (plus
  guardian agreement for under-18s), and the result — levels,
  evidence quotes, feedback — returns to the learner's portfolio.
  What the provider retains is governed by the provider's terms, not
  by us; see readiness gaps.

## Validation evidence

- `tests/capstone-assess.test.ts` (16 tests): deterministic gates,
  whitelist JSON validation and evidence caps, injection handling
  (delimiters, instruction-like evidence, a fully fooled judge still
  cannot pass weak work), borderline/second-judge logic, consent and
  guardian gating with zero provider calls on refusal, malformed-reply
  retry, no-cache resubmission, rate limiting, adapter agreement with
  `capstone.ts` for every authored brief, and self-assessment never
  recording a pass.
- Eval fixtures (`src/lib/capstone-eval.ts`,
  `node scripts/capstone-eval.mjs`): fixed strong / weak / borderline
  / injection / template-echo submissions with expected outcomes,
  run through the real gates, validation and decision code against
  canned judge replies. Fixtures mode says so and is never presented
  as live results. With provider env set, the same fixture submissions
  (ours, no learner data) are judged live and outcomes checked
  against each case's acceptable set. **No live run has been made
  yet** — no provider credentials were available in the build
  environment — so live judge behaviour is currently unmeasured, and
  nothing here claims otherwise.
- Consistency checks in place: second judge with reversed criterion
  order near the line, conservative merge, disagreement reporting,
  evidence verification, and score/pass computed outside the model.
  What these cannot show is whether the judge's levels match a human
  expert's; there is no human gold standard to measure against, which
  is itself a limitation below.

## What it proves, and what it does not

It shows that a submission meeting the brief's structure was judged,
twice when near the line, to meet an anchored rubric with quoted
evidence, under a conservative pass standard. That is materially
stronger than self-assessment and weaker than expert human review.

It does not prove:

- **Identity or authorship.** Nothing stops a learner submitting
  another person's or an AI's work. AI assistance must be declared and
  declared help never counts against the learner, but undeclared
  passing-off is not reliably detectable by any check here, and we
  must not claim it is. The declaration plus "can explain every part"
  is an honesty norm, not a detection system.
- **That code runs.** Code checks are static. A program can look right
  and fail on the first real input; the judge reads it, it does not
  execute it. A sandboxed runner would strengthen this and is future
  work, with its own security review.
- **Freedom from external plagiarism.** Echo checks compare against
  the brief and template only. There is no external corpus check.
- **Judge calibration.** Level boundaries, verbosity and polish bias,
  English-first language bias, and domain coverage of the provider
  model are unmeasured until live fixture runs and assessed-work
  distributions exist. The prompt instructs length and keyword
  stuffing are not evidence; instruction is not measurement.
- **Appeal.** With no human reviewers there is no human appeal. The
  remedy is revise-and-resubmit and a fresh assessment, and learner
  facing copy must say that plainly rather than implying review.

## Calibration plan

1. Run the eval harness live against the production provider/model
   before recorded assessment is switched on; add adversarial fixtures
   (polished-but-empty, keyword-stuffed, paraphrased template,
   non-native-English strong work) as they are imagined or observed.
2. Track, from consented aggregates only (no submission text):
   outcome distribution per brief, second-judge disagreement rate,
   evidence-cap rate, revise-then-pass rate. A brief where everyone
   passes first time, or nobody does, is miscalibrated or misjudged.
3. Revisit 65% and the essential gate against those distributions and
   against exam results for the same learners (capstone pass with
   exam failure, or the reverse, is a signal worth investigating)
   before any credential decision.
4. Grow the fixture set from real borderline patterns (synthetic
   reconstructions, never learner text) so regressions in prompt,
   model or validation are caught by `npm run eval`-style checks
   before learners meet them.

## Adapter and integration notes

The engine works against a minimal structural interface
(`AssessBrief` / `AssessSubmission` in `src/lib/capstone-assess.ts`);
`toAssessBrief` in `src/server/capstone-assess-core.ts` maps the
authored `CapstoneBrief` onto it: deliverables become sections (link
excluded), rubric criteria carry descriptor plus level anchors,
weight ≥ 25% means essential, task and exemplar text become the echo
source, `passMark` carries over. The endpoint contract is
`POST /api/capstone/assess { submission, guardianProviderConsent? }`
→ `{ result, assessment }`, errors as `{ error, problems?,
assessment? }` with 401 signed out, 403 guardian agreement missing,
404 unknown brief, 422 deterministic gates, 429 rate limited, 501 no
provider, 502 judge failure. The UI sends `guardianProviderConsent`
for under-18 accounts from its guardian-agreement control; the server
re-checks against the account age band regardless.

## Credential readiness gaps

- Provider terms: retention, training use and sub-processors for
  submission text (including minors' work) must be checked against
  the actual configured provider before recorded assessment is
  switched on for real learners.
- Live eval run against the production model (above) has not happened.
- Result integrity: the result returns to the client and joins the
  synced portfolio. Before a credential relies on it, recorded
  results need server-side persistence bound to the account, so a
  client cannot fabricate or alter a pass.
- Sandboxed code execution, external plagiarism checking and human
  appeal do not exist; credential wording must not imply they do.
