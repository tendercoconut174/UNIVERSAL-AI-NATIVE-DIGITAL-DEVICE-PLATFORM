"use client";

import { range, type Point } from "@/lib/num";
import { cn } from "@/lib/utils";
import { C, classColor, useFrame } from "./plot";

/** Two-class points. Class 1 is an orange circle and class 0 a blue square, so colour is never the only difference. */
export function Points({ pts, r = 4.5, ring, faint }: { pts: Point[]; r?: number; ring?: (p: Point, i: number) => boolean; faint?: boolean }) {
  const { sx, sy } = useFrame();
  return (
    <g opacity={faint ? 0.35 : 1}>
      {pts.map((p, i) => {
        const mark = { fill: classColor(p.c), stroke: ring?.(p, i) ? C.goal : C.bench, strokeWidth: ring?.(p, i) ? 2.5 : 1 };
        return p.c ? <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={r} {...mark} /> : <rect key={i} x={sx(p.x) - r * 0.88} y={sy(p.y) - r * 0.88} width={r * 1.76} height={r * 1.76} rx={1} {...mark} />;
      })}
    </g>
  );
}

/** A wireframe landscape seen at an angle, with paths walked over it. f should stay roughly within 0 to top. */
export function Surface({ f, lim, top, turn = 35, paths, label, w = 420, h = 300 }: {
  f: (x: number, y: number) => number; lim: number; top: number; turn?: number; paths: { pts: [number, number][]; color: string }[]; label: string; w?: number; h?: number;
}) {
  const a = (turn * Math.PI) / 180;
  const scale = w / (lim * 3.1);
  const at = (x: number, y: number) => {
    const u = x * Math.cos(a) - y * Math.sin(a);
    const v = x * Math.sin(a) + y * Math.cos(a);
    return `${(w / 2 + u * scale).toFixed(1)} ${(h * 0.68 - v * scale * 0.42 - (Math.min(f(x, y), top) / top) * h * 0.42).toFixed(1)}`;
  };
  const grid = range(17).map((i) => -lim + (i * 2 * lim) / 16);
  const line = (p: [number, number][]) => "M" + p.map(([x, y]) => at(x, y)).join("L");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="block h-auto w-full rounded-lg bg-bench-deep">
      {grid.map((g) => (
        <g key={g} fill="none" stroke={C.soft} strokeWidth={0.8} opacity={0.5}>
          <path d={line(grid.map((t) => [g, t]))} /><path d={line(grid.map((t) => [t, g]))} />
        </g>
      ))}
      {paths.map((p, i) => {
        const shown = p.pts.filter(([x, y]) => Math.abs(x) <= lim && Math.abs(y) <= lim);
        const end = shown[shown.length - 1];
        return end && <g key={i}><path d={line(shown)} fill="none" stroke={p.color} strokeWidth={2.5} strokeLinejoin="round" /><circle r={6} fill={p.color} stroke={C.bench} strokeWidth={1.5} transform={`translate(${at(...end)})`} /></g>;
      })}
    </svg>
  );
}

/** A small line chart of something that changes over time. */
export function Trend({ series, label, max, min = 0, w = 560, h = 120, xName }: { series: { v: number[]; color: string; name?: string }[]; label: string; max?: number; min?: number; w?: number; h?: number; xName?: string }) {
  const top = max ?? ((Math.max(0, ...series.flatMap((s) => s.v)) || 1) * 1.1);
  const n = Math.max(2, ...series.map((s) => s.v.length));
  const x = (i: number) => 38 + (i / (n - 1)) * (w - 48);
  const y = (v: number) => h - 20 - ((Math.min(Math.max(v, min), top) - min) / (top - min)) * (h - 32);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="block h-auto w-full rounded-lg bg-bench-deep">
      {[min, (min + top) / 2, top].map((v) => <g key={v}><line x1={38} x2={w - 10} y1={y(v)} y2={y(v)} stroke={C.line} /><text x={33} y={y(v) + 4} textAnchor="end" fontSize={11} fill={C.soft}>{+v.toPrecision(2)}</text></g>)}
      {series.map((s, i) => <path key={i} d={s.v.map((v, j) => `${j ? "L" : "M"}${x(j).toFixed(1)} ${y(v).toFixed(1)}`).join("")} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" />)}
      {series.map((s, i) => s.name && <text key={i} x={w - 14} y={18 + i * 15} textAnchor="end" fontSize={12} fontWeight={600} fill={s.color} stroke={C.deep} strokeWidth={4} paintOrder="stroke">{s.name}</text>)}
      {xName && <text x={w - 14} y={h - 5} textAnchor="end" fontSize={11} fill={C.soft}>{xName}</text>}
    </svg>
  );
}

/** What a terminal shows. */
export function Terminal({ children, label, tall }: { children: string; label: string; tall?: boolean }) {
  return <pre tabIndex={0} aria-label={label} className={cn("overflow-auto rounded-lg bg-bench-deep p-3 font-mono text-[0.78rem] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]", tall ? "h-80" : "min-h-24")}>{children}</pre>;
}
