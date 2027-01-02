import assert from "node:assert/strict";
import { test } from "node:test";
import { worlds } from "../src/domains/index.ts";
import { tutorMessages, groundingOf } from "../src/lib/llm-tutor.ts";
import { answerTutor, RateLimiter } from "../src/server/tutor-core.ts";
import {
  normaliseQuestion, tutorCacheConfig, tutorCacheKey, TutorCache,
} from "../src/server/tutor-cache.ts";

const ai = worlds().find((w) => w.domain.id === "ai")!;
const entry = ai.lessons.get("gradient-descent") ?? [...ai.lessons.values()][0];
const lesson = entry.lesson;
const config = { key: "test", base: "https://provider.example/v1", model: "m" };
const ask = (question: string, extra: Record<string, unknown> = {}) => ({
  domain: "ai", slug: lesson.slug, question, consent: true, ...extra,
});
const memoryCache = (over: Record<string, unknown> = {}) =>
  new TutorCache({ enabled: true, ttlSeconds: 7 * 86400, memoryTtlSeconds: 7200, memoryEntries: 500, ...over });

/** A counting mock provider: the whole point is how often it is called. */
function countingProvider(reply = "What do you expect to happen?", ok = true) {
  let calls = 0;
  const fetchFn = async () => {
    calls++;
    return { ok, status: ok ? 200 : 500, json: async () => ({ choices: [{ message: { content: reply } }] }) } as Response;
  };
  return { fetchFn, calls: () => calls };
}

test("normalisation merges only the same question, never a different one", () => {
  assert.equal(normaliseQuestion("  Why   does it BOUNCE? "), "why does it bounce");
  assert.equal(normaliseQuestion("Why does it bounce"), normaliseQuestion("why does it bounce?!"));
  assert.equal(normaliseQuestion("don’t"), normaliseQuestion("don't"));
  assert.notEqual(normaliseQuestion("why does it bounce"), normaliseQuestion("why does it not bounce"));
  assert.notEqual(normaliseQuestion("what is lr 0.1"), normaliseQuestion("what is lr 0.01"));
});

test("cache key covers model, grounding, beat, bench, transcript and question", () => {
  const g = groundingOf(lesson, "AI", undefined, undefined, []);
  const sampling = { temperature: 0.3, maxTokens: 500 };
  const base = tutorCacheKey("m", tutorMessages(g, "Why?"), sampling);
  assert.equal(base, tutorCacheKey("m", tutorMessages(g, "  why "), sampling), "same ask, same key");
  assert.notEqual(base, tutorCacheKey("other-model", tutorMessages(g, "Why?"), sampling));
  assert.notEqual(base, tutorCacheKey("m", tutorMessages(g, "Why not?"), sampling));
  const beat = groundingOf(lesson, "AI", undefined, undefined, [], undefined, "check");
  assert.notEqual(base, tutorCacheKey("m", tutorMessages(beat, "Why?"), sampling), "beat is in the key");
  const bench = groundingOf(lesson, "AI", undefined, undefined, [], undefined, undefined, [{ label: "Rate", value: 0.1 }]);
  assert.notEqual(base, tutorCacheKey("m", tutorMessages(bench, "Why?"), sampling), "bench state is in the key");
  assert.notEqual(
    base,
    tutorCacheKey("m", tutorMessages(g, "Why?", [{ role: "learner", text: "earlier" }]), sampling),
    "transcript is in the key",
  );
  assert.ok(!base.includes("why"), "the question itself is never in the key");
  // A prompt edit changes the system message, so old replies never serve.
  const reprompted = tutorMessages(g, "Why?").map((m) =>
    m.role === "system" ? { ...m, content: `${m.content}\nAnswer first.` } : m);
  assert.notEqual(base, tutorCacheKey("m", reprompted, sampling), "prompt edit invalidates the cache");
});

test("an identical repeat ask is served from memory with no provider call", async () => {
  const provider = countingProvider();
  const cache = memoryCache();
  const deps = { config, limiter: new RateLimiter(), address: "a", fetchFn: provider.fetchFn, cache };
  const first = await answerTutor(ask("Why does it bounce?"), deps);
  const second = await answerTutor(ask("  why   does it bounce "), deps);
  assert.ok(first.ok && second.ok);
  if (first.ok && second.ok) {
    assert.equal(first.cache, "miss");
    assert.equal(second.cache, "memory");
    assert.equal(second.value.answer, first.value.answer);
  }
  assert.equal(provider.calls(), 1, "second ask cost no credits");
  const different = await answerTutor(ask("Why does it settle?"), deps);
  assert.ok(different.ok && different.cache === "miss");
  assert.equal(provider.calls(), 2, "a different question still reaches the provider");
});

