import assert from "node:assert/strict";
import { test } from "node:test";
import { merge, parse, write, FORMAT, FORMAT2, type Progress } from "../src/lib/backup.ts";
import { foldEvents, mergeEvents, pruneEvents, seedEvents, MAX_EVENTS, type EvidenceEvent } from "../src/lib/events.ts";
import { evidence, type Saved } from "../src/lib/evidence.ts";
import { standings, type Evidence, type Marks } from "../src/lib/guide.ts";
import { dueForReview, estimateKind, retainedAfter, HALF_LIFE_DAYS } from "../src/lib/learner.ts";
import { isSpecificTag, misconceptionSummary, misconceptionTag } from "../src/lib/misconceptions.ts";
import { world, worlds } from "../src/domains/index.ts";

const ai = world("ai")!;
const place = (slug: string) => ai.places.find((p) => p.slug === slug)!;
const nothing: Saved = { done: [], seen: [], checks: {}, placed: [], tried: {}, marks: {}, solved: {}, runs: {} };
const ev = (partial: Partial<EvidenceEvent> & Pick<EvidenceEvent, "id" | "slug" | "kind" | "outcome">): EvidenceEvent =>
  ({ at: "2026-01-01T00:00:00.000Z", misses: 0, ...partial });

/** A progress file from before the log: marks, a legacy check, a solved challenge. */
const v1: Progress = {
  done: ["vectors"], seen: ["vectors"],
  checks: { matrices: { right: 1, of: 2, on: "2025-06-01" } },
  solved: { "nothing-in-common": "2025-06-02" }, runs: {},
  marks: { vectors: { questions: { score: 1, misses: 0, on: "2025-06-01" }, calculation: { score: 0.6, misses: 1, on: "2025-06-01" }, code: { score: 1, misses: 0, on: "2025-06-03" } } },
  placed: [], tried: {}, goals: {}, steps: {},
};
const v1Text = JSON.stringify({ format: FORMAT, saved: "2025-06-04", ...v1 });

test("a v1 file migrates to seed events and identical marks and standings", () => {
  const loaded = parse(v1Text);
  assert.ok(loaded.events?.length);
  assert.ok(loaded.events!.every((e) => e.seed));
  // The folded log gives back the marks, plus the legacy check as questions.
  assert.deepEqual(foldEvents(loaded.events!), {
    ...v1.marks,
    matrices: { questions: { score: 0.5, misses: 1, on: "2025-06-01" } },
  });
  const before = standings(ai.places, evidence("ai", ai.places, { ...nothing, ...v1 } as Saved));
  const after = standings(ai.places, evidence("ai", ai.places, { ...nothing, ...loaded } as Saved));
  assert.deepEqual([...after], [...before]);
  // Seeding again, or merging the file with itself, changes nothing.
  assert.deepEqual(seedEvents(v1.marks!, v1.checks), loaded.events);
  assert.deepEqual(merge(loaded, parse(v1Text)).events, loaded.events);
});

test("folding seeds gives the marks they came from", () => {
  const marks: Marks = {
    vectors: { questions: { score: 0.4, misses: 2, on: "2026-01-02" }, code: { score: 0, misses: 3, on: "2026-01-03" } },
    matrices: { prediction: { score: 1, misses: 0, on: "2026-02-01" } },
  };
  assert.deepEqual(foldEvents(seedEvents(marks)), marks);
  // A solved challenge resolved to its lesson seeds only where no mark stands.
  const solved = seedEvents(marks, {}, { vectors: "2026-01-04", matrices: "2026-01-04" });
  assert.equal(foldEvents(solved).vectors.challenge!.score, 1);
  assert.equal(foldEvents(solved).matrices.challenge!.score, 1);
});

test("the latest attempt wins the fold, and quiz picks never set a mark", () => {
  const log = [
    ev({ id: "a", slug: "vectors", kind: "questions", outcome: 1, at: "2026-01-01T10:00:00.000Z" }),
    ev({ id: "b", slug: "vectors", kind: "questions", outcome: 0, misses: 1, item: 0, choice: 1, tag: "item:vectors:q0:c1", at: "2026-02-01T10:00:00.000Z" }),
    ev({ id: "c", slug: "vectors", kind: "calculation", outcome: 0.6, misses: 1, miss: true, at: "2026-02-01T11:00:00.000Z" }),
    ev({ id: "d", slug: "vectors", kind: "calculation", outcome: 0.6, misses: 1, at: "2026-02-01T12:00:00.000Z" }),
  ];
  assert.deepEqual(foldEvents(log), {
    vectors: {
      questions: { score: 1, misses: 0, on: "2026-01-01" },
      calculation: { score: 0.6, misses: 1, on: "2026-02-01" },
    },
  });
});

