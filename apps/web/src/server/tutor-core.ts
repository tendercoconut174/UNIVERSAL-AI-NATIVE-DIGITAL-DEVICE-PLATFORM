import { world } from "../domains/index.ts";
import { MANIFESTS as aiManifests } from "../domains/ai/labs/manifests.ts";
import { MANIFESTS as linuxManifests } from "../domains/linux/labs/manifests.ts";
import { MANIFESTS as networkingManifests } from "../domains/networking/labs/manifests.ts";
import type { BenchManifest } from "../labs/kit/manifest.ts";
import {
  asBeat, benchSummary, cleanTranscript, groundingOf, parseReply, questionProblem,
  tutorMessages, validateProposal, TUTOR_LIMITS, type TutorProposal,
} from "../lib/llm-tutor.ts";
import { describeScene, diagramToScene, sceneHighlights } from "../lib/scene.ts";
import {
  defaultTutorCache, tutorCacheKey, tutorScopeKey, type CacheSource, type CachedReply, type TutorCache,
} from "./tutor-cache.ts";

export { TutorCache, tutorCacheConfig, tutorCacheKey, normaliseQuestion } from "./tutor-cache.ts";
export type { CacheSource, CachedReply } from "./tutor-cache.ts";

/**
 * The gated LLM tutor's server half. Off unless the environment says
 * otherwise: with no TUTOR_API_KEY/TUTOR_MODEL the route answers
 * "not enabled" and the site is exactly the scripted tutor it was.
 * The key never leaves this file's process; learner messages are not
 * logged or stored (only tutor replies, under a hashed key — see
 * tutor-cache.ts); the grounding context is built here from the compiled lesson,
 * never accepted from the client.
 */

export interface TutorConfig { key: string; base: string; model: string }

/** Provider-agnostic: any OpenAI-compatible chat-completions endpoint. */
export function tutorConfig(env: Record<string, string | undefined> = process.env): TutorConfig | null {
  const key = env.TUTOR_API_KEY?.trim();
  const model = env.TUTOR_MODEL?.trim();
  if (!key || !model) return null;
  const base = (env.TUTOR_API_BASE?.trim() || "https://api.openai.com/v1").replace(/\/+$/, "");
  if (!URL.canParse(base) || !base.startsWith("https://")) return null;
  return { key, base, model };
}

export const tutorEnabled = (env?: Record<string, string | undefined>) => tutorConfig(env) !== null;

/**
 * A small in-memory rate limiter, per address. Honest limits: it resets
 * when the function instance does and does not span instances, so it
 * blunts casual abuse and runaway cost; it is not a quota system. The
 * provider's own spend cap is the hard ceiling (see README).
 */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  private count: number;
  private windowMs: number;
  constructor(count: number = TUTOR_LIMITS.rateCount, windowMs: number = TUTOR_LIMITS.rateWindowMs) {
    this.count = count; this.windowMs = windowMs;
  }
  /** True when this address may ask now; records the ask when it may. */
  allow(address: string, now = Date.now()): boolean {
    const recent = (this.hits.get(address) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.count) { this.hits.set(address, recent); return false; }
    recent.push(now);
    this.hits.set(address, recent);
    if (this.hits.size > 10_000) this.hits.clear();
    return true;
  }
}

const MANIFESTS: Record<string, Record<string, BenchManifest>> = {
  ai: aiManifests, networking: networkingManifests, linux: linuxManifests,
};

export interface TutorAsk {
  domain?: unknown; slug?: unknown; question?: unknown; consent?: unknown; misconception?: unknown;
  /** Guided beat, client-held transcript and bench params — all revalidated here. */
  beat?: unknown; transcript?: unknown; bench?: unknown;
}
export interface TutorAnswer { answer: string; proposal?: TutorProposal }
export type TutorResult =
  | { ok: true; value: TutorAnswer; cache: CacheSource }
  | { ok: false; status: number; error: string };

/** Sampling settings, named because they are part of the cache key.
 * Temperature is deliberately low: hint-style tutoring wants steadiness,
 * and steadier answers are the ones worth caching and reusing. */
export const TUTOR_SAMPLING = { temperature: 0.3, maxTokens: TUTOR_LIMITS.maxTokens } as const;


