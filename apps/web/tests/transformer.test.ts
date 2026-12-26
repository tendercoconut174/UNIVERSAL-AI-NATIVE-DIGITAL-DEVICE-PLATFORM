import assert from "node:assert/strict";
import { test } from "node:test";
import { normal, range, rng } from "../src/domains/ai/lib/ml.ts";
import { STORY, words } from "../src/domains/ai/lib/story.ts";
import { attend, backprop, bend, level, miss, plus, times, weigh, weights, type Tensor } from "../src/domains/ai/lib/tensor.ts";
import { gptLoss, gptStep, loads, makeGpt, optimizer, Reader, runGpt, type Plan } from "../src/domains/ai/lib/transformer.ts";
import { surprise } from "../src/domains/ai/lib/tensor.ts";

/** Compares the slopes from backpropagation with slopes measured by moving one number at a time. */
function check(ps: Tensor[], loss: () => Tensor, every: number) {
  ps.forEach((p) => p.g.fill(0));
  backprop(loss());
  for (const p of ps) for (let i = 0; i < p.v.length; i += every) {
    const old = p.v[i];
    p.v[i] = old + 1e-5; const up = loss().v[0];
    p.v[i] = old - 1e-5; const down = loss().v[0];
    p.v[i] = old;
    const slope = (up - down) / 2e-5;
    assert.ok(Math.abs(slope - p.g[i]) < 1e-5 * (1 + Math.abs(slope)), `measured ${slope}, got ${p.g[i]}`);
  }
}
const plan: Plan = { vocab: 7, dim: 8, heads: 2, layers: 2, span: 5, seed: 3 };
const ids = [1, 2, 3, 4, 5, 6, 0, 2, 2, 1];
const next = [2, 3, 4, 5, 6, 0, 2, 2, 1, 4];

test("every operation passes back the right slopes", () => {
  const r = rng(1);
  const [a, b, g, row] = [weights(4, 6, r), weights(6, 6, r), weights(1, 6, r, 1), weights(1, 6, r)];
  const goal = Float64Array.from(range(24).map(() => normal(r)));
  check([a, b, g, row], () => miss(level(bend(plus(times(a, b), row), "tanh"), g), goal), 1);
  check([a, b], () => { const x = times(a, b); return weigh(attend(x, a, x, 2, 2, false).out, (i, j) => goal[i * 6 + j]); }, 1);
});

test("the whole transformer passes back the right slopes, also with parts left out and with experts", () => {
  for (const extra of [{}, { skip: false }, { norm: false }, { places: false }, { experts: 3, top: 2 }]) {
    const m = makeGpt({ ...plan, ...extra });
    check(m.all, () => surprise(runGpt(m, ids).scores, next), 11);
  }
});

test("reading with a cache gives the same answer as reading everything again, for less work", () => {
  for (const extra of [{}, { experts: 4, top: 2 }, { norm: false, places: false }]) {
    const m = makeGpt({ ...plan, ...extra });
    const cached = new Reader(m);
    let again = 0;
    for (let n = 1; n <= 5; n++) {
      const quick = cached.read(ids[n - 1]);
      const full = runGpt(m, ids.slice(0, n), 5).scores;
      quick.forEach((v, j) => assert.ok(Math.abs(v - full.v[(n - 1) * 7 + j]) < 1e-9));
      const slow = new Reader(m);
      ids.slice(0, n).forEach((i) => slow.read(i));
      again += slow.work;
    }
    assert.ok(cached.work < again / 2);
  }
});

test("no token sees a later one, or another text", () => {
  const m = makeGpt(plan);
  const a = runGpt(m, ids).scores;
  const b = runGpt(m, [...ids.slice(0, 4), 0, ...ids.slice(5)]).scores;
  range(70).forEach((i) => { if (Math.floor(i / 7) !== 4) assert.equal(a.v[i], b.v[i]); });
});

test("a small transformer learns the story", () => {
  const t = words(STORY);
  const vocab = [...new Set(t)];
  const text = t.map((w) => vocab.indexOf(w));
  const m = makeGpt({ vocab: vocab.length, dim: 16, heads: 2, layers: 1, span: 12, seed: 1 });
  const s = optimizer(m);
  const before = gptLoss(m, text);
  const r = rng(1);
  for (let i = 0; i < 120; i++) gptStep(m, s, text, { lr: 0.01, batch: 6 }, r);
  const after = gptLoss(m, text);
  assert.ok(before > 6 && after < 3.5, `${before} to ${after}`);
});

test("the balance cost spreads the work over the experts", () => {
  const t = words(STORY);
  const vocab = [...new Set(t)];
  const text = t.map((w) => vocab.indexOf(w));
  const worst = [0, 0.1].map((balance) => {
    const m = makeGpt({ vocab: vocab.length, dim: 16, heads: 2, layers: 1, span: 12, seed: 1, experts: 4, top: 1 });
    const s = optimizer(m);
    const r = rng(1);
    for (let i = 0; i < 120; i++) gptStep(m, s, text, { lr: 0.01, batch: 6, balance }, r);
    return Math.max(...loads(runGpt(m, text.slice(0, 480)).looks[0].share!));
  });
  assert.ok(worst[1] < worst[0], worst.join());
  assert.ok(worst[1] < 0.4, worst.join());
});
