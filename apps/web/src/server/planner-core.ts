import { world } from "../domains/index.ts";
import {
  asBudget, parsePlanReply, planMessages, validatePlanProposal,
  PLAN_KIND, type LearnerSummary, type PlanItem, type PlanKind, type PlanProposal,
} from "../lib/planner.ts";
import { RateLimiter, TUTOR_SAMPLING, type TutorConfig } from "./tutor-core.ts";
import {
  defaultTutorCache, tutorCacheKey, tutorScopeKey, type CacheSource, type CachedReply, type TutorCache,
} from "./tutor-cache.ts";

/**
 * The LLM half of session planning. The deterministic planner in the
 * browser proposes candidates from the learner's own evidence; nothing
 * leaves the browser without the same opt-in as the tutor. Here every
 * candidate is re-checked against the compiled world — slug, kind and
 * minutes bounded, title and address taken from the map, never from the
 * client — so the model can only sequence real lessons. Its reply is
 * whitelist-validated, cached by learner-state signature (exact, then
 * semantic over the summary text), and any failure is a plain error the
 * UI turns into "the deterministic plan stands".
 */

export interface PlanAsk {
  domain?: unknown; goal?: unknown; budget?: unknown; consent?: unknown;
  summary?: unknown; candidates?: unknown; signature?: unknown;
}
export type PlanResult =
  | { ok: true; value: PlanProposal; cache: CacheSource }
  | { ok: false; status: number; error: string };

const KINDS = Object.keys(PLAN_KIND) as PlanKind[];
const clip = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(999, Math.floor(v))) : 0);
const titles = (v: unknown) => (Array.isArray(v) ? v.slice(0, 5).map((t) => clip(t, 80)).filter(Boolean) : []);

/** A client-sent summary, believed only as far as it is well-formed and capped. */
export function cleanSummary(raw: unknown, domain: string, goal: string, budget: ReturnType<typeof asBudget>): LearnerSummary {
  const s = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const c = (s.counts && typeof s.counts === "object" && !Array.isArray(s.counts) ? s.counts : {}) as Record<string, unknown>;
  const misconceptions = (Array.isArray(s.misconceptions) ? s.misconceptions : [])
    .slice(0, 5)
    .flatMap((m) => {
      if (!m || typeof m !== "object") return [];
      const { tag, count: n } = m as { tag?: unknown; count?: unknown };
      return typeof tag === "string" && /^[a-z]+:[a-z0-9:_-]+$/.test(tag)
        ? [{ tag, count: Math.max(1, Math.min(9, count(n) || 1)) }] : [];
    });
  return {
    domain, goal, budget,
    counts: { mastered: count(c.mastered), learned: count(c.learned), learning: count(c.learning), ready: count(c.ready), due: count(c.due) },
    strengths: titles(s.strengths), gaps: titles(s.gaps), misconceptions,
  };
}

/**
 * Client candidates, re-grounded in the compiled world: a slug the map
 * does not know is dropped, titles/addresses/minutes come from the map
 * and the kind table, and 'after' may only name surviving candidates.
 */
export function cleanCandidates(raw: unknown, domainId: string): PlanItem[] {
  const w = world(domainId);
  if (!w || !Array.isArray(raw)) return [];
  const bySlug = new Map(w.places.map((p) => [p.slug, p]));
  const out: PlanItem[] = [];
  const seen = new Set<string>();
  for (const item of raw.slice(0, 12)) {
    if (!item || typeof item !== "object") continue;
    const { kind, slug, reason } = item as { kind?: unknown; slug?: unknown; reason?: unknown };
    if (typeof slug !== "string" || !KINDS.includes(kind as PlanKind)) continue;
    const place = bySlug.get(slug);
    if (!place || seen.has(slug)) continue;
    seen.add(slug);
    out.push({
      id: `${kind}:${slug}`, kind: kind as PlanKind, slug,
      title: place.title, href: place.href,
      minutes: { repair: 8, review: 6, finish: 10, learn: 15, practice: 10 }[kind as PlanKind],
      reason: clip(reason, 300), after: [],
    });
  }
  // Prerequisites only between surviving candidates, from the graph itself,
  // and only for new material: repair/review/practice targets are already
  // known, so their prerequisites are not session steps. This mirrors the
  // deterministic planner's own 'after' chains.
  const bySlugOut = new Map(out.map((i) => [i.slug, i]));
  for (const item of out)
    if (item.kind === "learn")
      item.after = bySlug.get(item.slug)!.needs.flatMap((n) => (bySlugOut.has(n) ? [bySlugOut.get(n)!.id] : []));
  return out;
}

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/**
 * One plan, end to end, provider fetch injected for tests. Consent,
 * domain, candidates and rate limit are checked before any cache lookup
 * or provider call, exactly as the tutor gates its answers.
 */
