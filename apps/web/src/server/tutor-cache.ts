import { createHash } from "node:crypto";
import type { TutorMessage, TutorProposal } from "../lib/llm-tutor.ts";

/**
 * Exact-match response cache for the LLM tutor, so asking the same thing
 * again — same lesson grounding, beat, bench state, transcript and
 * question — costs no provider credits. Deliberately exact-match only:
 * no semantic/embedding matching, so two differently-worded questions are
 * never merged into one answer. (Semantic caching is a possible future
 * phase; it needs its own accuracy evaluation before it can be trusted
 * not to answer a different question than the one asked.)
 *
 * Two tiers:
 *  1. An in-memory LRU per server instance. Zero configuration, bounded
 *     entries and TTL. On serverless hosting an instance may be short
 *     lived, so this tier alone saves repeats within a warm instance.
 *  2. Optional shared Redis through the Upstash REST API (which Vercel
 *     KV also speaks), enabled by environment variables. This is the
 *     tier that survives across instances and deployments, and where
 *     the real credit saving lives. Any Redis failure falls through to
 *     the provider: caching must never break tutoring.
 *
 * Privacy: keys are SHA-256 hashes — the question itself is never stored.
 * Values are tutor replies (answer + already-validated proposal), which
 * contain no learner data. Consent is checked before any lookup, cached
 * or not, and every ask still counts toward the abuse rate limit; only
 * the provider call (and its cost) is skipped on a hit.
 *
 * Semantic tier (optional, off unless an embedding key is configured):
 * on an exact miss, the question is embedded with Google's cheapest
 * embedding model and compared by cosine similarity against cached
 * questions IN THE SAME SCOPE ONLY — same lesson grounding, beat, bench
 * state, misconception tag, prompt and tutor model, all hashed into the
 * scope key, and only for first-turn asks (a conversation transcript
 * makes every context unique). Above a conservative threshold the cached
 * reply is served with no LLM call. The embedding call happens only on
 * an exact miss, and a short question embeds for a tiny fraction of an
 * LLM call's cost (gemini-embedding-001 lists at $0.15 per million input
 * tokens, free tier available, checked 2027-01-01 — a ~20-token question
 * is ~$0.000003 against a grounded LLM turn of thousands of tokens).
 * Stored per entry: the question's embedding vector (never its text) and
 * the tutor reply. Brute-force cosine over at most ~100 scoped entries
 * is deliberate at this scale; the scaling path is a vector index
 * (Upstash Vector / pgvector) behind the same scope key.
 */

/** Bump when the reply shape changes; the prompt itself is in the key. */
export const TUTOR_CACHE_VERSION = "tutor-cache-v1";

export interface CachedReply { answer: string; proposal?: TutorProposal }
export type CacheSource = "memory" | "redis" | "semantic" | "miss" | "off";

export interface TutorCacheConfig {
  enabled: boolean;
  /** Shared (Redis) TTL, seconds. */
  ttlSeconds: number;
  /** In-memory TTL, seconds (never longer than the shared TTL). */
  memoryTtlSeconds: number;
  /** In-memory entry cap; least-recently-used entries are evicted. */
  memoryEntries: number;
  redis?: { url: string; token: string };
  /** Semantic tier; present only when an embedding key is configured. */
  embed?: { key: string; model: string; base: string; dims: number; threshold: number };
}

const DAY = 24 * 60 * 60;

function positiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

/**
 * Cache configuration from the environment. On by default (memory tier);
 * TUTOR_CACHE=off disables entirely. Redis turns on only with an https
 * REST URL and token, under either the Upstash names or the Vercel KV
 * names for the same service.
 */
