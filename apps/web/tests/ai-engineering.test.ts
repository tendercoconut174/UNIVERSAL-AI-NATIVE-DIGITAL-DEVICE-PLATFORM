import assert from "node:assert/strict";
import { test } from "node:test";
import { matmul, mean, range, sigmoid, sum } from "../src/domains/ai/lib/ml.ts";
import { areaUnder, asks, bestTemperature, calibrationError, carryOut, clinics, comesOut, draftAhead, duels, edges, errorsOf, examine, federate, forecasts, foundAt, halfWidth, LARGE, manyErrands, mcpServer, middleOf, pairsWon, perPass, pipeline, practise, prOf, publicScore, readTogether, recall, RECALL, reliability, REQUESTS, riders, RIVAL, rocOf, runErrands, serveBatch, smallModel, splitModel, TALK, teamwork, tellsApart, town, TRIPS, visit, type Judge, type Keep, type Label } from "../src/domains/ai/lib/practice.ts";

/* The examples in the lessons, and the claims made about the labs. */
const near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const all = (got: number[], want: number[], d = 0.005) => { assert.equal(got.length, want.length); got.forEach((v, i) => near(v, want[i], d + 1e-9)); };

test("small examples of the older lessons", () => {
  const e = [0.8, 0.1, 0.2].map((s) => Math.exp(s / 0.5));
  all(e.map((x) => x / sum(e)), [0.65, 0.16, 0.19]); near(-Math.log(e[0] / sum(e)), 0.43, 0.01);
  let alive = 1; const survive = range(10).map(() => (alive = 1 - Math.exp(-alive)));
  near(1 - 0.99 ** 100, 0.63, 0.005); near(survive[1], 0.47, 0.005); near(survive[9], 0.16, 0.005);
  all([1, 3, 0].map(sigmoid), [0.73, 0.95, 0.5]); near(1 - sigmoid(3), 0.05, 0.005);
  near(90 / 130, 0.69, 0.005); near((2 * 0.692 * 0.9) / 1.592, 0.78, 0.005);
  near([0.5, 0.4, 0.2, 0.3].reduce((s, x, i) => s + x * [2, -1, 3, -2][i], 0), 0.6);
  assert.equal(16 * (4096 + 4096), 131072);
  all([0.5, 0.8, 0.95, 0.99].map((r) => 0.2 / (1 - r)), [0.4, 1, 4, 20]);
  all([8, 80].map((n) => 80 / (80 / n + 2)), [6.7, 26.7], 0.05);
});

test("a group teaches only if its answers differ", () => {
  all(edges([0, 1, 0, 0]), [-0.58, 1.73, -0.58, -0.58]);
  assert.deepEqual(edges([1, 1, 1]), [0, 0, 0]);
  const end = (o: object) => { const s = practise({ task: "middle", check: "answer", group: 8, steps: 60, ...o }); return { right: s.right[60], paid: s.paid[60], silent: s.silent }; };
  near(practise({ task: "middle", check: "answer", group: 8, steps: 0 }).right[0], 0.34, 0.005);
  near(end({}).right, 0.73, 0.005); near(end({ group: 2 }).right, 0.69, 0.005); assert.ok(end({ group: 2 }).silent > 0.5);
  const hard = end({ task: "hard" }); assert.ok(hard.right < 0.01); near(hard.silent, 0.98, 0.005);
  const fooled = end({ check: "stamp" }); near(fooled.paid, 0.94, 0.005); near(fooled.right, 0.15, 0.005);
});

test("curves of two classifiers", () => {
  near(pairsWon([0.9, 0.6], [0.7, 0.3, 0.1]), 5 / 6);
  const a = { gap: 1.4, wide: 1 };
  all([a, RIVAL].map((s) => areaUnder(rocOf(s))), [0.84, 0.84]); near(areaUnder(rocOf({ gap: 0, wide: 1 })), 0.5, 0.001);
  all([a, RIVAL].map((s) => foundAt(s, 0.4)), [0.87, 0.83], 0.006); all([a, RIVAL].map((s) => foundAt(s, 0.01)), [0.18, 0.47]);
  all([a, RIVAL].map((s) => { const f = foundAt(s, 0.1); return f / (f + 9.9); }), [0.05, 0.06]);
  assert.ok(areaUnder(prOf(a, 0.01)) < areaUnder(prOf(a, 0.5)) / 5);
});

