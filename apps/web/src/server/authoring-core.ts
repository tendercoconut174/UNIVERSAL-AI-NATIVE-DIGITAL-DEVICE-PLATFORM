import { DOMAINS, ownLessons, world } from "../domains/index.ts";
import {
  authoringMessages, cleanRequest, exportDraft, parseDraftReply, validateDraft,
  AUTHORING_LIMITS, type DraftContext, type LessonDraft,
} from "../lib/authoring.ts";
import { RateLimiter, type TutorConfig } from "./tutor-core.ts";
import {
  defaultTutorCache, tutorCacheKey, tutorScopeKey,
  type CacheSource, type CachedReply, type TutorCache,
} from "./tutor-cache.ts";

/**
 * The authoring copilot's server half. Admin-only (the route checks the
 * dashboard session before anything here runs; this core also refuses
 * without it, so no caller can forget), grounded in neighbouring lessons
 * and one house-format exemplar, and incapable of publishing: it returns
 * a draft, its validation problems and export text for a branch. There
 * is deliberately no code path from here to the content files, the repo
 * or the database. No learner data is involved at all.
 */

export interface AuthoringAsk {
  action?: unknown; request?: unknown; draft?: unknown;
}
export interface AuthoringAnswer {
  draft: LessonDraft; problems: string[]; exportText: string;
}
export type AuthoringResult =
  | { ok: true; value: AuthoringAnswer; cache: CacheSource }
  | { ok: false; status: number; error: string };

/** Drafting wants room and steadiness, not chat speed. */
export const AUTHORING_SAMPLING = { temperature: 0.4, maxTokens: AUTHORING_LIMITS.maxTokens } as const;

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** The world a draft would join, for validation. Null for an unknown domain/course. */
export function draftContext(domainId: string, courseId: string): DraftContext | null {
  const w = world(domainId);
  const course = w?.domain.courses.find((c) => c.id === courseId);
  if (!w || !course) return null;
  const own = ownLessons(w);
  return {
    domain: domainId,
    courseIds: w.domain.courses.map((c) => c.id),
    chapters: [...new Set(course.lessons.map((l) => l.chapter).filter((c): c is string => !!c))],
    knownSlugs: [
      ...w.places.map((p) => p.name),
      ...DOMAINS.flatMap((d) => ownLessons(world(d.id)!).map((e) => `${d.id}:${e.lesson.slug}`)),
    ],
    takenSlugs: own.map((e) => e.lesson.slug),
    existingStems: own.flatMap((e) => [...e.lesson.quiz.map((q) => q.q), ...e.lesson.practice]),
    glossaryTerms: w.domain.resources.glossary.map((t) => t.term.toLowerCase()),
    needs: Object.fromEntries(
      Object.entries(w.domain.connections).map(([slug, links]) => [slug, Object.keys(links.needs)]),
    ),
  };
}

const answerOf = (draft: unknown, ctx: DraftContext): AuthoringAnswer => {
  const problems = validateDraft(draft, ctx);
  const shaped = (draft && typeof draft === "object" ? draft : {}) as LessonDraft;
  let exportText = "";
  try { exportText = exportDraft(shaped); } catch { exportText = ""; }
  return { draft: shaped, problems, exportText };
};

/**
 * One authoring request, end to end, provider fetch injected for tests.
 * Actions: "generate" (brief → draft), "validate" (edited draft →
 * problems + fresh export, no provider call). Both admin-only.
 */
