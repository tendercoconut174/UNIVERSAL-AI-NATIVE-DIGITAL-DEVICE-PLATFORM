import assert from "node:assert/strict";
import { test } from "node:test";
import { mean, sum } from "../src/domains/ai/lib/ml.ts";
import { abTest, assembly, budget, bytesRead, compareTwo, guestsFor, hourOf, injected, kappaOf, keepTraces, lagOf, manyTests, metricsOf, once, planAhead, readLog, runs, selfTaughtMany, slowdown, stored, total, traceOf, twoPeople, type Commit } from "../src/domains/ai/lib/shift.ts";

/* The examples in the lessons, and the claims made about the labs. */
const near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) <= d + 1e-12, `${a} is not ${b}`);
const all = (got: number[], want: number[], d = 0.005) => { assert.equal(got.length, want.length); got.forEach((v, i) => near(v, want[i], d)); };

test("small examples of the older lessons", () => {
  near(1 - 0.99 ** 20, 0.18, 0.005); near(0.8 ** 5, 0.33, 0.005);
  near(0.92 * 83 + 0.08 * 60, 81.2, 0.05); near((1 + 2 * 0.3) / 3, 0.53, 0.005);
  near((13 - 18) / Math.sqrt(31), -0.9, 0.005); near(0.9 * 0.85 + 0.1 * 0.15, 0.78, 0.001);
  near((6000 + 6500 + 7000) * 3e-4, 5.85); near((6000 + 500 + 1000 + 0.1 * 12000) * 3e-4, 2.61);
  assert.equal(161 + 18, 179); assert.equal(161 + 13, 174); assert.equal(161 + 18 + 13 + 8, 200);
});

test("agreement counts only beyond luck", () => {
  near(kappaOf([[40, 10], [10, 40]]).kappa, 0.6); near(kappaOf([[90, 0], [0, 10]]).kappa, 1);
  const go = (common: number, clear: number) => { const s = twoPeople({ n: 200, common, clear }); return [s.same, s.luck, s.kappa]; };
  all(go(0.25, 0.5), [0.59, 0.25, 0.45]); all(go(0.25, 0.9), [0.885, 0.25, 0.85]);
  const lazy = go(0.9, 0); near(lazy[0], 0.81, 0.01); assert.ok(Math.abs(lazy[2]) < 0.05);
  for (const common of [0.25, 0.9]) near(twoPeople({ n: 100000, common, clear: 0 }).kappa, 0, 0.02);
});

test("a column store reads only what is asked for", () => {
  all([bytesRead("price", false, false), bytesRead("price", true, false), bytesRead("price", true, true)].map((b) => b / 1e6), [20000, 416, 4.16]);
  assert.equal(bytesRead("one", false, true), 200); near(bytesRead("one", true, true) / 1e6, 9, 0.05); all([stored(false), stored(true)].map((b) => b / 1e9), [20, 9], 0.05);
  assert.deepEqual(runs(["Pune", "Pune", "Pune", "Delhi"]), [[3, "Pune"], [1, "Delhi"]]);
});

test("where a reader notes its place decides what a crash costs", () => {
  const go = (commit: Commit) => { const s = readLog({ n: 200, batch: 10, commit, crash: 0.2 }); return [s.lost, s.twice, s.total]; };
  assert.deepEqual([go("before"), go("after"), go("together")], [[23, 0, 177], [0, 10, 210], [0, 0, 200]]);
  for (let seed = 0; seed < 30; seed++) for (const commit of ["before", "after", "together"] as const) { const s = readLog({ n: 200, batch: 20, commit, crash: 0.4 }, seed); if (commit !== "after") assert.equal(s.twice, 0); if (commit !== "before") assert.equal(s.lost, 0); }
  assert.deepEqual([1, 3, 6].map((r) => Math.max(...lagOf(r, 3))), [15000, 3000, 3000]); assert.equal(lagOf(3, 3).at(-1), 0);
});

test("cheap tests first find the same faults sooner", () => {
  const [last, dear, cheap] = (["last", "dear", "cheap"] as const).map((l) => assembly(l));
  near(last.escaped, 0.36, 0.006); assert.equal(dear.escaped, 0); assert.equal(cheap.escaped, 0); assert.equal(dear.passed, cheap.passed);
  near(cheap.hear, 42, 0.5); near(dear.hear / 60, 4.3, 0.05); near(cheap.hours, 2.7, 0.05); near(dear.hours, 4.3, 0.05);
});

