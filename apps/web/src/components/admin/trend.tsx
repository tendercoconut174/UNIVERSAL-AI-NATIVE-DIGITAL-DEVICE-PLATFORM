"use client";

import { useEffect, useRef, useState } from "react";
import { axis, num, period, short, tick } from "@/lib/figures";
import type { Grain } from "@/lib/range";
import { cn } from "@/lib/utils";
import type { Point } from "@/server/stats";

const SHOWN = { visitors: "Visitors", visits: "Visits", views: "Page views" } as const;
type Shown = keyof typeof SHOWN;
const HIGH = 260, TOP = 12, BOTTOM = 28, LEFT = 44;
/** A column with a round top and a flat foot. */
const column = (x: number, y: number, w: number, h: number, round: boolean) => { const r = round ? Math.min(4, w / 2, h) : 0; return `M${x},${y + h}V${y + r}q0,${-r} ${r},${-r}H${x + w - r}q${r},0 ${r},${r}V${y + h}Z`; };

/** Columns over time. Visitors are split into new and returning, and the same numbers are in a table below. */
export function Trend({ points, grain }: { points: Point[]; grain: Grain }) {
  const [shown, setShown] = useState<Shown>("visitors");
  const [at, setAt] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(800);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setWide(Math.max(240, e.contentRect.width)));
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  const split = shown === "visitors";
  const marks = axis(Math.max(0, ...points.map((p) => p[shown])));
  const top = marks[marks.length - 1];
  const y = (n: number) => TOP + (HIGH - TOP - BOTTOM) * (1 - n / top);
  const band = (wide - LEFT) / points.length;
  const thick = Math.max(1, Math.min(24, band - 2));
  const every = Math.max(1, Math.ceil(64 / band));
  const here = at !== null ? points[at] : undefined;
  const move = (to: number) => setAt(Math.max(0, Math.min(points.length - 1, to)));
  const keys = (e: React.KeyboardEvent) => {
    const to = { ArrowLeft: (at ?? points.length) - 1, ArrowRight: (at ?? -1) + 1, Home: 0, End: points.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); move(to); }
    if (e.key === "Escape") setAt(null);
  };
  const say = (p: Point): [string, number, string?][] => (split ? [["Visitors", p.visitors], ["New", p.visitors - p.returning, "bg-(--new)"], ["Returning", p.returning, "bg-(--back)"]] : [[SHOWN[shown], p[shown]]]);
  const x = at === null ? 0 : LEFT + band * (at + 0.5);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="What to show" className="flex rounded-lg border p-0.5">
          {(Object.keys(SHOWN) as Shown[]).map((s) => <button key={s} type="button" aria-pressed={s === shown} onClick={() => setShown(s)} className={cn("min-h-11 rounded-md px-3 text-sm font-semibold", s === shown ? "bg-ink text-page" : "hover:bg-wash")}>{SHOWN[s]}</button>)}
        </div>
        {split && <ul className="flex gap-4 text-sm text-soft"><li className="flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-[3px] bg-(--new)" />New</li><li className="flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-[3px] bg-(--back)" />Returning</li></ul>}
      </div>
      <div ref={box} className="relative mt-3" onPointerLeave={() => setAt(null)}>
        <svg
          width="100%" height={HIGH} viewBox={`0 0 ${wide} ${HIGH}`} tabIndex={0} role="img" aria-label={`${SHOWN[shown]} for each ${grain}. Use the arrow keys to read the columns, or open the table below.`} className="block touch-pan-y"
          onPointerMove={(e) => move(Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - LEFT) / band))} onKeyDown={keys} onBlur={() => setAt(null)}
        >
          {marks.map((m) => <g key={m}><line x1={LEFT} x2={wide} y1={y(m)} y2={y(m)} stroke="var(--rule)" /><text x={LEFT - 8} y={y(m) + 4} textAnchor="end" className="fill-soft text-xs tabular-nums">{short(m)}</text></g>)}
          {at !== null && <rect x={x - band / 2} y={TOP} width={band} height={HIGH - TOP - BOTTOM} fill="var(--wash)" />}
          {points.map((p, i) => {
            const left = LEFT + band * (i + 0.5) - thick / 2;
            const low = split ? p.visitors - p.returning : p[shown], high = split ? p.returning : 0;
            const gap = low && high ? 2 : 0;
            return (
              <g key={p.on}>
                {low > 0 && <path d={column(left, y(low), thick, y(0) - y(low), !high)} fill="var(--new)" />}
                {high > 0 && <path d={column(left, y(low + high), thick, Math.max(1, y(low) - y(low + high) - gap), true)} fill="var(--back)" />}
                {i % every === 0 && <text x={left + thick / 2} y={HIGH - 8} textAnchor={points.length === 1 ? "middle" : left + thick / 2 + 24 > wide ? "end" : i === 0 && band < 50 ? "start" : "middle"} className="fill-soft text-xs">{tick(p.on, grain)}</text>}
              </g>
            );
          })}
        </svg>
        <div aria-live="polite">
          {here && (
            <div className="pointer-events-none absolute top-2 z-10 w-max rounded-lg border bg-sheet px-3 py-2 text-sm shadow-md" style={x > wide / 2 ? { right: wide - x + band / 2 + 8 } : { left: x + band / 2 + 8 }}>
              <p className="text-soft">{period(here.on, grain)}</p>
              {say(here).map(([name, n, colour]) => <p key={name} className="flex items-center gap-2">{colour && <span aria-hidden className={cn("h-0.5 w-3", colour)} />}<strong className="tabular-nums">{num(n)}</strong><span className="text-soft">{name}</span></p>)}
            </div>
          )}
        </div>
      </div>
      <details className="mt-3 text-sm">
        <summary className="min-h-11 cursor-pointer py-3 font-semibold">Show as a table</summary>
        <div className="max-h-80 overflow-auto"><table className="w-full tabular-nums">
          <thead className="text-soft"><tr>{["Period", "Visitors", "New", "Returning", "Visits", "Page views"].map((h, i) => <th key={h} scope="col" className={cn("sticky top-0 bg-sheet px-2 py-2 font-normal", i ? "text-right" : "text-left")}>{h}</th>)}</tr></thead>
          <tbody>{points.toReversed().map((p) => <tr key={p.on} className="border-t"><th scope="row" className="px-2 py-2 text-left font-normal">{period(p.on, grain)}</th>{[p.visitors, p.visitors - p.returning, p.returning, p.visits, p.views].map((n, i) => <td key={i} className="px-2 py-2 text-right">{num(n)}</td>)}</tr>)}</tbody>
        </table></div>
      </details>
    </div>
  );
}
