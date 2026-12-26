import assert from "node:assert/strict";
import { test } from "node:test";
import { CONNECTIONS } from "../src/curriculum/connections.ts";
import { CALCULATIONS, CODE_TASKS, PREDICTIONS } from "../src/curriculum/exercises.ts";
import { LESSONS, PATHS } from "../src/curriculum/index.ts";
import { PLACES, place } from "../src/curriculum/map.ts";
import { withTests } from "../src/lib/code-task.ts";
import { basis } from "../src/lib/graph.ts";
import { advise, branches, known, mastery, nextProbe, route, standings, type Evidence, type Marks } from "../src/lib/guide.ts";

const none: Evidence = { marks: {}, seen: [], placed: [], tried: [] };
const full = (slug: string, score = 1): Marks => ({ [slug]: Object.fromEntries(place(slug)!.shows.map((k) => [k, { score, misses: 0, on: "2026-01-01" }])) });
const after = (...slugs: string[]): Evidence => ({ ...none, marks: Object.assign({}, ...slugs.map((s) => full(s))), seen: slugs });
const zero = PATHS[0].goals;

test("the map is complete: every place says why it matters, and what it needs comes before it", () => {
  const order = PLACES.map((p) => p.slug);
  assert.deepEqual(Object.keys(CONNECTIONS).sort(), [...order].sort());
  for (const [i, p] of PLACES.entries()) {
    const c = CONNECTIONS[p.slug];
    assert.ok(c.why.length > 20, p.slug);
    for (const [n, why] of Object.entries(c.needs)) { assert.ok(order.indexOf(n) >= 0 && order.indexOf(n) < i, `${p.slug} needs ${n}`); assert.ok(why.length > 10); }
    for (const n of Object.keys(c.near ?? {})) assert.ok(order.includes(n) && !(n in c.needs), `${p.slug} near ${n}`);
  }
});

test("no link says what another link already implies, unless it is used directly", () => {
  assert.ok(basis(PLACES, "transformers").includes("vectors") && !place("transformers")!.needs.includes("vectors"));
  assert.ok(basis(PLACES, "lora").includes("neural-networks"));
});

test("paths hold everything their goals build on, in an order that prepares each step", () => {
  for (const p of PATHS) for (const [i, s] of p.slugs.entries()) for (const n of place(s)!.needs) assert.ok(p.slugs.indexOf(n) >= 0 && p.slugs.indexOf(n) < i, `${p.id}: ${s} needs ${n}`);
});

test("every lesson has a calculation, and a mistake points to something it builds on", () => {
  for (const l of LESSONS) assert.ok(CALCULATIONS[l.slug], l.slug);
  for (const all of [CALCULATIONS, PREDICTIONS, CODE_TASKS]) for (const [s, x] of Object.entries(all)) { assert.ok(place(s), s); if (x.leans) assert.ok(basis(PLACES, s).includes(x.leans), `${s} leans on ${x.leans}`); }
  for (const [s, c] of Object.entries(CALCULATIONS)) { assert.ok(c.sets.length >= 3, s); for (const n of c.sets) { assert.ok(Number.isFinite(c.answer(...n)), s); assert.doesNotMatch(c.ask(...n) + c.how(...n), /undefined|NaN|\d\.\d{7}/, s); } }
});

test("the solution of every code task passes its tests, and an empty answer does not", () => {
  for (const [s, t] of Object.entries(CODE_TASKS)) {
    const run = (code: string) => { const out: string[] = []; new Function("show", `"use strict"; {\n${withTests(code, t)}\n}`)((_: string, v: string) => out.push(v)); return out; };
    assert.deepEqual(run(t.solution), t.tests.map(() => "ok"), s);
    assert.ok(run(t.start).some((r) => r !== "ok"), s);
  }
});