test("chances that are honest, and those that are not", () => {
  near(calibrationError([{ said: 0.9, came: 0.7, n: 10 }, { said: 0.6, came: 0.6, n: 10 }]), 0.1);
  const cases = forecasts(5000, 3), off = (over: number, t: number, c = cases) => calibrationError(reliability(c, over, t));
  near(off(2.5, 1), 0.124, 0.001); near(bestTemperature(cases, 2.5), 2.35, 0.001); assert.ok(off(2.5, 2.35) < 0.025);
  near(off(1, 1, forecasts(50, 3)), 0.2, 0.01); near(mean(cases.map((c) => +(+(c.z > 0) === c.y))), 0.73, 0.005);
});

test("errors of numbers", () => {
  const e = errorsOf([20, 30, 40], [22, 29, 52]);
  near(e.mae, 5); near(e.rmse, 7.05, 0.005); near(e.r2, 0.255);
  const y = TRIPS.map((t) => t[1]), line = TRIPS.map((t) => 10 + 4 * t[0]), late = y.map((v, i) => (i === 5 ? v + 60 : v));
  all([errorsOf(y, line).mae, errorsOf(y, line).rmse, errorsOf(late, line).mae, errorsOf(late, line).rmse], [1.6, 1.8, 7.1, 18.8], 0.05);
  all([errorsOf(y, line).r2, errorsOf(late, line).r2], [0.97, 0.2]);
  const same = (g: number) => errorsOf(y, y.map(() => g)), tries = range(61).map(same);
  assert.equal(middleOf(y), 27); near(same(27).mae, 8.8, 0.05); near(same(29).rmse, 10.4, 0.05);
  assert.equal(tries.findIndex((t) => t.mae === Math.min(...tries.map((u) => u.mae))), 27); assert.equal(tries.findIndex((t) => t.rmse === Math.min(...tries.map((u) => u.rmse))), 29);
});

test("judges: chance goes away with more cases, bias does not", () => {
  near(halfWidth(0.62, 100), 0.095, 0.001); near(1 / (1 + 10 ** (-100 / 400)), 0.64, 0.001);
  const names = (j: Partial<Judge>) => mean(duels({ n: 100, taste: 0, first: 0, order: "random", ...j }).map((s) => (s > 0.5 ? 1 : s === 0.5 ? 0.5 : 0)));
  near(names({ n: 20 }), 0.87, 0.005); assert.equal(names({ n: 500 }), 1); assert.equal(names({ n: 500, taste: 0.8 }), 0);
  assert.ok(names({ first: 0.8, order: "fixed" }) < 0.05); assert.ok(names({ first: 0.8, order: "both" }) > 0.99);
});

test("a model in parts", () => {
  assert.deepEqual([matmul([[1, 2]], [[1, 0], [0, 1]]), matmul([[1, 2]], [[2, 1], [1, 3]])].map((m) => m[0]).flat(), matmul([[1, 2]], [[1, 0, 2, 1], [0, 1, 1, 3]])[0]);
  for (const [g, m] of [[4, 1], [4, 16], [8, 4]]) near(mean(pipeline(g, m).flat().map((x) => +(x >= 0))), m / (m + g - 1));
  const fast = (how: "pipe" | "tensor", parts: number, link: "server" | "office") => { const s = splitModel({ how, gpus: 4, parts, link }); return s.alone / s.step; };
  all([fast("pipe", 1, "server"), fast("pipe", 16, "server"), fast("tensor", 1, "server"), fast("tensor", 1, "office"), fast("pipe", 16, "office")], [1, 3.4, 3.7, 0.2, 2.2], 0.05);
  near(splitModel({ how: "tensor", gpus: 4, parts: 1, link: "server" }).memory, 27, 0.5);
});

