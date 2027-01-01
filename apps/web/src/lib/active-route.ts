/**
 * The route a learner is currently following, in order.
 *
 * The knowledge map, goal routing, session plan and paths all show an
 * ordered way through the places. That order used to live only on the
 * page that showed it: opening the first lesson and pressing Next fell
 * back to course order, which can jump to another chapter entirely.
 * Keeping the route itself — domain, title and step keys — lets lesson
 * navigation follow the route the learner chose, across lessons and
 * reloads, until they leave it.
 */
export interface ActiveRoute {
  domain: string;
  /** What the learner is following, in words: "Route to Transformers". */
  title: string;
  /** Place keys in route order. */
  steps: string[];
  source: "map" | "goal" | "session" | "path";
}

const SOURCES = new Set(["map", "goal", "session", "path"]);
const MAX_STEPS = 400;

/** A route worth keeping: at least one step, duplicates removed, order kept. */
export function makeRoute(domain: string, title: string, steps: string[], source: ActiveRoute["source"]): ActiveRoute | null {
  const clean = [...new Set(steps.filter((s) => typeof s === "string" && s.length > 0))].slice(0, MAX_STEPS);
  if (!domain || !clean.length) return null;
  return { domain, title: title.trim().slice(0, 160) || "Your route", steps: clean, source };
}

/** Whatever was saved, checked. Anything damaged means no route, never a crash. */
export function parseRoute(value: unknown): ActiveRoute | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (typeof v.domain !== "string" || typeof v.title !== "string" || !Array.isArray(v.steps)) return null;
  if (typeof v.source !== "string" || !SOURCES.has(v.source)) return null;
  if (!v.steps.every((s) => typeof s === "string")) return null;
  return makeRoute(v.domain, v.title, v.steps as string[], v.source as ActiveRoute["source"]);
}

export interface RouteSpot {
  /** 0-based position in the route. */
  index: number;
  total: number;
  before: string | null;
  after: string | null;
}

/**
 * Where a place stands on the active route, or null when there is no
 * route for this domain or the place is not on it — in which case
 * navigation falls back to the usual course order.
 */
export function routeSpot(route: ActiveRoute | null | undefined, domain: string, slug: string): RouteSpot | null {
  if (!route || route.domain !== domain) return null;
  const index = route.steps.indexOf(slug);
  if (index < 0) return null;
  return {
    index,
    total: route.steps.length,
    before: index > 0 ? route.steps[index - 1] : null,
    after: index < route.steps.length - 1 ? route.steps[index + 1] : null,
  };
}
