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

/**
 * The gated LLM tutor's server half. Off unless the environment says
 * otherwise: with no TUTOR_API_KEY/TUTOR_MODEL the route answers
 * "not enabled" and the site is exactly the scripted tutor it was.
 * The key never leaves this file's process; learner messages are not
 * logged; the grounding context is built here from the compiled lesson,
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
  | { ok: true; value: TutorAnswer }
  | { ok: false; status: number; error: string };

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/**
 * One question, end to end, with the provider fetch injected so tests
 * never touch the network. Every failure is a plain error the UI turns
 * into "the scripted tutor still works" — never a stack, never the key.
 */
export async function answerTutor(
  ask: TutorAsk,
  deps: { config: TutorConfig | null; limiter: RateLimiter; address: string; fetchFn?: Fetch; now?: number },
): Promise<TutorResult> {
  if (!deps.config) return { ok: false, status: 503, error: "The asking tutor is not switched on here." };
  const problem = questionProblem(ask.question, ask.consent);
  if (problem) return { ok: false, status: 400, error: problem };
  if (typeof ask.domain !== "string" || typeof ask.slug !== "string") {
    return { ok: false, status: 400, error: "That lesson does not exist." };
  }
  const w = world(ask.domain);
  const entry = w?.lessons.get(ask.slug);
  if (!w || !entry) return { ok: false, status: 404, error: "That lesson does not exist." };
  if (!deps.limiter.allow(deps.address, deps.now)) {
    return { ok: false, status: 429, error: "Too many messages for now. The guided tutor below still works; try again in a few minutes." };
  }

  const lesson = entry.lesson;
  const place = w.places.find((p) => p.name === ask.slug && p.kind === "lesson");
  const titleOf = (key: string) => w.places.find((p) => p.slug === key)?.title ?? key;
  const needs = (place?.needs ?? []).map((key) => ({ title: titleOf(key), because: place!.because[key] ?? "" }));
  const scene = lesson.picture[0]
    ? { description: describeScene(diagramToScene(lesson.picture[0].d)), highlights: sceneHighlights(diagramToScene(lesson.picture[0].d)) }
    : undefined;
  const manifest = MANIFESTS[entry.owner.id]?.[lesson.slug];
  const grounding = groundingOf(
    lesson, entry.owner.title, manifest, scene, needs,
    typeof ask.misconception === "string" ? ask.misconception : undefined,
    asBeat(ask.beat),
    benchSummary(manifest, ask.bench),
  );
  const transcript = cleanTranscript(ask.transcript);

  const fetchFn = deps.fetchFn ?? fetch;
  let reply: string;
  try {
    const response = await fetchFn(`${deps.config.base}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${deps.config.key}` },
      body: JSON.stringify({
        model: deps.config.model,
        messages: tutorMessages(grounding, ask.question as string, transcript),
        max_tokens: TUTOR_LIMITS.maxTokens,
        temperature: 0.3,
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
    return { ok: false, status: 502, error: "The asking tutor could not answer just now. The guided tutor below still works." };
  }

  const { answer, action } = parseReply(reply);
  if (!answer) return { ok: false, status: 502, error: "The asking tutor could not answer just now. The guided tutor below still works." };
  const proposal = action !== undefined ? validateProposal(action, manifest, grounding.highlights) : undefined;
  return { ok: true, value: { answer, ...(proposal ? { proposal } : {}) } };
}
