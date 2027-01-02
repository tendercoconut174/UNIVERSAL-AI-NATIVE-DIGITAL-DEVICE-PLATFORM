/**
 * Learner accounts, as pure data and rules: who may sign up, what a sync
 * payload may contain, and how two copies of a learner's state combine.
 * No React, no storage, no database — the server core and the browser
 * both use these rules, so they cannot drift apart.
 */
import { FORMAT2, merge, parse, type Progress } from "./backup.ts";
import { parseRoute, type ActiveRoute } from "./active-route.ts";
import type { GuidedState } from "./tutor.ts";

export const AGE_BANDS = ["under-13", "13-17", "18-plus"] as const;
export type AgeBand = (typeof AGE_BANDS)[number];
export const isMinor = (band: AgeBand) => band !== "18-plus";

export const SHORTEST_PASSWORD = 10;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const cleanEmail = (v: unknown): string | null =>
  typeof v === "string" && v.trim().length <= 254 && EMAIL.test(v.trim().toLowerCase()) ? v.trim().toLowerCase() : null;

export interface Signup {
  email: string;
  password: string;
  ageBand: AgeBand;
  guardianEmail?: string;
  guardianConsent?: boolean;
  analyticsConsent?: boolean;
}

/** A signup worth accepting, or the plain reason it is not. */
export function checkSignup(v: unknown): { ok: true; value: Signup } | { ok: false; error: string } {
  const b = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const email = cleanEmail(b.email);
  if (!email) return { ok: false, error: "That email address does not look complete." };
  if (typeof b.password !== "string" || b.password.length < SHORTEST_PASSWORD || b.password.length > 1000)
    return { ok: false, error: `Choose a password of at least ${SHORTEST_PASSWORD} characters.` };
  if (typeof b.ageBand !== "string" || !(AGE_BANDS as readonly string[]).includes(b.ageBand))
    return { ok: false, error: "Choose the age band that fits the learner." };
  const ageBand = b.ageBand as AgeBand;
  const value: Signup = { email, password: b.password, ageBand, analyticsConsent: b.analyticsConsent === true };
  if (isMinor(ageBand)) {
    const guardianEmail = cleanEmail(b.guardianEmail);
    if (!guardianEmail || guardianEmail === email)
      return { ok: false, error: "A parent or guardian email is needed for a learner under 18, and it must differ from the learner's." };
    if (b.guardianConsent !== true)
      return { ok: false, error: "A parent or guardian must agree before an under-18 account is made." };
    value.guardianEmail = guardianEmail;
    value.guardianConsent = true;
  }
  return { ok: true, value };
}

/** Everything that syncs. Progress is the backup format; the rest rides beside it. */
export interface SyncState {
  progress: Progress;
  guided: Record<string, GuidedState>;
  activeRoutes: Record<string, ActiveRoute>;
  tutorConsent: boolean;
  analyticsConsent: boolean;
  /** When this copy was last changed, ISO. Only breaks ties; merging never loses work. */
  updatedAt: string;
}

export const emptySync = (): SyncState => ({
  progress: { done: [], seen: [], checks: {}, solved: {}, runs: {}, marks: {}, placed: [], tried: {}, goals: {}, steps: {}, events: [] },
  guided: {}, activeRoutes: {}, tutorConsent: false, analyticsConsent: false,
  updatedAt: new Date(0).toISOString(),
});

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** A sync payload from the wire, checked. Anything damaged is refused whole. */
export function parseSync(v: unknown): SyncState | null {
  if (!record(v) || !record(v.progress)) return null;
  let progress: Progress;
  try { progress = parse(JSON.stringify({ format: FORMAT2, ...v.progress })); } catch { return null; }
  const guided: Record<string, GuidedState> = {};
  if (v.guided !== undefined) {
    if (!record(v.guided)) return null;
    for (const [slug, g] of Object.entries(v.guided)) {
      if (!record(g) || typeof g.at !== "string" || !Array.isArray(g.done) || !g.done.every((d) => typeof d === "string") || typeof g.on !== "boolean") return null;
      guided[slug] = { at: g.at as GuidedState["at"], done: g.done as GuidedState["done"], on: g.on };
    }
  }
  const activeRoutes: Record<string, ActiveRoute> = {};
  if (v.activeRoutes !== undefined) {
    if (!record(v.activeRoutes)) return null;
    for (const [domain, r] of Object.entries(v.activeRoutes)) {
      const route = parseRoute(r);
      if (route && route.domain === domain) activeRoutes[domain] = route;
    }
  }
  return {
    progress, guided, activeRoutes,
    tutorConsent: v.tutorConsent === true,
    analyticsConsent: v.analyticsConsent === true,
    updatedAt: typeof v.updatedAt === "string" && !Number.isNaN(Date.parse(v.updatedAt)) ? v.updatedAt : new Date(0).toISOString(),
  };
}

/**
 * Two copies of one learner, combined. Progress uses the backup merge
 * (union of events, marks never regress), guided state keeps the copy
 * that got further, and consent follows the newer copy so withdrawing
 * it on one device is not undone by an older device syncing later.
 */
export function mergeSync(a: SyncState, b: SyncState): SyncState {
  const newer = a.updatedAt >= b.updatedAt ? a : b;
  const guided: Record<string, GuidedState> = { ...a.guided };
  for (const [slug, g] of Object.entries(b.guided)) {
    const mine = guided[slug];
    if (!mine || g.done.length > mine.done.length || (g.done.length === mine.done.length && newer === b)) guided[slug] = g;
  }
  return {
    progress: merge(a.progress, b.progress),
    guided,
    activeRoutes: { ...a.activeRoutes, ...b.activeRoutes, ...(newer === a ? a.activeRoutes : {}) },
    tutorConsent: newer.tutorConsent,
    analyticsConsent: newer.analyticsConsent,
    updatedAt: newer.updatedAt,
  };
}

/** Stage-1 analytics: small, consented, aggregated. No free text, ever. */
export const ANALYTICS_KINDS = ["session_started", "lesson_completed", "mastery_snapshot"] as const;
export type AnalyticsKind = (typeof ANALYTICS_KINDS)[number];
export interface AnalyticsEvent { kind: AnalyticsKind; domain: string; slug?: string; bucket?: string }

export function parseAnalytics(v: unknown): AnalyticsEvent[] | null {
  if (!Array.isArray(v) || v.length > 100) return null;
  const out: AnalyticsEvent[] = [];
  for (const e of v) {
    if (!record(e) || typeof e.kind !== "string" || !(ANALYTICS_KINDS as readonly string[]).includes(e.kind)) return null;
    if (typeof e.domain !== "string" || !/^[a-z0-9-]{1,40}$/.test(e.domain)) return null;
    const slug = e.slug === undefined ? undefined : typeof e.slug === "string" && /^[a-z0-9:-]{1,120}$/.test(e.slug) ? e.slug : null;
    const bucket = e.bucket === undefined ? undefined : typeof e.bucket === "string" && /^[a-z0-9-]{1,40}$/.test(e.bucket) ? e.bucket : null;
    if (slug === null || bucket === null) return null;
    out.push({ kind: e.kind as AnalyticsKind, domain: e.domain, ...(slug ? { slug } : {}), ...(bucket ? { bucket } : {}) });
  }
  return out;
}
