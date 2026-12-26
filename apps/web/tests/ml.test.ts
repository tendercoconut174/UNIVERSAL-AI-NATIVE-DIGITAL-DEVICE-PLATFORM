import assert from "node:assert/strict";
import { test } from "node:test";
import * as ml from "../src/domains/ai/lib/ml.ts";

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not close to ${b}`);

test("backpropagation matches a numerical gradient, for every activation", () => {
  for (const act of ["tanh", "sigmoid", "gelu", "linear", "relu"] as const) {
    const net = ml.makeNet([2, 4, 3, 1], act, 3);
    net.B.forEach((b) => b.fill(0.1)); // keeps ReLU away from its kink at exactly 0
    const x = [0.3, -0.7];
    const loss = () => ml.crossEntropy(ml.predict(net, x), 1);
    const t = ml.forward(net, x);
    const g = ml.flatten(ml.backward(net, t, [ml.predict(net, x) - 1]));
    const w = ml.flatten(net);
    w.forEach((_, i) => {
      const at = (d: number) => { const v = [...w]; v[i] += d; ml.unflatten(net, v); return loss(); };
      const numeric = (at(1e-5) - at(-1e-5)) / 2e-5;
      ml.unflatten(net, w);
      near(g[i], numeric, 1e-5);
    });
  }
});

test("a small network learns shapes a line cannot separate", () => {
  for (const shape of ["xor", "circle", "moons"] as const) {
    const pts = ml.dataset(shape, 160, 0.02, 1);
    const net = ml.makeNet([2, 8, 8, 1], "tanh", 2);
    const s = ml.optInit(ml.flatten(net).length);
    const r = ml.rng(1);
    for (let i = 0; i < 120; i++) ml.trainEpoch(net, s, pts.map((p) => ({ x: [p.x, p.y], y: p.c })), { opt: "adam", lr: 0.02 }, r);
    const right = pts.filter((p) => (ml.predict(net, [p.x, p.y]) > 0.5 ? 1 : 0) === p.c).length / pts.length;
    assert.ok(right > 0.95, `${shape}: ${right}`);
  }
});

test("every optimizer reduces a simple bowl", () => {
  for (const name of ["sgd", "momentum", "rmsprop", "adam", "adamw"] as const) {
    const w = [2, -1];
    const s = ml.optInit(2);
    for (let i = 0; i < 400; i++) ml.optStep(name, w, [2 * w[0], 10 * w[1]], s, 0.02);
    assert.ok(Math.hypot(...w) < 0.1, `${name}: ${w}`);
  }
});

test("linear algebra", () => {
  assert.deepEqual(ml.matmul([[1, 2], [3, 4]], [[0, 1], [1, 0]]), [[2, 1], [4, 3]]);
  const x = ml.solve([[2, 1], [1, 3]], [3, 5]);
  near(x[0], 0.8); near(x[1], 1.4);
  const [e] = ml.topEigen([[2, 1], [1, 2]], 1);
  near(e.value, 3);
  const M = [[1, 2, 3], [2, 4, 6], [1, 0, 1]];
  ml.lowRank(M, 2).flat().forEach((v, i) => near(v, M.flat()[i], 1e-6));
});

test("polynomials are recovered, and a penalty shrinks them", () => {
  const xs = ml.range(20).map((i) => i / 10 - 1);
  const w = ml.polyfit(xs, xs.map((x) => 1 - 2 * x + 3 * x * x), 2);
  near(w[0], 1, 1e-4); near(w[1], -2, 1e-4); near(w[2], 3, 1e-4);
  assert.ok(ml.norm(ml.polyfit(xs, xs, 5, 10)) < ml.norm(ml.polyfit(xs, xs, 5, 0)));
});

test("trees, forests, neighbours and margins classify", () => {
  const xor = ml.dataset("xor", 200, 0, 4);
  const tree = ml.growTree(xor, 6);
  assert.ok(xor.every((p) => Math.round(ml.askTree(tree, p.x, p.y)) === p.c));
  const forest = ml.growForest(xor, 25, 6, 1);
  assert.ok(xor.filter((p) => (ml.mean(forest.map((t) => ml.askTree(t, p.x, p.y))) > 0.5 ? 1 : 0) === p.c).length > 190);
  assert.equal(ml.knn(xor, xor[0].x, xor[0].y, 1).p, xor[0].c);
  const m = ml.linearSvm([{ x: 1, y: 0, c: 1 }, { x: -1, y: 0, c: 0 }], 10);
  near(m.w[0], 1, 0.05); near(m.b, 0, 0.05); // margin of exactly 1 on each side
});

test("softmax, entropy and attention", () => {
  near(ml.sum(ml.softmax([1, 2, 900])), 1);
  near(ml.entropy([0.5, 0.5]), 1);
  const X = [[1, 0], [0, 1], [1, 1]];
  const a = ml.attention(X, X, X, true);
  assert.deepEqual(a.weights[0], [1, 0, 0]);
  a.weights.forEach((row) => near(ml.sum(row), 1));
});

test("convolution, pooling and quantization", () => {
  assert.deepEqual(ml.convolve([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[1, 0], [0, -1]]), [[-4, -4], [-4, -4]]);
  assert.deepEqual(ml.pool([[1, 2], [3, 4]], 2, "max"), [[4]]);
  const v = [-1, -0.3, 0.2, 0.9];
  const { q, step } = ml.quantize(v, 8);
  q.forEach((x, i) => near(x, v[i], step / 2 + 1e-9));
});

test("byte-pair merges and next-token probabilities", () => {
  const { merges } = ml.learnMerges("low low low lower lowest", 3);
  assert.equal(ml.tokenize("low", merges).join(""), "_low");
  assert.equal(ml.tokenize("low", merges).length, 1);
  const m = ml.trainNGram("the cat sat the cat ran".split(" "), 2);
  const p = ml.nextToken(m, ["the"]);
  assert.equal(p[0].token, "cat");
  near(ml.sum(p.map((t) => t.p)), 1);
});

test("lasso drives useless weights to exactly zero, ridge-free it finds the true ones", () => {
  const r = ml.rng(3);
  const X = ml.range(80).map(() => [ml.normal(r), ml.normal(r), ml.normal(r)]);
  const y = X.map((x) => 2 * x[0] - x[2]);
  const free = ml.lasso(X, y, 0);
  assert.ok(Math.abs(free[0] - 2) < 1e-6 && Math.abs(free[1]) < 1e-6 && Math.abs(free[2] + 1) < 1e-6);
  const shrunk = ml.lasso(X, y, 0.3);
  assert.equal(shrunk[1], 0);
  assert.ok(shrunk[0] < 2 && shrunk[0] > 1.4);
});

test("absolute error ignores an outlier that drags least squares away", () => {
  const xs = ml.range(11);
  const ys = xs.map((x) => (x === 10 ? 60 : 2 * x + 1));
  assert.ok(Math.abs(ml.robustLine(xs, ys, (e) => 1 / Math.max(1e-6, Math.abs(e))).w - 2) < 0.01);
  assert.ok(ml.robustLine(xs, ys, () => 1).w > 3);
});
