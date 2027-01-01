import assert from "node:assert/strict";
import { test } from "node:test";
import { worlds } from "../src/domains/index.ts";
import type { EvidenceEvent } from "../src/lib/events.ts";
import { standings, type Evidence } from "../src/lib/guide.ts";
import {
  adaptivePath, applyProposal, learnerSummary, parsePlanReply, planMessages,
  planSession, planSignature, validatePlanProposal,
} from "../src/lib/planner.ts";
import { answerPlan, cleanCandidates } from "../src/server/planner-core.ts";
import { RateLimiter } from "../src/server/tutor-core.ts";
import { TutorCache, tutorCacheConfig } from "../src/server/tutor-cache.ts";

const ai = worlds().find((w) => w.domain.id === "ai")!;
const places = ai.places;
const path = ai.paths[0];
const NOW = new Date("2027-01-01T12:00:00.000Z");
const empty: Evidence = { marks: {}, seen: [], placed: [], tried: [] };
const mark = (score: number, on = "2026-12-20", misses = 0) => ({ score, misses, on });
/** First three path lessons shown strongly, long ago: mastered but faded. */
const faded: Evidence = {
  ...empty,
  seen: path.slugs.slice(0, 3),
  marks: Object.fromEntries(path.slugs.slice(0, 3).map((s) => [s, { questions: mark(1, "2026-06-01"), calculation: mark(1, "2026-06-01") }])),
};
const slips: EvidenceEvent[] = [0, 1].map((i) => ({
  id: `slip-${i}`, at: "2026-12-30T10:00:00.000Z", slug: path.slugs[3], kind: "questions",
  outcome: 0, misses: 1, item: 0, choice: 1, tag: "shape:direction", miss: true,
}));

test("a new learner gets the start of the route, inside the budget, prerequisites first", () => {
  const plan = planSession(places, empty, [], path.goals, 30, NOW);
  assert.ok(plan.items.length >= 1);
  assert.equal(plan.items[0].kind, "learn");
  assert.equal(plan.items[0].slug, path.slugs[0]);
  assert.ok(plan.minutes <= 30, `minutes ${plan.minutes}`);
  const seen = new Set<string>();
  for (const item of plan.items) {
    for (const dep of item.after) assert.ok(seen.has(dep), `${item.id} before ${dep}`);
    seen.add(item.id);
    assert.ok(item.reason.length > 10 && item.href.startsWith("/ai/"));
  }
  // A longer budget never plans less.
  assert.ok(planSession(places, empty, [], path.goals, 60, NOW).items.length >= plan.items.length);
  assert.ok(planSession(places, empty, [], path.goals, 15, NOW).minutes <= 15);
});

test("repair and review come before new material, with reasons from evidence", () => {
  const plan = planSession(places, faded, slips, path.goals, 60, NOW);
  const kinds = plan.items.map((i) => i.kind);
  assert.equal(kinds[0], "repair", kinds.join(","));
  assert.ok(kinds.includes("review"), kinds.join(","));
  assert.ok(kinds.indexOf("review") < (kinds.indexOf("learn") === -1 ? 99 : kinds.indexOf("learn")));
  assert.match(plan.items[0].reason, /same slip has come up 2 times/);
  assert.match(plan.items.find((i) => i.kind === "review")!.reason, /kept about/);
  // One item per lesson, however many reasons point at it.
  assert.equal(new Set(plan.candidates.map((i) => i.slug)).size, plan.candidates.length);
});

test("the adaptive path skips what is known, with honest reasons, keeping order", () => {
  const st = standings(places, faded);
  const view = adaptivePath(places, st, path.slugs);
  assert.equal(view.remaining.length + view.skipped.length, path.slugs.length);
  assert.ok(view.skipped.length >= 3);
  assert.match(view.skipped[0].why, /Mastered|known|Done/);
  assert.deepEqual(view.remaining.map((r) => r.slug), path.slugs.filter((s) => view.remaining.some((r) => r.slug === s)));
});

test("the learner summary is compact, capped and carries no history", () => {
  const summary = learnerSummary(ai.domain.title, path.title, places, faded, slips, 30, NOW);
  assert.ok(summary.counts.due >= 1);
  assert.deepEqual(summary.misconceptions, [{ tag: "shape:direction", count: 2 }]);
  const text = JSON.stringify(summary);
  assert.ok(text.length < 1200, text);
  assert.ok(!/2026|@|marks|events/.test(text));
  const plan = planSession(places, faded, slips, path.goals, 30, NOW);
  const sig = planSignature(summary, plan.candidates);
  assert.equal(sig, planSignature({ ...summary, counts: { ...summary.counts, ready: summary.counts.ready + 1 } }, plan.candidates), "small count changes share a signature");
  assert.notEqual(sig, planSignature({ ...summary, budget: 60 }, plan.candidates));
});

