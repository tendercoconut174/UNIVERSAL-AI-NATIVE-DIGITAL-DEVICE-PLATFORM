import assert from "node:assert/strict";
import { test } from "node:test";
import { ratings } from "../src/domains/ai/lib/classical.ts";
import { alike, batchBest, batchLoss, borrowers, crossValidate, descendInBatches, fillIn, firstMap, guessByTaste, judgeWay, keptNeighbours, kernelScore, kernelSvm, leakTrial, leastSquares, manySided, mapStep, nearestRows, neighbourChances, plain, priceModel, rescale, runBandit, sales, scaler, selfAlike, survey, takeApart, townGuess, townOrders, typicalMiss, worthOf } from "../src/domains/ai/lib/methods.ts";
import { dataset, dot, mean, pca, range, softmax, sum } from "../src/domains/ai/lib/ml.ts";

/* The examples in the lessons, and the claims made about the labs. */
const near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);

test("many features: twins make a weight unreliable, not the forecast", () => {
  leastSquares([[1, 50, 10], [1, 70, 30], [1, 100, 10], [1, 60, 0]], [45, 51, 85, 58]).forEach((w, i) => near(w, [10, 0.8, -0.5][i], 1e-3));
  const [both, copy] = [priceModel(40, 0.99, "both"), priceModel(40, 0.99, "copy")];
  assert.ok(copy.swing > 5 * both.swing);
  near(copy.fresh, both.fresh, 0.03);
});

test("mini-batches: more steps for the same reading", () => {
  const loss = (batch: number, lr = 0.1) => batchLoss(descendInBatches(batch, lr, 2048).at(-1)!);
  assert.equal(descendInBatches(32, 0.1, 2048).length - 1, 64);
  assert.ok(loss(512) > 3 && loss(32) < batchLoss(batchBest()) + 0.01);
  assert.ok(!(loss(1, 0.6) < 100));
});

test("softmax: 2, 1, 0 become 67, 24 and 9 percent", () => assert.deepEqual(softmax([2, 1, 0]).map((p) => Math.round(100 * p)), [67, 24, 9]));

test("cross-validation holds every row back once, and its mean is steadier than one round", () => {
  const pts = plain(60, 1), all = range(20).map((s) => crossValidate(pts, 5, s + 1));
  const swing = (v: number[]) => Math.max(...v) - Math.min(...v);
  assert.equal(all[0].length, 5);
  assert.ok(swing(all.map((v) => v[0])) > 2 * swing(all.map(mean)));
});

test("leaks raise the score in the test and nowhere else", () => {
  const score = (leak: Parameters<typeof leakTrial>[0]) => { const r = range(12).map((s) => leakTrial(leak, 60, 200, s + 1)); return [mean(r.map((x) => x.test)), mean(r.map((x) => x.use))]; };
  near(score("none")[0], 0.5, 0.06);
  for (const leak of ["choose", "twice", "later"] as const) { const [t, u] = score(leak); assert.ok(t > 0.75, leak); near(u, 0.5, 0.05); }
});

test("scaling decides who is near", () => {
  const right = (how: Parameters<typeof scaler>[1], rich = false) => { const a = borrowers(200, 1, rich), q = borrowers(400, 2), s = scaler(a.X, how), X = rescale(a.X, s); return mean(rescale(q.X, s).map((x, i) => +(+(mean(nearestRows(X, x, 5).rows.map((k) => a.y[k])) > 0.5) === q.y[i]))); };
  assert.ok(right("none") < 0.6 && right("standard") > 0.85);
  assert.ok(right("minmax", true) < 0.7 && right("robust", true) > 0.85);
});

test("towns: columns of their own help until there are too many", () => {
  const miss = (towns: number, how: Parameters<typeof townGuess>[2]) => { const q = townOrders(towns, 2000, 2), g = townGuess(townOrders(towns, 400, 1), towns, how, 5); return typicalMiss(q.town.map((t) => g[t]), q.amount); };
  assert.ok(miss(20, "onehot") < miss(20, "number"));
  assert.ok(miss(200, "average") < miss(200, "onehot"));
});

test("gaps: the reason decides whether they can be repaired", () => {
  const off = (why: Parameters<typeof survey>[0], how: Parameters<typeof fillIn>[1]) => { const d = survey(why, 0.4); return mean(fillIn(d, how).map((p) => p.pay)) - mean(d.map((p) => p.pay)); };
  near(off("chance", "drop"), 0, 1);
  assert.ok(off("age", "drop") > 6 && Math.abs(off("age", "model")) < 1.5 && off("itself", "model") < -2);
});

test("kernels: the square of a dot product is a dot product in another space", () => {
  const up = ([a, b]: number[]) => [1, Math.SQRT2 * a, Math.SQRT2 * b, a * a, b * b, Math.SQRT2 * a * b];
  near(alike("square", 1, [1, 2], [3, 1]), 36);
  near(alike("square", 1, [1, 2], [3, 1]), dot(up([1, 2]), up([3, 1])));
  const fresh = (kind: "linear" | "square" | "rbf") => kernelScore(kernelSvm(dataset("circle", 100, 0.1, 3), 10, kind, 3), dataset("circle", 400, 0.1, 71));
  assert.ok(fresh("linear") < 0.7 && fresh("square") > 0.95 && fresh("rbf") > 0.95);
});

