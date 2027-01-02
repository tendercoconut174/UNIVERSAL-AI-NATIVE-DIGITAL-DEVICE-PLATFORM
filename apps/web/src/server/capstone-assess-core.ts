import {
  briefById, makeResult, submissionProblems, LEVELS,
  type CapstoneBrief, type CapstoneResult, type CapstoneSubmission,
  type CriterionResult,
} from "../lib/capstone.ts";
import {
  capstoneMessages, decideCapstone, deterministicChecks, mergeJudgements,
  parseCapstoneReply, parseSubmission, validateRubricReply, CAPSTONE_LIMITS,
  type AssessBrief, type AssessSubmission, type CapstoneDecision,
  type DeterministicReport, type RubricScore,
} from "../lib/capstone-assess.ts";
import { isMinor, type AgeBand } from "../lib/account.ts";
import { RateLimiter, type TutorConfig } from "./tutor-core.ts";

/**
 * The server half of capstone assessment. The brief and rubric are
 * always resolved here from the authored CAPSTONE_BRIEFS — never taken
 * from the client, because a learner-supplied rubric could be trivial
 * and a recorded pass must mean the real brief was met. Deterministic
 * gates run first and can send work back with specific feedback at no
 * provider cost; only then, with consent, does the submission go to the
 * provider for rubric scoring. Borderline results are judged twice and
 * merged conservatively.
 *
 * Personal submissions are never cached — not in the shared tutor
 * cache, not anywhere — and submission text is never logged or stored
 * by this code. Cost is protected by the deterministic pre-gate, size
 * caps, a tight rate limit and temperature 0 instead. See
 * docs/capstone-assessment-validity.md.
 */

export { RateLimiter };

/** Judging wants steadiness above all: temperature 0, bounded output. */
export const CAPSTONE_SAMPLING = { temperature: 0, maxTokens: CAPSTONE_LIMITS.maxTokens } as const;

/**
 * Adapter: authored CapstoneBrief -> the engine's minimal interface.
 * Level descriptors ride into the criterion description so the judge
 * marks against the same anchors the learner read. Criteria weighted
 * 25% or more are essential: they must individually reach "proficient",
 * so a strong average cannot compensate for a missing core skill.
 * Task and exemplar text become the template-echo source. The link
 * deliverable is not fetched (pasted work counts the same, and fetching
 * learner URLs server-side would be an SSRF and privacy problem), so it
 * is excluded from the judged sections and the judge never sees it.
 */
export function toAssessBrief(brief: CapstoneBrief): AssessBrief {
  return {
    id: brief.id,
    title: brief.title,
    task: [...brief.task, "Constraints:", ...brief.constraints].join("\n"),
    sections: brief.deliverables
      .filter((d) => d.kind !== "link")
      .map((d) => ({
        id: d.id, title: d.title, prompt: d.prompt,
        kind: d.kind === "code" ? "code" as const : "text" as const,
        required: d.required,
        ...(d.minChars ? { minChars: d.minChars } : {}),
        ...(d.maxChars ? { maxChars: d.maxChars } : {}),
      })),
    criteria: brief.rubric.map((c) => ({
      id: c.id, title: c.title, weight: c.weight, essential: c.weight >= 25,
      description: `${c.descriptor} Developing: ${c.levels.developing} `
        + `Proficient: ${c.levels.proficient} Exemplary: ${c.levels.exemplary}`,
    })),
    templateText: [...brief.task, ...brief.exemplar],
    passMark: brief.passMark,
  };
}

export interface CapstoneAsk {
  submission?: unknown;
  /** Extra guardian agreement for under-18s, beyond the account consent. */
  guardianProviderConsent?: unknown;
}

export interface CapstoneAssessmentDetail {
  outcome: CapstoneDecision["outcome"];
  reasons: string[];
  nextSteps: string[];
  checks: DeterministicReport["checks"];
  flags: string[];
  /** How many independent judgements stand behind this result. */
  judges: number;
  disagreements: string[];
  /** Criteria whose claimed level was capped by evidence validation. */
  capped: { criterionId: string; reason: string }[];
}