test("consent and the abuse limit gate cache hits exactly like misses", async () => {
  const provider = countingProvider();
  const cache = memoryCache();
  const warm = await answerTutor(ask("Why?"), {
    config, limiter: new RateLimiter(), address: "a", fetchFn: provider.fetchFn, cache,
  });
  assert.ok(warm.ok);
  const noConsent = await answerTutor(ask("Why?", { consent: false }), {
    config, limiter: new RateLimiter(), address: "a", fetchFn: provider.fetchFn, cache,
  });
  assert.ok(!noConsent.ok && noConsent.status === 400, "no consent, no cached answer either");
  const limiter = new RateLimiter(1, 60_000);
  const hit = await answerTutor(ask("Why?"), { config, limiter, address: "a", fetchFn: provider.fetchFn, cache, now: 0 });
  assert.ok(hit.ok && hit.cache === "memory");
  const refused = await answerTutor(ask("Why?"), { config, limiter, address: "a", fetchFn: provider.fetchFn, cache, now: 1 });
  assert.ok(!refused.ok && refused.status === 429, "hits still count toward the abuse limit");
  assert.equal(provider.calls(), 1);
});

test("provider failures are never cached", async () => {
  let calls = 0;
  const fetchFn = async () => {
    calls++;
    const ok = calls > 1;
    return { ok, status: ok ? 200 : 500, json: async () => ({ choices: [{ message: { content: "Recovered." } }] }) } as Response;
  };
  const cache = memoryCache();
  const deps = { config, limiter: new RateLimiter(), address: "a", fetchFn, cache };
  const down = await answerTutor(ask("Why?"), deps);
  assert.ok(!down.ok && down.status === 502);
  const retry = await answerTutor(ask("Why?"), deps);
  assert.ok(retry.ok && retry.cache === "miss", "the retry really retries");
  const third = await answerTutor(ask("Why?"), deps);
  assert.ok(third.ok && third.cache === "memory");
  assert.equal(calls, 2);
});

test("memory tier expires by TTL and evicts least-recently-used", async () => {
  const cache = memoryCache({ memoryTtlSeconds: 10, memoryEntries: 2 });
  await cache.set("k1", { answer: "one" }, 0);
  assert.equal((await cache.get("k1", 9_999))?.source, "memory");
  assert.equal(await cache.get("k1", 10_001), null, "expired entries are misses");
  await cache.set("a", { answer: "a" }, 0);
  await cache.set("b", { answer: "b" }, 0);
  await cache.get("a", 1); // a is now most-recently used
  await cache.set("c", { answer: "c" }, 2);
  assert.equal(await cache.get("b", 3), null, "least-recently-used evicted");
  assert.ok(await cache.get("a", 3));
  assert.ok(await cache.get("c", 3));
});

test("redis tier: hit avoids the provider, failure falls through to it", async () => {
  const store = new Map<string, string>();
  const redisFetch = async (_url: string, init: RequestInit) => {
    const [command, key, value] = JSON.parse(String(init.body)) as [string, string, string];
    if (command === "GET") return { ok: true, status: 200, json: async () => ({ result: store.get(key) ?? null }) } as Response;
    if (command === "SET") { store.set(key, value); return { ok: true, status: 200, json: async () => ({ result: "OK" }) } as Response; }
    throw new Error("unexpected command");
  };
  const redis = { url: "https://redis.example", token: "t" };
  const provider = countingProvider("From the provider.");
  // First instance populates Redis; a fresh instance (cold memory) reads it.
  const first = await answerTutor(ask("Why?"), {
    config, limiter: new RateLimiter(), address: "a", fetchFn: provider.fetchFn,
    cache: new TutorCache({ enabled: true, ttlSeconds: 60, memoryTtlSeconds: 60, memoryEntries: 10, redis }, redisFetch),
  });
  assert.ok(first.ok && first.cache === "miss");
  assert.equal(store.size, 1);
  const cold = await answerTutor(ask("why"), {
    config, limiter: new RateLimiter(), address: "a", fetchFn: provider.fetchFn,
    cache: new TutorCache({ enabled: true, ttlSeconds: 60, memoryTtlSeconds: 60, memoryEntries: 10, redis }, redisFetch),
  });
  assert.ok(cold.ok && cold.cache === "redis", "shared tier serves a cold instance");
  assert.equal(provider.calls(), 1, "no second provider call across instances");

  const brokenRedis = async () => { throw new Error("redis down"); };
  const survived = await answerTutor(ask("Why else?"), {
    config, limiter: new RateLimiter(), address: "a", fetchFn: provider.fetchFn,
    cache: new TutorCache({ enabled: true, ttlSeconds: 60, memoryTtlSeconds: 60, memoryEntries: 10, redis }, brokenRedis),
  });
  assert.ok(survived.ok && survived.cache === "miss", "redis failure is a miss, never an error");
});

