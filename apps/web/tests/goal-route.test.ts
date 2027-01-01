import assert from "node:assert/strict";
import { test } from "node:test";
import { worlds } from "../src/domains/index.ts";
import { standings, type Evidence } from "../src/lib/guide.ts";
import {
  goalMessages, goalRoute, goalSummary, goalWords, normaliseGoal, pickGoals,
  retrieveCandidates, validateGoalProposal,
} from "../src/lib/goal-route.ts";
import type { Hit } from "../src/lib/search.ts";
import { answerGoal, cleanGoalSummary, goalCandidates } from "../src/server/goal-core.ts";
import { RateLimiter } from "../src/server/tutor-core.ts";
import { TutorCache, tutorCacheConfig } from "../src/server/tutor-cache.ts";

/* Phase D: a goal in plain words becomes a route. Lexical retrieval and
   the prerequisite closure are the product; the model only interprets,
   chooses among server-grounded candidates, and narrates — or asks one
   clarifying question. Everything degrades to the deterministic route. */

const ai = worlds().find((w) => w.domain.id === "ai")!;
const places = ai.places;
const empty: Evidence = { marks: {}, seen: [], placed: [], tried: [] };
const config = { key: "test-key", base: "https://provider.example/v1", model: "test-model" };
const provider = (reply: string, counter = { calls: 0 }) => async () => {
  counter.calls++;
  return new Response(JSON.stringify({ choices: [{ message: { content: reply } }] }), { status: 200 });
};

test("goal words keep the topic and drop the sentence around it", () => {
  assert.deepEqual(goalWords("I want to build a chatbot for my shop"), ["chatbot", "shop"]);
  assert.deepEqual(goalWords("Why do transformers hallucinate?"), ["transformer", "hallucinate"]);
  assert.equal(normaliseGoal("  Build a Chatbot!! "), normaliseGoal("build a chatbot"));
});

test("lexical retrieval finds real lessons for plain-words goals, same subject only", () => {
  const chat = goalCandidates("ai", "I want to build a chatbot for my shop");
  assert.ok(chat.length > 0, "chatbot goal retrieves candidates");
  assert.ok(chat.every((c) => places.some((p) => p.slug === c.slug)), "every candidate is a real place");
  const hall = goalCandidates("ai", "why do transformers hallucinate?");
  assert.ok(hall.some((c) => c.slug.includes("transformer") || c.slug.includes("language")),
    `transformer/hallucination goal retrieves the right neighbourhood: ${hall.map((c) => c.slug).join(", ")}`);
  assert.deepEqual(goalCandidates("ai", "zzqqxxyy nonsensewords"), []);
  assert.deepEqual(goalCandidates("no-such-domain", "chatbot"), []);
});

test("retrieval scores title over summary and ignores glossary and other subjects", () => {
  const hit = (title: string, more: Partial<Hit> = {}): Hit => ({
    slug: title.toLowerCase().replaceAll(" ", "-"), title, summary: "", also: [],
    href: "/ai/learn/x", domain: "AI", home: "ai", ...more,
  });
  const hits = [
    hit("Chatbots in practice"),
    hit("Tokens", { summary: "Every chatbot answer is built from these." }),
    hit("Chatbot", { kind: "Glossary" }),
    hit("Chatbot radios", { home: "networking", domain: "Wi-Fi" }),
  ];
  const found = retrieveCandidates(hits, "build a chatbot", "ai");
  assert.deepEqual(found.map((c) => c.title), ["Chatbots in practice", "Tokens"]);
  assert.ok(found[0].score > found[1].score);
});

test("the deterministic route is prerequisite closure, known lessons skipped with reasons", () => {
  const candidates = goalCandidates("ai", "why do transformers hallucinate?");
  const ends = pickGoals(candidates);
  assert.ok(ends.length >= 1 && ends.length <= 4);
  const st = standings(places, empty);
  const route = goalRoute(places, st, ends, candidates);
  assert.ok(route.steps.length > ends.length, "closure adds prerequisites");
  assert.equal(route.minutes, route.steps.reduce((n, s) => n + s.minutes, 0));
  // Teaching order: every prerequisite that is on the route stands earlier.
  const at = new Map(route.steps.map((s, i) => [s.slug, i]));
  for (const step of route.steps)
    for (const need of places.find((p) => p.slug === step.slug)!.needs)
      if (at.has(need)) assert.ok(at.get(need)! < at.get(step.slug)!, `${need} before ${step.slug}`);
  assert.ok(route.steps.filter((s) => s.goal).every((s) => ends.includes(s.slug)));
  assert.ok(route.steps.every((s) => s.reason.length > 10));

  // Knowing the first steps skips them, with the honest reason, and shortens the route.
  const firstTwo = route.steps.slice(0, 2).map((s) => s.slug);
  const knownSt = standings(places, { ...empty, placed: firstTwo });
  const shorter = goalRoute(places, knownSt, ends, candidates);
  assert.ok(shorter.steps.length < route.steps.length);
  assert.ok(firstTwo.every((s) => shorter.skipped.some((k) => k.slug === s && /known|Mastered|Done/.test(k.why))));
});

