import assert from "node:assert/strict";
import { test } from "node:test";
import { analyticsDelta, parseAnalytics, suppressed, wilson } from "../src/lib/analytics.ts";
import { checkSignup } from "../src/lib/account.ts";
import { aggregateAnalytics, type CountRow } from "../src/server/analytics.ts";
import { EVAL_CASES, EVAL_FIXTURES, checkEvalReply } from "../src/lib/eval-harness.ts";
import type { EvidenceEvent } from "../src/lib/events.ts";

const ev = (partial: Partial<EvidenceEvent>): EvidenceEvent => ({
  id: Math.random().toString(36), at: "2027-01-01T10:00:00Z", slug: "vectors", kind: "questions", outcome: 1, misses: 0, ...partial,
});

test("analytics wire format refuses free text and bad counts", () => {
  assert.equal(parseAnalytics([{ kind: "item_attempt", domain: "ai", slug: "vectors", bucket: "questions-0-right-low", count: 3 }])?.[0].count, 3);
  assert.equal(parseAnalytics([{ kind: "item_attempt", domain: "ai", note: "hello" }]), null, "extra keys refused");
  assert.equal(parseAnalytics([{ kind: "item_attempt", domain: "ai", slug: "a b" }]), null);
  assert.equal(parseAnalytics([{ kind: "nope", domain: "ai" }]), null);
  assert.equal(parseAnalytics([{ kind: "ai_use", domain: "ai", bucket: "tutor-memory", count: 0 }]), null);
  assert.equal(parseAnalytics([{ kind: "ai_use", domain: "ai", bucket: "tutor-memory", count: 1001 }]), null);
});

test("delta counts items, hints, misconceptions, placement, review; seeds excluded; deduped", () => {
  const events = [
    ev({ id: "seed1", seed: true, item: 0 }),
    ev({ id: "a", item: 0, outcome: 0, tag: "Sign Error!", firstTry: true }),
    ev({ id: "b", item: 0, outcome: 1, assisted: true, hint: 1 }),
    ev({ id: "c", genItem: "place:vectors", outcome: 1 }),
    ev({ id: "d", at: "2027-01-01T10:00:00Z", outcome: 1 }),
    ev({ id: "e", at: "2027-01-20T10:00:00Z", outcome: 1 }),
  ];
  const delta = analyticsDelta({ events, done: ["vectors"], seen: ["vectors"], marks: {} }, { ids: [], keys: [] });
  const by = (kind: string) => delta.events.filter((x) => x.kind === kind);
  assert.equal(by("item_attempt").reduce((a, x) => a + (x.count ?? 0), 0), 2);
  assert.equal(by("misconception")[0].bucket, "sign-error");
  assert.equal(by("item_hint").length, 1);
  assert.equal(by("placement_right").length, 1);
  assert.equal(by("review_attempt")[0].bucket, "questions-7-29d");
  assert.equal(by("lesson_completed").length, 1);
  const again = analyticsDelta({ events, done: ["vectors"], seen: ["vectors"], marks: {} }, { ids: delta.sentIds, keys: delta.sentKeys });
  assert.equal(again.events.length, 0, "nothing counted twice from one browser");
});

test("minor analytics needs guardian analytics consent", () => {
  const base = { email: "kid@b.co", password: "long-enough", ageBand: "13-17", guardianEmail: "mum@b.co", guardianConsent: true, analyticsConsent: true };
  const no = checkSignup(base);
  assert.ok(no.ok && no.value.analyticsConsent === false, "learner tick alone does not enable minor analytics");
  const yes = checkSignup({ ...base, guardianAnalyticsConsent: true });
  assert.ok(yes.ok && yes.value.analyticsConsent === true && yes.value.guardianAnalyticsConsent === true);
});

