import assert from "node:assert/strict";
import { test } from "node:test";
import { merge, parse, write, type Progress } from "../src/lib/backup.ts";
import { basis, layout, leadsTo, reach } from "../src/lib/graph.ts";
import { world } from "../src/domains/index.ts";
import { evidence, visited, type Saved } from "../src/lib/evidence.ts";

const LESSONS = world("ai")!.places.filter((p) => p.kind === "lesson");

const run = (id: number, v: string) => ({ id, params: { lr: 0.1 }, settings: [["Rate", "0.1"]] as [string, string][], results: [["Loss", v]] as [string, string][] });
const some: Progress = { done: ["vectors"], seen: ["vectors"], checks: { vectors: { right: 1, of: 2, on: "2026-01-01" } }, solved: { "nothing-in-common": "2026-01-01" }, runs: { vectors: [run(1, "3")] } };

test("a saved file gives back the same progress", () => assert.deepEqual(parse(write(some, "2026-01-02")), { ...some, marks: {}, placed: [], tried: {}, goals: {}, steps: {} }));

test("damaged and foreign files are refused", () => {
  assert.throws(() => parse("hello"), /cannot be read/);
  assert.throws(() => parse("[]"), /not a progress file/);
  assert.throws(() => parse(JSON.stringify({ format: "nudge-progress-1", done: [1], seen: [], checks: {}, solved: {}, runs: {} })), /damaged/);
  assert.throws(() => parse(JSON.stringify({ ...some, format: "nudge-progress-1", runs: { vectors: [{ id: 1 }] } })), /damaged/);
});

test("loading adds to what is here, keeps the best result and no doubles", () => {
  const here: Progress = { done: ["matrices"], seen: [], checks: { vectors: { right: 2, of: 2, on: "2026-02-01" } }, solved: {}, runs: { vectors: [run(1, "3"), run(2, "4")] } };
  const both = merge(here, some);
  assert.deepEqual([...both.done].sort(), ["matrices", "vectors"]);
  assert.equal(both.checks.vectors.right, 2);
  assert.equal(both.runs.vectors.length, 2);
  assert.deepEqual(merge(both, some), both);
  const m = (score: number) => ({ vectors: { code: { score, misses: 0, on: "2026-01-01" } } });
  const marked = merge({ ...some, marks: m(1), placed: ["matrices"], tried: { "lab-agent": [1] }, goal: "agents" }, { ...some, marks: { ...m(0.4), matrices: m(1).vectors }, placed: ["vectors"], tried: { "lab-agent": [2] }, goal: "gans" });
  assert.equal(marked.marks!.vectors.code!.score, 1);
  assert.ok(marked.marks!.matrices);
  assert.deepEqual([marked.placed, marked.tried, marked.goal], [["matrices", "vectors"], { "lab-agent": [1, 2] }, "agents"]);
  assert.deepEqual(parse(write(marked, "2026-01-02")), marked);
  const many = merge(here, { ...some, runs: { vectors: [5, 6, 7, 8, 9].map((v) => run(v, String(v))) } }).runs.vectors;
  assert.deepEqual(many.map((r) => r.id), [1, 2, 3, 4, 5, 6]);
  assert.equal(many[5].results[0][1], "4");
});

test("the map puts every lesson right of what it needs, and nothing on top of anything", () => {
  const spots = new Map(layout(LESSONS).map((s) => [s.slug, s]));
  assert.equal(new Set([...spots.values()].map((s) => `${s.col}|${s.row}`)).size, LESSONS.length);
  for (const l of LESSONS) for (const n of l.needs ?? []) assert.ok(spots.get(n)!.col < spots.get(l.slug)!.col);
});

test("ways through the lessons", () => {
  assert.ok(basis(LESSONS, "transformers").includes("vectors"));
  assert.ok(reach(LESSONS, "vectors").includes("transformers"));
  assert.ok(leadsTo(LESSONS, "overfitting").includes("regularization"));
});

const nothing: Saved = { done: [], seen: [], checks: {}, placed: [], tried: {}, marks: {}, solved: {}, runs: {} };
const ai = world("ai")!.places;

test("progress from before there were domains still counts", () => {
  const e = evidence("ai", ai, { ...nothing, ...some, checks: some.checks } as Saved);
  assert.deepEqual(e.seen, ["vectors"]);
  assert.equal(e.marks.vectors.questions!.score, 0.5);
  assert.equal(e.marks["dot-product"].challenge!.score, 1);
});

test("what was shown counts wherever a lesson is shared, but a visit only where it took place", () => {
  const shared = ai.map((p) => (p.slug === "probability" ? p : { ...p, home: "other", slug: `other:${p.slug}`, needs: [] }));
  const m = { questions: { score: 1, misses: 0, on: "" } };
  const p = { ...nothing, marks: { probability: m, vectors: m }, seen: ["vectors", "probability", "other:matrices", "other>probability"] };
  const there = evidence("other", shared, p);
  assert.deepEqual(there.seen, ["other:matrices", "probability"]);
  assert.deepEqual(Object.keys(there.marks), ["probability"]);
  assert.deepEqual(evidence("ai", ai, p).seen, ["vectors", "probability"]);
  assert.deepEqual(visited(p.seen, "ai"), ["other", "ai"]);
});
