/**
 * Capstones: proof of work, one per course.
 *
 * A mastery exam shows what somebody can do unaided in one sitting; a
 * capstone shows what they can build, measure and explain over days.
 * This file is the shared contract between the briefs, the submission
 * UI and the automated assessment engine:
 *
 *   - `CapstoneBrief` + `CAPSTONE_BRIEFS` — the tasks and rubrics.
 *   - `CapstoneSubmission` — what a learner hands in, declaration
 *     included. The assessment engine consumes exactly this shape.
 *   - `CapstoneResult` — what assessment returns, criterion by
 *     criterion. `scoreFromCriteria` is the one place weights and
 *     levels become a score, so UI, engine and portfolio agree.
 *
 * Assessment endpoint contract (owned by the assessment worker):
 *   POST /api/capstone/assess  { submission: CapstoneSubmission }
 *     -> 200 { result: CapstoneResult }   (recorded, account required)
 *     -> 401/403/501 with { error } when it cannot assess.
 * The UI treats any failure there as "not assessed", never as a pass,
 * and offers a clearly labelled self-assessment instead.
 *
 * Pure: no React, no storage, no network. Generic across domains —
 * briefs name their domain and course, and other domains add briefs
 * here without new machinery. Sign-up stays optional: anybody may
 * read a brief, draft and self-assess; only a recorded result needs
 * an account, so it belongs to somebody.
 */

/** How a deliverable is handed in. Links are always optional alternatives to pasted work. */
export type DeliverableKind = "code" | "report" | "text" | "link";

export interface CapstoneDeliverable {
  /** Stable key; the submission's `fields` are keyed by this. */
  id: string;
  kind: DeliverableKind;
  title: string;
  /** What to put here, in plain words. */
  prompt: string;
  required: boolean;
  /** Minimum characters for a serious attempt; enforced before assessment, not while drafting. */
  minChars?: number;
  maxChars?: number;
}

/** The four performance levels every criterion is judged at. */
export const LEVELS = ["not-yet", "developing", "proficient", "exemplary"] as const;
export type PerformanceLevel = (typeof LEVELS)[number];

/**
 * What each level earns, as a share of the criterion's weight.
 * "Proficient" is the standard a pass is built on; "exemplary" is
 * headroom, not the expectation. Documented defaults, to be
 * calibrated against assessed work, not measured constants.
 */
export const LEVEL_FRACTION: Record<PerformanceLevel, number> = {
  "not-yet": 0,
  developing: 0.5,
  proficient: 0.8,
  exemplary: 1,
};

export interface RubricCriterion {
  /** Stable key; results refer to criteria by this. */
  id: string;
  title: string;
  /** Percent of the total. A brief's weights sum to 100. */
  weight: number;
  /** What this criterion is really asking. */
  descriptor: string;
  /** What work at each level looks like, for learner and assessor alike. */
  levels: Record<PerformanceLevel, string>;
  /** Essential criteria must individually reach "proficient" for a recorded pass. */
  essential?: boolean;
}

export interface CapstoneBrief {
  /** Stable key, `<domain>-<course>` for course capstones. */
  id: string;
  domain: string;
  course: string;
  title: string;
  /** One line: what will exist when this is done. */
  summary: string;
  /** The task itself, paragraph by paragraph. */
  task: string[];
  deliverables: CapstoneDeliverable[];
  /** Rules that keep the work honest, safe and comparable. */
  constraints: string[];
  rubric: RubricCriterion[];
  /** What strong work tends to do — guidance, never a solution. */
  exemplar: string[];
  /** Guidance, never a cutoff. */
  estimatedHours: number;
  /** Share of the weighted rubric needed to pass, 0..1. */
  passMark: number;
}

/** Honest framing: AI help is allowed when it is declared; passing off is not. */
export type AiAssistance = "none" | "ideas" | "code-or-text" | "extensive";

export interface CapstoneDeclaration {
  /** "This is my own work, and I can explain every part of it." */
  ownWork: boolean;
  aiAssistance: AiAssistance;
  /** What the AI helped with, in the learner's words. Required unless `aiAssistance` is "none". */
  aiDetail: string;
  /** Consent for the submission text to be sent to the assessment provider. */
  providerConsent: boolean;
  /** ISO time the declaration was made. */
  declaredAt: string;
}

export interface CapstoneSubmission {
  id: string;
  briefId: string;
  domain: string;
  course: string;
  /** ISO time handed in. */
  at: string;
  /** Deliverable id -> the learner's text, code or link. */
  fields: Record<string, string>;
  declaration: CapstoneDeclaration;
  /** Recorded submissions count towards a credential and need an account; self-assessed ones do not. */
  recorded: boolean;
}

export interface CriterionResult {
  criterionId: string;
  level: PerformanceLevel;
  /** Why this level, naming evidence in the submission. */
  feedback: string;
  /** Short quotes or pointers into the submission that support the level. */
  evidence?: string[];
}

