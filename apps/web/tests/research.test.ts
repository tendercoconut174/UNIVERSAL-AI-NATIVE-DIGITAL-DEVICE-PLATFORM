import assert from "node:assert/strict";
import { test } from "node:test";
import { matmul, mean, range, rng } from "../src/domains/ai/lib/ml.ts";
import { contest, copierStep, copyScore, cyclesFor, dreamStep, GOAL, headHabits, imagine, learnerPass, makeChip, makeCopier, makeDream, makeLearner, makeSparse, match, matches, mixtures, PASSES, phrase, plan, sparseStep, think, tick, world, type Keep, type State } from "../src/domains/ai/lib/research.ts";

test("two layers learn to copy, and need both of their heads for it", () => {
  const c = makeCopier(2, 1, 1);
  range(300).forEach(() => copierStep(c));
  const r = rng(9);
  const texts = range(30).map(() => phrase(r));
  assert.ok(copyScore(c.m, texts) > 0.95);
  for (const layer of [0, 1]) assert.ok(copyScore(c.m, texts, (l) => l === layer) < 0.4);
  const [first, second] = headHabits(c.m, texts);
  assert.ok(first.before > 2 * first.after && second.after > 2 * second.before);
});

test("a sparse autoencoder finds hidden directions only if being awake costs something", () => {
  const d = mixtures(5, 0.1, 2000, 1);
  const found = (price: number) => { const m = makeSparse(8, 2); range(3000).forEach(() => sparseStep(m, d.X, price)); return matches(m, d).filter((q) => q.close > 0.97).length; };
  assert.equal(found(0.35), 5);
  assert.ok(found(0) < 5);
});

test("rehearsal and springs protect the first job", () => {
  const first = (keep: Keep) => { const l = makeLearner(1); while (l.t < 3 * PASSES) learnerPass(l, { keep, memory: 20, hold: 1000 }); return l.table[2][0]; };
  assert.ok(first("nothing") < 0.5);
  assert.ok(first("replay") > 0.75);
  assert.ok(first("anchor") > 0.75);
});

test("tree search blocks, wins, and gets stronger with more games", () => {
  assert.equal(think([-1, -1, 0, 0, 1, 0, 0, 0, 0], 1, 300, 1, rng(1))[0].move, 2);
  assert.equal(think([1, 1, 0, -1, -1, 0, 0, 0, 0], 1, 300, 1, rng(1))[0].move, 2);
  assert.ok(match(20, 800, 1, 5) > match(20, 5, 1, 5) + 0.3);
});

test("a learned model of the room is good enough to reach the goal", () => {
  const drive = (tries: number) => {
    const d = makeDream(tries, 3, 1);
    range(1500).forEach(() => dreamStep(d));
    const r = rng(51);
    let s: State = [-0.75, -0.65, 0, 0];
    let n = 0;
    while (Math.hypot(s[0] - GOAL[0], s[1] - GOAL[1]) >= 0.12 && n++ < 60) s = world(s, plan((q, u) => imagine(d, q, u), s, 4, 60, r).push, 3);
    return n;
  };
  assert.ok(drive(600) < 25);
  assert.ok(drive(20) > 40);
});

test("the grid of multipliers gives the true product in the predicted time", () => {
  const r = rng(3);
  const m = (a: number, b: number) => range(a).map(() => range(b).map(() => Math.round(r() * 8 - 4)));
  for (const [n, k] of [[2, 1], [4, 6], [6, 20]]) {
    const [W, X] = [m(n, n), m(k, n)];
    const c = makeChip(W, X);
    range(cyclesFor(n, k)).forEach(() => tick(c));
    assert.deepEqual(c.out.map((q) => q.map((v) => v + 0)), matmul(X, W).map((q) => q.map((v) => v + 0)));
    assert.equal(c.busy, n * n * k);
  }
});

test("exams measure the true skill, and picking the best attempt inflates it", () => {
  const o = { a: 0.9, b: 0.7, questions: 200, leak: 0, tries: 1, paired: true };
  const plain = contest(o, 300, 2);
  assert.ok(Math.abs(mean(plain.map((q) => q.a)) - 0.9) < 0.01 && Math.abs(mean(plain.map((q) => q.b)) - 0.7) < 0.01);
  assert.ok(mean(contest({ ...o, tries: 10 }, 300, 2).map((q) => q.b)) > 0.73);
});
