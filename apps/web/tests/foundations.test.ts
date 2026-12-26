import assert from "node:assert/strict";
import { test } from "node:test";
import { bestAt, binomial, correlation, covariance, det2, HEIGHTS, inverse2, lengthBy, logLikelihood, median, mixUp, poisson, rank2, regret, rightPrice, shortCodes, singular, putTogether, thereAndBack, tile, tries, EVENTS, twoGroups } from "../src/domains/ai/lib/maths.ts";
import { crossEntropy, dot, entropy, matmul, matvec, mean, solve, std, sum } from "../src/domains/ai/lib/ml.ts";

/* The examples in the lessons, worked out by the code that the labs run. */
const near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);

test("vectors: homes, films and steps", () => {
  assert.deepEqual([[1, 0], [3, 4], [0, 2]].map((g) => lengthBy(g, "l2")), [1, 5, 2]);
  assert.deepEqual([lengthBy([3, 4], "l1"), lengthBy([3, 4], "max")], [7, 4]);
  assert.deepEqual([[4, 0], [0, 5], [3, 3]].map((f) => dot([5, 1], f)), [20, 5, 18]);
  assert.deepEqual(solve([[2, -1], [1, 2]], [3, 4]).map((v) => +v.toFixed(9)), [2, 1]);
  assert.equal(rank2([[2, 4], [1, 2]]), 1);
});

test("matrices: the shopping list, both orders, the bills and the special directions", () => {
  assert.deepEqual(matvec([[2, 1], [1, 3]], [4, 5]), [13, 19]);
  const [A, B] = [[[1, 2], [3, 4]], [[5, 6], [7, 8]]];
  assert.deepEqual([matmul(A, B), matmul(B, A)], [[[19, 22], [43, 50]], [[23, 34], [31, 46]]]);
  const back = inverse2([[2, 1], [1, 1]])!;
  assert.deepEqual([back, matvec(back, [7, 5])], [[[1, -1], [-1, 2]], [2, 3]]);
  assert.equal(inverse2([[2, 1], [4, 2]]), null);
  assert.deepEqual([[1, 0], [1, 1], [1, -1]].map((v) => matvec([[2, 1], [1, 2]], v)), [[2, 1], [3, 3], [1, -1]]);
});

test("undoing a squashed plane blows up small errors", () => {
  const miss = (t: number, e: number) => thereAndBack([[1, t], [t, 1]], e).miss;
  near(det2([[1, 0.95], [0.95, 1]]), 0.0975);
  near(miss(0.5, 0.02), 0.047, 0.001);
  near(miss(0.95, 0.02), 0.461, 0.001);
  near(miss(0.95, 0), 0);
  assert.equal(miss(1, 0), Infinity);
});

test("a picture is the sum of its layers", () => {
  const kept = (kind: string, k: number) => { const M = tile(kind), s = singular(M, 24); return sum(s.slice(0, k).map((x) => x.value ** 2)) / sum(M.flat().map((v) => v * v)); };
  near(kept("checks", 2), 1);
  near(kept("ring", 1), 0.65, 0.001); near(kept("ring", 2), 0.947, 0.001); near(kept("ring", 3), 0.996, 0.001);
  const M = tile("noise"), all = putTogether(singular(M, 24));
  M.forEach((row, i) => row.forEach((v, j) => near(v, all[i][j], 1e-3)));
  const small = singular([[1, 2, 3], [2, 4, 6], [3, 6, 9]], 3);
  assert.equal(small.filter((s) => s.value > 0).length, 1);
});

test("chance: buses, the help line, ice cream and dice", () => {
  assert.deepEqual([[4, 5, 6], [0, 5, 10]].map((v) => +std(v).toFixed(1)), [0.8, 4.1]);
  const five = [2, 4, 4, 5, 10];
  assert.deepEqual([mean(five), median(five), +(std(five) ** 2).toFixed(9)], [5, 4, 7.2]);
  const from = (c: number[], k: number) => 1 - sum(c.slice(0, k));
  near(from(poisson(3, 40), 8), 0.012, 0.0005);
  near(from(poisson(6, 60), 8), 0.256, 0.001);
  near(from(binomial(20, 0.3), 10), 0.048, 0.0005);
  near(from(binomial(100, 0.03), 8), 0.011, 0.0005);
  assert.deepEqual(binomial(3, 0.5), [0.125, 0.375, 0.375, 0.125]);
  near(covariance([1, 2, 3, 4], [2, 4, 5, 9]), 2.75);
  near(correlation([1, 2, 3, 4], [2, 4, 5, 9]), 0.96, 0.005);
  assert.equal(tries("six", 30, 1).at(-1), 3);
  for (const [k, e] of Object.entries(EVENTS)) near(tries(k, 60_000, 2).at(-1)! / 60_000, e.p, 0.006);
});

test("samples: seven heads, six heights and two groups", () => {
  assert.deepEqual([0.5, 0.6, 0.7, 0.8, 0.9].map((p) => +(100 * binomial(10, p)[7]).toFixed(1)), [11.7, 21.5, 26.7, 20.1, 5.7]);
  assert.deepEqual([[160, 6], [167, 6], [167, 3], [167, 15]].map(([m, s]) => +logLikelihood(HEIGHTS, m, s).toFixed(1)), [-23.4, -19.3, -24.2, -22.2]);
  near(mixUp([5, 6, 7], [7, 8, 9], 20_000).p, 0.2, 0.01);
  const p = (effect: number, n: number, seed: number) => mixUp(...twoGroups(effect, n, seed)).p;
  near(p(0, 20, 1), 0.49, 0.02); near(p(5, 20, 3), 0.47, 0.02); assert.ok(p(5, 100, 3) < 0.005);
  assert.deepEqual(Array.from({ length: 20 }, (_, i) => i + 1).filter((s) => p(0, 20, s) < 0.05), [13]);
});

test("information: codes, forecasters and the desert", () => {
  assert.deepEqual(shortCodes([8, 4, 2, 2]), ["1", "01", "001", "000"]);
  near(entropy([0.5, 0.25, 0.125, 0.125]), 1.75);
  const desert = [13, 1, 1, 1].map((v) => v / 16);
  near(entropy(desert), 0.99, 0.005);
  near(sum(shortCodes(desert).map((c, i) => c.length * desert[i])), 1.31, 0.005);
  near((crossEntropy(0.25, 1) + crossEntropy(0.25, 0)) / 2 / Math.LN2, 1.21, 0.005);
});

test("a budget and its price", () => {
  assert.deepEqual([0, 1, 2, 3].map((l) => [...bestAt(l), regret(bestAt(l)[0], bestAt(l)[1])]), [[4, 3, 0], [3.5, 2.5, 0.5], [3, 2, 2], [2.5, 1.5, 4.5]]);
  assert.deepEqual([rightPrice(4), rightPrice(7)], [3, 0]);
});
