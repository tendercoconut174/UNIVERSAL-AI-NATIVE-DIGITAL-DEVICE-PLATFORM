import assert from "node:assert/strict";
import { test } from "node:test";
import { CASES, ILLNESSES, patient, startOf } from "../src/domains/ai/lib/clinic.ts";
import { ai } from "../src/domains/ai/index.ts";

/** For every case: a change that really cures it. */
const CURES: Record<string, Record<string, number | boolean>> = {
  fitting: { more: true }, gradients: { skip: true }, imbalance: { even: true }, leakage: { drop: true }, shift: { retrain: true }, forgetting: { replay: 50 },
  saturation: { root: true }, calibration: { temp: true }, rounding: { rows: true }, hallucination: { teach: true }, hacking: { fair: true },
};
const known = new Set(ai.courses.flatMap((l) => l.lessons.map((x) => x.slug)));

for (const c of CASES) test(`${c.id}: sick at first, healthy after the cure`, () => {
  const start = startOf(c);
  assert.equal(c.examine(start).healthy, false);
  assert.equal(c.examine({ ...start, ...CURES[c.id] }).healthy, true);
  c.lessons.forEach((s) => assert.ok(known.has(s), `no lesson ${s}`));
});

test("mystery patients cover every illness, and each shows its sign", () => {
  const met = new Set<string>();
  for (let i = 1; i <= 30; i++) {
    const p = patient(i);
    met.add(p.ill);
    if (p.ill === "well") assert.ok(p.right[1] > 0.85, `${i} ${p.right}`);
    if (p.ill === "labels") assert.ok(p.right[1] < 0.62, `${i} ${p.right}`);
    if (p.ill === "over") assert.ok(p.fresh[89] > 3 * p.seen[89], `${i} ${p.seen[89]} ${p.fresh[89]}`);
    if (p.ill === "fast") assert.ok(p.seen[89] > 0.5, `${i} ${p.seen[89]}`);
    if (p.ill === "slow") assert.ok(p.seen[89] > 0.4 && p.seen[89] < p.seen[60], `${i}`);
  }
  assert.equal(met.size, Object.keys(ILLNESSES).length);
});
