"use client";

/**
 * AI usage counting, queued locally and flushed by the account sync only
 * when analytics consent is on. Feature and cache outcome only — never
 * the question, the answer, or the lesson.
 */
import { stored } from "./store";
import type { AnalyticsEvent } from "./analytics";

const queue = stored<Record<string, number>>("nudge:ai-use-queue", {});

export function noteAiUse(feature: string, r: Response) {
  if (!r.ok) return;
  const cache = r.headers.get("x-tutor-cache") ?? "unknown";
  const key = `${feature}-${cache}`;
  queue.set({ ...queue.get(), [key]: (queue.get()[key] ?? 0) + 1 });
}

export function drainAiUse(): AnalyticsEvent[] {
  const q = queue.get();
  return Object.entries(q).map(([bucket, count]) => ({ kind: "ai_use" as const, domain: "ai", bucket, count }));
}
export const clearAiUse = () => queue.set({});
