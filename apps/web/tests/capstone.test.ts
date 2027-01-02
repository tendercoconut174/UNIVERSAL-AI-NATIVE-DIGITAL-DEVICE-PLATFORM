import assert from "node:assert/strict";
import test from "node:test";
import { DOMAINS } from "../src/domains/index.ts";
import {
  CAPSTONE_BRIEFS, LEVELS, LEVEL_FRACTION, briefFor, emptyCapstoneState, makeResult,
  mergeCapstoneState, parseCapstoneState, portfolioMarkdown, scoreFromCriteria,
  submissionProblems, type CapstoneRecord, type CapstoneState, type CapstoneSubmission,
  type CriterionResult, type PerformanceLevel,
} from "../src/lib/capstone.ts";
import { emptySync, mergeSync, parseSync } from "../src/lib/account.ts";
import { stored, type Keeping } from "../src/lib/store.ts";

const brief = CAPSTONE_BRIEFS[0];
const declaration = { ownWork: true, aiAssistance: "none" as const, aiDetail: "", providerConsent: true };
const fullFields = Object.fromEntries(
  brief.deliverables.map((d) => [d.id, d.kind === "link" ? "" : "x".repeat((d.minChars ?? 0) + 10)]),
);
const submission = (id: string, recorded = true): CapstoneSubmission => ({
  id, briefId: brief.id, domain: brief.domain, course: brief.course,
  at: "2027-01-02T00:00:00.000Z", fields: fullFields,
  declaration: { ...declaration, declaredAt: "2027-01-02T00:00:00.000Z" }, recorded,
});
const criteria = (level: PerformanceLevel): CriterionResult[] =>
  brief.rubric.map((c) => ({ criterionId: c.id, level, feedback: "because" }));

test("every AI course has exactly one capstone, and no brief points nowhere", () => {
  const ai = DOMAINS.find((d) => d.id === "ai")!;
  for (const course of ai.courses) assert.ok(briefFor("ai", course.id), course.id);
  assert.equal(CAPSTONE_BRIEFS.filter((b) => b.domain === "ai").length, ai.courses.length);
  for (const b of CAPSTONE_BRIEFS) {
    const domain = DOMAINS.find((d) => d.id === b.domain);
    assert.ok(domain?.courses.some((c) => c.id === b.course), b.id);
    assert.equal(b.id, `${b.domain}-${b.course}`);
  }
  assert.equal(new Set(CAPSTONE_BRIEFS.map((b) => b.id)).size, CAPSTONE_BRIEFS.length);
});

test("briefs and rubrics are complete and internally consistent", () => {
  for (const b of CAPSTONE_BRIEFS) {
    assert.ok(b.task.length >= 2 && b.task.every((p) => p.length > 80), b.id);
    assert.ok(b.constraints.some((c) => c.includes("personal data")), `${b.id}: safety constraint`);
    assert.ok(b.exemplar.length >= 2, b.id);
    assert.ok(b.estimatedHours > 0 && b.passMark > 0 && b.passMark < 1, b.id);
    const kinds = new Set(b.deliverables.map((d) => d.kind));
    assert.ok(kinds.has("code") && kinds.has("report"), `${b.id}: code and report deliverables`);
    assert.equal(new Set(b.deliverables.map((d) => d.id)).size, b.deliverables.length, b.id);
    for (const d of b.deliverables) {
      if (d.kind === "link") assert.equal(d.required, false, `${b.id}: links never required`);
      if (d.required) assert.ok((d.minChars ?? 0) > 0, `${b.id}/${d.id}: minimum`);
      assert.ok((d.maxChars ?? 0) <= 12_000, `${b.id}/${d.id}: within assessment section limit`);
    }
    assert.equal(b.rubric.reduce((sum, c) => sum + c.weight, 0), 100, `${b.id}: weights sum to 100`);
    assert.equal(new Set(b.rubric.map((c) => c.id)).size, b.rubric.length, b.id);
    assert.ok(b.rubric.some((c) => c.essential), `${b.id}: an essential criterion`);
    for (const c of b.rubric) {
      assert.ok(c.weight > 0 && c.descriptor.length > 20, `${b.id}/${c.id}`);
      for (const level of LEVELS) assert.ok(c.levels[level].length > 15, `${b.id}/${c.id}/${level}`);
    }
  }
});

test("scoring: weighted levels, essential floor, no absent criterion in a pass", () => {
  assert.equal(scoreFromCriteria(brief, criteria("proficient")), LEVEL_FRACTION.proficient);
  assert.equal(scoreFromCriteria(brief, []), 0);
  const at = "2027-01-02T00:00:00.000Z";
  assert.equal(makeResult(brief, submission("a"), criteria("proficient"), "s", "provider", at).passed, true);
  assert.equal(makeResult(brief, submission("b"), criteria("developing"), "s", "provider", at).passed, false);
  // Exemplary everywhere except the essential criterion at developing: no pass.
  const lopsided = brief.rubric.map((c) => ({
    criterionId: c.id, level: (c.essential ? "developing" : "exemplary") as PerformanceLevel, feedback: "f",
  }));
  assert.equal(makeResult(brief, submission("c"), lopsided, "s", "provider", at).passed, false);
  // A self-assessment is never recorded, however good.
  const self = makeResult(brief, submission("d"), criteria("exemplary"), "s", "self", at);
  assert.equal(self.recorded, false);
});

