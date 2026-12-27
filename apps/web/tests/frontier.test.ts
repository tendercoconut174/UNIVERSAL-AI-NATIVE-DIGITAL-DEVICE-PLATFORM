import assert from "node:assert/strict";
import { test } from "node:test";
import { askAgain, bestFirst, bootstrap, bothSay, drive, findings, gameTree, hits, inner95, manyDays, MEASURES, mixNets, MOONS, patchMap, probe, realSamples, ringNet, roofline, schooling, teacher, twoModels, waits, workBack } from "../src/domains/ai/lib/frontier.ts";
import { matmul, mean, range, rng, type Mat } from "../src/domains/ai/lib/ml.ts";

/* The examples in the lessons on research, and the claims made about the labs. */
const near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) <= d + 1e-12, `${a} is not ${b}`);

test("small examples of the older lessons", () => {
  near((46 + 70 + 96) / 3, 71, 0.5); assert.equal(97 - 46, 51);
  assert.deepEqual(matmul([[1, 2]], [[2, 0], [1, 3]]), [[4, 6]]);
  near(40 / 51, 0.78, 0.005); assert.equal(1 + 2 * 6 - 1, 12);
  assert.deepEqual([62 + 9, 62 + 11, 9 + 11, 62 + 9 + 11 + 18], [71, 73, 20, 100]);
});

test("a patch shows where the difference between two texts is", () => {
  const bright = (which: string) => patchMap(which).moved.map((row) => row.flatMap((v, i) => (v > 0.5 ? [i + 1] : [])));
  assert.deepEqual(bright("answer"), [[3], [3], [6]]); assert.deepEqual(bright("last"), [[6], [6], [6]]); assert.deepEqual(bright("before"), [[2], [3], [6]]);
  const m = patchMap("answer"); near(m.a[m.right], 0.99, 0.005); assert.ok(m.odds[0][2][m.right] < 0.005); near(m.moved[0][1], 0, 0.001);
  for (const which of ["answer", "last", "before"]) for (const v of patchMap(which).moved.flat()) assert.ok(v < 0.05 || v > 0.95);
});

test("a probe reads what is there, and only new points count", () => {
  const net = ringNet(true), raw = ringNet(false), go = (l: number, q: "ring" | "right" | "coin", n: number, m = net) => probe(m, l, q, n, 1);
  near(go(0, "ring", 50).fresh, 0.69, 0.006); assert.ok(go(1, "ring", 50).fresh > 0.99); assert.ok(go(2, "ring", 50).fresh > 0.99); near(go(1, "ring", 50, raw).fresh, 0.68, 0.006);
  near(go(2, "coin", 20).seen, 0.8); near(go(2, "coin", 20).fresh, 0.515, 0.006); near(go(2, "right", 200).fresh, 0.885, 0.006); near(go(0, "right", 200).fresh, 0.975, 0.006);
  near(mean([1, 2, 3, 4, 5, 6].map((s) => probe(net, 2, "coin", 200, s).fresh)), 0.5, 0.05);
});

test("two models can be averaged only if they began as one", () => {
  const score = (together: boolean, halves: boolean, t: number, seed = 1) => { const { a, b } = twoModels(together, halves, seed); return [hits(a, MOONS.test), hits(b, MOONS.test), hits(mixNets(a, b, t), MOONS.test), bothSay(a, b, MOONS.test)]; };
  const apart = score(false, false, 0.5); assert.ok(apart[0] > 0.995 && apart[1] > 0.995 && apart[3] > 0.995); near(apart[2], 0.37, 0.006); near(score(false, false, 0.2)[2], 0.97, 0.006);
  for (const seed of [1, 2, 3, 4, 5, 6]) { const s = score(true, false, 0.5, seed); assert.ok(s[2] >= Math.min(s[0], s[1]) - 0.005); }
  score(true, true, 0.5).slice(0, 3).forEach((v, i) => near(v, [0.83, 0.86, 0.87][i], 0.006));
});

test("minimax: the example, the bench, and skipping changes nothing", () => {
  assert.equal(workBack([9, 2, 5, 4], false).root.value, 4); assert.equal(workBack([9, 2, 5, 4], false).root.best, 1);
  assert.equal(workBack(gameTree(3, 1), false).root.value, 7); assert.equal(Math.max(...gameTree(3, 1)), 9); assert.equal(workBack(gameTree(3, 1), false, "random").root.value, 8);
  const four = gameTree(4, 2); assert.deepEqual([workBack(four, true).looked, workBack(bestFirst(four), true).looked, workBack(four, true).root.value], [9, 7, 3]);
  for (let seed = 0; seed < 200; seed++) for (const d of [2, 3, 4]) { const e = gameTree(d, seed), v = workBack(e, false).root.value; assert.equal(workBack(e, true).root.value, v); assert.equal(workBack(bestFirst(e), true).root.value, v); assert.ok(workBack(bestFirst(e), true).looked <= workBack(e, false).looked); }
});

