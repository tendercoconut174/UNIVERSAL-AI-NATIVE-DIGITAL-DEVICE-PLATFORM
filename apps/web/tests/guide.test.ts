import assert from "node:assert/strict";
import { test } from "node:test";
import { world } from "../src/domains/index.ts";
import { stepOf } from "../src/lib/steps.ts";
import { basis } from "../src/lib/graph.ts";
import { advise, branches, known, mastery, nextProbe, resume, route, standings, type Evidence, type Marks } from "../src/lib/guide.ts";

const { places: PLACES, paths: PATHS } = world("ai")!;
const place = (slug: string) => PLACES.find((p) => p.slug === slug);
const none: Evidence = { marks: {}, seen: [], placed: [], tried: [] };
const full = (slug: string, score = 1): Marks => ({ [slug]: Object.fromEntries(place(slug)!.shows.map((k) => [k, { score, misses: 0, on: "2026-01-01" }])) });
const after = (...slugs: string[]): Evidence => ({ ...none, marks: Object.assign({}, ...slugs.map((s) => full(s))), seen: slugs });
const zero = PATHS[0].goals;

test("no link says what another link already implies, unless it is used directly", () => {
  assert.ok(basis(PLACES, "transformers").includes("vectors") && !place("transformers")!.needs.includes("vectors"));
  assert.ok(basis(PLACES, "lora").includes("neural-networks"));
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

test("a finished lesson is done, whatever its questions gave, but not mastered", () => {
  const e: Evidence = { ...none, seen: ["vectors"], finished: ["vectors"], marks: { vectors: { questions: { score: 0, misses: 3, on: "" } } } };
  const st = standings(PLACES, e);
  assert.equal(st.get("vectors")!.state, "learned");
  assert.ok(!st.get("matrices")!.missing.includes("vectors"));
});

test("a course goes on at the earliest lesson that is not done, however far ahead somebody looked", () => {
  const order = ["vectors", "matrices", "derivatives"];
  const at = (seen: string[], finished: string[]) => resume(order, standings(PLACES, { ...none, seen, finished }), seen);
  assert.deepEqual(at([], []), { slug: "vectors", begun: false });
  // Peeking at a later lesson, or stopping in one, does not skip what is still open before it.
  assert.deepEqual(at(["matrices"], []), { slug: "vectors", begun: true });
  assert.deepEqual(at(["matrices"], ["matrices"]), { slug: "vectors", begun: true });
  assert.deepEqual(at(["vectors", "matrices"], ["vectors"]), { slug: "matrices", begun: true });
  assert.deepEqual(at(["derivatives"], ["matrices", "derivatives"]), { slug: "vectors", begun: true });
  assert.equal(at(["derivatives"], order), null);
});

test("a look ahead is not in progress, but a visit to a ready lesson is", () => {
  const st = standings(PLACES, { ...none, seen: ["transformers", "vectors"] });
  assert.equal(st.get("transformers")!.state, "early");
  assert.equal(st.get("vectors")!.state, "learning");
  // Trying something there does count as begun, even with prerequisites missing.
  const tried = standings(PLACES, { ...none, seen: ["transformers"], tried: ["transformers"] });
  assert.equal(tried.get("transformers")!.state, "learning");
});

test("every link into a lesson leads to the step that holds the part", () => {
  assert.deepEqual(["", "#how", "#bench", "#in-check", "#in-challenge", "#do-code", "#nonsense"].map(stepOf), ["idea", "how", "try", "finish", "more", "more", "idea"]);
});

test("a mastered concept implies what it builds on, unless mistakes say otherwise", () => {
  const e = after("gradients");
  const st = standings(PLACES, e);
  assert.ok(st.get("vectors")!.assumed && known(st.get("derivatives")));
  const shaky = { ...e, marks: { ...e.marks, vectors: { calculation: { score: 0, misses: 3, on: "" } } } };
  assert.ok(!known(standings(PLACES, shaky).get("vectors")));
});

test("a struggling learner is sent to the concept that the mistake points to, and otherwise to the bench", () => {
  const known3 = after("what-is-machine-learning", "derivatives", "vectors", "length-and-distance", "dot-product", "gradients");
  const stuck = (e: Evidence): Evidence => ({ ...e, seen: [...e.seen, "matrices"], marks: { ...e.marks, matrices: { calculation: { score: 0, misses: 2, on: "" } } } });
  const weak = { ...known3, marks: { ...known3.marks, ...full("dot-product", 0.6) } };
  assert.deepEqual(advise(PLACES, stuck(weak), ["matrices"]).advice, { do: "repair", slug: "dot-product", because: "matrices", kind: "calculation" });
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
  const c = advise(PLACES, { ...none, seen: ["derivatives", "vectors"], finished: ["derivatives", "vectors"] }, zero).advice;
  assert.ok(c.do === "learn" && !c.quick, "finishing without an answer shows nothing");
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