export async function answerAuthoring(
  ask: AuthoringAsk,
  deps: {
    config: TutorConfig | null; limiter: RateLimiter; address: string;
    /** The dashboard session check, done by the route. False refuses everything. */
    isAdmin: boolean;
    fetchFn?: Fetch; now?: number; cache?: TutorCache | null;
  },
): Promise<AuthoringResult> {
  if (!deps.isAdmin) return { ok: false, status: 403, error: "Authoring is for the administrator. Log in at /admin first." };
  if (!deps.limiter.allow(deps.address, deps.now))
    return { ok: false, status: 429, error: "Too many drafting requests for now. Try again in a few minutes." };

  if (ask.action === "validate") {
    const draft = ask.draft as LessonDraft | undefined;
    const placement = draft?.placement;
    const ctx = placement ? draftContext(placement.domain, placement.course) : null;
    if (!draft || !ctx) return { ok: false, status: 400, error: "That draft's placement does not name a real domain and course." };
    if (JSON.stringify(draft).length > AUTHORING_LIMITS.draftJson)
      return { ok: false, status: 400, error: "That draft is too large to check." };
    return { ok: true, value: answerOf(draft, ctx), cache: "off" };
  }

  const request = cleanRequest(ask.request);
  if (!request) return { ok: false, status: 400, error: "The brief needs a topic, a real placement, prerequisites as slugs, and a bench idea." };
  const ctx = draftContext(request.domain, request.course);
  const w = world(request.domain);
  if (!ctx || !w) return { ok: false, status: 404, error: "That domain or course does not exist." };
  const unknown = request.prerequisites.filter((s) => !ctx.knownSlugs.includes(s));
  if (unknown.length)
    return { ok: false, status: 400, error: `Prerequisites must be existing lessons: ${unknown.join(", ")} do not exist.` };
  if (!deps.config) return { ok: false, status: 503, error: "The drafting tutor is not switched on here (TUTOR_API_KEY/TUTOR_MODEL)." };

  const course = w.domain.courses.find((c) => c.id === request.course)!;
  const neighbourSlugs = [...new Set([
    ...request.prerequisites.map((s) => s.split(":").at(-1)!),
    ...course.lessons.filter((l) => l.chapter === request.chapter).map((l) => l.slug),
    ...course.lessons.slice(0, 3).map((l) => l.slug),
  ])].slice(0, 12);
  const neighbours = neighbourSlugs.flatMap((slug) => {
    const entry = w.lessons.get(slug);
    return entry ? [{ slug, title: entry.lesson.title, summary: entry.lesson.summary }] : [];
  });
  // One exemplar in full house format, functions dropped, capped: the pattern, not the content.
  const exemplarEntry = neighbours.length ? w.lessons.get(neighbours[0].slug) : undefined;
  const exemplar = exemplarEntry
    ? JSON.stringify(exemplarEntry.lesson, (_k, v) => (typeof v === "function" ? undefined : v)).slice(0, 6000)
    : "(none available)";
  const messages = authoringMessages(request, neighbours, exemplar);

  // Cache by brief signature: the messages carry topic, placement,
  // prerequisites, bench idea and grounding, so an identical brief is
  // free, and a reworded brief in the same placement may reuse a draft
  // semantically. A cached draft is revalidated against today's world
  // before it is shown — a slug taken since drafting must surface.
  const cache = deps.cache === undefined ? defaultTutorCache() : deps.cache;
  const now = deps.now ?? Date.now();
  const key = cache?.enabled ? tutorCacheKey(deps.config.model, messages, AUTHORING_SAMPLING) : null;
  const revive = (value: CachedReply): AuthoringAnswer | null => {
    const draft = parseDraftReply(value.answer);
    return draft ? answerOf(draft, ctx) : null;
  };
  if (cache && key) {
    const hit = await cache.get(key, now);
    if (hit) { const value = revive(hit.value); if (value) return { ok: true, value, cache: hit.source }; }
  }
  let semanticVector: number[] | undefined;
  const scope = cache?.semantic && key
    ? tutorScopeKey(deps.config.model, `authoring:${request.domain}:${request.course}:${request.chapter}`, AUTHORING_SAMPLING) : null;
  if (cache && key && scope) {
    const found = await cache.semanticLookup(scope, `${request.topic}. ${request.benchIdea}`, now);
    if (found && "value" in found) {
      const value = revive(found.value);
      if (value) { await cache.set(key, found.value, now); return { ok: true, value, cache: "semantic" }; }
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
          max_tokens: AUTHORING_SAMPLING.maxTokens, temperature: AUTHORING_SAMPLING.temperature,
        }),
        signal: AbortSignal.timeout(AUTHORING_LIMITS.timeoutMs),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
      const content = data.choices?.[0]?.message?.content;
      // Only a parseable draft is cached or shown; an invalid-but-parseable
      // one is shown with its problems, because fixing it is the author's job.
      return typeof content === "string" && parseDraftReply(content) ? { answer: content } : null;
    } catch { return null; }
  };
  const value = cache && key ? await cache.dedupe(key, produce) : await produce();
  if (!value) return { ok: false, status: 502, error: "No usable draft came back. Nothing was saved; try again, or sharpen the bench idea." };
  if (cache && key) await cache.set(key, value, now);
  if (cache && key && scope && semanticVector) await cache.semanticSet(scope, key, semanticVector, value, now);
  const answer = revive(value);
  if (!answer) return { ok: false, status: 502, error: "No usable draft came back. Nothing was saved." };
  return { ok: true, value: answer, cache: key ? "miss" : "off" };
}

export { RateLimiter };