/**
 * One lesson's grounding, built server-side from compiled authored
 * material — shared by the tutor, session planning's neighbours and
 * generated practice, so every model surface teaches from the same page.
 * Also returns every stem the lesson already asks (quiz, calculation,
 * prediction, code, practice lines), which generated items must not
 * near-duplicate. Null when the domain or lesson does not exist.
 */
export function lessonGrounding(domain: unknown, slug: unknown, misconception?: unknown) {
  if (typeof domain !== "string" || typeof slug !== "string") return null;
  const w = world(domain);
  const entry = w?.lessons.get(slug);
  if (!w || !entry) return null;
  const lesson = entry.lesson;
  const place = w.places.find((p) => p.name === slug && p.kind === "lesson");
  const titleOf = (key: string) => w.places.find((p) => p.slug === key)?.title ?? key;
  // Prerequisites carry their summary and key words, and the glossary
  // terms for this lesson and its prerequisites come along, so the
  // tutor can answer a basic definition ("what is training data?")
  // from authored material instead of refusing it as off-topic.
  const needPlaces = (place?.needs ?? []).map((key) => w.places.find((p) => p.slug === key));
  const needs = (place?.needs ?? []).map((key, i) => {
    const needEntry = needPlaces[i] ? w.lessons.get(needPlaces[i]!.name) : undefined;
    return {
      title: titleOf(key), because: place!.because[key] ?? "",
      ...(needEntry ? { summary: needEntry.lesson.summary, words: needEntry.lesson.idea?.words ?? [] } : {}),
    };
  });
  const glossarySlugs = new Set([lesson.slug, ...needPlaces.flatMap((p) => (p ? [p.name] : []))]);
  const glossaryOwners = [entry.owner, ...needPlaces.flatMap((p) => {
    const e = p ? w.lessons.get(p.name) : undefined;
    return e ? [e.owner] : [];
  })];
  const glossary = [...new Map(
    glossaryOwners.flatMap((o) => o.resources.glossary)
      .filter((t) => glossarySlugs.has(t.slug))
      .map((t) => [t.term.toLowerCase(), { term: t.term, means: t.means }]),
  ).values()];
  const scene = lesson.picture[0]
    ? { description: describeScene(diagramToScene(lesson.picture[0].d)), highlights: sceneHighlights(diagramToScene(lesson.picture[0].d)) }
    : undefined;
  const manifest = MANIFESTS[entry.owner.id]?.[lesson.slug];
  const exercises = entry.owner.exercises;
  const calculation = exercises.calculations[lesson.slug];
  const authoredStems = [
    ...lesson.quiz.map((q) => q.q),
    ...lesson.practice,
    ...(calculation ? calculation.sets.map((set) => calculation.ask(...set)) : []),
    ...(exercises.predictions[lesson.slug] ? [exercises.predictions[lesson.slug].ask] : []),
    ...(exercises.code[lesson.slug] ? [exercises.code[lesson.slug].task] : []),
  ];
  return {
    world: w, entry, lesson, manifest, authoredStems,
    grounding: groundingOf(
      lesson, entry.owner.title, manifest, scene, needs,
      typeof misconception === "string" ? misconception : undefined,
      undefined, [], glossary,
    ),
  };
}

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/**
 * One question, end to end, with the provider fetch injected so tests
 * never touch the network. Every failure is a plain error the UI turns
 * into "the scripted tutor still works" — never a stack, never the key.
 */
