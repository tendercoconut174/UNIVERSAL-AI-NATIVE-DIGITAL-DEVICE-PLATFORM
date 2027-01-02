/**
 * Consented, aggregated learning analytics: pure rules shared by browser
 * and server. The browser turns its own evidence log into small counted
 * deltas; the server only ever adds those counts into daily aggregate
 * rows. No name, address, free text, answer text or per-learner row is
 * ever part of an analytics event — slugs name lessons, buckets name
 * fixed categories, and anything else is refused whole.
 */
import type { EvidenceEvent } from "./events.ts";
import type { Marks } from "./guide.ts";

export const ANALYTICS_KINDS = [
  "session_started", "lesson_started", "lesson_completed", "lesson_mastered",
  "item_attempt", "item_first_try", "item_hint", "misconception",
  "review_attempt", "review_success", "placement_attempt", "placement_right",
  "ai_use", "mastery_snapshot",
] as const;
export type AnalyticsKind = (typeof ANALYTICS_KINDS)[number];

export interface AnalyticsEvent {
  kind: AnalyticsKind;
  domain: string;
  slug?: string;
  bucket?: string;
  /** Aggregated delta from the browser; 1 when absent. */
  count?: number;
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const SAFE = /^[a-z0-9][a-z0-9:_-]{0,119}$/;

/** Wire payload checked. One bad event refuses the batch: no partial counting. */
export function parseAnalytics(v: unknown): AnalyticsEvent[] | null {
  if (!Array.isArray(v) || v.length > 500) return null;
  const out: AnalyticsEvent[] = [];
  for (const e of v) {
    if (!record(e) || typeof e.kind !== "string" || !(ANALYTICS_KINDS as readonly string[]).includes(e.kind)) return null;
    if (typeof e.domain !== "string" || !/^[a-z0-9-]{1,40}$/.test(e.domain)) return null;
    const slug = e.slug === undefined ? undefined : typeof e.slug === "string" && SAFE.test(e.slug) ? e.slug : null;
    const bucket = e.bucket === undefined ? undefined : typeof e.bucket === "string" && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(e.bucket) ? e.bucket : null;
    const count = e.count === undefined ? 1 : Number.isInteger(e.count) && (e.count as number) >= 1 && (e.count as number) <= 1000 ? (e.count as number) : null;
    if (slug === null || bucket === null || count === null) return null;
    // Extra keys could smuggle free text; refuse rather than ignore.
    if (Object.keys(e).some((k) => !["kind", "domain", "slug", "bucket", "count"].includes(k))) return null;
    out.push({ kind: e.kind as AnalyticsKind, domain: e.domain, ...(slug ? { slug } : {}), ...(bucket ? { bucket } : {}), count });
  }
  return out;
}

/** Small-cell suppression threshold: cells under this many are never shown. */
export const SUPPRESS_BELOW = 10;
export const suppressed = (n: number) => n < SUPPRESS_BELOW;

/** Wilson score interval for a proportion, so rates carry their uncertainty. */
export function wilson(right: number, of: number): { rate: number; low: number; high: number } | null {
  if (of <= 0) return null;
  const z = 1.96, p = right / of, d = 1 + (z * z) / of;
  const mid = (p + (z * z) / (2 * of)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / of + (z * z) / (4 * of * of))) / d;
  return { rate: p, low: Math.max(0, mid - half), high: Math.min(1, mid + half) };
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "other";
/** Lesson key -> domain. AI keys are bare; other domains prefix `domain:`. */
export const domainOf = (key: string) => (key.includes(":") ? key.split(":")[0] : "ai");
export const bareSlug = (key: string) => (key.includes(":") ? key.slice(key.indexOf(":") + 1) : key);

/** Overall shown mastery band, for the discrimination proxy. Coarse on purpose. */
export function abilityBand(marks: Marks): "low" | "mid" | "high" {
  const scores = Object.values(marks).flatMap((k) => Object.values(k).map((m) => m?.score ?? 0));
  if (scores.length < 5) return "low";
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  return mean >= 0.8 ? "high" : mean >= 0.55 ? "mid" : "low";
}

export interface AnalyticsDelta { events: AnalyticsEvent[]; sentIds: string[]; sentKeys: string[] }

/**
 * Counted deltas from evidence the browser has not sent yet, plus funnel
 * transitions (started/finished/mastered) not sent before. Seed events are
 * excluded: they reconstruct old marks, they are not observed attempts.
 * The caller persists sentIds/sentKeys only after the server accepts.
 */
export function analyticsDelta(
  input: { events: EvidenceEvent[]; done: string[]; seen: string[]; marks: Marks },
  sent: { ids: string[]; keys: string[] },
): AnalyticsDelta {
  const sentIds = new Set(sent.ids), sentKeys = new Set(sent.keys);
  const counts = new Map<string, AnalyticsEvent>();
  const add = (kind: AnalyticsKind, key: string, bucket?: string) => {
    const domain = domainOf(key), slug = bareSlug(key);
    if (!SAFE.test(slug)) return;
    const id = `${kind}|${domain}|${slug}|${bucket ?? ""}`;
    const old = counts.get(id);
    if (old) old.count = (old.count ?? 1) + 1;
    else counts.set(id, { kind, domain, slug, ...(bucket ? { bucket } : {}), count: 1 });
  };
  const band = abilityBand(input.marks);
  const fresh: string[] = [];
  const sorted = [...input.events].sort((a, b) => (a.at < b.at ? -1 : 1));
  const lastMarkAt = new Map<string, number>();
  for (const e of sorted) {
    const at = Date.parse(e.at);
    const markKey = `${e.slug}\0${e.kind}`;
    const prev = lastMarkAt.get(markKey);
    if (e.item === undefined && Number.isFinite(at)) lastMarkAt.set(markKey, at);
    if (e.seed || sentIds.has(e.id)) continue;
    fresh.push(e.id);
    if (e.genItem?.startsWith("place:")) {
      add("placement_attempt", e.slug, e.kind);
      if (e.outcome >= 0.5) add("placement_right", e.slug, e.kind);
      continue;
    }
    if (e.item !== undefined) {
      const item = `${e.exam ? "exam-" : e.generated ? "gen-" : ""}${e.kind}-${e.item}`;
      add("item_attempt", e.slug, `${item}-${e.outcome >= 0.5 ? "right" : "wrong"}-${band}`);
      if (e.firstTry) add("item_first_try", e.slug, item);
      if (e.assisted || (e.hint ?? 0) > 0) add("item_hint", e.slug, item);
      if (e.tag && e.outcome < 0.5) add("misconception", e.slug, slugify(e.tag));
      continue;
    }
    // A later mark-level attempt on the same lesson+kind is a review;
    // the gap band is the retention curve's x-axis.
    if (prev !== undefined && Number.isFinite(at)) {
      const days = (at - prev) / 86400000;
      if (days >= 1) {
        const gap = days < 7 ? "1-6d" : days < 30 ? "7-29d" : days < 90 ? "30-89d" : "90d-plus";
        add("review_attempt", e.slug, `${e.kind}-${gap}`);
        if (e.outcome >= 0.5 && !e.miss) add("review_success", e.slug, `${e.kind}-${gap}`);
      }
    }
    if (e.assisted || (e.hint ?? 0) > 0) add("item_hint", e.slug, e.kind);
    if (e.tag && e.outcome < 0.5) add("misconception", e.slug, slugify(e.tag));
  }
  const freshKeys: string[] = [];
  const funnel = (kind: AnalyticsKind, key: string) => {
    const id = `${kind}:${key}`;
    if (sentKeys.has(id)) return;
    freshKeys.push(id);
    add(kind, key);
  };
  for (const trail of input.seen) funnel("lesson_started", trail.split(">").at(-1)!);
  for (const slug of input.done) funnel("lesson_completed", slug);
  for (const [slug, kinds] of Object.entries(input.marks)) {
    const scores = Object.values(kinds).map((m) => m?.score ?? 0);
    if (scores.length >= 2 && scores.reduce((a, b) => a + b, 0) / scores.length >= 0.85) funnel("lesson_mastered", slug);
  }
  return {
    events: [...counts.values()].slice(0, 500),
    sentIds: [...sent.ids, ...fresh].slice(-6000),
    sentKeys: [...sent.keys, ...freshKeys].slice(-3000),
  };
}

/** AI feature usage buckets: feature + cache outcome, nothing about content. */
export const aiUseEvent = (feature: string, cache: string): AnalyticsEvent => ({
  kind: "ai_use", domain: "ai", bucket: `${slugify(feature)}-${slugify(cache)}`, count: 1,
});
