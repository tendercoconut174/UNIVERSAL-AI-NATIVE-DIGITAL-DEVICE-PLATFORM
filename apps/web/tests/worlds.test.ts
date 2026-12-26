import assert from "node:assert/strict";
import { test } from "node:test";
import { mean, range, rng, std, transpose } from "../src/domains/ai/lib/ml.ts";
import { apart, jepaStep, known, look, makeJepa, move, picture, readPlace, type Rules } from "../src/domains/ai/lib/jepa.ts";
import { average, deliver, HOUSES, type Part, type Robot } from "../src/domains/ai/lib/robot.ts";
import { backprop, weights } from "../src/domains/ai/lib/tensor.ts";

test("the guard passes back the right slopes", () => {
  const z = weights(6, 3, rng(2), 0.7);
  backprop(apart(z));
  z.v.forEach((old, i) => {
    z.v[i] = old + 1e-5; const up = apart(z).v[0];
    z.v[i] = old - 1e-5; const down = apart(z).v[0];
    z.v[i] = old;
    assert.ok(Math.abs((up - down) / 2e-5 - z.g[i]) < 1e-6);
  });
});

test("a guarded JEPA finds the ball, an unguarded one with a single encoder collapses", () => {
  const run = (o: Partial<Rules>) => {
    const rules: Rules = { goal: "summary", dim: 4, slow: true, guard: true, told: true, flicker: 0.05, lr: 0.003, ...o };
    const m = makeJepa(rules, 1);
    for (let i = 0; i < 300; i++) jepaStep(m, rules);
    const r = rng(9);
    const moves = range(200).map(() => move(r));
    const Z = look(m.eye, moves.map((q) => picture(q.x, q.y, rules.flicker, r)));
    const at = moves.map((q) => [q.x, q.y]);
    return { spread: mean(transpose(Z).map(std)), knows: known(Z.slice(100), at.slice(100), readPlace(Z.slice(0, 100), at.slice(0, 100))) };
  };
  const [good, bad] = [run({}), run({ slow: false, guard: false })];
  assert.ok(good.spread > 0.8 && good.knows > 0.8, JSON.stringify(good));
  assert.ok(bad.spread < 0.15, JSON.stringify(bad));
});

test("the robot delivers in every building with a full loop, and fails without memory", () => {
  const all: Part[] = ["look", "remember", "plan", "act", "check"];
  const rate = (house: string, o: Partial<Robot>) => { const r = rng(3); return average(range(20).map(() => +deliver(HOUSES[house], { parts: all, planner: "search", sight: 1, slip: 0, phone: false, ...o }, r).done)); };
  for (const h of Object.keys(HOUSES)) {
    assert.equal(HOUSES[h].length, 99);
    assert.equal(rate(h, {}), 1, h);
    assert.equal(rate(h, { parts: all.filter((p) => p !== "remember") }), 0, h);
  }
  assert.ok(rate("rooms", { slip: 0.2 }) > rate("rooms", { slip: 0.2, parts: all.slice(0, 4) }) + 0.5);
});
