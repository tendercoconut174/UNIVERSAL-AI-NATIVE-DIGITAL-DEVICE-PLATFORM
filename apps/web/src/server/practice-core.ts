import {
  asDifficulty, feedbackMessages, parseFeedbackReply, parsePracticeReply,
  practiceMessages, usableSet, validateFeedback, validatePracticeSet,
  PRACTICE_LIMITS, type Difficulty, type FreeFeedback, type PracticeSet,
} from "../lib/practice.ts";
import { lessonGrounding, RateLimiter, type TutorConfig } from "./tutor-core.ts";
import {
  defaultTutorCache, tutorCacheKey, tutorScopeKey,
  type CacheSource, type CachedReply, type TutorCache,
} from "./tutor-cache.ts";

/**
 * The LLM half of generated practice. The browser sends consent, the
 * lesson, a difficulty bucket and a misconception tag — never progress.
 * Grounding is built here from authored material; the model's items are
 * validated (lib/practice.ts) before they are shown or cached, and a set
 * with too few valid items is a plain failure the UI turns into "the
 * authored questions above still stand". Sets are cached by
 * lesson+difficulty+misconception+variant scope, so learners in the same
 * scope share one generation — the big credit saving. Free-text feedback
 * is never cached and the learner's words are never logged or stored.
 */

export interface PracticeAsk {
  action?: unknown; domain?: unknown; slug?: unknown; consent?: unknown;
  difficulty?: unknown; misconception?: unknown; variant?: unknown;
  /** Feedback only: the item as shown, and the learner's words. */
  stem?: unknown; rubric?: unknown; answer?: unknown;
}
export type PracticeResult =
  | { ok: true; value: PracticeSet; cache: CacheSource }
  | { ok: true; value: FreeFeedback; cache: CacheSource }
  | { ok: false; status: number; error: string };

/** Sampling for generation: steadier than chat, roomier than a reply. */
export const PRACTICE_SAMPLING = { temperature: 0.6, maxTokens: PRACTICE_LIMITS.maxTokens } as const;

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

