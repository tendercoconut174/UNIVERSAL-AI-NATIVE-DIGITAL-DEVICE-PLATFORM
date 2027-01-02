#!/usr/bin/env node
/**
 * Manual capstone assessment evaluation. With no provider env it runs
 * the fixed fixture submissions through the real deterministic gates,
 * reply validation and decision code against canned judge replies, and
 * says so. With TUTOR_API_KEY and TUTOR_MODEL set (TUTOR_API_BASE
 * optional, https only) it sends the same fixture submissions — ours,
 * containing no learner data — to the provider and checks the outcome
 * lands in each case's acceptable set. Results print locally and are
 * never published automatically; fixture results are not live results.
 *
 *   node scripts/capstone-eval.mjs            # fixtures, or provider if env is set
 *   EVAL_FIXTURES=1 node scripts/capstone-eval.mjs
 */
import { CAPSTONE_EVAL_CASES, EVAL_BRIEF, runCapstoneEval } from "../src/lib/capstone-eval.ts";
import {
  capstoneMessages, decideCapstone, deterministicChecks, mergeJudgements,
  parseCapstoneReply, validateRubricReply,
} from "../src/lib/capstone-assess.ts";

const key = process.env.TUTOR_API_KEY, model = process.env.TUTOR_MODEL;
const base = (process.env.TUTOR_API_BASE ?? "https://api.openai.com/v1").replace(/\/$/, "");
const live = key && model && base.startsWith("https://") && !process.env.EVAL_FIXTURES;

async function judge(submission, coverage, order) {
  const r = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model, temperature: 0, max_tokens: 1600,
      messages: capstoneMessages(EVAL_BRIEF, submission, order),
    }),
  });
  if (!r.ok) throw new Error(`provider ${r.status}`);
  const data = await r.json();
  return validateRubricReply(
    parseCapstoneReply(data.choices?.[0]?.message?.content ?? ""),
    EVAL_BRIEF, submission, coverage,
  );
}

let failed = 0;
if (!live) {
  console.log("Fixtures only (set TUTOR_API_KEY + TUTOR_MODEL for live). Canned judge replies; not live results.");
  for (const result of runCapstoneEval()) {
    console.log(`${result.ok ? "PASS" : "FAIL"} ${result.id} — outcome ${result.outcome}`
      + `${result.score === null ? "" : `, score ${Math.round(result.score * 100)}%`}, judges ${result.judges}`
      + `${result.failures.length ? ` — ${result.failures.join("; ")}` : ""}`);
    if (!result.ok) failed++;
  }
} else {
  console.log(`Live provider: ${model}. Fixture submissions only; no learner data.`);
  for (const c of CAPSTONE_EVAL_CASES) {
    const report = deterministicChecks(EVAL_BRIEF, c.submission);
    let outcome, score = null, judges = 0;
    if (!report.gatesPassed) {
      outcome = decideCapstone(EVAL_BRIEF, report, null).outcome;
    } else {
      let rubric = await judge(c.submission, report.coverage);
      judges = 1;
      if (!rubric) { outcome = "unassessed"; }
      else {
        let decision = decideCapstone(EVAL_BRIEF, report, rubric);
        if (decision.needsSecondJudge) {
          const second = await judge(c.submission, report.coverage,
            [...EVAL_BRIEF.criteria.map((x) => x.id)].reverse());
          if (second) {
            judges = 2;
            rubric = mergeJudgements(EVAL_BRIEF, rubric, second).merged;
            decision = decideCapstone(EVAL_BRIEF, report, rubric);
          } else if (decision.outcome === "pass") {
            decision = { ...decision, outcome: "revise" };
          }
        }
        outcome = decision.outcome;
        score = rubric.score;
      }
    }
    const ok = c.expected.liveOutcomes.includes(outcome);
    console.log(`${ok ? "PASS" : "FAIL"} ${c.id} — outcome ${outcome}`
      + `${score === null ? "" : `, score ${Math.round(score * 100)}%`}, judges ${judges}`
      + ` (acceptable: ${c.expected.liveOutcomes.join("/")})`);
    if (!ok) failed++;
  }
}
console.log(failed ? `${failed} case(s) failed.` : "All cases passed.");
process.exit(failed ? 1 : 0);