test("reading is not mastery, and one lucky answer is not enough", () => {
  const st = (e: Evidence) => standings(PLACES, e).get("vectors")!.state;
  assert.equal(st(none), "ready");
  assert.equal(st({ ...none, seen: ["vectors"] }), "learning");
  assert.equal(st({ ...none, marks: { vectors: { questions: { score: 1, misses: 0, on: "" } } } }), "learning");
  assert.equal(st(after("vectors")), "mastered");
  assert.equal(mastery(place("vectors")!, full("vectors")), 1);
  assert.equal(st({ ...none, marks: full("vectors", 0.6) }), "learned");
});

test("a mastered concept implies what it builds on, unless mistakes say otherwise", () => {
  const e = after("gradients");
  const st = standings(PLACES, e);
  assert.ok(st.get("vectors")!.assumed && known(st.get("derivatives")));
  const shaky = { ...e, marks: { ...e.marks, vectors: { calculation: { score: 0, misses: 3, on: "" } } } };
  assert.ok(!known(standings(PLACES, shaky).get("vectors")));
});

test("the next step is always ready, and following the advice reaches every goal", () => {
  for (const p of PATHS) {
    let e = none;
    for (let i = 0; ; i++) {
      assert.ok(i <= p.slugs.length, p.id);
      const a = advise(PLACES, e, p.goals).advice;
      if (a.do === "arrived") break;
      assert.equal(a.do, "learn");
      if (a.do !== "learn") return;
      assert.deepEqual(standings(PLACES, e).get(a.slug)!.missing, []);
      assert.ok(p.slugs.includes(a.slug));
      e = after(...e.seen, a.slug);
    }
    assert.ok(p.goals.every((g) => e.seen.includes(g)));
  }
});

test("a struggling learner is sent to the concept that the mistake points to, and otherwise to the bench", () => {
  const known3 = after("what-is-machine-learning", "derivatives", "vectors", "gradients");
  const stuck = (e: Evidence): Evidence => ({ ...e, seen: [...e.seen, "matrices"], marks: { ...e.marks, matrices: { calculation: { score: 0, misses: 2, on: "" } } } });
  const weak = { ...known3, marks: { ...known3.marks, ...full("vectors", 0.6) } };
  assert.deepEqual(advise(PLACES, stuck(weak), ["matrices"]).advice, { do: "repair", slug: "vectors", because: "matrices", kind: "calculation" });
  assert.deepEqual(advise(PLACES, stuck(known3), ["matrices"]).advice, { do: "support", slug: "matrices", kind: "calculation" });
});

test("looking ahead is answered with the first missing concept", () => {
  const a = advise(PLACES, { ...none, seen: ["transformers"] }, PATHS[1].goals).advice;
  assert.ok(a.do === "prepare" && a.for === "transformers" && basis(PLACES, "transformers").includes(a.slug) && place(a.slug)!.needs.length === 0);
});

test("somebody with clean results is offered the fast way", () => {
  const a = advise(PLACES, after("derivatives", "vectors"), zero).advice;
  assert.ok(a.do === "learn" && a.quick);
  const slow = { ...after("derivatives", "vectors"), marks: { ...full("derivatives"), ...full("vectors", 0.6) } };
  const b = advise(PLACES, slow, zero).advice;
  assert.ok(b.do === "learn" && !b.quick);
});

test("separate branches are found, and the route leaves out what is known", () => {
  const st = standings(PLACES, after("vectors"));
  assert.ok(!route(PLACES, st, ["neural-networks"]).includes("vectors"));
  assert.ok(branches(PLACES, st, "neural-networks").length >= 2);
});

test("the starting check finds what somebody knows in few questions", () => {
  for (const p of PATHS) for (const knows of [new Set<string>(), new Set(p.slugs), new Set([...basis(PLACES, "neural-networks"), "neural-networks"].filter((s) => p.slugs.includes(s)))]) {
    const [yes, no]: [string[], string[]] = [[], []];
    let asked = 0;
    for (let s; (s = nextProbe(PLACES, p.slugs, yes, no)); asked++) (knows.has(s) ? yes : no).push(s);
    assert.deepEqual(new Set(yes.flatMap((s) => [s, ...basis(PLACES, s)])), knows);
    assert.ok(asked <= Math.max(8, p.slugs.length * 0.7), `${p.id}: ${asked} of ${p.slugs.length}`);
  }
});