export type CapstoneAssessResult =
  | { ok: true; result: CapstoneResult; assessment: CapstoneAssessmentDetail }
  | { ok: false; status: number; error: string; problems?: string[]; assessment?: CapstoneAssessmentDetail };

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

async function providerReply(
  config: TutorConfig, fetchFn: Fetch,
  messages: { role: string; content: string }[],
): Promise<string | null> {
  try {
    const response = await fetchFn(`${config.base}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${config.key}` },
      body: JSON.stringify({
        model: config.model, messages,
        max_tokens: CAPSTONE_SAMPLING.maxTokens, temperature: CAPSTONE_SAMPLING.temperature,
      }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
    const content = data.choices?.[0]?.message?.content;
    return typeof content === "string" && content.trim() ? content : null;
  } catch {
    // No submission text in logs, no provider detail to the browser.
    return null;
  }
}

/** One judgement: provider call, whitelist validation, one retry on a
 * malformed reply (a format slip should not cost the learner their
 * attempt; a second malformed reply is a plain failure, never a guess). */
async function judgeOnce(
  config: TutorConfig, fetchFn: Fetch, brief: AssessBrief,
  sub: AssessSubmission, coverage: Record<string, number>, order?: string[],
): Promise<RubricScore | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const messages = capstoneMessages(brief, sub, order);
    if (attempt === 1)
      messages.push({ role: "user", content: "Reply with the JSON object only, exactly in the schema given, every criterion id exactly once." });
    const reply = await providerReply(config, fetchFn, messages);
    if (!reply) return null;
    const score = validateRubricReply(parseCapstoneReply(reply), brief, sub, coverage);
    if (score) return score;
  }
  return null;
}

const detailOf = (
  decision: CapstoneDecision, report: DeterministicReport,
  judges: number, disagreements: string[], rubric: RubricScore | null,
): CapstoneAssessmentDetail => ({
  outcome: decision.outcome, reasons: decision.reasons, nextSteps: decision.nextSteps,
  checks: report.checks, flags: report.flags, judges, disagreements,
  capped: (rubric?.criteria ?? []).filter((c) => c.capped)
    .map((c) => ({ criterionId: c.id, reason: c.capped! })),
});

/**
 * One recorded assessment, end to end, provider fetch injected for
 * tests. Order of gates: brief exists -> signed in (recorded results
 * belong to somebody) -> declaration and consent, including guardian
 * agreement for under-18s -> deterministic gates -> rate limit ->
 * provider. Nothing is sent anywhere before consent, and a hard-gate
 * failure is a revise with named gaps, not a recorded fail.
 */
