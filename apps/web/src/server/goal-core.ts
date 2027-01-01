import { card, labCard, ownLessons, world } from "../domains/index.ts";
import {
  goalMessages, normaliseGoal, parseGoalReply, retrieveCandidates, validateGoalProposal,
  type GoalCandidate, type GoalProposal, type GoalSummary,
} from "../lib/goal-route.ts";
import type { Hit } from "../lib/search.ts";
import { RateLimiter, TUTOR_SAMPLING, type TutorConfig } from "./tutor-core.ts";
import {
  defaultTutorCache, tutorCacheKey, tutorScopeKey, type CacheSource, type CachedReply, type TutorCache,
} from "./tutor-cache.ts";

/**
 * The LLM half of goal routing. The browser already built a
 * deterministic route from lexical retrieval and the prerequisite
 * closure; nothing leaves it without the same opt-in as the tutor.
 * Here the candidates are rebuilt from the compiled world — never
 * taken from the client — so the model can only choose real lessons
 * as the ends of the route, or ask one clarifying question. Its reply
 * is whitelist-validated, cached by normalised goal (exact, then
 * semantic over the goal text in the same subject), and any failure
 * is a plain error the UI turns into "the route below still stands".
 */

export interface GoalAsk {
  domain?: unknown; goal?: unknown; consent?: unknown; summary?: unknown;
}
export type GoalResult =
  | { ok: true; value: GoalProposal; cache: CacheSource }
  | { ok: false; status: number; error: string };

export const GOAL_MAX_CHARS = 300;

const clip = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";

/** A client-sent summary, believed only as far as it is well-formed and capped. */
export function cleanGoalSummary(raw: unknown): GoalSummary {
  const s = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const knownCount = typeof s.knownCount === "number" && Number.isFinite(s.knownCount)
    ? Math.max(0, Math.min(999, Math.floor(s.knownCount))) : 0;
  const knownTitles = (Array.isArray(s.knownTitles) ? s.knownTitles : [])
    .slice(0, 5).map((t) => clip(t, 80)).filter(Boolean);
  return { knownCount, knownTitles };
}

/**
 * Candidate lessons for a goal, rebuilt here from the compiled world
 * with the same lexical retrieval the browser used. The client never
 * supplies candidates, so there is nothing for it to forge.
 */
export function goalCandidates(domainId: string, goal: string): GoalCandidate[] {
  const w = world(domainId);
  if (!w) return [];
  const at = { domain: w.domain.short, home: w.domain.id };
  const hits: Hit[] = [
    ...ownLessons(w).map((e) => ({ ...card(w, e), ...at })),
    ...[...w.labs.values()].map((e) => ({ ...labCard(w, e), ...at })),
  ];
  const places = new Set(w.places.map((p) => p.slug));
  return retrieveCandidates(hits, goal, domainId).filter((c) => places.has(c.slug));
}

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/**
 * One goal, end to end, provider fetch injected for tests. Consent,
 * domain, goal and rate limit are checked before any cache lookup or
 * provider call, exactly as the tutor gates its answers.
 */
export async function answerGoal(
  ask: GoalAsk,
  deps: {
    config: TutorConfig | null; limiter: RateLimiter; address: string; fetchFn?: Fetch; now?: number;
    cache?: TutorCache | null;
  },
): Promise<GoalResult> {
  if (!deps.config) return { ok: false, status: 503, error: "The routing tutor is not switched on here." };
  if (ask.consent !== true) return { ok: false, status: 400, error: "The tutor needs your permission before anything is sent." };
  if (typeof ask.domain !== "string" || !world(ask.domain))
    return { ok: false, status: 404, error: "That subject does not exist." };
  const goal = clip(ask.goal, GOAL_MAX_CHARS);
  if (goal.length < 3) return { ok: false, status: 400, error: "Say the goal in a few words first." };
  const candidates = goalCandidates(ask.domain, goal);
  if (!candidates.length)
    return { ok: false, status: 422, error: "No lesson here matches those words yet. Try naming the thing itself — a topic, a tool, a question." };
  if (!deps.limiter.allow(deps.address, deps.now))
    return { ok: false, status: 429, error: "Too many goals for now. The route below still stands; try again in a few minutes." };

  const w = world(ask.domain)!;
  const summary = cleanGoalSummary(ask.summary);
  const messages = goalMessages(w.domain.title, goal, candidates, summary);

  const cache = deps.cache === undefined ? defaultTutorCache() : deps.cache;
  const now = deps.now ?? Date.now();
  // Shared across learners with the same normalised goal: the cache key
  // carries the goal, subject and candidate set, with the known count
  // bucketed — not the learner's own titles. The proposal is
  // revalidated against today's candidates before any reuse, and the
  // route itself (closure, skips) is rebuilt in each browser.
  const bucket = summary.knownCount === 0 ? 0 : summary.knownCount <= 5 ? 1 : summary.knownCount <= 20 ? 2 : 3;
  const keyMessages = [
    messages[0],
    { role: "user" as const, content: `goal:${ask.domain}:${normaliseGoal(goal)}:known-${bucket}:${candidates.map((c) => c.slug).join(",")}` },
  ];
  const key = cache?.enabled ? tutorCacheKey(deps.config.model, keyMessages, TUTOR_SAMPLING) : null;

  const revive = (value: CachedReply): GoalProposal =>
    validateGoalProposal(parseGoalReply(value.answer), candidates);
  const usable = (p: GoalProposal) => p.goals.length > 0 || Boolean(p.clarify);

  if (cache && key) {
    const hit = await cache.get(key, now);
    if (hit) {
      const proposal = revive(hit.value);
      if (usable(proposal)) return { ok: true, value: proposal, cache: hit.source };
    }
  }

  // Semantic tier: a similarly-worded goal in the same subject may
  // reuse a routing. Revalidated against today's candidates, so a
  // reused route can only ever end at lessons this goal retrieved.
  let semanticVector: number[] | undefined;
  const scope = cache?.semantic && key
    ? tutorScopeKey(deps.config.model, `goal:${ask.domain}:${messages[0].content}`, TUTOR_SAMPLING) : null;
  if (cache && key && scope) {
    const found = await cache.semanticLookup(scope, normaliseGoal(goal), now);
    if (found && "value" in found) {
      const proposal = revive(found.value);
      if (usable(proposal)) {
        await cache.set(key, found.value, now);
        return { ok: true, value: proposal, cache: "semantic" };
      }
    }
    if (found && "vector" in found) semanticVector = found.vector;
  }

  const fetchFn = deps.fetchFn ?? fetch;
  const produce = async (): Promise<CachedReply | null> => {
    try {
      const response = await fetchFn(`${deps.config!.base}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${deps.config!.key}` },
        body: JSON.stringify({
          model: deps.config!.model, messages,
          max_tokens: TUTOR_SAMPLING.maxTokens, temperature: TUTOR_SAMPLING.temperature,
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) return null;
      // Only a reply that validates into a route or a question is worth caching.
      if (!usable(validateGoalProposal(parseGoalReply(content), candidates))) return null;
      return { answer: content.slice(0, 4000) };
    } catch {
      return null;
    }
  };

  const value = cache && key ? await cache.dedupe(key, produce) : await produce();
  if (!value)
    return { ok: false, status: 502, error: "The routing tutor could not answer just now. The route below still stands." };
  if (cache && key) await cache.set(key, value, now);
  if (cache && key && scope && semanticVector) await cache.semanticSet(scope, key, semanticVector, value, now);
  return { ok: true, value: revive(value), cache: key ? "miss" : "off" };
}

export { RateLimiter };
