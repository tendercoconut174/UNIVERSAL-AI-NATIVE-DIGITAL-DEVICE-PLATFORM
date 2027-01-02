import assert from "node:assert/strict";
import { test } from "node:test";
import { world } from "../src/domains/index.ts";
import { basis } from "../src/lib/graph.ts";
import type { Evidence, Marks } from "../src/lib/guide.ts";
import { placement, MAX_PROBES } from "../src/lib/placement.ts";
import { retrievalSession } from "../src/lib/retrieval.ts";
import type { EvidenceEvent } from "../src/lib/events.ts";

const { places: PLACES } = world("ai")!;
const place = (slug: string) => PLACES.find((p) => p.slug === slug)!;
const none: Evidence = { marks: {}, seen: [], placed: [], tried: [] };
const among = PLACES.filter((p) => p.shows.includes("calculation")).map((p) => p.slug);

test("one right probe no longer places somebody past a whole course", () => {
  // A deep lesson whose basis spans several large clusters.
  const deep = among.map((s) => ({ s, below: basis(PLACES, s).length })).sort((a, b) => b.below - a.below)[0];
  assert.ok(deep.below > 20, `deepest probe settles ${deep.below} below it`);
  const one = placement(PLACES, among, [{ slug: deep.s, right: true }]);
  assert.ok(one.placed.length < deep.below / 2, `one probe placed ${one.placed.length} of ${deep.below + 1} claimed`);
  assert.ok(one.confirming.length > 0, "the claim is still being confirmed");
  assert.ok(one.next && place(one.next).group === place(deep.s).group || one.confirming.includes(place(one.next!).group),
    "the next probe confirms inside an open cluster");
});

test("two right probes in a cluster trust it; wrong probes place nothing", () => {
  const group = place(among[among.length - 1]).group;
  const inGroup = among.filter((s) => place(s).group === group);
  const two = placement(PLACES, among, inGroup.slice(0, 2).map((slug) => ({ slug, right: true })));
  assert.ok(!two.confirming.includes(group));
  assert.ok(two.placed.length >= 2);
  const wrong = placement(PLACES, among, [{ slug: among[0], right: false }]);
  assert.deepEqual(wrong.placed, []);
  assert.ok(wrong.next && wrong.next !== among[0]);
});

test("placement is capped, resumable from answers alone, and confidence grows", () => {
  const answers: { slug: string; right: boolean }[] = [];
  let state = placement(PLACES, among, answers);
  const startConfidence = state.confidence;
  while (state.next && answers.length < MAX_PROBES + 5) {
    answers.push({ slug: state.next, right: true });
    state = placement(PLACES, among, answers);
  }
  assert.ok(answers.length <= MAX_PROBES);
  assert.ok(state.confidence >= startConfidence);
  // Same answers, same placement: resumable after a reload.
  assert.deepEqual(placement(PLACES, among, answers), state);
});

const full = (slug: string, score = 1): Marks =>
  ({ [slug]: Object.fromEntries(place(slug).shows.map((k) => [k, { score, misses: 0, on: "2026-01-01" }])) });
const event = (slug: string, at: string): EvidenceEvent =>
  ({ id: `${slug}-${at}`, at, slug, kind: "questions", outcome: 1, misses: 0 });

test("retrieval mixes faded, shaky and unverified, interleaved across courses", () => {
  const faded = ["vectors", "matrices", "derivatives", "probability"];
  const evidence: Evidence = {
    ...none,
    marks: Object.assign({}, ...faded.map((s) => full(s))),
    placed: ["gradient-descent"],
    seen: faded,
  };
  const events = faded.map((s) => event(s, "2026-01-01T00:00:00.000Z"));
  const session = retrievalSession(PLACES, evidence, events, "2026-06-01T00:00:00.000Z", 8);
  assert.ok(session.length >= 4);
  assert.ok(session.some((i) => i.slug === "gradient-descent"), "placed-but-unshown is verified, not trusted forever");
  assert.ok(session.some((i) => i.mode === "teach-back"), "teach-back is in the mix");
  for (let i = 1; i < session.length; i++)
    if (session[i].group === session[i - 1].group)
      assert.ok(session.slice(i).every((x) => x.group === session[i].group), "same course neighbours only when nothing else is left");
});

test("retrieval never crams what was shown today, and is empty with no evidence", () => {
  assert.deepEqual(retrievalSession(PLACES, none, [], "2026-06-01T00:00:00.000Z"), []);
  const evidence: Evidence = { ...none, marks: full("vectors", 0.6), seen: ["vectors"] };
  const today = retrievalSession(PLACES, evidence, [event("vectors", "2026-06-01T00:00:00.000Z")], "2026-06-01T12:00:00.000Z");
  assert.ok(!today.some((i) => i.slug === "vectors"));
});
