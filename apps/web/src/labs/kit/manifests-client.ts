"use client";

import type { BenchManifest } from "./manifest";

/**
 * The manifests of a domain, fetched only when something needs them — today
 * that is restoring a kept run. They are deliberately not part of a
 * lesson's first download: the bench itself is the contract's subject, and
 * only a learner who kept a run ever pays for the description of it.
 */
const loaders: Record<string, () => Promise<{ MANIFESTS: Record<string, BenchManifest> }>> = {
  ai: () => import("@/domains/ai/labs/manifests"),
  networking: () => import("@/domains/networking/labs/manifests"),
  linux: () => import("@/domains/linux/labs/manifests"),
};

const cache = new Map<string, Promise<Record<string, BenchManifest>>>();

export function manifestsOf(domain: string): Promise<Record<string, BenchManifest>> {
  let loading = cache.get(domain);
  if (!loading) {
    loading = loaders[domain] ? loaders[domain]().then((m) => m.MANIFESTS) : Promise.resolve({});
    cache.set(domain, loading);
  }
  return loading;
}