export interface CapstoneResult {
  submissionId: string;
  briefId: string;
  /** ISO time assessed. */
  at: string;
  /** Weighted score, 0..1, from `scoreFromCriteria`. */
  score: number;
  passed: boolean;
  criteria: CriterionResult[];
  /** Two or three sentences: the strongest part, and the next thing to improve. */
  summary: string;
  /** Who judged. "self" is never recorded and never counts towards a credential. */
  assessor: "provider" | "self";
  /** Provider model name when assessor is "provider", for audit. */
  model?: string;
  recorded: boolean;
}

/** A submission with its result: one portfolio entry. */
export interface CapstoneRecord {
  submission: CapstoneSubmission;
  result: CapstoneResult;
}

/** Work in progress. Drafts autosave locally and sync with an account. */
export interface CapstoneDraft {
  briefId: string;
  fields: Record<string, string>;
  declaration: Omit<CapstoneDeclaration, "declaredAt">;
  updatedAt: string;
}

/** Everything capstone-shaped that syncs with an account. */
export interface CapstoneState {
  drafts: Record<string, CapstoneDraft>;
  records: CapstoneRecord[];
}

export const emptyCapstoneState = (): CapstoneState => ({ drafts: {}, records: [] });

/** The one scoring rule: weighted levels, missing criteria earn nothing. */
export function scoreFromCriteria(brief: CapstoneBrief, criteria: CriterionResult[]): number {
  const byId = new Map(criteria.map((c) => [c.criterionId, c]));
  const total = brief.rubric.reduce((sum, c) => sum + c.weight, 0) || 1;
  const earned = brief.rubric.reduce((sum, c) => {
    const r = byId.get(c.id);
    return sum + (r ? c.weight * LEVEL_FRACTION[r.level] : 0);
  }, 0);
  return earned / total;
}

/** Build a result with score and pass decided here, not by the assessor. */
export function makeResult(
  brief: CapstoneBrief,
  submission: CapstoneSubmission,
  criteria: CriterionResult[],
  summary: string,
  assessor: CapstoneResult["assessor"],
  at: string,
  model?: string,
): CapstoneResult {
  const score = scoreFromCriteria(brief, criteria);
  const byId = new Map(criteria.map((c) => [c.criterionId, c]));
  // Essential = flagged, or a quarter or more of the rubric: the same
  // rule the assessment engine applies, so self- and provider-judged
  // passes mean the same thing.
  const essentialsMet = brief.rubric.every(
    (c) => !(c.essential || c.weight >= 25)
      || (byId.get(c.id) && LEVEL_FRACTION[byId.get(c.id)!.level] >= LEVEL_FRACTION.proficient),
  );
  const noneAbsent = brief.rubric.every((c) => byId.get(c.id)?.level !== "not-yet");
  return {
    submissionId: submission.id, briefId: brief.id, at, score,
    passed: score >= brief.passMark && essentialsMet && noneAbsent, criteria, summary, assessor,
    ...(model ? { model } : {}),
    recorded: submission.recorded && assessor === "provider",
  };
}

/**
 * Why a submission may not be assessed yet, in plain words; empty
 * means it may. Declaration gating lives here so the UI and the
 * assessment endpoint refuse in exactly the same way.
 */
export function submissionProblems(
  brief: CapstoneBrief,
  fields: Record<string, string>,
  declaration: Omit<CapstoneDeclaration, "declaredAt">,
  opts: { recorded: boolean; signedIn: boolean },
): string[] {
  const problems: string[] = [];
  for (const d of brief.deliverables) {
    const value = (fields[d.id] ?? "").trim();
    if (d.required && !value) problems.push(`“${d.title}” is still empty.`);
    else if (value && d.minChars && value.length < d.minChars)
      problems.push(`“${d.title}” needs at least ${d.minChars} characters — say more about what you did and found.`);
    else if (d.maxChars && value.length > d.maxChars)
      problems.push(`“${d.title}” is over ${d.maxChars} characters — trim it to the parts that matter.`);
    if (d.kind === "link" && value && !/^https:\/\/[^\s]+$/.test(value))
      problems.push(`“${d.title}” must be a single https link, or left empty.`);
  }
  if (!declaration.ownWork)
    problems.push("Tick the declaration that this is your own work and you can explain it.");
  if (declaration.aiAssistance !== "none" && declaration.aiDetail.trim().length < 10)
    problems.push("Say briefly what AI helped with — declaring it never counts against you; hiding it does.");
  if (opts.recorded) {
    if (!opts.signedIn) problems.push("A recorded capstone needs an account, so the result is yours to keep. Drafting and self-assessment never do.");
    if (!declaration.providerConsent)
      problems.push("Recorded assessment sends your submission to the assessment provider. Tick consent, or self-assess instead.");
  }
  return problems;
}