export async function assessCapstone(
  ask: CapstoneAsk,
  deps: {
    config: TutorConfig | null; limiter: RateLimiter; address: string;
    /** The signed-in learner's age band, from the account — never the client. */
    learner: { ageBand: AgeBand } | null;
    fetchFn?: Fetch; now?: number;
  },
): Promise<CapstoneAssessResult> {
  const raw = (ask.submission && typeof ask.submission === "object" ? ask.submission : {}) as Record<string, unknown>;
  const brief = typeof raw.briefId === "string" ? briefById(raw.briefId) : undefined;
  if (!brief) return { ok: false, status: 404, error: "That capstone brief does not exist." };
  if (raw.recorded !== true)
    return { ok: false, status: 400, error: "This endpoint records assessments. Drafting and self-assessment never need it." };
  if (!deps.learner)
    return { ok: false, status: 401, error: "A recorded capstone needs an account, so the result is yours to keep. Drafting and self-assessment never do." };
  if (!deps.config)
    return { ok: false, status: 501, error: "Recorded assessment is not switched on here. Self-assessment still works, and nothing has been recorded." };

  const fields = (raw.fields && typeof raw.fields === "object" && !Array.isArray(raw.fields)
    ? raw.fields : {}) as Record<string, string>;
  const declaration = (raw.declaration && typeof raw.declaration === "object"
    ? raw.declaration : {}) as CapstoneSubmission["declaration"];
  const problems = submissionProblems(brief, fields, declaration, { recorded: true, signedIn: true });
  if (problems.length)
    return { ok: false, status: 400, error: problems[0], problems };
  // Younger learners: the account's guardian consent covered the account
  // and sync, not sending this work to an assessment provider. That
  // needs its own agreement, every bit as explicit as the learner's.
  if (isMinor(deps.learner.ageBand) && ask.guardianProviderConsent !== true)
    return {
      ok: false, status: 403,
      error: "For a learner under 18, a parent or guardian must also agree to the submission being sent for assessment. Self-assessment works without it, and nothing has been sent or recorded.",
    };

  const assessBrief = toAssessBrief(brief);
  const sub = parseSubmission(
    { sections: assessBrief.sections.map((s) => ({ id: s.id, text: fields[s.id] ?? "" })) },
    assessBrief,
  );
  if (!sub) return { ok: false, status: 400, error: "That submission is too large to assess. Trim it to the parts that matter." };

  const report = deterministicChecks(assessBrief, sub);
  if (!report.gatesPassed) {
    const decision = decideCapstone(assessBrief, report, null);
    return {
      ok: false, status: 422,
      error: "Not assessed yet — fix these first, then submit again. Nothing has been recorded.",
      problems: report.hardFailures,
      assessment: detailOf(decision, report, 0, [], null),
    };
  }

  if (!deps.limiter.allow(deps.address, deps.now))
    return { ok: false, status: 429, error: "Too many assessments for now. Your draft is safe; try again in a while." };

  const fetchFn = deps.fetchFn ?? fetch;
  const first = await judgeOnce(deps.config, fetchFn, assessBrief, sub, report.coverage);
  if (!first)
    return { ok: false, status: 502, error: "Assessment could not be completed just now. Nothing has been recorded — try again in a few minutes." };

  let rubric = first;
  let judges = 1;
  let disagreements: string[] = [];
  let decision = decideCapstone(assessBrief, report, rubric);
  if (decision.needsSecondJudge) {
    // Second independent judgement, criteria in reverse order so order
    // effects do not simply repeat. Merged conservatively: the lower
    // level stands, so disagreement near the line means revise.
    const order = [...assessBrief.criteria.map((c) => c.id)].reverse();
    const second = await judgeOnce(deps.config, fetchFn, assessBrief, sub, report.coverage, order);
    if (second) {
      judges = 2;
      ({ merged: rubric, disagreements } = mergeJudgements(assessBrief, first, second));
      decision = decideCapstone(assessBrief, report, rubric);
    } else if (decision.outcome === "pass") {
      // A close pass the second judge could not confirm is not recorded
      // as a pass. Revise and resubmit beats a coin-flip credential.
      decision = {
        ...decision, outcome: "revise",
        reasons: [...decision.reasons, "This was close to the pass mark and a second independent check could not be completed, so it is not recorded as a pass. Submit again to confirm it."],
      };
    }
  }

  const submission: CapstoneSubmission = {
    id: typeof raw.id === "string" && raw.id.length <= 128 ? raw.id : `capstone-${brief.id}`,
    briefId: brief.id, domain: brief.domain, course: brief.course,
    at: typeof raw.at === "string" ? raw.at : new Date(deps.now ?? Date.now()).toISOString(),
    fields, declaration, recorded: true,
  };
  const criteria: CriterionResult[] = rubric.criteria.map((c) => ({
    criterionId: c.id,
    level: LEVELS[c.level],
    feedback: c.capped ? `${c.feedback} (Level capped: ${c.capped}.)` : c.feedback,
    ...(c.evidence ? { evidence: [c.evidence] } : {}),
  }));
  const at = new Date(deps.now ?? Date.now()).toISOString();
  const made = makeResult(brief, submission, criteria, rubric.summary, "provider", at, deps.config.model);
  // Score comes from scoreFromCriteria via makeResult, so UI, engine and
  // portfolio agree. `passed` additionally requires the conservative
  // gates in decideCapstone (essentials proficient, nothing absent,
  // deterministic gates clear): the weighted score alone never passes
  // work with a missing core skill.
  const result: CapstoneResult = { ...made, passed: decision.outcome === "pass" };
  return { ok: true, result, assessment: detailOf(decision, report, judges, disagreements, rubric) };
}