test("a model proposal is whitelist-clean: no invented steps, order and budget enforced", () => {
  const plan = planSession(places, empty, [], path.goals, 15, NOW);
  const ids = plan.candidates.map((i) => i.id);
  const wild = validatePlanProposal(
    { intro: "Go.", order: ["learn:no-such-lesson", ids[2], ids[2], ids[0], ids[1]], notes: { [ids[0]]: "Start here.", "learn:nope": "x" } },
    plan.candidates, 15,
  );
  assert.ok(!wild.order.includes("learn:no-such-lesson"));
  assert.equal(new Set(wild.order).size, wild.order.length);
  const minutes = wild.order.reduce((n, id) => n + plan.candidates.find((i) => i.id === id)!.minutes, 0);
  assert.ok(minutes <= 15 || wild.order.length === 1, `${minutes} over budget`);
  // Prerequisites precede dependents even when the model reverses them.
  const reversed = validatePlanProposal({ order: [...ids].reverse() }, plan.candidates, 60);
  const at = new Map(reversed.order.map((id, i) => [id, i]));
  for (const item of plan.candidates)
    for (const dep of item.after)
      if (at.has(item.id) && at.has(dep)) assert.ok(at.get(dep)! < at.get(item.id)!, `${dep} before ${item.id}`);
  assert.deepEqual(validatePlanProposal("nonsense", plan.candidates, 30).order, []);
  assert.deepEqual(validatePlanProposal({ order: "x" }, plan.candidates, 30).order, []);
  // Empty proposal = deterministic plan unchanged.
  assert.deepEqual(applyProposal(plan, { order: [], notes: {}, problems: [] }).items, plan.items);
  assert.equal(parsePlanReply("```json\n{\"order\":[]}\n```") !== null, true);
  assert.equal(parsePlanReply("not json"), null);
});

test("plan messages ground the model in candidates only", () => {
  const plan = planSession(places, faded, slips, path.goals, 30, NOW);
  const summary = learnerSummary(ai.domain.title, path.title, places, faded, slips, 30, NOW);
  const [system, user] = planMessages(summary, plan.candidates);
  assert.match(system.content, /only use the candidate ids/);
  assert.match(system.content, /Never invent/);
  for (const item of plan.candidates) assert.ok(user.content.includes(item.id));
});

const config = { key: "test-key", base: "https://provider.example/v1", model: "test-model" };
const askBody = () => {
  const plan = planSession(places, faded, slips, path.goals, 30, NOW);
  const summary = learnerSummary(ai.domain.title, path.title, places, faded, slips, 30, NOW);
  return {
    plan,
    body: {
      domain: "ai", goal: path.title, budget: 30, consent: true, summary,
      signature: planSignature(summary, plan.candidates),
      candidates: plan.candidates.map((i) => ({ kind: i.kind, slug: i.slug, reason: i.reason })),
    },
  };
};
const provider = (reply: string, counter = { calls: 0 }) => async () => {
  counter.calls++;
  return new Response(JSON.stringify({ choices: [{ message: { content: reply } }] }), { status: 200 });
};

test("server candidates are re-grounded: invented lessons and addresses never survive", () => {
  const clean = cleanCandidates(
    [{ kind: "learn", slug: "no-such-lesson", reason: "x" }, { kind: "learn", slug: path.slugs[0], reason: "y", href: "https://evil.example" }, { kind: "hack", slug: path.slugs[1] }],
    "ai",
  );
  assert.equal(clean.length, 1);
  assert.equal(clean[0].href, places.find((p) => p.slug === path.slugs[0])!.href);
});

test("consent, configuration and provider failure all fall back plainly", async () => {
  const { body } = askBody();
  const off = await answerPlan(body, { config: null, limiter: new RateLimiter(), address: "a", cache: null });
  assert.equal(off.ok, false); if (!off.ok) assert.equal(off.status, 503);
  const noConsent = await answerPlan({ ...body, consent: false }, { config, limiter: new RateLimiter(), address: "a", cache: null, fetchFn: provider("{}") });
  assert.equal(noConsent.ok, false); if (!noConsent.ok) assert.match(noConsent.error, /permission/);
  const down = await answerPlan(body, {
    config, limiter: new RateLimiter(), address: "a", cache: null,
    fetchFn: async () => new Response("no", { status: 500 }),
  });
  assert.equal(down.ok, false); if (!down.ok) assert.match(down.error, /plan below still stands/);
  const garbage = await answerPlan(body, {
    config, limiter: new RateLimiter(), address: "a", cache: null, fetchFn: provider("sure, do whatever"),
  });
  assert.equal(garbage.ok, false, "an unusable reply is a fallback, not a plan");
});

test("mock provider end-to-end, then the same state is served from cache", async () => {
  const { body, plan } = askBody();
  const order = plan.candidates.slice(0, 2).map((i) => i.id);
  const counter = { calls: 0 };
  const cache = new TutorCache(tutorCacheConfig({}));
  const deps = { config, limiter: new RateLimiter(50), address: "a", cache, fetchFn: provider(`\`\`\`json\n${JSON.stringify({ intro: "Repair first, then review.", order, notes: { [order[0]]: "This unlocks the rest." } })}\n\`\`\``, counter) };
  const first = await answerPlan(body, deps);
  assert.equal(first.ok, true);
  if (first.ok) {
    assert.equal(first.cache, "miss");
    assert.deepEqual(first.value.order, order);
    assert.match(first.value.intro!, /Repair first/);
  }
  const second = await answerPlan(body, deps);
  assert.equal(second.ok, true);
  if (second.ok) assert.equal(second.cache, "memory");
  assert.equal(counter.calls, 1, "repeat plan costs no provider call");
  // A model that invents a step gets it dropped server-side.
  const wild = await answerPlan({ ...body, signature: "other" }, {
    ...deps, cache: null,
    fetchFn: provider(JSON.stringify({ order: ["learn:invented", order[0]] })),
  });
  assert.equal(wild.ok, true);
  if (wild.ok) assert.deepEqual(wild.value.order, [order[0]]);
});
