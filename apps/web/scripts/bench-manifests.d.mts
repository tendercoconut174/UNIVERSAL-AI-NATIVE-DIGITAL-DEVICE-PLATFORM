import type { BenchManifest } from "../src/labs/kit/manifest.ts";

/** Types for bench-manifests.mjs, which is plain JavaScript so node can run
 *  it directly. Keep in step with the exports there. */
export declare function registryOf(domain: string): {
  registry: Record<string, { component: string; module: string }>;
  hero?: { component: string; module: string };
};
export declare function manifestsOf(domain: string): Record<string, BenchManifest>;
export declare function generate(): Promise<Record<string, Record<string, BenchManifest>>>;
