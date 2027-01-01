/**
 * The contract of one bench, as plain serialisable data.
 *
 * A bench is still hand-written TSX and the param bag in `params.tsx` is still
 * how everything drives it. The manifest only declares what that bag may hold
 * and what the bench measures, so that the seams around a bench — lesson
 * experiments, predictions, challenges, kept runs, code programs, and one day
 * a tutor — can be checked instead of trusted. Nothing here knows about
 * React, the DOM or how the bench draws itself; a manifest can be stored,
 * sent, or read by another renderer as it stands.
 *
 * Manifests are derived from the bench source by
 * `scripts/bench-manifests.mjs` and checked in next to each domain's labs
 * (`src/domains/<id>/labs/manifests.ts`). Tests re-derive them and fail if
 * the checked-in copy has drifted, and validate every seam against them.
 */

export type ParamKind = "number" | "string" | "boolean";
export type ParamValue = number | string | boolean;

export interface BenchParam {
  /** The key in the param bag, for example "lr". */
  key: string;
  kind: ParamKind;
  /** What the bench starts at, from its own defaults. */
  default: ParamValue;
  /** The label of the control that changes it, when one control owns it. */
  label?: string;
  /** The range the param may take: its slider bounds, widened by every
   *  value authored content sets it to (challenge solutions go past the
   *  slider on purpose). Undeclared when the bound is computed from data. */
  min?: number;
  max?: number;
  step?: number;
  /** The values a choice control offers, when they are known statically. */
  options?: string[];
}

export interface BenchReadout {
  /** Stable name for the measurement: the label itself, which predictions
   *  and challenges already use to name it. A label the bench builds from
   *  its settings is recorded as a pattern, with "*" where the changing
   *  part goes, for example "Chance of * or more". */
  id: string;
  label: string;
}

export type BenchAction = "set" | "reset" | "keep-run" | "show-code" | "transport";

export interface BenchManifest {
  version: 1;
  domain: string;
  /** Registry key: a lesson slug, or a lab name such as "lab-agent". */
  slug: string;
  /** The exported component and the file it is loaded from. */
  component: string;
  module: string;
  params: BenchParam[];
  readouts: BenchReadout[];
  actions: BenchAction[];
  /** Whether the bench can show the program behind it. */
  code: boolean;
}

/** One way a use of a bench disagrees with its manifest. */
export interface ManifestIssue {
  slug: string;
  /** Where the disagreement is, for example "experiment 2" or "kept run". */
  where: string;
  problem: string;
}

const kindOf = (v: unknown): ParamKind | null =>
  typeof v === "number" || typeof v === "string" || typeof v === "boolean" ? typeof v as ParamKind : null;

/**
 * Check settings somebody wants to apply to a bench: an experiment's `set`,
 * a prediction's start/change, a challenge's start/solution, a kept run.
 * Unknown keys, wrong kinds, non-finite numbers, values outside the declared
 * range and choices the bench does not offer are all reported.
 */
export function checkParams(manifest: BenchManifest, params: Record<string, unknown>, where: string): ManifestIssue[] {
  const declared = new Map(manifest.params.map((p) => [p.key, p]));
  const issues: ManifestIssue[] = [];
  for (const [key, value] of Object.entries(params)) {
    const param = declared.get(key);
    if (!param) {
      issues.push({ slug: manifest.slug, where, problem: `sets "${key}", which the bench does not have` });
      continue;
    }
    if (kindOf(value) !== param.kind) {
      issues.push({ slug: manifest.slug, where, problem: `sets "${key}" to a ${kindOf(value) ?? typeof value}, but the bench holds a ${param.kind}` });
      continue;
    }
    if (param.kind === "number") {
      const n = value as number;
      if (!Number.isFinite(n)) issues.push({ slug: manifest.slug, where, problem: `sets "${key}" to ${n}` });
      else if (param.min !== undefined && n < param.min) issues.push({ slug: manifest.slug, where, problem: `sets "${key}" to ${n}, below its minimum ${param.min}` });
      else if (param.max !== undefined && n > param.max) issues.push({ slug: manifest.slug, where, problem: `sets "${key}" to ${n}, above its maximum ${param.max}` });
    }
    if (param.kind === "string" && param.options && !param.options.includes(value as string))
      issues.push({ slug: manifest.slug, where, problem: `sets "${key}" to "${value}", which is not one of ${param.options.join(", ")}` });
  }
  return issues;
}

/** Check that a prediction or challenge goal names a readout the bench shows.
 *  A pattern label matches any concrete label of that shape. */
export function checkReadout(manifest: BenchManifest, label: string, where: string): ManifestIssue[] {
  const matches = (pattern: string) =>
    pattern === label || new RegExp(`^${pattern.split("*").map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".+")}$`).test(label);
  return manifest.readouts.some((r) => matches(r.label))
    ? []
    : [{ slug: manifest.slug, where, problem: `watches "${label}", which the bench does not measure (it measures ${manifest.readouts.map((r) => `"${r.label}"`).join(", ") || "nothing"})` }];
}

/**
 * Make saved settings safe to apply again, without ever refusing: unknown
 * keys and wrong kinds are dropped, numbers are clamped to their
 * declared range, and a choice the bench no longer offers is dropped so the bench
 * falls back to its default. A kept run from an older deploy therefore
 * restores as close to itself as the current bench allows.
 */
export function sanitiseParams(manifest: BenchManifest, params: Record<string, unknown>): Record<string, ParamValue> {
  const declared = new Map(manifest.params.map((p) => [p.key, p]));
  const out: Record<string, ParamValue> = {};
  for (const [key, value] of Object.entries(params)) {
    const param = declared.get(key);
    if (!param || kindOf(value) !== param.kind) continue;
    if (param.kind === "number") {
      const n = value as number;
      if (!Number.isFinite(n)) continue;
      out[key] = Math.min(param.max ?? n, Math.max(param.min ?? n, n));
    } else if (param.kind === "string" && param.options && !param.options.includes(value as string)) {
      continue;
    } else {
      out[key] = value as ParamValue;
    }
  }
  return out;
}

/**
 * Check a domain's manifests against its registry: every registered bench
 * has exactly one manifest, and no manifest names a bench that is not
 * registered. `registry` maps slug to the component and module it loads.
 */
export function checkCoverage(
  domain: string,
  registry: Record<string, { component: string; module: string }>,
  manifests: Record<string, BenchManifest>,
): ManifestIssue[] {
  const issues: ManifestIssue[] = [];
  for (const [slug, bench] of Object.entries(registry)) {
    const manifest = manifests[slug];
    if (!manifest) issues.push({ slug, where: "registry", problem: `is registered in ${domain} but has no manifest: run scripts/bench-manifests.mjs` });
    else if (manifest.component !== bench.component || manifest.module !== bench.module)
      issues.push({ slug, where: "registry", problem: `manifest says ${manifest.component} from ${manifest.module}, registry loads ${bench.component} from ${bench.module}` });
    else if (manifest.domain !== domain || manifest.slug !== slug)
      issues.push({ slug, where: "registry", problem: `manifest names itself ${manifest.domain}/${manifest.slug}` });
  }
  for (const slug of Object.keys(manifests))
    if (!registry[slug]) issues.push({ slug, where: "manifest", problem: `has a manifest in ${domain} but is not registered` });
  return issues;
}