test("declaration gating: own work, AI detail, consent and account only for recorded", () => {
  const ok = { recorded: true, signedIn: true };
  assert.deepEqual(submissionProblems(brief, fullFields, declaration, ok), []);
  assert.ok(submissionProblems(brief, fullFields, { ...declaration, ownWork: false }, ok)
    .some((p) => p.includes("own work")));
  assert.ok(submissionProblems(brief, fullFields, { ...declaration, aiAssistance: "ideas", aiDetail: "" }, ok)
    .some((p) => p.includes("what AI helped")));
  assert.deepEqual(
    submissionProblems(brief, fullFields, { ...declaration, aiAssistance: "ideas", aiDetail: "explained loops to me" }, ok), []);
  assert.ok(submissionProblems(brief, fullFields, { ...declaration, providerConsent: false }, ok)
    .some((p) => p.includes("consent")));
  assert.ok(submissionProblems(brief, fullFields, declaration, { recorded: true, signedIn: false })
    .some((p) => p.includes("account")));
  // Signed out and unconsented is fine for self-assessment: learning never needs an account.
  assert.deepEqual(submissionProblems(brief, fullFields,
    { ...declaration, providerConsent: false }, { recorded: false, signedIn: false }), []);
  assert.ok(submissionProblems(brief, { ...fullFields, code: "short" }, declaration, ok).length > 0);
  assert.ok(submissionProblems(brief, { ...fullFields, link: "not a link" }, declaration, ok)
    .some((p) => p.includes("https")));
});

test("drafts persist in browser storage and survive a reload", () => {
  const data = new Map<string, string>();
  const keeping: Keeping = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); } };
  const state: CapstoneState = {
    drafts: { [brief.id]: { briefId: brief.id, fields: fullFields, declaration, updatedAt: "2027-01-02T00:00:00.000Z" } },
    records: [],
  };
  stored<CapstoneState>("test:capstones", emptyCapstoneState(), keeping).set(state);
  // A fresh store over the same keeping is the reload.
  const reloaded = stored<CapstoneState>("test:capstones", emptyCapstoneState(), keeping).get();
  assert.deepEqual(parseCapstoneState(reloaded), state);
});

test("merge never loses drafts or records; recorded outranks self-assessed", () => {
  const at = "2027-01-02T00:00:00.000Z";
  const record = (id: string, assessor: "provider" | "self"): CapstoneRecord => ({
    submission: submission(id),
    result: makeResult(brief, submission(id), criteria("proficient"), "s", assessor, at),
  });
  const a: CapstoneState = {
    drafts: { [brief.id]: { briefId: brief.id, fields: { code: "old" }, declaration, updatedAt: "2027-01-01T00:00:00.000Z" } },
    records: [record("one", "self")],
  };
  const b: CapstoneState = {
    drafts: { [brief.id]: { briefId: brief.id, fields: { code: "new" }, declaration, updatedAt: "2027-01-02T00:00:00.000Z" } },
    records: [record("one", "provider"), record("two", "self")],
  };
  const merged = mergeCapstoneState(a, b);
  assert.equal(merged.drafts[brief.id].fields.code, "new");
  assert.equal(merged.records.length, 2);
  assert.equal(merged.records.find((r) => r.submission.id === "one")!.result.recorded, true);
  assert.deepEqual(mergeCapstoneState(b, a), merged);
});

test("wire validation refuses damaged capstone state, accepts older payloads", () => {
  assert.deepEqual(parseCapstoneState(undefined), emptyCapstoneState());
  assert.equal(parseCapstoneState({ drafts: {}, records: [{ submission: {}, result: {} }] }), null);
  assert.equal(parseCapstoneState({ drafts: { x: { briefId: "y" } }, records: [] }), null);
  assert.equal(parseCapstoneState("nope"), null);
});

test("capstones ride the account sync, and old sync payloads still parse", () => {
  const at = "2027-01-02T00:00:00.000Z";
  const mine = {
    ...emptySync(), updatedAt: at,
    capstones: {
      drafts: {}, records: [{
        submission: submission("sync-1"),
        result: makeResult(brief, submission("sync-1"), criteria("exemplary"), "strong", "provider", at),
      }],
    },
  };
  const parsed = parseSync(JSON.parse(JSON.stringify(mine)));
  assert.equal(parsed?.capstones.records.length, 1);
  const merged = mergeSync(emptySync(), parsed!);
  assert.equal(merged.capstones.records[0].result.recorded, true);
  const old = JSON.parse(JSON.stringify(emptySync())) as Record<string, unknown>;
  delete old.capstones;
  assert.deepEqual(parseSync(old)?.capstones, emptyCapstoneState());
});

test("portfolio export carries score, rubric breakdown and declaration", () => {
  const at = "2027-01-02T00:00:00.000Z";
  const sub = { ...submission("p1"), declaration: { ...declaration, aiAssistance: "ideas" as const, aiDetail: "explained loops", declaredAt: at } };
  const md = portfolioMarkdown([{ submission: sub, result: makeResult(brief, sub, criteria("proficient"), "Solid work.", "provider", at) }]);
  assert.ok(md.includes(brief.title) && md.includes("80%") && md.includes("Recorded"));
  assert.ok(md.includes("explained loops"));
  for (const c of brief.rubric) assert.ok(md.includes(c.title), c.id);
});