test("clinics learn together without sending a record", () => {
  near((100 * 0.4 + 50 * 0.1 - 50 * 0.2) / 200, 0.175);
  const run = (o: object, rounds = 10) => federate({ local: 20, alike: false, join: 10, noise: 0, ...o }, rounds), s = run({});
  near(publicScore(s.model), 0.89, 0.006); near(mean(s.alone.right), 0.81, 0.005); near(Math.min(...s.alone.right), 0.72, 0.005);
  near(run({ local: 1 }).losses[10], 0.48, 0.005); near(s.losses[10], 0.36, 0.006); near(mean(run({ alike: true }).alone.right), 0.88, 0.005);
  assert.ok(run({ noise: 1 }, 30).losses[30] > run({}, 30).losses[30] + 0.05);
  assert.equal(clinics(false).length, 10);
});

test("fixed groups wait for the longest answer", () => {
  const list = [5, 1, 1, 3].map((long) => ({ at: 0, long }));
  assert.equal(serveBatch(list, 2, false).board[0].length, 8); assert.equal(serveBatch(list, 2, true).board[0].length, 5);
  const go = (open: boolean, places: number, mixed: boolean) => { const l = riders(mixed, 2.4), s = serveBatch(l, places, open); return [s.busy, mean(s.start.map((t, i) => t - l[i].at)), s.board[0].length]; };
  for (const mixed of [true, false]) assert.equal(sum(riders(mixed, 2.4).map((r) => r.long)), 720);
  all(go(false, 4, true), [0.46, 149, 388], 0.5); all(go(true, 4, true), [0.95, 28, 190], 0.5);
  near(go(false, 4, false)[0], 0.94, 0.005); near(go(true, 8, true)[0], 0.625, 0.006); assert.ok(go(true, 8, true)[1] < 0.1);
});

test("drafting ahead does not change the chances", () => {
  const small = smallModel(0.8);
  for (const i of [0, 7, 20]) all(comesOut(LARGE[i], small[i], "exact"), LARGE[i], 1e-9);
  const go = (o: object) => draftAhead({ k: 4, off: 0.2, cost: 0.05, rule: "exact", ...o });
  near(go({}).kept, 0.84, 0.005); near(go({}).perPass, 3.6, 0.05); near(go({}).faster, 3, 0.05); near(perPass(0.84, 4), 3.6, 0.05);
  near(go({ off: 0.8 }).kept, 0.3, 0.01); near(go({ off: 0.8 }).faster, 1.2, 0.05); near(go({ off: 0.8, cost: 0.3 }).faster, 0.6, 0.05); near(go({ off: 0.8, rule: "all" }).differs, 0.72, 0.005);
});

test("tools are found by their descriptions, and errors help", () => {
  const go = (how: Label, many: boolean, explain: boolean) => { const c = REQUESTS.map((w) => carryOut(w, { how, many, explain })); return [c.filter((x, i) => x.calls[0]?.tool === REQUESTS[i].tool).length, c.filter((x) => x.right).length, sum(c.map((x) => x.calls.length))]; };
  assert.equal(go("name", false, false)[0], 1); assert.equal(go("short", false, false)[0], 5); assert.deepEqual(go("when", false, false).slice(0, 2), [10, 3]);
  assert.deepEqual(go("when", false, true), [10, 10, 17]); assert.equal(go("short", false, true)[1], 5); assert.equal(go("short", true, true)[1], 4);
  assert.deepEqual(carryOut(REQUESTS[6], { how: "when", many: false, explain: true }).calls.map((c) => c.args.amount), ["two thousand", "2000"]);
  assert.equal(carryOut(REQUESTS[5], { how: "when", many: false, explain: true }).calls[1].args.date, "2026-03-09");
});