test("merging logs never loses an attempt and is idempotent", () => {
  const a = [ev({ id: "1", slug: "vectors", kind: "code", outcome: 1 }), ev({ id: "2", slug: "vectors", kind: "code", outcome: 0, misses: 1, miss: true, at: "2026-01-02T00:00:00.000Z" })];
  const b = [ev({ id: "2", slug: "vectors", kind: "code", outcome: 0, misses: 1, miss: true, at: "2026-01-02T00:00:00.000Z" }), ev({ id: "3", slug: "matrices", kind: "questions", outcome: 0.6, misses: 1, at: "2026-01-03T00:00:00.000Z" })];
  const both = mergeEvents(a, b);
  assert.deepEqual(both.map((e) => e.id), ["1", "2", "3"]);
  assert.deepEqual(mergeEvents(b, a), both);
  assert.deepEqual(mergeEvents(both, b), both);
  assert.deepEqual(mergeEvents(both, both), both);
});

test("pruning caps the log and never changes the folded marks", () => {
  const log: EvidenceEvent[] = [...seedEvents({ vectors: { questions: { score: 1, misses: 0, on: "2024-01-01" } } })];
  for (let i = 0; i < MAX_EVENTS + 500; i++)
    log.push(ev({
      id: `e${i}`, slug: i % 2 ? "vectors" : "matrices", kind: "code",
      outcome: i % 3 ? 1 : 0, misses: i % 3 ? 0 : 1,
      at: new Date(Date.UTC(2025, 0, 1) + i * 3600000).toISOString(),
    }));
  const pruned = pruneEvents(log);
  assert.ok(pruned.length <= MAX_EVENTS, `${pruned.length} over the cap`);
  assert.deepEqual(foldEvents(pruned), foldEvents(log));
  assert.ok(pruned.some((e) => e.seed), "the seed survives pruning");
  assert.deepEqual(pruneEvents(pruned), pruned);
});

test("retention decays monotonically with time unshown", () => {
  assert.equal(retainedAfter(0.8, 0), 0.8);
  assert.ok(Math.abs(retainedAfter(0.8, HALF_LIFE_DAYS) - 0.4) < 1e-9);
  const kept = [0, 7, 30, 90, 365].map((d) => retainedAfter(0.9, d));
  assert.deepEqual([...kept].sort((a, b) => b - a), kept);
  assert.ok(kept.at(-1)! > 0);
});

test("uncertainty shrinks as evidence accumulates", () => {
  const once = estimateKind([ev({ id: "1", slug: "vectors", kind: "code", outcome: 1 })], "vectors", "code");
  const often = estimateKind(
    Array.from({ length: 10 }, (_, i) => ev({ id: `${i}`, slug: "vectors", kind: "code", outcome: 1, at: `2026-01-${String(i + 1).padStart(2, "0")}T00:00:00.000Z` })),
    "vectors", "code",
  );
  const none = estimateKind([], "vectors", "code");
  assert.equal(none.strength, 0.5);
  assert.ok(once.uncertainty < none.uncertainty);
  assert.ok(often.uncertainty < once.uncertainty);
  assert.ok(often.strength > once.strength && often.strength < 1);
  assert.ok(often.effective > once.effective);
  // A miss is a failure even though its outcome is the preserved score.
  const missed = estimateKind([ev({ id: "m", slug: "vectors", kind: "code", outcome: 0.6, misses: 1, miss: true })], "vectors", "code");
  assert.ok(missed.strength < 0.5);
});

const shown = (on: string): Evidence => ({
  marks: { vectors: Object.fromEntries(place("vectors").shows.map((k) => [k, { score: 1, misses: 0, on }])) },
  seen: ["vectors"], placed: [], tried: [],
});

test("review is due after fading, not straight after showing", () => {
  const fresh = dueForReview(ai.places, shown("2026-01-01"), seedEvents(shown("2026-01-01").marks), "2026-01-08T00:00:00.000Z");
  assert.deepEqual(fresh, []);
  const stale = dueForReview(ai.places, shown("2026-01-01"), seedEvents(shown("2026-01-01").marks), "2026-07-01T00:00:00.000Z");
  assert.equal(stale.length, 1);
  assert.equal(stale[0].slug, "vectors");
  assert.equal(stale[0].lastShown, "2026-01-01");
  assert.equal(stale[0].demonstrated, 1);
  assert.ok(stale[0].retained < 0.5);
  // Standings themselves do not move: review is an overlay, not a demotion.
  assert.equal(standings(ai.places, shown("2026-01-01")).get("vectors")!.state, "mastered");
  // Finished or placed without marks: nothing demonstrated, nothing due.
  const assumed: Evidence = { marks: {}, seen: ["vectors"], placed: ["vectors"], tried: [], finished: ["vectors"] };
  assert.deepEqual(dueForReview(ai.places, assumed, [], "2027-01-01T00:00:00.000Z"), []);
  // Old marks with no log at all are still estimated, via seed fill-in.
  assert.equal(dueForReview(ai.places, shown("2025-01-01"), [], "2026-01-01T00:00:00.000Z")[0]?.slug, "vectors");
});

