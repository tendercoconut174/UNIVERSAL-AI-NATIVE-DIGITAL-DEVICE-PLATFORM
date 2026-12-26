import { ArrowRight, CornerDownLeft } from "lucide-react";
import type { Diagram as D, Tone } from "@/curriculum/types";
import { cn, fmt } from "@/lib/utils";
import { Rich } from "./text";

const LINE: Record<Tone, string> = { pos: "var(--brand)", neg: "#2b7fc4", goal: "var(--good)", plain: "var(--ink)" };
const BOX: Record<Tone, string> = {
  pos: "border-[#e07a2f]/60 bg-[#ff9a4d]/15", neg: "border-[#2b7fc4]/60 bg-[#5bb8ff]/15", goal: "border-good/50 bg-good/10", plain: "bg-wash",
};

export function Diagram({ d }: { d: D }) {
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
    case "curve":
      return <CurveChart d={d} />;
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
    case "net":
      return <NetPicture layers={d.layers} />;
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

function CurveChart({ d }: { d: Extract<D, { kind: "curve" }> }) {
  const [w, h, p] = [460, 230, 26];
  const sx = (v: number) => p + ((v - d.x[0]) / (d.x[1] - d.x[0])) * (w - 2 * p);
  const sy = (v: number) => h - p - ((v - d.y[0]) / (d.y[1] - d.y[0])) * (h - 2 * p);
  const zero = (r: [number, number]) => (r[0] <= 0 && r[1] >= 0 ? 0 : r[0]);
  const names = d.lines.map((l) => l.name).filter(Boolean).join(", ");
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Chart${names ? ` of ${names}` : ""}`} className="block w-full max-w-lg overflow-visible">
        <line x1={p} x2={w - p} y1={sy(zero(d.y))} y2={sy(zero(d.y))} stroke="var(--rule)" strokeWidth={1.5} />
        <line x1={sx(zero(d.x))} x2={sx(zero(d.x))} y1={p} y2={h - p} stroke="var(--rule)" strokeWidth={1.5} />
        {d.xName && <text x={w - p} y={h - 6} textAnchor="end" fontSize={12} fill="var(--soft)">{d.xName}</text>}
        {d.yName && <text x={p} y={14} fontSize={12} fill="var(--soft)">{d.yName}</text>}
        {d.lines.map((l, i) => {
          let pen = false;
          let path = "";
          for (let k = 0; k <= 160; k++) {
            const x = d.x[0] + ((d.x[1] - d.x[0]) * k) / 160;
            const y = l.f(x);
            const ok = Number.isFinite(y) && y >= d.y[0] - 1e-9 && y <= d.y[1] + 1e-9;
            if (ok) path += `${pen ? "L" : "M"}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`;
            pen = ok;
          }
          return <path key={i} d={path} fill="none" stroke={LINE[l.tone ?? "plain"]} strokeWidth={2.5} strokeDasharray={l.dash ? "5 5" : undefined} strokeLinejoin="round" />;
        })}
        {d.dots?.map((q, i) => (
          <g key={i}><circle cx={sx(q.x)} cy={sy(q.y)} r={5} fill={LINE[q.tone ?? "goal"]} />{q.name && <text x={sx(q.x) + 8} y={sy(q.y) - 8} fontSize={12} fill="var(--ink)">{q.name}</text>}</g>
        ))}
      </svg>
      {names && (
        <ul className="mt-1 flex flex-wrap gap-x-4 text-sm">
          {d.lines.filter((l) => l.name).map((l, i) => <li key={i} className="flex items-center gap-1.5"><span className="h-0.5 w-5" style={{ background: LINE[l.tone ?? "plain"] }} />{l.name}</li>)}
        </ul>
      )}
    </div>
  );
}

function NetPicture({ layers }: { layers: { n: number; name: string }[] }) {
  const w = 460;
  const h = 210;
  const x = (l: number) => 50 + (l * (w - 100)) / (layers.length - 1);
  const y = (l: number, i: number) => 88 + (i - (layers[l].n - 1) / 2) * Math.min(38, 160 / layers[l].n);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Network with layers: ${layers.map((l) => `${l.name}, ${l.n} units`).join("; ")}`} className="block w-full max-w-lg">
      {layers.slice(1).map((lay, l) => Array.from({ length: lay.n }, (_, j) => Array.from({ length: layers[l].n }, (_, i) => (
        <line key={`${l}-${i}-${j}`} x1={x(l)} y1={y(l, i)} x2={x(l + 1)} y2={y(l + 1, j)} stroke={(i * 3 + j * 2 + l) % 3 ? "#e07a2f" : "#2b7fc4"} strokeOpacity={0.45} strokeWidth={1 + ((i + 2 * j) % 3) * 0.8} />
      ))))}
      {layers.map((lay, l) => (
        <g key={l}>
          {Array.from({ length: lay.n }, (_, i) => <circle key={i} cx={x(l)} cy={y(l, i)} r={11} fill="var(--sheet)" stroke="var(--ink)" strokeWidth={2} />)}
          <text x={x(l)} y={h - 8} textAnchor="middle" fontSize={13} fill="var(--soft)">{lay.name}</text>
        </g>
      ))}
    </svg>
  );
}
