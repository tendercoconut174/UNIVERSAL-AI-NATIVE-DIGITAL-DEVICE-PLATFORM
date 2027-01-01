import assert from "node:assert/strict";
import { test } from "node:test";
import { worlds } from "../src/domains/index.ts";
import { route, standings, type Evidence } from "../src/lib/guide.ts";
import { makeRoute, parseRoute, routeSpot } from "../src/lib/active-route.ts";

/* The map route bug: Find my route showed the right order, but lesson
   Next fell back to course order and jumped chapters. The route is now
   kept, and navigation follows it until the learner leaves it. */

const ai = worlds().find((w) => w.domain.id === "ai")!;
const empty: Evidence = { marks: {}, seen: [], placed: [], tried: [] };

test("route order, not course order, gives next and previous", () => {
  const st = standings(ai.places, empty);
  const goal = ai.places.at(-1)!.slug;
  const way = route(ai.places, st, [goal]);
  assert.ok(way.length > 2, "a real route has several steps");
  const active = makeRoute("ai", `Route to ${ai.places.at(-1)!.title}`, [...way, goal], "map")!;
  for (let i = 0; i < active.steps.length; i++) {
    const spot = routeSpot(active, "ai", active.steps[i])!;
    assert.equal(spot.index, i);
    assert.equal(spot.total, active.steps.length);
    assert.equal(spot.after, active.steps[i + 1] ?? null, "next is the next route step");
    assert.equal(spot.before, active.steps[i - 1] ?? null, "previous is the previous route step");
  }
});

test("no route, wrong domain, or lesson not on the route falls back", () => {
  const active = makeRoute("ai", "Route", ["a", "b", "c"], "goal")!;
  assert.equal(routeSpot(null, "ai", "a"), null);
  assert.equal(routeSpot(undefined, "ai", "a"), null);
  assert.equal(routeSpot(active, "networking", "a"), null);
  assert.equal(routeSpot(active, "ai", "not-on-route"), null);
  assert.equal(routeSpot(active, "ai", "c")!.after, null, "last step has no next");
});

test("routes are cleaned, deduplicated and survive saving", () => {
  const active = makeRoute("ai", "  Route to X  ", ["a", "b", "a", "", "c"], "session")!;
  assert.deepEqual(active.steps, ["a", "b", "c"]);
  assert.equal(active.title, "Route to X");
  assert.deepEqual(parseRoute(JSON.parse(JSON.stringify(active))), active, "persistence round-trip");
  assert.equal(makeRoute("ai", "Empty", [], "map"), null);
  assert.equal(makeRoute("", "No domain", ["a"], "map"), null);
});

test("damaged saved routes mean no route, never a crash", () => {
  for (const bad of [null, 42, "route", {}, { domain: "ai" }, { domain: "ai", title: "x", steps: "a", source: "map" },
    { domain: "ai", title: "x", steps: [1], source: "map" }, { domain: "ai", title: "x", steps: ["a"], source: "elsewhere" }])
    assert.equal(parseRoute(bad), null, JSON.stringify(bad));
});