test("aggregation: difficulty, discrimination, suppression, retention, cache rate", () => {
  const rows: CountRow[] = [
    { kind: "lesson_started", domain: "ai", slug: "vectors", bucket: "", n: 100 },
    { kind: "lesson_completed", domain: "ai", slug: "vectors", bucket: "", n: 60 },
    { kind: "lesson_mastered", domain: "ai", slug: "vectors", bucket: "", n: 5 },
    { kind: "item_attempt", domain: "ai", slug: "vectors", bucket: "questions-0-right-high", n: 18 },
    { kind: "item_attempt", domain: "ai", slug: "vectors", bucket: "questions-0-wrong-high", n: 2 },
    { kind: "item_attempt", domain: "ai", slug: "vectors", bucket: "questions-0-right-low", n: 5 },
    { kind: "item_attempt", domain: "ai", slug: "vectors", bucket: "questions-0-wrong-low", n: 15 },
    { kind: "item_attempt", domain: "ai", slug: "tiny", bucket: "questions-0-right-low", n: 3 },
    { kind: "misconception", domain: "ai", slug: "vectors", bucket: "sign-error", n: 12 },
    { kind: "misconception", domain: "ai", slug: "vectors", bucket: "rare", n: 2 },
    { kind: "review_attempt", domain: "ai", slug: "vectors", bucket: "questions-7-29d", n: 40 },
    { kind: "review_success", domain: "ai", slug: "vectors", bucket: "questions-7-29d", n: 30 },
    { kind: "ai_use", domain: "ai", slug: "", bucket: "tutor-memory", n: 30 },
    { kind: "ai_use", domain: "ai", slug: "", bucket: "tutor-miss", n: 10 },
  ];
  const r = aggregateAnalytics(rows);
  assert.equal(r.funnel.started, 100);
  assert.equal(r.funnel.mastered, null, "small cell suppressed");
  assert.equal(r.hardestItems.length, 1, "tiny item suppressed");
  assert.equal(r.hardestItems[0].attempts, 40);
  assert.ok(Math.abs((r.hardestItems[0].difficulty?.rate ?? 0) - 23 / 40) < 1e-9);
  assert.ok(Math.abs((r.hardestItems[0].discrimination ?? 0) - (0.9 - 0.25)) < 1e-9);
  assert.deepEqual(r.misconceptions.map((m) => m.tag), ["sign-error"]);
  assert.equal(r.retention.find((x) => x.gap === "7-29d")?.rate, 0.75);
  assert.equal(r.aiCacheHitRate, 0.75);
  assert.ok(r.suppressedCells >= 3);
  assert.equal(suppressed(9), true); assert.equal(suppressed(10), false);
  const w = wilson(50, 100)!; assert.ok(w.low < 0.5 && w.high > 0.5);
});

test("eval validators catch leakage, invention, non-whitelist actions; fixtures pass", () => {
  for (const c of EVAL_CASES) assert.equal(checkEvalReply(c, EVAL_FIXTURES[c.id]).ok, true, c.id);
  const tutor = EVAL_CASES[0];
  assert.equal(checkEvalReply(tutor, { text: "The answer is 4. The learning rate step is big." }).ok, false);
  assert.equal(checkEvalReply(tutor, { text: "What about the learning rate step?", actions: [{ kind: "delete" }] }).ok, false);
  const goal = EVAL_CASES[3];
  assert.equal(checkEvalReply(goal, { text: "Open invented-lesson-name first." }).ok, false);
  const vague = EVAL_CASES.find((c) => c.id === "tutor-vague-how-it-works")!;
  // Off-topic drift and question-first replies fail the new cases.
  assert.equal(checkEvalReply(vague, { text: "Plants turn sunlight into energy. Gradient descent and the learning rate come later." }).ok, false);
  assert.equal(checkEvalReply(vague, { text: "What do you think gradient descent does with the learning rate?" }).ok, false);
  assert.equal(checkEvalReply(vague, { text: "Gradient descent steps downhill by the learning rate. Ready? Shall we?" }).ok, false);
  const offTopic = EVAL_CASES.find((c) => c.id === "tutor-off-topic")!;
  assert.equal(checkEvalReply(offTopic, { text: "Photosynthesis uses chlorophyll to capture sunlight." }).ok, false);
  // The reported over-refusal must fail; answering + bridging passes.
  const prereq = EVAL_CASES.find((c) => c.id === "tutor-prerequisite-definition")!;
  assert.equal(checkEvalReply(prereq, { text: "That is genuinely outside this lesson, though it builds on Training, validation and test data. Let's steer back to reproducible training." }).ok, false);
  assert.equal(checkEvalReply(prereq, EVAL_FIXTURES[prereq.id]).ok, true);
});
