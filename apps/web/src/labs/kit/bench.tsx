"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { BookmarkPlus, Code, RotateCcw, X } from "lucide-react";
import { read } from "@/lib/challenge";
import { dropRun, dropRuns, keepRun, runs, type Run } from "@/lib/runs";
import { cn } from "@/lib/utils";
import { LabButton, Readout } from "./controls";
import { sanitiseParams } from "./manifest";
import { manifestsOf } from "./manifests-client";
import { useLab, type Params } from "./params";

const LiveCode = dynamic(() => import("./live-code").then((m) => m.LiveCode), { ssr: false });

/** What a readout says, as plain text. */
const textOf = (x: React.ReactNode): string => {
  if (Array.isArray(x)) return x.map(textOf).join("");
  if (x && typeof x === "object" && "props" in x) return textOf((x.props as { children?: React.ReactNode }).children);
  return x === null || x === undefined || typeof x === "boolean" ? "" : String(x);
};

/**
 * The standard arrangement of a lab: what you look at, what it measures, what you can change.
 * `p` is everything the lab is set to, and `steps` how far a simulation has run. With them the bench can
 * keep and compare runs, and show the code behind the picture.
 */
export function Bench({ stage, readout, say, children, p, steps }: {
  stage: React.ReactNode; readout?: React.ComponentProps<typeof Readout>["items"]; say?: React.ReactNode; children?: React.ReactNode; p?: Params; steps?: number;
}) {
  const { spot, slug, reset, code, showCode } = useLab();
  const controls = useRef<HTMLDivElement>(null);
  const kept = runs.use()[slug] ?? [];
  // Challenges are judged by what the bench shows, so it reports every change.
  const now = JSON.stringify([p ?? {}, (readout ?? []).map((r) => [r.label, textOf(r.value)])]);
  useEffect(() => { if (slug) { const [params, results] = JSON.parse(now); read(slug, params, results); } }, [slug, now]);
  const keep = () => {
    const settings = [...(controls.current?.querySelectorAll<HTMLElement>("[data-setting]") ?? [])].map((e) => [e.dataset.setting!, e.dataset.value!] as [string, string]);
    if (steps !== undefined) settings.push(["Steps run", String(steps)]);
    keepRun(slug, { params: { ...p }, settings, results: (readout ?? []).map((r) => [r.label, textOf(r.value)]) });
  };
  return (
    <div className="space-y-4">
      {stage}
      {readout && <Readout items={readout} />}
      {say && <p className="min-h-10 text-sm leading-relaxed text-bench-soft" aria-live="polite">{say}</p>}
      {children && <div ref={controls} className="grid items-end gap-x-6 gap-y-4 border-t border-bench-line pt-4 sm:grid-cols-2">{children}</div>}
      {slug && p && (
        <div className="space-y-4 border-t border-bench-line pt-4">
          <div className="flex flex-wrap gap-2">
            {readout && <LabButton onClick={keep}><BookmarkPlus /> Keep this run</LabButton>}
            {spot.code && <LabButton onClick={() => showCode(!code)}><Code /> {code ? "Hide the code" : "Show the code"}</LabButton>}
            <LabButton onClick={reset}><RotateCcw /> Reset bench</LabButton>
          </div>
          {kept.length > 0 && <Compare slug={slug} domain={spot.domain} kept={kept} />}
          {code && spot.code && <LiveCode spot={spot} p={{ ...p, steps: steps ?? 0 }} idle={steps === 0} />}
        </div>
      )}
    </div>
  );
}
export const Wide = ({ children }: { children: React.ReactNode }) => <div className="sm:col-span-2">{children}</div>;

/** Kept runs side by side. Settings that never changed are left out, since they explain nothing. */
function Compare({ slug, domain, kept }: { slug: string; domain: string; kept: Run[] }) {
  const { setUp } = useLab();
  const names = (key: "settings" | "results") => [...new Set(kept.flatMap((r) => r[key].map((x) => x[0])))];
  const find = (r: Run, key: "settings" | "results", name: string) => r[key].find((x) => x[0] === name)?.[1] ?? "–";
  // With one run every setting is shown: a result without its settings (such as a multiplier) looks wrong.
  const changed = kept.length === 1 ? names("settings") : names("settings").filter((n) => new Set(kept.map((r) => find(r, "settings", n))).size > 1);
  // A kept run may outlive the bench it was kept on. Restore it through the
  // bench's manifest: settings the bench no longer has are dropped and
  // numbers clamped to the declared range, so an old run can never set the
  // bench up in a state it cannot hold. If the manifest cannot be fetched,
  // restore exactly as before.
  const restore = async (run: Run) => {
    const manifest = await manifestsOf(domain).then((all) => all[slug], () => undefined);
    if (!manifest) { setUp({ ...run.params, playing: false, train: false }); return; }
    const params = sanitiseParams(manifest, run.params);
    for (const key of ["playing", "train"])
      if (manifest.params.some((param) => param.key === key && param.kind === "boolean")) params[key] = false;
    setUp(params);
  };
  const row = (key: "settings" | "results", n: string) => (
    <tr key={key + n} className="border-t border-bench-line">
      <th scope="row" className="py-1.5 pr-4 text-left font-normal text-bench-soft">{n}</th>
      {kept.map((r) => <td key={r.id} className={cn("px-2 py-1.5 whitespace-nowrap tabular-nums", key === "results" && "font-semibold")}>{find(r, key, n)}</td>)}
    </tr>
  );
  return (
    <div className="overflow-x-auto rounded-lg bg-bench-deep p-3 text-sm">
      <table className="w-full">
        <caption className="sr-only">Runs you kept</caption>
        <thead>
          <tr>
            <th scope="col" className="min-w-32 py-1 pr-4 text-left font-semibold">Your runs</th>
            {kept.map((r) => (
              <th key={r.id} scope="col" className="px-1 py-1 text-left whitespace-nowrap">
                <button type="button" className="min-h-8 rounded bg-bench-raise px-2 font-semibold hover:bg-bench-line" title="Set the bench up like this again" onClick={() => void restore(r)}>No. {r.id}</button>
                <button type="button" aria-label={`Remove run ${r.id}`} className="ml-0.5 inline-flex size-8 items-center justify-center rounded align-middle text-bench-soft hover:bg-bench-raise" onClick={() => dropRun(slug, r.id)}><X className="size-3.5" /></button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {changed.map((n) => row("settings", n))}
          {names("results").map((n) => row("results", n))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-bench-soft">{kept.length === 1 ? "Change something and keep another run to compare." : changed.length ? "Only settings that differ are listed." : "All control settings are the same in these runs."} Tap a number to set the bench up like that again. <button type="button" className="underline underline-offset-2 hover:text-bench-ink" onClick={() => dropRuns(slug)}>Clear kept runs</button></p>
    </div>
  );
}
