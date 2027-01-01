import { ArrowRight, CornerDownLeft } from "lucide-react";
import type { Diagram as D, Tone } from "@/domains/types";
import { cn, fmt } from "@/lib/utils";
import { Rich } from "./text";
import { describeScene, diagramToScene } from "@/lib/scene";
import { Scene } from "./scene";

const LINE: Record<Tone, string> = { pos: "var(--brand)", neg: "#2b7fc4", goal: "var(--good)", plain: "var(--ink)" };
const BOX: Record<Tone, string> = {
  pos: "border-[#e07a2f]/60 bg-[#ff9a4d]/15", neg: "border-[#2b7fc4]/60 bg-[#5bb8ff]/15", goal: "border-good/50 bg-good/10", plain: "bg-wash",
};

export function Diagram({ d, highlight }: { d: D; highlight?: string }) {
  // Curve and net diagrams render from their scene spec, with a generated
  // text alternative; the HTML kinds are already lists/tables, so they keep
  // their rendering and gain the same generated description for screen readers.
  if (d.kind === "curve" || d.kind === "net") return <Scene scene={diagramToScene(d)} highlight={highlight} />;
  return (
    <div>
      <p className="sr-only">{describeScene(diagramToScene(d))}</p>
      {renderHtml(d)}
    </div>
  );
}

function renderHtml(d: Exclude<D, { kind: "curve" | "net" }>) {
  switch (d.kind) {
    case "flow":
      return (
        <div>
          <ol className="flex flex-wrap items-center gap-2">
            {d.nodes.map((n, i) => (
              <li key={i} className="flex items-center gap-2">
                {i > 0 && <ArrowRight aria-hidden className="size-4 shrink-0 text-soft" />}
                <div className={cn("rounded-lg border px-3 py-2 text-sm", BOX[n.tone ?? "plain"])}>
                  <div className="font-semibold"><Rich>{n.t}</Rich></div>
                  {n.s && <div className="text-soft"><Rich>{n.s}</Rich></div>}
                </div>
              </li>
            ))}
          </ol>
          {d.back && <p className="mt-2 flex items-center gap-1.5 text-sm text-soft"><CornerDownLeft aria-hidden className="size-4" /> {d.back}</p>}
        </div>
      );
    case "grids":
      return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {d.items.map((g, i) => typeof g === "string" ? <span key={i} className="text-lg font-semibold">{g}</span> : <Grid key={i} {...g} />)}
        </div>
      );
    case "bars": {
      const top = Math.max(...d.items.map((b) => Math.abs(b.v)));
      return (
        <ul className="space-y-2">
          {d.items.map((b) => (
            <li key={b.t} className="grid grid-cols-[minmax(6rem,34%)_1fr_auto] items-center gap-3 text-sm">
              <span>{b.t}</span>
              <span className="h-4"><span className="block h-full rounded-sm" style={{ width: `${Math.max(0.7, (Math.abs(b.v) / top) * 100)}%`, background: LINE[b.tone ?? "pos"] }} /></span>
              <span className="text-right tabular-nums">{b.note ?? b.v}</span>
            </li>
          ))}
        </ul>
      );
    }
    case "tokens":
      return (
        <div className="space-y-2.5">
          {d.rows.map((r, i) => (
            <div key={i} className="flex flex-wrap items-center gap-1.5">
              {r.name && <span className="mr-1 w-full text-sm text-soft sm:w-32">{r.name}</span>}
              {r.items.map((t, j) => <span key={j} className={cn("rounded-md border px-2 py-1 text-sm", BOX[t.tone ?? "plain"])}>{t.t}</span>)}
            </div>
          ))}
        </div>
      );
  }
}

function Grid({ m, name, rows, cols }: { m: number[][]; name?: string; rows?: string[]; cols?: string[] }) {
  const top = Math.max(...m.flat().map(Math.abs)) || 1;
  return (
    <table className="border-separate border-spacing-0.5 text-center text-sm tabular-nums">
      {name && <caption className="mb-1 caption-bottom text-soft">{name}</caption>}
      {cols && <thead><tr>{rows && <td />}{cols.map((c, i) => <th key={i} scope="col" className="px-1 font-normal text-soft">{c}</th>)}</tr></thead>}
      <tbody>
        {m.map((row, i) => (
          <tr key={i}>
            {rows && <th scope="row" className="pr-1.5 text-right font-normal text-soft">{rows[i]}</th>}
            {row.map((v, j) => (
              <td key={j} className="h-8 min-w-9 rounded-sm px-1.5" style={{ background: `color-mix(in srgb, ${v >= 0 ? "#ff9a4d" : "#5bb8ff"} ${Math.round((Math.abs(v) / top) * 65)}%, var(--wash))` }}>{fmt(v, Number.isInteger(v) ? 0 : 1)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