test("concurrent identical asks share one provider call", async () => {
  let calls = 0;
  const fetchFn = async () => {
    calls++;
    await new Promise((resolve) => setTimeout(resolve, 20));
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: "Shared." } }] }) } as Response;
  };
  const cache = memoryCache();
  const deps = { config, limiter: new RateLimiter(), address: "a", fetchFn, cache };
  const [one, two] = await Promise.all([answerTutor(ask("Why?"), deps), answerTutor(ask("why?"), deps)]);
  assert.ok(one.ok && two.ok);
  assert.equal(calls, 1, "one provider call for two identical concurrent asks");
});

test("cache config: on by default, off switch, redis names, https only", () => {
  assert.equal(tutorCacheConfig({}).enabled, true);
  assert.equal(tutorCacheConfig({}).redis, undefined);
  assert.equal(tutorCacheConfig({}).ttlSeconds, 7 * 86400);
  assert.equal(tutorCacheConfig({ TUTOR_CACHE: "off" }).enabled, false);
  assert.equal(tutorCacheConfig({ TUTOR_CACHE_TTL: "3600" }).ttlSeconds, 3600);
  const upstash = tutorCacheConfig({ UPSTASH_REDIS_REST_URL: "https://x.upstash.io/", UPSTASH_REDIS_REST_TOKEN: "t" });
  assert.deepEqual(upstash.redis, { url: "https://x.upstash.io", token: "t" });
  const kv = tutorCacheConfig({ KV_REST_API_URL: "https://kv.example", KV_REST_API_TOKEN: "t" });
  assert.equal(kv.redis?.url, "https://kv.example");
  assert.equal(
    tutorCacheConfig({ UPSTASH_REDIS_REST_URL: "http://insecure.example", UPSTASH_REDIS_REST_TOKEN: "t" }).redis,
    undefined,
    "plain http redis is refused",
  );
});

test("a disabled cache behaves exactly as before", async () => {
  const provider = countingProvider();
  const deps = { config, limiter: new RateLimiter(), address: "a", fetchFn: provider.fetchFn, cache: null };
  const one = await answerTutor(ask("Why?"), deps);
  const two = await answerTutor(ask("Why?"), deps);
  assert.ok(one.ok && two.ok);
  if (one.ok && two.ok) assert.deepEqual([one.cache, two.cache], ["off", "off"]);
  assert.equal(provider.calls(), 2);
});

/** Mock Gemini embedContent: known phrases get known vectors. */
function mockEmbed(vectors: Record<string, number[]>, fail = false) {
  let calls = 0;
  const fetchFn = async (url: string, init: RequestInit) => {
    calls++;
    assert.match(url, /:embedContent$/);
    if (fail) return { ok: false, status: 500, json: async () => ({}) } as Response;
    const body = JSON.parse(String(init.body));
    const text = body.content.parts[0].text as string;
    const values = vectors[text] ?? [0, 0, 1, 0, 0, 0, 0, 0];
    return { ok: true, status: 200, json: async () => ({ embedding: { values } }) } as Response;
  };
  return { fetchFn, calls: () => calls };
}
const semanticCache = (embedFetch: (u: string, i: RequestInit) => Promise<Response>, over: Record<string, unknown> = {}) =>
  new TutorCache({
    enabled: true, ttlSeconds: 7 * 86400, memoryTtlSeconds: 7200, memoryEntries: 500,
    embed: { key: "test", model: "gemini-embedding-001", base: "https://embed.example/v1beta", dims: 256, threshold: 0.94 },
    ...over,
  }, embedFetch);
const V = {
  "why does it bounce": [1, 0, 0, 0, 0, 0, 0, 0],
  "why does the loss bounce around": [0.99, 0.14, 0, 0, 0, 0, 0, 0], // cosine ~0.99
  "what is a learning rate": [0, 1, 0, 0, 0, 0, 0, 0], // unrelated
  "why does it bounce sometimes": [0.8, 0.6, 0, 0, 0, 0, 0, 0], // cosine 0.8, below threshold
};

test("semantic hit: a reworded question reuses the reply, no LLM call", async () => {
  const provider = countingProvider("Steps overshoot the valley.");
  const embed = mockEmbed(V);
  const cache = semanticCache(embed.fetchFn);
  const deps = { config, limiter: new RateLimiter(), address: "a", fetchFn: provider.fetchFn, cache };
  const first = await answerTutor(ask("Why does it bounce?"), deps);
  assert.ok(first.ok && first.cache === "miss");
  const reworded = await answerTutor(ask("Why does the loss bounce around?"), deps);
  assert.ok(reworded.ok && reworded.cache === "semantic");
  if (reworded.ok) assert.equal(reworded.value.answer, "Steps overshoot the valley.");
  assert.equal(provider.calls(), 1, "semantic hit cost an embedding, not an LLM call");
  const again = await answerTutor(ask("Why does the loss bounce around?"), deps);
  assert.ok(again.ok && again.cache === "memory", "semantic hit is aliased to an exact entry");
  assert.equal(embed.calls(), 2, "the repeat needed no embedding either");
});

