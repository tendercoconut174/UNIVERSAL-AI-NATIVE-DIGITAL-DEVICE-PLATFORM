import assert from "node:assert/strict";
import { test } from "node:test";
import { backward, coderEpoch, crossEntropy, dataset, decode, deepBackward, deepForward, deepStep, dot, encode, flatten, forward, inputBlame, makeCoder, makeDeep, makeNet, mean, normal, optInit, pca, range, rng, sigmoid, store, unflatten } from "../src/domains/ai/lib/ml.ts";

const near = (a: number, b: number, tolerance = 1e-5) => assert.ok(Math.abs(a - b) < tolerance, `${a} is not ${b}`);

test("the slope for a network's input matches a measured one", () => {
  const net = makeNet([3, 5, 2], "tanh", 4);
  const x = [0.3, -0.7, 0.2];
  const loss = (v: number[]) => { const o = forward(net, v).a[2]; return o[0] ** 2 + 3 * o[1]; };
  const t = forward(net, x);
  const g = inputBlame(net, backward(net, t, [2 * t.a[2][0], 3]));
  x.forEach((_, i) => { const [a, b] = [1e-5, -1e-5].map((e) => loss(x.map((v, j) => v + (i === j ? e : 0)))); near(g[i], (a - b) / 2e-5); });
});

test("slopes of very deep networks match measured ones, with and without shortcuts", () => {
  for (const skip of [false, true]) {
    const m = makeDeep(5, 4, skip, 3);
    const x = [0.4, -0.9];
    const w = flatten(m.net);
    const loss = (v: number[]) => { unflatten(m.net, v); return crossEntropy(sigmoid(deepForward(m, x).a.at(-1)![0]), 1); };
    unflatten(m.net, w);
    const t = deepForward(m, x);
    const g = flatten(deepBackward(m, t, sigmoid(t.a.at(-1)![0]) - 1));
    for (let i = 0; i < w.length; i += 7) near(g[i], (loss(w.map((v, j) => v + (i === j ? 1e-5 : 0))) - loss(w.map((v, j) => v - (i === j ? 1e-5 : 0)))) / 2e-5);
  }
});

test("shortcuts let a deep network learn", () => {
  const data = dataset("moons", 60, 0.08, 3).map((q) => ({ x: [q.x, q.y], y: q.c }));
  const [plain, short] = [false, true].map((skip) => { const m = makeDeep(20, 8, skip, 2); const s = optInit(flatten(m.net).length); let l = 0; for (let i = 0; i < 150; i++) l = deepStep(m, s, data, 0.05).loss; return l; });
  assert.ok(short < 0.05 && plain > 0.2, `${short} against ${plain}`);
});

test("principal components find the long direction, whichever table they work on", () => {
  const r = rng(1);
  const line = range(40).map(() => { const a = normal(r); return [3 * a + normal(r, 0, 0.1), 4 * a + normal(r, 0, 0.1)]; });
  const p = pca(line, 2);
  near(Math.abs(dot(p.axes[0], [0.6, 0.8])), 1, 1e-3);
  near(p.spread[0] + p.spread[1], p.total, 1e-6);
  const wide = range(6).map(() => range(20).map(() => normal(r)));
  const q = pca(wide, 5);
  near(q.spread.reduce((a, b) => a + b), q.total, 1e-6);
  near(dot(q.axes[0], q.axes[1]), 0, 1e-6);
});

test("an autoencoder rebuilds what a pull that is too strong makes it forget", () => {
  const r = rng(2);
  const X = range(60).map(() => { const a = r(); return range(8).map((i) => Math.exp(-((i - 7 * a) ** 2) / 2)); });
  const error = (beta?: number) => { const c = makeCoder(8, 10, 1, beta !== undefined, 3); const q = rng(4); for (let i = 0; i < 120; i++) coderEpoch(c, X, { lr: 0.02, beta }, q); return mean(X.map((x) => mean(decode(c, encode(c, x)).map((v, i) => (v - x[i]) ** 2)))); };
  const [plain, crushed] = [error(), error(20)];
  assert.ok(plain < 0.01 && crushed > 3 * plain, `${plain}, ${crushed}`);
});

test("short number formats round, vanish and overflow", () => {
  assert.equal(store(1 + 1e-4, 16), 1);
  assert.equal(store(70000, 16), Infinity);
  assert.equal(store(65504, 16), 65504);
  assert.equal(store(0.1, 32), Math.fround(0.1));
  assert.equal(store(1e-9, 16), 0);
});