test("PCA and t-SNE: the marks, the shares and the kept neighbours", () => {
  const { axes, mid } = pca([[4, 5], [5, 4], [6, 6], [7, 8], [8, 7]], 1);
  assert.deepEqual([[4, 5], [6, 6], [8, 7]].map((x) => +Math.abs(dot(axes[0], x.map((v, j) => v - mid[j]))).toFixed(1)), [2.1, 0, 2.1]);
  const like = [1, 2, 5, 50].map((d) => Math.exp(-d * d / 2));
  assert.deepEqual(like.map((v) => Math.round((100 * v) / sum(like))), [82, 18, 0, 0]);
  const { X } = manySided("groups"), P = neighbourChances(X, 20);
  let m = firstMap(90);
  for (let i = 0; i < 400; i++) m = mapStep(m, P);
  const flat = pca(X, 2), Y = X.map((x) => flat.axes.map((a) => dot(a, x.map((v, j) => v - flat.mid[j]))));
  assert.ok(keptNeighbours(X, m.Y) > keptNeighbours(X, Y) + 0.1);
});

test("people of similar taste beat the average, until too little is known", () => {
  const miss = (share: number) => {
    const { full, seen } = ratings(share), hidden = full.flatMap((r, i) => r.flatMap((v, j) => (seen[i][j] ? [] : [{ v, i, j }])));
    const film = range(8).map((j) => mean(full.filter((_, i) => seen[i][j]).map((r) => r[j])));
    const rms = (f: (h: (typeof hidden)[0]) => number) => Math.sqrt(mean(hidden.map((h) => (f(h) - h.v) ** 2)));
    return [rms((h) => guessByTaste(full, seen, h.i, h.j, 3).guess), rms((h) => film[h.j])];
  };
  const [much, little] = [miss(0.7), miss(0.35)];
  assert.ok(much[0] < much[1] / 2 && little[0] > little[1]);
});

test("a series in parts: the six days, and the right rhythm", () => {
  const t = takeApart([8, 11, 14, 11, 14, 17], 3);
  assert.deepEqual(t.trend, [null, 11, 12, 13, 14, null]);
  assert.ok(t.explained > 0.99);
  const y = sales({ rise: 0.5, week: 10, noise: 3 });
  assert.ok(takeApart(y, 7).explained > 0.85 && takeApart(y, 6).explained < 0.05 && selfAlike(y, 7) > 0.75);
});

test("forecasting: a level that moves halfway", () => {
  const y = [100, 110, 90, 120], off: number[] = [];
  let level = y[0];
  for (const v of y.slice(1)) { off.push(Math.abs(v - level)); level = (v + level) / 2; }
  assert.deepEqual([level, off], [108.75, [10, 15, 22.5]]);
});

test("bandits: exploring for ever costs, and beliefs settle", () => {
  const lost = (how: Parameters<typeof runBandit>[0], eps: number) => mean(range(30).map((s) => runBandit(how, eps, [0.05, 0.1, 0.12, 0.2], 1000, s + 1).lost[1000]));
  assert.ok(lost("belief", 0) < lost("sometimes", 0.1) && lost("sometimes", 0.1) < lost("sometimes", 0.5));
  const ucb = (n: number, hits: number) => +(hits / n + Math.sqrt((0.5 * Math.log(13)) / n)).toFixed(2);
  assert.deepEqual([ucb(10, 3), ucb(2, 1), ucb(1, 0)], [0.66, 1.3, 1.13]);
});

test("policies: risk turns the better way into the worse one", () => {
  const start = (way: "short" | "long" | "best", slip: number) => judgeWay(way, 0.95, slip).start;
  assert.ok(start("short", 0) > start("long", 0) && start("short", 0.2) < start("long", 0.2));
  for (const slip of [0, 0.1, 0.2, 0.4]) assert.ok(start("best", slip) >= Math.max(start("short", slip), start("long", slip)) - 1e-9);
  // The Bellman equation holds in every square.
  const { V, act } = judgeWay("long", 0.95, 0.2);
  act.forEach((a, s) => a !== null && near(V[s], worthOf(V, s, a, 0.95, 0.2), 1e-6));
});

test("Q-learning: three runs through the corridor; policy gradients: two buttons", () => {
  const Q = [0, 0, 0], rows: number[][] = [];
  for (let run = 0; run < 3; run++) { for (let s = 0; s < 3; s++) Q[s] += 0.5 * ((s === 2 ? 1 : 0.9 * Q[s + 1]) - Q[s]); rows.push(Q.map((v) => +v.toFixed(3))); }
  assert.deepEqual(rows, [[0, 0, 0.5], [0, 0.225, 0.75], [0.101, 0.45, 0.875]]);
  let score = [0, 0];
  const chance = [[0, 1], [1, 0.2]].map(([a, reward]) => { const p = softmax(score); score = score.map((v, i) => v + 0.5 * (reward - 0.6) * (+(i === a) - p[i])); return Math.round(100 * softmax(score)[0]); });
  assert.deepEqual(chance, [55, 60]);
});