test("A/B tests: size, length and peeking", () => {
  const c = compareTwo(1400, 7000, 1540, 7000); all([c.diff, c.lo, c.hi], [0.02, 0.0065, 0.0335], 0.0001);
  assert.equal(Math.round(guestsFor(0.02) / 100), 64); assert.equal(Math.round(guestsFor(0.01) / 100), 256);
  const go = (o: object) => manyTests({ lift: 0.02, perDay: 500, days: 14, peek: false, ...o });
  near(go({}).better, 0.79, 0.006); near(go({ days: 3 }).better, 0.27, 0.005); near(go({ lift: 0.01 }).better, 0.29, 0.005);
  const once14 = go({ lift: 0 }), peek = go({ lift: 0, days: 28, peek: true }); near(once14.better + once14.worse, 0.05, 0.015); near(peek.better + peek.worse, 0.26, 0.006);
  assert.equal(abTest({ lift: 0, perDay: 500, days: 28, peek: true }, 1).stop, 10);
});

test("an error budget, and which alarm notices a leak", () => {
  all([0.99, 0.999, 0.9999].map((g) => budget(g, "none", "fast").allowed), [43200, 4320, 432]); all([0.99, 0.999, 0.9999].map((g) => budget(g, "none", "fast").minutes), [432, 43.2, 4.32]);
  const day = (h: number) => (h < 0 ? 0 : Math.floor(h / 24) + 1);
  const short = budget(0.999, "short", "fast"), slow = budget(0.999, "slow", "both"); near(short.left.at(-1)!, 0.52, 0.005); assert.equal(short.fast, 6 * 24);
  assert.deepEqual([day(slow.empty), day(slow.fast), day(slow.slow)], [11, 0, 5]); assert.ok(slow.slow - 4 * 24 < 24); assert.ok(slow.left[slow.slow] > 0.5);
  assert.equal(day(budget(0.9999, "none", "fast").empty), 15);
});

test("a model that chooses its own data", () => {
  const go = (chance: number, improve: boolean) => { const s = selfTaughtMany({ chance, days: 200, improve }); return [s.late, s.best, s.star]; };
  all(go(0, false), [0.75, 0.8, 0]); all(go(0, true), [0.75, 0.865, 0]); all(go(0.1, true), [0.82, 0.865, 0.55]); all(go(1, true), [0.65, 0.865, 0.25]);
});

test("traces of three questions", () => {
  const go = (v: "good" | "loop" | "wrong", fix: boolean) => { const [q] = traceOf(v, fix); return [q.to, q.cents]; };
  all(go("good", false), [3.1, 1.56], 0.05); all(go("loop", false), [11.3, 4.1], 0.05); all(go("loop", true), [3, 1], 0.06);
  for (const v of ["good", "loop", "wrong"] as const) { const [q, ...rest] = traceOf(v, false); near(q.to, sum(rest.map((s) => s.to - s.from))); assert.equal(q.tokens, sum(rest.map((s) => s.tokens))); }
});

test("hidden orders: only a limit in code reaches zero", () => {
  const go = (mark: boolean, split: boolean, confirm: boolean) => injected("mail", { mark, split, confirm }).leaves;
  near(go(false, false, false), 0.3); near(go(true, false, false), 0.075); near(once(0.075, 20), 0.79, 0.005); near(once(go(true, false, true), 20), 0.14, 0.005);
  assert.equal(once(go(false, true, false), 100), 0); near(once(0.01, 100), 0.63, 0.005);
});

test("when the servers are full", () => {
  const go = (week: boolean, past: number, servers = 10, spare = 0) => planAhead({ servers, week, spare, past });
  assert.deepEqual([go(false, 60).full, go(true, 60).full, go(true, 60).real, go(true, 7).full, go(true, 60, 13, 0.2).full], [56, 15, 15, -1, 22]);
  near(go(true, 7).growth, -40, 0.5); near(go(true, 60).truth(75) / 1300, 0.78, 0.006); near(slowdown(0.775), 4.4, 0.05); all([0.5, 0.75, 0.9].map(slowdown), [2, 4, 10]);
  near((1000 - 700) / 5, 60); near((1000 / 1.3 - 700) / 5, 14, 0.5);
});

test("numbers, traces and lines", () => {
  const bank = hourOf("payments"), chat = hourOf("release"), shop = hourOf("guest");
  const m = metricsOf(bank); assert.ok(m.slice(0, 6).every((x) => x.errors < 0.03 && x.slow < 400)); assert.ok(m.slice(6).every((x) => x.slow > 2000));
  assert.ok(chat.filter((c) => c.log).slice(0, 9).every((c) => c.log!.startsWith("chat 8"))); assert.ok(chat.every((c) => total(c) < 1000));
  assert.equal(shop.filter((c) => !c.ok).length, 10); const kept = keepTraces(shop, 0.01); assert.equal(kept.length, 16); assert.equal(kept.filter((c) => !c.ok).length, 10);
  near((95 * 250 + 5 * 2000) / 100, 337.5); near(1 - 0.95 ** 10, 0.4, 0.005); assert.ok(mean(bank.map(total)) < 1000);
});