async function providerReply(
  config: TutorConfig, fetchFn: Fetch,
  messages: { role: string; content: string }[],
  sampling: { temperature: number; maxTokens: number },
): Promise<string | null> {
  try {
    const response = await fetchFn(`${config.base}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${config.key}` },
      body: JSON.stringify({
        model: config.model, messages,
        max_tokens: sampling.maxTokens, temperature: sampling.temperature,
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
    const content = data.choices?.[0]?.message?.content;
    return typeof content === "string" && content.trim() ? content : null;
  } catch {
    return null;
  }
}

const FALLBACK = "Fresh practice could not be made just now. The questions above still stand — try again in a few minutes.";

/**
 * One practice request, end to end, provider fetch injected for tests.
 * Consent, lesson and rate limit are checked before any cache lookup or
 * provider call, exactly as the tutor gates its answers.
 */
export async function answerPractice(
  ask: PracticeAsk,
  deps: {
    config: TutorConfig | null; limiter: RateLimiter; address: string; fetchFn?: Fetch; now?: number;
    cache?: TutorCache | null;
  },
): Promise<PracticeResult> {
  if (!deps.config) return { ok: false, status: 503, error: "Generated practice is not switched on here." };
  if (ask.consent !== true) return { ok: false, status: 400, error: "The tutor needs your permission before anything is sent." };
  const found = lessonGrounding(ask.domain, ask.slug, ask.misconception);
  if (!found) return { ok: false, status: 404, error: "That lesson does not exist." };
  if (!deps.limiter.allow(deps.address, deps.now))
    return { ok: false, status: 429, error: "Too much fresh practice for now. The questions above still stand; try again in a few minutes." };
  const fetchFn = deps.fetchFn ?? fetch;
  const { grounding, authoredStems } = found;

  if (ask.action === "feedback") {
    const stem = typeof ask.stem === "string" ? ask.stem.trim() : "";
    const rubric = Array.isArray(ask.rubric)
      ? ask.rubric.filter((r): r is string => typeof r === "string" && r.trim().length >= 8).slice(0, 5)
      : [];
    const answer = typeof ask.answer === "string" ? ask.answer.trim() : "";
    if (!stem || stem.length > PRACTICE_LIMITS.stem || rubric.length < 2
      || !answer || answer.length > PRACTICE_LIMITS.freeText)
      return { ok: false, status: 400, error: "Write a short answer first, then ask for feedback." };
    const reply = await providerReply(
      deps.config, fetchFn, feedbackMessages(grounding, { stem, rubric }, answer),
      { temperature: 0.2, maxTokens: 400 },
    );
    const feedback = reply ? validateFeedback(parseFeedbackReply(reply), rubric.length) : null;
    if (!feedback) return { ok: false, status: 502, error: "Feedback could not be made just now. Your answer is still yours to judge against the lesson." };
    return { ok: true, value: feedback, cache: "off" };
  }

  const difficulty: Difficulty = asDifficulty(ask.difficulty);
  const variant = typeof ask.variant === "number" && Number.isInteger(ask.variant)
    ? Math.min(9, Math.max(0, ask.variant)) : 0;
  const messages = practiceMessages(grounding, difficulty, variant);

  const cache = deps.cache === undefined ? defaultTutorCache() : deps.cache;
  const now = deps.now ?? Date.now();
  const key = cache?.enabled ? tutorCacheKey(deps.config.model, messages, PRACTICE_SAMPLING) : null;

  // A cached set is revalidated against today's authored stems before it
  // is shown again, exactly like a fresh one.
  const revive = (value: CachedReply): PracticeSet => {
    const parsed = parsePracticeReply(value.answer) as { dropped?: unknown } | null;
    const set = validatePracticeSet(parsed, authoredStems, difficulty);
    const dropped = Array.isArray(parsed?.dropped)
      ? parsed.dropped.filter((d): d is string => typeof d === "string").slice(0, 8) : [];
    return { ...set, dropped: [...dropped, ...set.dropped] };
  };

  if (cache && key) {
    const hit = await cache.get(key, now);
    if (hit) {
      const set = revive(hit.value);
      if (usableSet(set)) return { ok: true, value: set, cache: hit.source };
    }
  }

  // Semantic tier: the scope is lesson+difficulty+misconception+prompt+
  // model (all inside the system prompt), so a similar scope text may
  // reuse a set. The set is revalidated before reuse either way.
  let semanticVector: number[] | undefined;
  const scope = cache?.semantic && key
    ? tutorScopeKey(deps.config.model, `practice:${variant}:${messages[0].content}`, PRACTICE_SAMPLING) : null;
  if (cache && key && scope) {
    const foundSet = await cache.semanticLookup(scope, messages[1].content, now);
    if (foundSet && "value" in foundSet) {
      const set = revive(foundSet.value);
      if (usableSet(set)) {
        await cache.set(key, foundSet.value, now);
        return { ok: true, value: set, cache: "semantic" };
      }
    }
    if (foundSet && "vector" in foundSet) semanticVector = foundSet.vector;
  }

  const produce = async (): Promise<CachedReply | null> => {
    const reply = await providerReply(deps.config!, fetchFn, messages, PRACTICE_SAMPLING);
    if (!reply) return null;
    // Only a set that passes validation is worth caching or showing.
    const set = validatePracticeSet(parsePracticeReply(reply), authoredStems, difficulty);
    if (!usableSet(set)) return null;
    return { answer: JSON.stringify({ items: set.items, dropped: set.dropped }) };
  };

  const value = cache && key ? await cache.dedupe(key, produce) : await produce();
  if (!value) return { ok: false, status: 502, error: FALLBACK };
  if (cache && key) await cache.set(key, value, now);
  if (cache && key && scope && semanticVector) await cache.semanticSet(scope, key, semanticVector, value, now);
  return { ok: true, value: revive(value), cache: key ? "miss" : "off" };
}

export { RateLimiter };