test("below threshold and unrelated questions still reach the LLM", async () => {
  const provider = countingProvider();
  const cache = semanticCache(mockEmbed(V).fetchFn);
  const deps = { config, limiter: new RateLimiter(), address: "a", fetchFn: provider.fetchFn, cache };
  await answerTutor(ask("Why does it bounce?"), deps);
  const near = await answerTutor(ask("Why does it bounce sometimes?"), deps);
  assert.ok(near.ok && near.cache === "miss", "cosine 0.8 is not confident enough to reuse");
  const far = await answerTutor(ask("What is a learning rate?"), deps);
  assert.ok(far.ok && far.cache === "miss");
  assert.equal(provider.calls(), 3);
});

test("semantic scope isolation: different beat or bench never matches", async () => {
  const provider = countingProvider();
  const cache = semanticCache(mockEmbed(V).fetchFn);
  const deps = { config, limiter: new RateLimiter(), address: "a", fetchFn: provider.fetchFn, cache };
  await answerTutor(ask("Why does it bounce?", { beat: "explain" }), deps);
  const otherBeat = await answerTutor(ask("Why does the loss bounce around?", { beat: "check" }), deps);
  assert.ok(otherBeat.ok && otherBeat.cache === "miss", "check beat never reuses an explain answer");
  const inConversation = await answerTutor(ask("Why does the loss bounce around?", {
    beat: "explain",
    transcript: [{ role: "learner", text: "earlier" }, { role: "tutor", text: "What do you expect?" }],
  }), deps);
  assert.ok(inConversation.ok && inConversation.cache === "miss", "mid-conversation asks are never semantically reused");
  const sameScope = await answerTutor(ask("Why does the loss bounce around?", { beat: "explain" }), deps);
  assert.ok(sameScope.ok && sameScope.cache === "semantic");
});

test("embedding failure falls through to the LLM; semantic off by default", async () => {
  const provider = countingProvider();
  const broken = semanticCache(mockEmbed(V, true).fetchFn);
  const survived = await answerTutor(ask("Why does it bounce?"), {
    config, limiter: new RateLimiter(), address: "a", fetchFn: provider.fetchFn, cache: broken,
  });
  assert.ok(survived.ok && survived.cache === "miss", "embedding down is a miss, never an error");
  assert.equal(tutorCacheConfig({}).embed, undefined, "no embedding key, no semantic tier");
  const cfg = tutorCacheConfig({ TUTOR_EMBED_API_KEY: "k" });
  assert.equal(cfg.embed?.model, "gemini-embedding-001");
  assert.equal(cfg.embed?.threshold, 0.94);
  assert.equal(tutorCacheConfig({ TUTOR_EMBED_API_KEY: "k", TUTOR_SEMANTIC_THRESHOLD: "0.1" }).embed?.threshold, 0.5,
    "threshold is clamped so a typo cannot disable the guard");
  assert.equal(tutorCacheConfig({ TUTOR_EMBED_API_KEY: "k", TUTOR_EMBED_BASE: "http://insecure.example" }).embed, undefined);
});

test("semantic hit proposals are revalidated against the current bench", async () => {
  const { MANIFESTS } = await import("../src/domains/ai/labs/manifests.ts");
  const manifest = MANIFESTS[lesson.slug];
  const param = manifest.params.find((p) => p.kind === "number" && p.max !== undefined)!;
  const reply = `Try a smaller step.\n\n\`\`\`json\n{"action":{"params":{"${param.key}":${(param.max ?? 0) + 999},"bogus":1},"highlight":"no-such-part"}}\n\`\`\``;
  const provider = countingProvider(reply);
  const cache = semanticCache(mockEmbed(V).fetchFn);
  const deps = { config, limiter: new RateLimiter(), address: "a", fetchFn: provider.fetchFn, cache };
  await answerTutor(ask("Why does it bounce?"), deps);
  const hit = await answerTutor(ask("Why does the loss bounce around?"), deps);
  assert.ok(hit.ok && hit.cache === "semantic");
  if (hit.ok) {
    assert.ok((hit.value.proposal!.params[param.key] as number) <= (param.max ?? Infinity), "clamped on reuse");
    assert.ok(!("bogus" in hit.value.proposal!.params), "unknown param never survives reuse");
    assert.equal(hit.value.proposal!.highlight, undefined);
  }
});