export async function answerPlan(
  ask: PlanAsk,
  deps: {
    config: TutorConfig | null; limiter: RateLimiter; address: string; fetchFn?: Fetch; now?: number;
    cache?: TutorCache | null;
  },
): Promise<PlanResult> {
  if (!deps.config) return { ok: false, status: 503, error: "The planning tutor is not switched on here." };
  if (ask.consent !== true) return { ok: false, status: 400, error: "The tutor needs your permission before anything is sent." };
  if (typeof ask.domain !== "string" || !world(ask.domain))
    return { ok: false, status: 404, error: "That subject does not exist." };
  const budget = asBudget(ask.budget);
  const candidates = cleanCandidates(ask.candidates, ask.domain);
  if (!candidates.length) return { ok: false, status: 400, error: "There is nothing to plan yet." };
  if (!deps.limiter.allow(deps.address, deps.now))
    return { ok: false, status: 429, error: "Too many plans for now. The plan below still stands; try again in a few minutes." };

  const w = world(ask.domain)!;
  const summary = cleanSummary(ask.summary, w.domain.title, clip(ask.goal, 120) || "the path", budget);
  const messages = planMessages(summary, candidates);
  // The signature the client computed from its bucketed state, clipped;
  // it only ever feeds the cache key, never the prompt as instructions.
  const signature = clip(ask.signature, 600);

  const cache = deps.cache === undefined ? defaultTutorCache() : deps.cache;
  const now = deps.now ?? Date.now();
  const keyMessages = signature
    ? [...messages, { role: "user" as const, content: `plan-signature:${signature}` }]
    : messages;
  const key = cache?.enabled ? tutorCacheKey(deps.config.model, keyMessages, TUTOR_SAMPLING) : null;

  const revive = (value: CachedReply): PlanProposal =>
    validatePlanProposal(parsePlanReply(value.answer), candidates, budget);

  if (cache && key) {
    const hit = await cache.get(key, now);
    if (hit) {
      const proposal = revive(hit.value);
      if (proposal.order.length) return { ok: true, value: proposal, cache: hit.source };
    }
  }

  // Semantic tier: similar learner states (same subject/goal/budget
  // scope, summary text embedded) may reuse a sequencing. The proposal
  // is revalidated against today's candidates, so a reused plan can
  // only ever name steps this learner was actually offered.
  let semanticVector: number[] | undefined;
  const scope = cache?.semantic && key
    ? tutorScopeKey(deps.config.model, `plan:${messages[0].content}`, TUTOR_SAMPLING) : null;
  if (cache && key && scope) {
    const found = await cache.semanticLookup(scope, messages[1].content, now);
    if (found && "value" in found) {
      const proposal = revive(found.value);
      if (proposal.order.length) {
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
      // Only a reply that validates into a real plan is worth caching.
      if (!validatePlanProposal(parsePlanReply(content), candidates, budget).order.length) return null;
      return { answer: content.slice(0, 4000) };
    } catch {
      return null;
    }
  };

  const value = cache && key ? await cache.dedupe(key, produce) : await produce();
  if (!value)
    return { ok: false, status: 502, error: "The planning tutor could not answer just now. The plan below still stands." };
  if (cache && key) await cache.set(key, value, now);
  if (cache && key && scope && semanticVector) await cache.semanticSet(scope, key, semanticVector, value, now);
  return { ok: true, value: revive(value), cache: key ? "miss" : "off" };
}

export { RateLimiter };