export async function answerTutor(
  ask: TutorAsk,
  deps: {
    config: TutorConfig | null; limiter: RateLimiter; address: string; fetchFn?: Fetch; now?: number;
    /** Response cache; omit for the process-wide one, null to disable. */
    cache?: TutorCache | null;
  },
): Promise<TutorResult> {
  if (!deps.config) return { ok: false, status: 503, error: "The asking tutor is not switched on here." };
  const problem = questionProblem(ask.question, ask.consent);
  if (problem) return { ok: false, status: 400, error: problem };
  if (typeof ask.domain !== "string" || typeof ask.slug !== "string") {
    return { ok: false, status: 400, error: "That lesson does not exist." };
  }
  const found = lessonGrounding(ask.domain, ask.slug, ask.misconception);
  if (!found) return { ok: false, status: 404, error: "That lesson does not exist." };
  if (!deps.limiter.allow(deps.address, deps.now)) {
    return { ok: false, status: 429, error: "Too many messages for now. The guided tutor below still works; try again in a few minutes." };
  }

  const { manifest } = found;
  const beat = asBeat(ask.beat);
  const grounding = {
    ...found.grounding,
    ...(beat ? { beat } : {}),
    benchState: benchSummary(manifest, ask.bench),
  };
  const transcript = cleanTranscript(ask.transcript);
  const messages = tutorMessages(grounding, ask.question as string, transcript);

  // Exact-match cache: an identical ask (same grounding, beat, bench
  // state, transcript, normalised question, model) is answered without
  // a provider call. Consent, lesson and rate-limit checks above have
  // already run, so a hit is gated exactly like a miss; it still counts
  // toward the abuse limit, it just costs no credits. Assisted-evidence
  // recording happens in the browser on any answer, hit or miss.
  const cache = deps.cache === undefined ? defaultTutorCache() : deps.cache;
  const key = cache?.enabled ? tutorCacheKey(deps.config.model, messages, TUTOR_SAMPLING) : null;
  const now = deps.now ?? Date.now();

  const revalidate = (value: CachedReply): TutorAnswer => {
    // A cached proposal is re-checked against today's manifest and
    // scene ids before it can move anything, exactly like a fresh one.
    if (!value.proposal) return { answer: value.answer };
    const proposal = validateProposal(
      { params: value.proposal.params, highlight: value.proposal.highlight, beat: value.proposal.beat },
      manifest, grounding.highlights,
    );
    return { answer: value.answer, proposal };
  };

  if (cache && key) {
    const hit = await cache.get(key, now);
    if (hit) return { ok: true, value: revalidate(hit.value), cache: hit.source };
  }

  // Semantic tier: only on an exact miss, only for first-turn asks (a
  // transcript makes the context unique to that conversation), only
  // within the same scope — same grounding, beat, bench state and model.
  // The proposal is revalidated against the current manifest/scene, and
  // the reply is aliased under this question's exact key so asking it
  // again is a free exact hit with no embedding call either.
  let semanticVector: number[] | undefined;
  const scope = cache?.semantic && key && !transcript.length
    ? tutorScopeKey(deps.config.model, messages[0].content, TUTOR_SAMPLING) : null;
  if (cache && key && scope) {
    const found = await cache.semanticLookup(scope, ask.question as string, now);
    if (found && "value" in found) {
      await cache.set(key, found.value, now);
      return { ok: true, value: revalidate(found.value), cache: "semantic" };
    }
    if (found && "vector" in found) semanticVector = found.vector;
  }

  const fetchFn = deps.fetchFn ?? fetch;
  const produce = async (): Promise<CachedReply | null> => {
    let reply: string;
    try {
      const response = await fetchFn(`${deps.config!.base}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${deps.config!.key}` },
        body: JSON.stringify({
          model: deps.config!.model,
          messages,
          max_tokens: TUTOR_SAMPLING.maxTokens,
          temperature: TUTOR_SAMPLING.temperature,
        }),
        signal: AbortSignal.timeout(TUTOR_LIMITS.timeoutMs),
      });
      if (!response.ok) throw new Error(`provider ${response.status}`);
      const data = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) throw new Error("empty reply");
      reply = content;
    } catch {
      // No learner text in logs, no provider detail to the browser.
      return null;
    }
    const { answer, action } = parseReply(reply);
    if (!answer) return null;
    const proposal = action !== undefined ? validateProposal(action, manifest, grounding.highlights) : undefined;
    return { answer, ...(proposal ? { proposal } : {}) };
  };

  // Concurrent identical asks in this instance share one provider call.
  const value = cache && key ? await cache.dedupe(key, produce) : await produce();
  if (!value) {
    // Failures are never cached: the next identical ask retries properly.
    return { ok: false, status: 502, error: "The asking tutor could not answer just now. The guided tutor below still works." };
  }
  if (cache && key) await cache.set(key, value, now);
  if (cache && key && scope && semanticVector) {
    await cache.semanticSet(scope, key, semanticVector, value, now);
  }
  return { ok: true, value, cache: key ? "miss" : "off" };
}