export function tutorCacheConfig(env: Record<string, string | undefined> = process.env): TutorCacheConfig {
  const ttlSeconds = positiveInt(env.TUTOR_CACHE_TTL, 7 * DAY);
  const url = (env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL)?.trim().replace(/\/+$/, "");
  const token = (env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN)?.trim();
  const redis = url && token && URL.canParse(url) && url.startsWith("https://") ? { url, token } : undefined;
  // Semantic cache: Google Gemini embeddings. gemini-embedding-001 is
  // Google's cheapest embedding model ($0.15/1M input tokens, free tier;
  // aistudio.google.com/docs/models/gemini-embedding-001, checked
  // 2027-01-01). Model and base stay env-configurable so a cheaper or
  // newer model is a config change, not a code change.
  const embedKey = env.TUTOR_EMBED_API_KEY?.trim();
  const embedBase = (env.TUTOR_EMBED_BASE?.trim() || "https://generativelanguage.googleapis.com/v1beta").replace(/\/+$/, "");
  const thresholdRaw = Number(env.TUTOR_SEMANTIC_THRESHOLD);
  const embed = embedKey && URL.canParse(embedBase) && embedBase.startsWith("https://")
    ? {
        key: embedKey,
        model: env.TUTOR_EMBED_MODEL?.trim() || "gemini-embedding-001",
        base: embedBase,
        dims: Math.min(3072, Math.max(128, positiveInt(env.TUTOR_EMBED_DIMS, 256))),
        // Conservative by default: 0.94 catches rewordings of the same
        // question while rarely merging different ones. Lower trades
        // correctness for hit rate; raise toward 0.97 if a wrong reuse
        // is ever seen. Clamped so a typo cannot disable the guard.
        threshold: Number.isFinite(thresholdRaw) && thresholdRaw > 0
          ? Math.min(0.999, Math.max(0.5, thresholdRaw)) : 0.94,
      }
    : undefined;
  return {
    enabled: !/^(off|0|false|no)$/i.test(env.TUTOR_CACHE?.trim() ?? ""),
    ttlSeconds,
    memoryTtlSeconds: Math.min(ttlSeconds, positiveInt(env.TUTOR_CACHE_MEMORY_TTL, 2 * 60 * 60)),
    memoryEntries: positiveInt(env.TUTOR_CACHE_MEMORY_ENTRIES, 500),
    ...(redis ? { redis } : {}),
    ...(embed ? { embed } : {}),
  };
}

/**
 * Conservative question normalisation for the cache key only — the model
 * still sees the learner's exact words on a miss. Case, whitespace,
 * curly punctuation and trailing sentence punctuation do not change what
 * is being asked; everything else does, and stays distinct. No stemming,
 * no stop-word removal, no reordering.
 */
export function normaliseQuestion(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[?.!]+$/, "")
    .trim();
}

/**
 * The cache key: a hash of everything that determines the answer — model,
 * sampling settings, the grounded system prompt (so any prompt or lesson
 * edit invalidates naturally), the transcript, and the normalised
 * question. Bench state, beat and misconception tag are already inside
 * the grounded system prompt. Learner turns in the transcript are
 * normalised the same way as the question; tutor turns are exact.
 */
export function tutorCacheKey(
  model: string,
  messages: TutorMessage[],
  sampling: { temperature: number; maxTokens: number },
): string {
  const material = messages.map((m) => ({
    role: m.role,
    content: m.role === "user" ? normaliseQuestion(m.content) : m.content,
  }));
  const hash = createHash("sha256")
    .update(JSON.stringify([TUTOR_CACHE_VERSION, model, sampling.temperature, sampling.maxTokens, material]))
    .digest("hex");
  return `nudge:tutor:${hash}`;
}

/** Semantic scope: everything except the question that determines the
 * answer, hashed. Entries never match across scopes — different lesson,
 * beat, bench state, misconception, prompt or model, no reuse. */
export function tutorScopeKey(
  model: string,
  systemPrompt: string,
  sampling: { temperature: number; maxTokens: number },
): string {
  const hash = createHash("sha256")
    .update(JSON.stringify([TUTOR_CACHE_VERSION, model, sampling.temperature, sampling.maxTokens, systemPrompt]))
    .digest("hex");
  return `nudge:tutor:sem:${hash}`;
}

export function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length || !a.length) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

const cleanVector = (raw: unknown): number[] | null =>
  Array.isArray(raw) && raw.length >= 8 && raw.every((x) => typeof x === "number" && Number.isFinite(x))
    ? raw as number[] : null;

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

interface MemoryEntry { value: CachedReply; expires: number }

/** A cached value is believed only as far as it is well-formed. */
export function cleanCachedReply(raw: unknown): CachedReply | null {
  if (!raw || typeof raw !== "object") return null;
  const { answer, proposal } = raw as { answer?: unknown; proposal?: unknown };
  // 16k, not the tutor's 4k answer cap: generated practice sets are cached
  // as validated JSON in the same reply shape, and they are larger.
  if (typeof answer !== "string" || !answer.trim() || answer.length > 16_000) return null;
  if (proposal === undefined) return { answer };
  if (!proposal || typeof proposal !== "object" || Array.isArray(proposal)) return { answer };
  const p = proposal as { params?: unknown; highlight?: unknown; beat?: unknown; problems?: unknown };
  if (!p.params || typeof p.params !== "object" || Array.isArray(p.params)) return { answer };
  const clean: TutorProposal = {
    params: p.params as TutorProposal["params"],
    ...(typeof p.highlight === "string" ? { highlight: p.highlight } : {}),
    ...(typeof p.beat === "string" ? { beat: p.beat as TutorProposal["beat"] } : {}),
    problems: Array.isArray(p.problems) ? p.problems.filter((x): x is string => typeof x === "string") : [],
  };
  return { answer, proposal: clean };
}