/** Two copies of one learner's capstones, combined without losing work. */
export function mergeCapstoneState(a: CapstoneState, b: CapstoneState): CapstoneState {
  const drafts: Record<string, CapstoneDraft> = { ...a.drafts };
  for (const [id, draft] of Object.entries(b.drafts)) {
    const mine = drafts[id];
    if (!mine || draft.updatedAt > mine.updatedAt) drafts[id] = draft;
  }
  const records = new Map<string, CapstoneRecord>();
  for (const r of [...a.records, ...b.records]) {
    const mine = records.get(r.submission.id);
    // A recorded result outranks a self-assessment of the same submission.
    if (!mine || (r.result.recorded && !mine.result.recorded)) records.set(r.submission.id, r);
  }
  return { drafts, records: [...records.values()].sort((x, y) => x.submission.at.localeCompare(y.submission.at)) };
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === "string";
const fieldsOf = (v: unknown): Record<string, string> | null => {
  if (!record(v)) return null;
  const out: Record<string, string> = {};
  for (const [k, value] of Object.entries(v)) {
    if (!str(value) || value.length > 200_000) return null;
    out[k] = value;
  }
  return out;
};
const declarationOf = (v: unknown): CapstoneDeclaration | null => {
  if (!record(v) || typeof v.ownWork !== "boolean" || typeof v.providerConsent !== "boolean") return null;
  if (!["none", "ideas", "code-or-text", "extensive"].includes(v.aiAssistance as string)) return null;
  if (!str(v.aiDetail) || v.aiDetail.length > 5_000 || !str(v.declaredAt)) return null;
  return {
    ownWork: v.ownWork, aiAssistance: v.aiAssistance as AiAssistance,
    aiDetail: v.aiDetail, providerConsent: v.providerConsent, declaredAt: v.declaredAt,
  };
};

/** A capstone state from the wire or storage, checked. Anything damaged is refused whole. */
export function parseCapstoneState(v: unknown): CapstoneState | null {
  if (v === undefined) return emptyCapstoneState(); // older clients sync without capstones
  if (!record(v) || !record(v.drafts) || !Array.isArray(v.records) || v.records.length > 200) return null;
  const drafts: Record<string, CapstoneDraft> = {};
  for (const [id, d] of Object.entries(v.drafts)) {
    if (!record(d) || d.briefId !== id || !str(d.updatedAt)) return null;
    const fields = fieldsOf(d.fields);
    const declaration = declarationOf({ ...(record(d.declaration) ? d.declaration : {}), declaredAt: "" });
    if (!fields || !declaration) return null;
    drafts[id] = {
      briefId: id, fields, updatedAt: d.updatedAt,
      declaration: {
        ownWork: declaration.ownWork, aiAssistance: declaration.aiAssistance,
        aiDetail: declaration.aiDetail, providerConsent: declaration.providerConsent,
      },
    };
  }
  const records: CapstoneRecord[] = [];
  for (const r of v.records) {
    if (!record(r) || !record(r.submission) || !record(r.result)) return null;
    const s = r.submission, out = r.result;
    const fields = fieldsOf(s.fields);
    const declaration = declarationOf(s.declaration);
    if (!fields || !declaration) return null;
    if (![s.id, s.briefId, s.domain, s.course, s.at].every(str) || typeof s.recorded !== "boolean") return null;
    if (!str(out.submissionId) || out.submissionId !== s.id || out.briefId !== s.briefId || !str(out.at)) return null;
    if (typeof out.score !== "number" || !(out.score >= 0 && out.score <= 1) || typeof out.passed !== "boolean") return null;
    if (!["provider", "self"].includes(out.assessor as string) || typeof out.recorded !== "boolean" || !str(out.summary)) return null;
    if (!Array.isArray(out.criteria) || out.criteria.length > 20) return null;
    const criteria: CriterionResult[] = [];
    for (const c of out.criteria) {
      if (!record(c) || !str(c.criterionId) || !str(c.feedback)) return null;
      if (!(LEVELS as readonly string[]).includes(c.level as string)) return null;
      criteria.push({
        criterionId: c.criterionId, level: c.level as PerformanceLevel, feedback: c.feedback,
        ...(Array.isArray(c.evidence) && c.evidence.every(str) ? { evidence: c.evidence as string[] } : {}),
      });
    }
    records.push({
      submission: {
        id: s.id as string, briefId: s.briefId as string, domain: s.domain as string,
        course: s.course as string, at: s.at as string, fields, declaration, recorded: s.recorded,
      },
      result: {
        submissionId: out.submissionId, briefId: out.briefId as string, at: out.at,
        score: out.score, passed: out.passed, criteria, summary: out.summary,
        assessor: out.assessor as CapstoneResult["assessor"],
        ...(str(out.model) ? { model: out.model } : {}), recorded: out.recorded,
      },
    });
  }
  return { drafts, records };
}

/** The portfolio record as Markdown a learner can keep or show. */
export function portfolioMarkdown(records: CapstoneRecord[], briefs: CapstoneBrief[] = CAPSTONE_BRIEFS): string {
  const lines = ["# Nudge capstone portfolio", ""];
  if (!records.length) lines.push("No capstones assessed yet.", "");
  for (const { submission, result } of records) {
    const brief = briefs.find((b) => b.id === submission.briefId);
    lines.push(`## ${brief?.title ?? submission.briefId}`, "");
    lines.push(`- Course: ${submission.domain}/${submission.course}`);
    lines.push(`- Submitted: ${submission.at.slice(0, 10)} · Assessed: ${result.at.slice(0, 10)}`);
    lines.push(`- Score: ${Math.round(result.score * 100)}% · ${result.passed ? "Passed" : "Not yet"} · ${result.recorded ? "Recorded" : "Self-assessed, not recorded"}`);
    lines.push(`- AI assistance declared: ${submission.declaration.aiAssistance}${submission.declaration.aiDetail ? ` — ${submission.declaration.aiDetail}` : ""}`);
    lines.push("", result.summary, "");
    for (const c of result.criteria) {
      const criterion = brief?.rubric.find((r) => r.id === c.criterionId);
      lines.push(`- **${criterion?.title ?? c.criterionId}** (${criterion?.weight ?? "?"}%): ${c.level} — ${c.feedback}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

/* ------------------------------------------------------------------ */
/* Briefs. One per AI course; other domains add theirs in this shape. */
/* ------------------------------------------------------------------ */

const criterion = (
  id: string, title: string, weight: number, descriptor: string,
  levels: [string, string, string, string], essential = false,
): RubricCriterion => ({
  id, title, weight, descriptor, ...(essential ? { essential } : {}),
  levels: { "not-yet": levels[0], developing: levels[1], proficient: levels[2], exemplary: levels[3] },
});

/** Shared safety rules: younger learners included, so nothing here needs personal data or new accounts. */
const SAFE = [
  "Use public or made-up data only — never personal data about you or anyone else.",
  "No new accounts or paid services are needed; pasting your code and report here is always enough.",
  "Declare any AI help honestly. Declared help never counts against you; undeclared passing-off does.",
];

const deliverables = (code: string, report: string): CapstoneDeliverable[] => [
  { id: "code", kind: "code", title: "Your code", prompt: code, required: true, minChars: 400, maxChars: 12_000 },
  { id: "report", kind: "report", title: "Your report", prompt: report, required: true, minChars: 800, maxChars: 12_000 },
  { id: "link", kind: "link", title: "Link (optional)", prompt: "A public link to the work, if you have one. Leave empty if not — pasted work counts the same.", required: false },
];

export const CAPSTONE_BRIEFS: CapstoneBrief[] = [
  {
    id: "ai-programming", domain: "ai", course: "programming",
    title: "A data-cleaning tool that survives messy data",
    summary: "A small Python program that cleans and summarises a messy table, with tests that prove it.",
    task: [
      "Find or invent a messy table of at least 100 rows — missing values, inconsistent spellings, numbers stored as text, duplicate rows. A public dataset is fine; made-up data that mimics a real mess is fine too.",
      "Write a Python program that reads the table, cleans it by rules you state, and prints a short summary a non-programmer could act on. Structure it as functions, handle the rows that break your assumptions without crashing, and keep the raw data untouched.",
      "Write tests for the cleaning rules, including at least two awkward cases you discovered rather than planned. In your report, show the mess before and after, and say what your program deliberately does not fix.",
    ],
    deliverables: deliverables(
      "Paste the whole program, tests included. It should run as pasted.",
      "The mess you started with, your cleaning rules and why, before/after numbers, what the tests cover, and what you would do next.",
    ),
    constraints: [...SAFE, "Standard library plus NumPy/pandas only; say which you used and why."],
    rubric: [
      criterion("correctness", "It works on messy data", 30, "The program runs and the cleaning rules do what the report claims.", [
        "Does not run, or silently produces wrong numbers.",
        "Runs on the happy path; awkward rows crash it or slip through.",
        "Runs end to end; awkward rows are handled by stated rules.",
        "Handles new kinds of mess gracefully and says what it did with each."], true),
      criterion("structure", "Readable structure", 20, "Functions, names and layout let another person follow and change it.", [
        "One long block; names give no clue.",
        "Some functions, but logic is tangled or repeated.",
        "Clear functions with honest names; no needless repetition.",
        "A stranger could extend it without asking you anything."]),
      criterion("tests", "Tests that could fail", 25, "Tests pin down the cleaning rules, including awkward cases.", [
        "No tests, or tests that cannot fail.",
        "Tests cover only the easy cases.",
        "Each rule has a test; awkward cases included.",
        "Tests would catch the bugs you actually hit, and say so."]),
      criterion("report", "Honest report", 25, "Before/after evidence, limits stated, choices justified.", [
        "Claims without numbers.",
        "Numbers present but choices unexplained.",
        "Before/after shown; limits and choices explained.",
        "A reader could judge whether to trust the cleaned data."]),
    ],
    exemplar: [
      "Strong work names its cleaning rules before coding them, then lets tests argue back.",
      "It shows counts: how many rows changed, dropped or flagged — not just that it ran.",
      "It admits a rule that might be wrong, and says how a reader could check.",
    ],
    estimatedHours: 6, passMark: 0.75,
  },
  {
    id: "ai-foundations", domain: "ai", course: "foundations",
    title: "Gradient descent and Bayes, from scratch",
    summary: "Two foundations built by hand — an optimiser and a probabilistic classifier — measured, not just demonstrated.",
    task: [
      "Implement gradient descent from scratch (no autograd, no sklearn optimiser) to fit a model with at least two parameters to data you choose or generate. Show the loss over time for at least three learning rates, and explain the failures as carefully as the success.",
      "Then build a naive Bayes classifier from scratch for a small text or tabular problem. Report accuracy against the always-predict-the-majority baseline, and inspect two mistakes: was the independence assumption, the data, or your code at fault?",
      "Your report connects both halves: where vectors, gradients and probability each did real work, with the numbers to prove it.",
    ],
    deliverables: deliverables(
      "Paste both implementations and the code that produced your numbers. NumPy is allowed; ready-made optimisers and classifiers are not.",
      "Loss curves described in numbers, learning-rate comparison, Bayes results against baseline, mistake analysis, and what surprised you.",
    ),
    constraints: [...SAFE, "From scratch means the update rule and the probability maths are your code, not a library call."],
    rubric: [
      criterion("optimiser", "Gradient descent understood", 30, "Correct gradients, sensible learning-rate behaviour, failures explained.", [
        "Update rule wrong or borrowed.",
        "Descends for one setting; other rates unexplained.",
        "Correct gradients; three rates compared with reasons.",
        "Predicts behaviour before running it, and checks the prediction."], true),
      criterion("bayes", "Bayes done honestly", 30, "Probabilities handled correctly (logs where needed), baseline beaten or explained.", [
        "No baseline, or probabilities that do not sum sensibly.",
        "Works, but baseline missing or mistakes unexamined.",
        "Beats or honestly fails against baseline; mistakes inspected.",
        "Shows where the independence assumption helps and hurts."]),
      criterion("evidence", "Numbers over claims", 20, "Every claim carries a measurement a reader could reproduce.", [
        "Assertions without measurements.",
        "Some numbers, not tied to claims.",
        "Claims and measurements line up; seeds/settings stated.",
        "A reader could rerun it and land on the same numbers."]),
      criterion("explanation", "Explains the maths plainly", 20, "Vectors, gradients and probability explained in your own words.", [
        "Formulae copied without meaning.",
        "Mostly right, gaps where it matters.",
        "Plain, correct explanations tied to your code.",
        "Teaches the idea better than the lesson did, in one place."]),
    ],
    exemplar: [
      "Strong work plots or tabulates loss for a learning rate that fails, and says why it had to.",
      "It treats the majority baseline as a real opponent, not a formality.",
      "It names one place the maths surprised it.",
    ],
    estimatedHours: 8, passMark: 0.75,
  },
  {
    id: "ai-machine-learning", domain: "ai", course: "machine-learning",
    title: "An honest model comparison",
    summary: "Two models, one dataset, an evaluation that cannot fool itself — and an error analysis that says what to do next.",
    task: [
      "Choose a prediction problem with public or synthetic data. Define the target, the features available at prediction time, and the split that keeps the test set honest. Hunt for leakage deliberately: name at least one feature that would leak and exclude it, or prove none exists.",
      "Compare a simple baseline with a stronger model using a metric that fits the problem's costs, not just accuracy by habit. Tune only on training/validation data. Report the test result once, with uncertainty (a second split or cross-validation spread).",
      "Analyse at least ten errors. Group them, say which group matters most, and propose the next experiment — data, features or model — that would test your explanation.",
    ],
    deliverables: deliverables(
      "Paste the training and evaluation code. It should rerun to the same headline numbers with your stated seed.",
      "Problem, leakage hunt, split, metric choice, baseline vs model with uncertainty, error groups, and the next experiment.",
    ),
    constraints: [...SAFE, "The test set is touched once for the headline number; tuning on it voids the comparison."],
    rubric: [
      criterion("evaluation", "Leakage-free evaluation", 30, "Split, features and tuning keep the test honest.", [
        "Test data leaks into training or tuning.",
        "Split exists; leakage unconsidered.",
        "Leakage hunted and excluded; tuning kept off the test set.",
        "Evaluation designed so a sceptic cannot find the cheat."], true),
      criterion("baseline", "Baseline and metric", 20, "A real baseline and a metric matched to the costs.", [
        "No baseline; accuracy by default.",
        "Baseline present; metric unexamined.",
        "Baseline beaten or explained; metric justified.",
        "Shows what the metric hides as well as what it rewards."]),
      criterion("uncertainty", "Uncertainty reported", 20, "Spread across splits or folds, not one lucky number.", [
        "One number, presented as exact.",
        "Spread mentioned, not measured.",
        "Measured spread; conclusions respect it.",
        "Says what difference would actually change the decision."]),
      criterion("errors", "Error analysis", 30, "Errors grouped, prioritised, turned into a next experiment.", [
        "Errors listed without pattern.",
        "Patterns noticed; no next step.",
        "Groups with sizes; next experiment tests an explanation.",
        "The next experiment could prove the explanation wrong."]),
    ],
    exemplar: [
      "Strong work spends more words on the split than on the model.",
      "It reports the boring baseline in the same table as the clever model.",
      "Its error groups have counts, so priorities are argued, not felt.",
    ],
    estimatedHours: 8, passMark: 0.75,
  },
  {
    id: "ai-deep-learning", domain: "ai", course: "deep-learning",
    title: "Train a network, then take it apart",
    summary: "A small neural network trained end to end, one honest ablation, and a failure analysis.",
    task: [
      "Train a neural network on a problem small enough to iterate on — images, text or tabular. Any framework is fine. Beat a non-neural baseline, or explain convincingly why you could not.",
      "Run one ablation that tests a belief: remove a layer, change the optimiser, drop regularisation, shrink the data. State your prediction before the run, then report what actually happened, including if you were wrong.",
      "Inspect failures: show examples the network gets wrong, look at what it has learned (weights, activations, embeddings or attention — whatever your architecture offers), and say what you would change with twice the time.",
    ],
    deliverables: deliverables(
      "Paste training and evaluation code with seeds and hyperparameters stated. Note roughly how long training took.",
      "Problem and baseline, architecture and why, training curves in numbers, ablation prediction vs outcome, failure examples, next steps.",
    ),
    constraints: [...SAFE, "Small is fine: a network you understand beats a large one you merely ran."],
    rubric: [
      criterion("training", "Training that works", 25, "Network trains, generalises measurably, baseline addressed.", [
        "Does not train, or only memorises.",
        "Trains; generalisation unmeasured.",
        "Beats or honestly misses the baseline on held-out data.",
        "Training choices each earn their place."]),
      criterion("ablation", "Ablation with a prediction", 30, "One variable changed, prediction stated first, result interpreted.", [
        "Several things changed at once, or no prediction.",
        "One change; result reported without interpretation.",
        "Prediction, single change, interpretation that fits the numbers.",
        "A wrong prediction, well explained, beats a right guess."], true),
      criterion("failures", "Failure analysis", 25, "Wrong examples inspected; learned representations looked at.", [
        "Only the score is reported.",
        "Failures shown, not analysed.",
        "Failure patterns named; internals inspected.",
        "Failures point to a specific, testable fix."]),
      criterion("reproducibility", "Reproducible account", 20, "Seeds, sizes, times and settings enough to rerun.", [
        "Settings missing; numbers from nowhere.",
        "Some settings; rerun would differ silently.",
        "A rerun would land close to the same numbers.",
        "Variance across seeds measured, not assumed away."]),
    ],
    exemplar: [
      "Strong work writes the ablation prediction down before running it — being wrong is data.",
      "It shows the failures it is most embarrassed by, not the prettiest successes.",
      "It says how long training took and what that limited.",
    ],
    estimatedHours: 10, passMark: 0.75,
  },
  {
    id: "ai-modern-ai", domain: "ai", course: "modern-ai",
    title: "Answers from your documents, measured",
    summary: "A retrieval system over documents you choose, judged by a question set you build before tuning anything.",
    task: [
      "Assemble a small document collection (public texts, course notes, manuals — nothing private). Build retrieval over it: chunking, an index (keyword, embedding or both), and answers that cite the chunks they came from. A language model may write the final answer, but retrieval quality is yours to prove.",
      "Before tuning, write at least twenty questions with known answers, including five the documents cannot answer. Measure retrieval (did the right chunk appear?) separately from answer quality, and report how the system behaves on the unanswerable five.",
      "Change one thing — chunk size, ranking, reranking, prompt — and measure again on the same questions. Report what improved, what got worse, and what you would ship.",
    ],
    deliverables: deliverables(
      "Paste the indexing, retrieval and evaluation code. Name any model or API used; the question set must be included or described in full.",
      "Corpus, chunking and index choices, question set design, retrieval vs answer scores, unanswerable behaviour, the one change and its measured effect.",
    ),
    constraints: [...SAFE, "Citations must point at real chunks; an answer without a source is a failure, not a style choice."],
    rubric: [
      criterion("retrieval", "Retrieval measured separately", 30, "Right-chunk rate known before answer quality is judged.", [
        "Only final answers judged; retrieval invisible.",
        "Retrieval spot-checked by eye.",
        "Retrieval scored on the fixed question set.",
        "Retrieval failures distinguished from generation failures throughout."], true),
      criterion("questions", "A fair question set", 25, "Written before tuning, includes unanswerable questions.", [
        "Questions chosen after seeing results.",
        "Questions fixed, but all easy or all answerable.",
        "Fixed set with unanswerable cases; behaviour on them reported.",
        "Questions probe the corpus's awkward corners, not its highlights."]),
      criterion("grounding", "Grounded answers", 25, "Citations real, refusals honest, no invented sources.", [
        "Answers assert without sources.",
        "Citations present but unchecked.",
        "Citations verified; unanswerable questions refused or flagged.",
        "A reader can audit every claim back to a chunk."]),
      criterion("iteration", "One change, measured", 20, "A single change re-measured on the same set, trade-offs stated.", [
        "Several changes, no re-measurement.",
        "Re-measured; only improvements reported.",
        "Improvements and regressions both reported.",
        "Ship/no-ship decision argued from the numbers."]),
    ],
    exemplar: [
      "Strong work freezes the questions before touching the chunk size.",
      "It counts how often the right chunk was retrieved, even when the answer sounded fine.",
      "It is proudest of a clean refusal on an unanswerable question.",
    ],
    estimatedHours: 10, passMark: 0.75,
  },
  {
    id: "ai-ai-engineering", domain: "ai", course: "ai-engineering",
    title: "Make it small, fast and measured",
    summary: "Take a working model, shrink or speed it up, and prove what the trade-off cost.",
    task: [
      "Start from a model that works — yours from an earlier course or a public one. Measure it properly first: quality on a fixed test set, latency (median and a tail percentile), memory or size, and cost per thousand requests under stated assumptions.",
      "Apply one serious optimisation: quantisation, distillation, pruning, batching, caching, a smaller architecture — your choice, argued. Re-measure everything on the same test set and hardware description.",
      "Write the engineering verdict: what you gained, what you lost, where the remaining time or memory goes, and the conditions under which you would not ship the optimised version.",
    ],
    deliverables: deliverables(
      "Paste measurement and optimisation code. State hardware, batch sizes and repetition counts so timings mean something.",
      "Baseline measurements, optimisation chosen and why, before/after table (quality, latency, size, cost), bottleneck analysis, ship verdict.",
    ),
    constraints: [...SAFE, "Timings without repetitions and percentiles are anecdotes; measure like you mean it."],
    rubric: [
      criterion("measurement", "Honest measurement", 30, "Quality, latency percentiles, size and cost measured repeatably.", [
        "Single timings, no quality check.",
        "Averages only; quality assumed unchanged.",
        "Percentiles, repetitions, quality re-measured on the same set.",
        "Measurement noise itself quantified."], true),
      criterion("optimisation", "Optimisation understood", 30, "The technique applied correctly and its mechanism explained.", [
        "A flag flipped, mechanism unknown.",
        "Applied correctly; explanation shaky.",
        "Correct application, plain explanation of why it helps.",
        "Predicts where it will stop helping, and checks."]),
      criterion("tradeoff", "Trade-off judged", 25, "Gains weighed against losses with a ship decision.", [
        "Only gains reported.",
        "Losses noted, not weighed.",
        "Verdict argued from the before/after table.",
        "Names the user or load for whom the verdict flips."]),
      criterion("bottleneck", "Bottleneck found", 15, "Where time/memory now goes, with evidence.", [
        "No idea what dominates now.",
        "Guessed bottleneck.",
        "Measured breakdown of remaining cost.",
        "Next optimisation chosen from the breakdown, not fashion."]),
    ],
    exemplar: [
      "Strong work measures before optimising, so the win has a denominator.",
      "It reports the tail latency, because users live there.",
      "Its verdict includes a case where the slower model wins.",
    ],
    estimatedHours: 10, passMark: 0.75,
  },
  {
    id: "ai-operations", domain: "ai", course: "operations",
    title: "Run it like it matters",
    summary: "An operations plan for a live AI feature: monitoring, drift, cost guardrails, and a rehearsed bad night.",
    task: [
      "Pick an AI feature — yours or a described one — and write its operations plan. Define the service-level objective in user terms, the signals you would watch (quality, drift, latency, cost, safety), thresholds that page a human versus open a ticket, and what each alarm's first three checks are.",
      "Build a small simulation or analysis: inject a failure (drifted inputs, a cost spike, a prompt-injection wave, a stale model) into synthetic logs or a toy pipeline, and show your monitoring catching it — or honestly missing it, and what you changed.",
      "Finish with a runbook for the worst plausible night: who does what in the first hour, how users are told, how the feature is rolled back or switched off, and what evidence would let it return.",
    ],
    deliverables: deliverables(
      "Paste the simulation/analysis code and the synthetic data generator. No real user data, ever.",
      "SLO, signals and thresholds, injected-failure results, alarm first-checks, runbook, rollback and return criteria.",
    ),
    constraints: [...SAFE, "Synthetic logs only; the plan must protect privacy as well as uptime."],
    rubric: [
      criterion("signals", "Signals tied to users", 25, "SLO in user terms; quality, drift, cost and safety all watched.", [
        "Only uptime and CPU watched.",
        "Signals listed, thresholds arbitrary.",
        "Thresholds argued from user impact; page vs ticket distinguished.",
        "Every alarm has an owner action, not just a graph."]),
      criterion("failure", "Failure injected and caught", 30, "A realistic failure simulated; detection shown or miss owned.", [
        "No failure tested.",
        "Failure injected; detection asserted, not shown.",
        "Detection shown in numbers or timeline; miss analysed if missed.",
        "Time-to-detect measured and improved."], true),
      criterion("runbook", "Runbook for the bad night", 25, "First hour, communication, rollback, return criteria.", [
        "“Fix it” with no steps.",
        "Steps present; rollback or communication missing.",
        "First hour, user message, rollback and return evidence all covered.",
        "A tired stranger could run it at 3 a.m."]),
      criterion("guardrails", "Cost and safety guardrails", 20, "Spend limits, abuse handling, privacy protected by design.", [
        "No limits; hope as a strategy.",
        "Limits named, not enforced in the design.",
        "Enforced limits with stated behaviour when hit.",
        "Guardrails tested in the simulation, not just described."]),
    ],
    exemplar: [
      "Strong work writes the alarm's first three checks before the alarm exists.",
      "It injects the failure it fears most, not the one it catches easiest.",
      "Its runbook includes the message to users, drafted in advance.",
    ],
    estimatedHours: 8, passMark: 0.75,
  },
  {
    id: "ai-research", domain: "ai", course: "research",
    title: "A small study that could prove you wrong",
    summary: "A preregistered question, a controlled comparison, and statistics that respect small samples.",
    task: [
      "State a precise, falsifiable question about a model, method or training choice — small enough to answer with the compute you have. Write down, before running the main experiment, your hypothesis, the comparison, the metric, the number of runs, and what result would change your mind.",
      "Run it with controls: same data, same budget, multiple seeds. Report every run, not the best one, with an uncertainty estimate that fits the sample size. Include at least one sanity check that could have exposed a bug (a shuffled-label run, a known-answer case, an invariant).",
      "Write it up like a scientist: related work in a paragraph, method another person could repeat, results with the inconvenient runs included, limitations, and the follow-up experiment your result most demands.",
    ],
    deliverables: deliverables(
      "Paste experiment and analysis code with seeds. The preregistration text must appear in the report verbatim, dated by your declaration.",
      "Preregistration, method, all runs with uncertainty, sanity check, limitations, follow-up. Say plainly whether the hypothesis survived.",
    ),
    constraints: [...SAFE, "Changing the metric or dropping runs after seeing results must be declared and justified, or the study does not count."],
    rubric: [
      criterion("question", "Falsifiable question", 20, "Precise hypothesis with a stated mind-changing result.", [
        "Vague exploration dressed as a study.",
        "Question clear; no falsification condition.",
        "Hypothesis, comparison and mind-changing result stated up front.",
        "The study could genuinely embarrass its author."]),
      criterion("controls", "Controls and seeds", 30, "Fair comparison, multiple seeds, sanity check included.", [
        "One run per side, budgets unequal.",
        "Seeds repeated; controls loose.",
        "Matched budgets, all seeds reported, sanity check passed or explained.",
        "Confounds hunted as hard as the effect."], true),
      criterion("statistics", "Honest statistics", 25, "Uncertainty fits the sample; no best-run cherry-picking.", [
        "Best run reported as the result.",
        "Means without spread.",
        "Spread and uncertainty reported; conclusions sized to evidence.",
        "Effect size and practical meaning, not just significance."]),
      criterion("writeup", "Scientific write-up", 25, "Repeatable method, limitations, follow-up demanded by the result.", [
        "Claims outrun the evidence.",
        "Method repeatable; limitations thin.",
        "Limitations honest; follow-up follows from the result.",
        "A rival could replicate it and know where to aim."]),
    ],
    exemplar: [
      "Strong work decides what would change its mind before the first run.",
      "It reports the seed that went the wrong way in the main table.",
      "Its limitations section is the most interesting part.",
    ],
    estimatedHours: 12, passMark: 0.75,
  },
];

export const briefById = (id: string): CapstoneBrief | undefined =>
  CAPSTONE_BRIEFS.find((b) => b.id === id);

export const briefFor = (domain: string, course: string): CapstoneBrief | undefined =>
  CAPSTONE_BRIEFS.find((b) => b.domain === domain && b.course === course);