test("whitelist validation drops invented ends, caps at four, keeps one clarifying question", () => {
  const candidates = goalCandidates("ai", "build a chatbot");
  const real = candidates.map((c) => c.slug);
  const wild = validateGoalProposal(
    { intro: "Here is the way.", goals: ["invented-lesson", real[0], real[0]], notes: { [real[0]]: "Start here.", invented: "no" } },
    candidates,
  );
  assert.deepEqual(wild.goals, [real[0]]);
  assert.deepEqual(Object.keys(wild.notes), [real[0]]);
  assert.ok(wild.problems.length > 0);

  const many = validateGoalProposal({ goals: [...real, ...real] }, candidates);
  assert.ok(many.goals.length <= 4);

  const vague = validateGoalProposal(
    { goals: [], clarify: "Do you mean building one, or understanding how they work?" }, candidates);
  assert.deepEqual(vague.goals, []);
  assert.match(vague.clarify!, /building one/);
  // A question alongside chosen ends is not a clarification; the ends stand.
  const both = validateGoalProposal({ goals: [real[0]], clarify: "Or something else?" }, candidates);
  assert.equal(both.clarify, undefined);
  assert.deepEqual(validateGoalProposal("whatever", candidates).goals, []);
  assert.deepEqual(validateGoalProposal(null, candidates).goals, []);
});

test("the summary that may leave the browser is counts and capped titles only", () => {
  const st = standings(places, { ...empty, placed: places.slice(0, 3).map((p) => p.slug) });
  const summary = goalSummary(places, st);
  assert.ok(summary.knownCount >= 3);
  assert.ok(summary.knownTitles.length <= 5);
  const cleaned = cleanGoalSummary({ knownCount: 10_000, knownTitles: ["x".repeat(200), 42, "Vectors"] });
  assert.equal(cleaned.knownCount, 999);
  assert.deepEqual(cleaned.knownTitles.map((t) => t.length), [80, 7]);
  const messages = goalMessages("AI", "build a chatbot", goalCandidates("ai", "build a chatbot"), summary);
  assert.match(messages[0].content, /only use the candidate slugs/);
  assert.match(messages[1].content, /build a chatbot/);
});

test("consent, configuration, empty retrieval and provider failure all fall back plainly", async () => {
  const body = { domain: "ai", goal: "build a chatbot for my shop", consent: true, summary: { knownCount: 0, knownTitles: [] } };
  const off = await answerGoal(body, { config: null, limiter: new RateLimiter(), address: "a", cache: null });
  assert.equal(off.ok, false); if (!off.ok) assert.equal(off.status, 503);
  const noConsent = await answerGoal({ ...body, consent: false },
    { config, limiter: new RateLimiter(), address: "a", cache: null, fetchFn: provider("{}") });
  assert.equal(noConsent.ok, false); if (!noConsent.ok) assert.match(noConsent.error, /permission/);
  const noMatch = await answerGoal({ ...body, goal: "zzqqxxyy nonsensewords" },
    { config, limiter: new RateLimiter(), address: "a", cache: null, fetchFn: provider("{}") });
  assert.equal(noMatch.ok, false); if (!noMatch.ok) assert.equal(noMatch.status, 422);
  const down = await answerGoal(body, {
    config, limiter: new RateLimiter(), address: "a", cache: null,
    fetchFn: async () => new Response("no", { status: 500 }),
  });
  assert.equal(down.ok, false); if (!down.ok) assert.match(down.error, /route below still stands/);
  const garbage = await answerGoal(body, {
    config, limiter: new RateLimiter(), address: "a", cache: null, fetchFn: provider("sure, learn everything"),
  });
  assert.equal(garbage.ok, false, "an unusable reply is a fallback, not a route");
});

test("mock provider end-to-end, clarifying question, then the same goal is served from cache", async () => {
  const body = { domain: "ai", goal: "I want to build a chatbot for my shop", consent: true, summary: { knownCount: 0, knownTitles: [] } };
  const candidates = goalCandidates("ai", body.goal);
  const end = candidates[0].slug;
  const counter = { calls: 0 };
  const cache = new TutorCache(tutorCacheConfig({}));
  const deps = {
    config, limiter: new RateLimiter(50), address: "a", cache,
    fetchFn: provider(`\`\`\`json\n${JSON.stringify({ intro: "From tokens to a working shop assistant.", goals: ["invented", end], notes: { [end]: "The end of the route." }, clarify: null })}\n\`\`\``, counter),
  };
  const first = await answerGoal(body, deps);
  assert.equal(first.ok, true);
  if (first.ok) {
    assert.equal(first.cache, "miss");
    assert.deepEqual(first.value.goals, [end], "invented end dropped server-side");
    assert.match(first.value.intro!, /shop assistant/);
  }
  // Same normalised goal, different casing and punctuation: shared cache, no new call.
  const second = await answerGoal({ ...body, goal: "i want to build a chatbot for my shop!!" }, deps);
  assert.equal(second.ok, true);
  if (second.ok) assert.equal(second.cache, "memory");
  assert.equal(counter.calls, 1, "repeat goal costs no provider call");

  const vague = await answerGoal({ ...body, goal: "I want to learn about models" }, {
    config, limiter: new RateLimiter(), address: "a", cache: null,
    fetchFn: provider(JSON.stringify({ goals: [], notes: {}, clarify: "Models that predict, or models that generate?" })),
  });
  assert.equal(vague.ok, true);
  if (vague.ok) assert.match(vague.value.clarify!, /predict, or/);
});