test("a vote removes slips and keeps shared mistakes", () => {
  const go = (o: object) => askAgain({ right: 0.6, votes: 5, wrongs: 5, trap: 0, ...o }, 3000);
  near(go({}), 0.86, 0.006); near(go({ right: 0.4, votes: 21, wrongs: 20 }), 0.99, 0.006); near(go({ right: 0.4, votes: 21, wrongs: 1 }), 0.18, 0.006); near(go({ votes: 41, trap: 0.3 }), 0.7, 0.012);
  near(askAgain({ right: 0.6, votes: 3, wrongs: 1, trap: 0 }, 100000), 0.6 ** 3 + 3 * 0.36 * 0.4, 0.006);
});

test("a pupil fails where nobody has shown it anything", () => {
  const go = (o: object) => { const s = schooling({ shown: 120, rounds: 0, nudge: false, calm: 0.02, wind: 0.15, ...o }, 1); return [s.runs.filter((r) => !r.off).length, s.shown.length]; };
  assert.deepEqual([go({}), go({ shown: 1200 }), go({ rounds: 1 }), go({ nudge: true }), go({ wind: 0.05 })], [[2, 120], [5, 1200], [20, 344], [20, 120], [20, 120]]);
  const r = rng(4); assert.ok(range(200).every(() => !drive(teacher, 0.15, r).off));
});

test("the roofline", () => {
  const go = (job: "word" | "read", users: number, peak = 1e6, road = 3000) => roofline(job, users, peak, road).speed / 1000;
  assert.deepEqual([go("word", 1), go("word", 64), go("word", 512), go("word", 1, 2e6), go("word", 1, 1e6, 6000), go("read", 1)], [6, 384, 1000, 6, 12, 1000]);
  near(1e6 / (2 * 3000), 167, 0.5); near(roofline("word", 1, 1e6, 3000).corner, 333, 0.5);
});

test("the bootstrap comes close to the truth, except at the edge", () => {
  const go = (m: keyof typeof MEASURES, n: number) => { const xs = waits(n, rng(3)), f = MEASURES[m].f; return [inner95(bootstrap(xs, f, 1000, rng(9))), inner95(realSamples(n, f))].flat(); };
  const is = (got: number[], want: number[]) => got.forEach((v, i) => near(v, want[i], 0.051));
  is(go("mean", 50), [4.7, 9, 4.8, 8]); is(go("mean", 200).slice(0, 2), [5.5, 7.1]); is(go("median", 200), [3.8, 5, 3.9, 5.2]);
  const slow = go("slow", 20); near(slow[1], 16.1, 0.05); assert.ok(slow[3] > 50);
  const draws: Mat = [[2, 3, 3, 5, 12], [3, 3, 5, 2, 3], [12, 5, 12, 3, 2], [3, 5, 2, 12, 3]]; draws.map(mean).forEach((v, i) => near(v, [5, 3.2, 6.8, 5][i]));
});

test("many tests need a stricter limit", () => {
  const ps = [0.004, 0.03, 0.2, 0.45, 0.81], n = (rule: "each" | "bonferroni" | "bh", p = ps) => findings(p, rule).filter(Boolean).length;
  assert.deepEqual([n("each"), n("bonferroni"), n("bh")], [2, 1, 1]); assert.equal(n("bh", [0.04, 0.01, 0.03]), 3);
  near(manyDays(1, 0, "each").any, 0.05, 0.015); near(manyDays(20, 0, "each").any, 0.65, 0.03); near(manyDays(20, 0, "bonferroni").any, 0.05, 0.015);
  const [each, bon, bh] = (["each", "bonferroni", "bh"] as const).map((r) => manyDays(100, 10, r)); near(each.found, 0.85, 0.005); near(bon.found, 0.32, 0.005); near(bh.found, 0.51, 0.006); near(bh.wrong, 0.05, 0.005);
  near(1 - 0.95 ** 5, 0.23, 0.005); near(1 - 0.95 ** 20, 0.64, 0.005);
});