test("the small server speaks the protocol", () => {
  const list = visit("trains", "list"); assert.equal(list.length, 2); assert.match(JSON.stringify(list[1].m), /next_train.*station_open/);
  assert.match(JSON.stringify(visit("library", "call")[1].m), /Shelf 4.*"isError":false/); assert.match(JSON.stringify(visit("trains", "missing")[1].m), /Missing: from, to.*"isError":true/);
  assert.match(JSON.stringify(mcpServer("library")(asks(3, "nonsense"))), /-32601/);
});

test("plans and surprises", () => {
  const go = (how: "step" | "plan" | "again", closed: number) => manyErrands(how, closed);
  all([go("step", 0).walked, go("plan", 0).walked, go("again", 0.2).walked, go("step", 0.2).walked], [18.5, 14, 18.9, 22.5], 0.05);
  all([go("plan", 0.2).done, go("again", 0.2).done, go("step", 0.2).done], [0.34, 0.8, 0.8]); assert.equal(go("plan", 0).wasted, 0); assert.ok(go("step", 0).wasted > 1);
  near(0.8 ** 5, 0.33, 0.005); near(0.96 ** 5, 0.82, 0.005);
  for (let i = 0; i < 40; i++) { const t = town(0.3, i), had: number[] = []; for (const s of runErrands(t, "again").stops) if (s.what === "got") { const g = t[s.place].good; if (g === 1 || g === 2) assert.ok(had.includes(0)); if (g === 4) assert.ok(had.includes(3)); had.push(g); } }
});

test("what is still known after forty turns", () => {
  const go = (keep: Keep, window: number, replace = true) => { const a = RECALL.map(([k, q]) => recall(k, q, { keep, window, replace })); return [a.filter((x) => x.right).length, Math.round(mean(a.map((x) => x.words)))]; };
  assert.equal(TALK.filter((t) => t.about).length, 12);
  assert.equal(go("none", 10)[0], 2); assert.deepEqual(go("none", 40), [10, 204]); assert.equal(go("summary", 10)[0], 6); assert.deepEqual(go("notes", 10, false), [9, 59]); assert.equal(go("notes", 10)[0], 10); assert.ok(go("notes", 10)[1] * 3 < 204);
  assert.equal(recall("budget", RECALL[3][1], { keep: "notes", window: 10, replace: false }).answer, "900");
});

test("many agents: fine for a search, bad for linked work", () => {
  assert.deepEqual([1, 3, 12].map((n) => readTogether(n)), [{ tokens: 414, time: 12 }, { tokens: 181, time: 6 }, { tokens: 100, time: 3 }]);
  const good = (team: number, linked: boolean, brief = false) => teamwork({ team, linked, brief }).good;
  all([good(1, false), good(3, false), good(3, true), good(3, true, true), good(12, true, true)], [0.65, 0.84, 0.05, 0.63, 0.3], 0.006);
  near((0.3 ** 3 + 0.7 ** 3) ** 3, 0.05, 0.005);
});

test("small tests of agents are mostly luck", () => {
  const o = { n: 20, k: 5, grader: "result" as const, better: false };
  all([examine({ ...o, n: 10, k: 1 }, 4).share, examine({ ...o, n: 10, k: 1, better: true }, 4).share], [0.7, 0.7]);
  near(tellsApart({ n: 10, k: 1, grader: "result" }), 0.66, 0.01); assert.ok(tellsApart({ n: 100, k: 5, grader: "result" }) > 0.99);
  all([examine({ ...o, grader: "says" }, 4).share, examine({ ...o, grader: "says", better: true }, 4).share], [0.95, 0.98]); all([examine({ ...o, grader: "path" }, 4).share, examine({ ...o, grader: "path", better: true }, 4).share], [0.32, 0.42]);
  all([examine(o, 4).truth, examine({ ...o, better: true }, 4).truth], [0.64, 0.71]); near(0.8 ** 5, 0.33, 0.005); near(0.9 ** 10, 0.35, 0.005);
});
