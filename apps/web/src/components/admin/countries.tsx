"use client";

import { useState } from "react";
import { groups, num, share } from "@/lib/figures";
import { cn } from "@/lib/utils";
import world from "./world.json";

const NAMES = new Intl.DisplayNames(["en"], { type: "region" });
const nameOf = (code: string | null) => (code && NAMES.of(code)) || "Not known";
const LAND = world.land as [string, string][];
const DOTS = world.dots as [string, number, number][];
const FEW = 10;

/** Where visitors come from: a map for the picture, and a list with every number. */
export function Countries({ rows }: { rows: { code: string | null; visitors: number }[] }) {
  const [tip, setTip] = useState<{ code: string; x: number; y: number } | null>(null);
  const [all, setAll] = useState(false);
  const total = rows.reduce((s, r) => s + r.visitors, 0);
  const count = new Map(rows.map((r) => [r.code, r.visitors]));
  const steps = groups(Math.max(0, ...rows.filter((r) => r.code).map((r) => r.visitors)));
  // With few groups the darkest steps are used last, so that one visitor never looks like many.
  const fill = (code: string) => { const n = count.get(code); return n ? `var(--step-${steps.findIndex(([, end]) => n <= end) + 1})` : "var(--land)"; };
  const over = (code: string) => ({
    onPointerMove: (e: React.PointerEvent<SVGElement>) => { const b = e.currentTarget.ownerSVGElement!.getBoundingClientRect(); setTip({ code, x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }); },
    onPointerLeave: () => setTip(null),
  });
  const [w, h] = world.size;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div>
        <div className="relative">
          <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="World map of visitors. The list has the same numbers." className="block w-full">
            {LAND.map(([code, d], i) => <path key={i} d={d} fill={fill(code)} stroke="var(--sheet)" strokeWidth={tip?.code === code && code ? 0 : 0.7} opacity={tip?.code === code && code ? 0.75 : 1} {...(code ? over(code) : {})} />)}
            {DOTS.filter(([code]) => count.has(code)).map(([code, x, y]) => <g key={code} {...over(code)}><circle cx={x} cy={y} r={14} fill="transparent" /><circle cx={x} cy={y} r={5.5} fill={fill(code)} stroke="var(--sheet)" strokeWidth={2} /></g>)}
          </svg>
          {tip && (
            <div className="pointer-events-none absolute z-10 w-max rounded-lg border bg-sheet px-3 py-2 text-sm shadow-md" style={{ ...(tip.x > 0.5 ? { right: `${(1 - tip.x) * 100}%`, marginRight: 12 } : { left: `${tip.x * 100}%`, marginLeft: 12 }), top: `${tip.y * 100}%` }}>
              <strong>{num(count.get(tip.code) ?? 0)}</strong> <span className="text-soft">{nameOf(tip.code)}</span>
            </div>
          )}
        </div>
        {steps.length > 0 && <ul aria-label="Visitors by colour" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-soft"><li>Visitors:</li>{steps.map(([a, b], i) => <li key={b} className="flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-[3px]" style={{ background: `var(--step-${i + 1})` }} />{a === b ? num(a) : `${num(a)} to ${num(b)}`}</li>)}</ul>}
      </div>
      <div className="min-w-0">
        {rows.length === 0 && <p className="text-soft">No visits in this period.</p>}
        <ol className={cn(all && "max-h-96 overflow-y-auto")}>
          {rows.slice(0, all ? undefined : FEW).map((r) => (
            <li key={r.code ?? ""} className="border-b py-2 last:border-0">
              <p className="flex justify-between gap-4"><span className="min-w-0 truncate">{nameOf(r.code)}</span><span className="tabular-nums"><strong>{num(r.visitors)}</strong> <span className="inline-block w-11 text-right text-sm text-soft">{share(r.visitors, total)}</span></span></p>
              <span aria-hidden className="mt-1 block h-1.5 rounded-r-[3px] bg-(--new)" style={{ width: `${(r.visitors / rows[0].visitors) * 100}%` }} />
            </li>
          ))}
        </ol>
        {rows.length > FEW && <button type="button" onClick={() => setAll(!all)} className="mt-2 min-h-11 font-semibold underline underline-offset-4">{all ? "Show the first 10" : `Show all ${rows.length} countries`}</button>}
      </div>
    </div>
  );
}