/**
 * The two-tier cache plus per-instance in-flight dedupe: concurrent
 * identical asks share one provider request instead of racing to pay
 * for several copies of the same answer.
 */
interface SemanticEntry { key: string; vector: number[]; value: CachedReply; at: number }
/** Scoped entries scanned/stored per scope; brute force is fine here. */
const SEMANTIC_CAP = 100;

export class TutorCache {
  private memory = new Map<string, MemoryEntry>();
  private semanticMemory = new Map<string, SemanticEntry[]>();
  private inflight = new Map<string, Promise<CachedReply | null>>();
  private config: TutorCacheConfig;
  private fetchFn: Fetch;
  constructor(config: TutorCacheConfig, fetchFn: Fetch = fetch) {
    this.config = config;
    this.fetchFn = fetchFn;
  }

  get enabled() { return this.config.enabled; }
  get shared() { return Boolean(this.config.redis); }
  get semantic() { return this.config.enabled && Boolean(this.config.embed); }

  private memoryGet(key: string, now: number): CachedReply | null {
    const entry = this.memory.get(key);
    if (!entry) return null;
    if (entry.expires <= now) { this.memory.delete(key); return null; }
    this.memory.delete(key); // refresh LRU order
    this.memory.set(key, entry);
    return entry.value;
  }

  private memorySet(key: string, value: CachedReply, now: number) {
    this.memory.delete(key);
    this.memory.set(key, { value, expires: now + this.config.memoryTtlSeconds * 1000 });
    while (this.memory.size > this.config.memoryEntries) {
      const oldest = this.memory.keys().next().value;
      if (oldest === undefined) break;
      this.memory.delete(oldest);
    }
  }

