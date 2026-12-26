import assert from "node:assert/strict";
import { test } from "node:test";
import { CHALLENGES, firstNumber, solves } from "../src/curriculum/challenges.ts";
import { lesson } from "../src/curriculum/index.ts";

test("numbers are read from readouts as people read them", () => {
  assert.deepEqual(["5 of 5", "1,440", "38%", "3e-4", "-9.0 to 16.0 points", "× 3.81", "$0.22", "2.2, 62%"].map(firstNumber), [5, 1440, 38, 3e-4, -9, 3.81, 0.22, 2.2]);
  assert.ok(Number.isNaN(firstNumber("–")));
});

test("goals and rules both count", () => {
  const c = CHALLENGES.find((x) => x.id === "trust-the-test")!;
  const results: [string, string][] = [["If flagged, chance of being ill", "52%"]];
  assert.ok(solves(c, { params: { base: 1 }, results }));
  assert.ok(!solves(c, { params: { base: 5 }, results }));
  assert.ok(!solves(c, { params: { base: 1 }, results: [] }));
});

test("every challenge belongs to a lesson and keeps its own rules", () => {
  assert.equal(new Set(CHALLENGES.map((c) => c.id)).size, CHALLENGES.length);
  for (const c of CHALLENGES) {
    assert.ok(lesson(c.slug), c.id);
    const params = { ...c.start, ...c.solution };
    for (const q of c.rules ?? []) assert.ok(solves({ ...c, goals: [], rules: [q] }, { params, results: [] }), `${c.id}: the solution breaks the rule on ${q.set}`);
  }
});