test("due lessons are ordered by urgency", () => {
  const marks: Marks = {};
  for (const [slug, on] of [["vectors", "2026-03-01"], ["probability", "2025-01-01"]] as const)
    marks[slug] = Object.fromEntries(place(slug).shows.map((k) => [k, { score: 1, misses: 0, on }]));
  const e: Evidence = { marks, seen: ["vectors", "probability"], placed: [], tried: [] };
  const due = dueForReview(ai.places, e, seedEvents(marks), "2026-07-01T00:00:00.000Z");
  assert.deepEqual(due.map((d) => d.slug), ["probability", "vectors"]);
  assert.ok(due[0].urgency > due[1].urgency);
});

test("export writes v2 with the log, and both formats round-trip", () => {
  const withLog: Progress = { ...v1, events: seedEvents(v1.marks!, v1.checks) };
  const text = write(withLog, "2026-01-02");
  assert.equal(JSON.parse(text).format, FORMAT2);
  assert.deepEqual(parse(text), withLog);
  // A v1 file imported, then exported, keeps its seeded history.
  const migrated = parse(v1Text);
  assert.deepEqual(parse(write(migrated, "2026-01-02")).events, migrated.events);
  // Merging a v1 file into a v2 state unions the logs and keeps the best mark.
  const here: Progress = { ...nothing, marks: { vectors: { questions: { score: 0.4, misses: 2, on: "2026-01-01" } } }, events: [ev({ id: "new", slug: "vectors", kind: "questions", outcome: 0.4, misses: 2, at: "2026-01-01T00:00:00.000Z" })] };
  const both = merge(here, migrated);
  assert.ok(both.events!.some((e) => e.id === "new"));
  assert.ok(both.events!.some((e) => e.seed));
  assert.equal(both.marks!.vectors.questions!.score, 1);
  assert.deepEqual(merge(both, migrated), both);
  // A damaged log is refused like any other damaged progress.
  assert.throws(() => parse(JSON.stringify({ format: FORMAT2, done: [], seen: [], checks: {}, solved: {}, runs: {}, events: [{ id: 1 }] })), /damaged/);
  assert.throws(() => parse(JSON.stringify({ format: FORMAT2, done: [], seen: [], checks: {}, solved: {}, runs: {}, events: [ev({ id: "x", slug: "vectors", kind: "code", outcome: 2 })] })), /damaged/);
});

test("wrong answers get a tag, specific where the content allows", () => {
  assert.equal(
    misconceptionTag({ slug: "vectors", item: 0, choice: 1, option: "Nothing changes, ever", why: "The result moves." }),
    "shape:absolute",
  );
  assert.equal(
    misconceptionTag({ slug: "vectors", item: 2, choice: 0, option: "15", why: "The total was stored." }),
    "item:vectors:q2:c0",
  );
  const summary = misconceptionSummary([
    ev({ id: "1", slug: "matrices", kind: "calculation", outcome: 0, misses: 1, miss: true, tag: "shape:direction", at: "2026-06-01T00:00:00.000Z" }),
    ev({ id: "2", slug: "matrices", kind: "calculation", outcome: 0, misses: 2, miss: true, tag: "shape:direction", at: "2026-06-02T00:00:00.000Z" }),
    ev({ id: "3", slug: "matrices", kind: "questions", outcome: 0, misses: 1, item: 0, choice: 1, tag: "item:matrices:q0:c1", at: "2026-06-03T00:00:00.000Z" }),
    ev({ id: "4", slug: "matrices", kind: "questions", outcome: 0, misses: 1, item: 0, choice: 1, tag: "item:matrices:q0:c1", at: "2025-01-01T00:00:00.000Z" }),
  ], ai.places, { now: "2026-06-10T00:00:00.000Z" });
  assert.equal(summary.length, 2);
  // Calculation leans on dot-product; questions repair at their own lesson.
  assert.deepEqual(summary[0], { slug: "matrices", kind: "calculation", tag: "shape:direction", count: 2, lastAt: "2026-06-02T00:00:00.000Z", repair: "dot-product" });
  assert.equal(summary[1].repair, "matrices");
  assert.equal(summary[1].count, 1, "the old occurrence is outside the window");
});

test("tag coverage over the whole catalogue is measured, not assumed", () => {
  const seen = new Set<string>();
  let total = 0, specific = 0;
  for (const w of worlds()) for (const e of w.lessons.values()) {
    if (seen.has(e.key)) continue;
    seen.add(e.key);
    e.lesson.quiz.forEach((q, item) => q.options.forEach((option, choice) => {
      if (choice === q.answer) return;
      total++;
      const tag = misconceptionTag({ slug: e.key, item, choice, option, why: q.why, mistakes: e.lesson.detail?.mistakes, terms: e.lesson.idea?.words.map((x) => x.term) });
      assert.ok(tag.length > 0);
      if (isSpecificTag(tag)) specific++;
    }));
  }
  assert.ok(total > 0);
  // Honest floor: a substantial minority are named; the rest are item tags.
  assert.ok(specific / total > 0.25, `only ${specific}/${total} distractors got a specific tag`);
  assert.ok(specific < total, "coverage is partial, and the test says so");
});