  /** One Upstash REST command. Throws on any failure; callers fall through. */
  private async redisCommand(command: unknown[]): Promise<unknown> {
    const redis = this.config.redis!;
    const response = await this.fetchFn(redis.url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${redis.token}` },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) throw new Error(`redis ${response.status}`);
    const data = (await response.json()) as { result?: unknown };
    return data.result;
  }

  /** Look up a reply: memory first, then shared Redis. Never throws. */
  async get(key: string, now = Date.now()): Promise<{ value: CachedReply; source: "memory" | "redis" } | null> {
    if (!this.config.enabled) return null;
    const hit = this.memoryGet(key, now);
    if (hit) return { value: hit, source: "memory" };
    if (!this.config.redis) return null;
    try {
      const raw = await this.redisCommand(["GET", key]);
      if (typeof raw !== "string") return null;
      const value = cleanCachedReply(JSON.parse(raw));
      if (!value) return null;
      this.memorySet(key, value, now); // backfill the fast tier
      return { value, source: "redis" };
    } catch {
      return null; // Redis down is a miss, never an error for the learner
    }
  }

  /** Store a successful, validated reply in both tiers. Never throws. */
  async set(key: string, value: CachedReply, now = Date.now()): Promise<void> {
    if (!this.config.enabled) return;
    this.memorySet(key, value, now);
    if (!this.config.redis) return;
    try {
      await this.redisCommand(["SET", key, JSON.stringify(value), "EX", this.config.ttlSeconds]);
    } catch {
      // The memory tier still has it; a failed write costs one repeat call.
    }
  }

  /** Embed one normalised question via the Gemini embedContent API.
   * Returns null on any failure — semantic caching must never break
   * tutoring, it just falls through to the LLM. */
  private async embed(text: string): Promise<number[] | null> {
    const embed = this.config.embed!;
    try {
      const response = await this.fetchFn(
        `${embed.base}/models/${encodeURIComponent(embed.model)}:embedContent`,
        {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": embed.key },
          body: JSON.stringify({
            model: `models/${embed.model}`,
            content: { parts: [{ text }] },
            embedContentConfig: { taskType: "SEMANTIC_SIMILARITY", outputDimensionality: embed.dims },
          }),
          signal: AbortSignal.timeout(5000),
        },
      );
      if (!response.ok) return null;
      const data = (await response.json()) as { embedding?: { values?: unknown } };
      const vector = cleanVector(data.embedding?.values);
      // Rounded: full float precision buys nothing for near-duplicate
      // matching and triples the stored size.
      return vector ? vector.map((x) => Math.round(x * 10_000) / 10_000) : null;
    } catch {
      return null;
    }
  }

  private async semanticEntries(scope: string, now: number): Promise<SemanticEntry[]> {
    const local = (this.semanticMemory.get(scope) ?? [])
      .filter((e) => now - e.at < this.config.memoryTtlSeconds * 1000);
    if (!this.config.redis) return local;
    try {
      const raw = await this.redisCommand(["HGETALL", scope]);
      const entries: SemanticEntry[] = [];
      if (Array.isArray(raw)) {
        for (let i = 0; i + 1 < raw.length; i += 2) {
          try {
            const parsed = JSON.parse(String(raw[i + 1])) as { vector?: unknown; value?: unknown; at?: unknown };
            const vector = cleanVector(parsed.vector);
            const value = cleanCachedReply(parsed.value);
            if (vector && value && typeof parsed.at === "number"
              && now - parsed.at < this.config.ttlSeconds * 1000) {
              entries.push({ key: String(raw[i]), vector, value, at: parsed.at });
            }
          } catch { /* one damaged field never poisons the scope */ }
        }
      }
      // Redis is the shared truth; memory entries not yet there still count.
      const seen = new Set(entries.map((e) => e.key));
      return [...entries, ...local.filter((e) => !seen.has(e.key))]
        .sort((a, b) => b.at - a.at).slice(0, SEMANTIC_CAP);
    } catch {
      return local;
    }
  }

  /**
   * Semantic lookup for one first-turn question in one scope. Returns the
   * cached reply on a confident match, and the question's vector either
   * way (when embedding succeeded) so storing the fresh answer needs no
   * second embedding call.
   */
  async semanticLookup(
    scope: string, question: string, now = Date.now(),
  ): Promise<{ value: CachedReply; similarity: number } | { vector: number[] } | null> {
    if (!this.semantic) return null;
    const vector = await this.embed(normaliseQuestion(question));
    if (!vector) return null;
    const entries = await this.semanticEntries(scope, now);
    let best: { entry: SemanticEntry; similarity: number } | null = null;
    for (const entry of entries) {
      const similarity = cosine(vector, entry.vector);
      if (!best || similarity > best.similarity) best = { entry, similarity };
    }
    if (best && best.similarity >= this.config.embed!.threshold) {
      return { value: best.entry.value, similarity: best.similarity };
    }
    return { vector };
  }

  /** Store a fresh reply with its question vector, in scope. Never throws. */
  async semanticSet(
    scope: string, key: string, vector: number[], value: CachedReply, now = Date.now(),
  ): Promise<void> {
    if (!this.semantic) return;
    const entry: SemanticEntry = { key, vector, value, at: now };
    const local = [entry, ...(this.semanticMemory.get(scope) ?? []).filter((e) => e.key !== key)]
      .slice(0, SEMANTIC_CAP);
    this.semanticMemory.set(scope, local);
    if (!this.config.redis) return;
    try {
      await this.redisCommand(["HSET", scope, key, JSON.stringify({ vector, value, at: now })]);
      await this.redisCommand(["EXPIRE", scope, this.config.ttlSeconds]);
    } catch {
      // Memory tier still has it for this instance.
    }
  }

  /**
   * In-flight dedupe: if an identical ask is already waiting on the
   * provider in this instance, share its outcome. The shared promise
   * resolves to the reply, or null when the provider call failed (each
   * waiter then reports its own plain fallback; failures are not cached).
   */
  async dedupe(key: string, produce: () => Promise<CachedReply | null>): Promise<CachedReply | null> {
    const existing = this.inflight.get(key);
    if (existing) return existing;
    const promise = produce().finally(() => {
      if (this.inflight.get(key) === promise) this.inflight.delete(key);
    });
    this.inflight.set(key, promise);
    return promise;
  }
}

/** The process-wide cache the route uses; tests inject their own. */
let sharedCache: TutorCache | undefined;
export function defaultTutorCache(): TutorCache {
  sharedCache ??= new TutorCache(tutorCacheConfig());
  return sharedCache;
}
