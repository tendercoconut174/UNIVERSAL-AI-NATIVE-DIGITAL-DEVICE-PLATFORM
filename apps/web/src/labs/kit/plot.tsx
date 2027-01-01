"use client";

import { createContext, useContext, useId, useMemo } from "react";
import { clamp, range, type Mat } from "@/lib/num";
import { cn, fmt } from "@/lib/utils";

/** Bench colours, for places that need a value and not a class. Orange is positive, blue is negative, everywhere. */
export const C = { pos: "#ff9a4d", neg: "#5bb8ff", goal: "#c4ee6a", ink: "#edf3f0", soft: "#9db3ad", line: "#2c4540", raise: "#1d3530", bench: "#10231f", deep: "#0a1815" };

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: number[], b: number[], t: number) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
const [POS, NEG, MID] = [rgb(C.pos), rgb(C.neg), rgb("#1a302c")];
const heat = (v: number) => mix(MID, v >= 0 ? POS : NEG, clamp(Math.abs(v), 0, 1));
/** -1 is full blue, 0 is the bench, +1 is full orange. */
export const diverge = (v: number): string => `rgb(${heat(v).join(",")})`;
export const classColor = (c: number): string => (c ? C.pos : C.neg);
/** For telling several things apart when they are neither positive nor negative. */
export const HUES = [C.pos, C.neg, C.goal, "#e79bff", "#ffd84d", "#7fe3c4"];

interface Frame {
  x: [number, number]; y: [number, number]; w: number; h: number;
  sx: (v: number) => number; sy: (v: number) => number;
  at: (e: React.MouseEvent) => { x: number; y: number };
}
const FrameCtx = createContext<Frame | null>(null);
export function useFrame(): Frame {
  const f = useContext(FrameCtx);
  if (!f) throw new Error("Use this inside <Plot>");
  return f;
}

const niceStep = (span: number, n: number) => {
  const raw = span / n;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? raw;
};
const ticks = ([lo, hi]: [number, number], n: number) => {
  const s = niceStep(hi - lo, n);
  return range(Math.floor(hi / s) - Math.ceil(lo / s) + 1).map((i) => (Math.ceil(lo / s) + i) * s);
};

/** A chart area with its own units. Children draw in those units through useFrame, or with the marks below. */
export function Plot({ x, y, w = 560, h = 350, label, xLabel, yLabel, axes = true, onPress, children, className }: {
  x: [number, number]; y: [number, number]; w?: number; h?: number; label: string; xLabel?: string; yLabel?: string; axes?: boolean;
  onPress?: (p: { x: number; y: number }) => void; children: React.ReactNode; className?: string;
}) {
  const clip = useId();
  const pad = axes ? { l: 40, r: 10, t: 10, b: xLabel ? 42 : 26 } : { l: 0, r: 0, t: 0, b: 0 };
  const [x0, x1] = x;
  const [y0, y1] = y;
  const { l, r, t, b } = pad;
  const frame = useMemo<Frame>(() => ({
    x: [x0, x1], y: [y0, y1], w, h,
    sx: (v) => l + ((v - x0) / (x1 - x0)) * (w - l - r),
    sy: (v) => h - b - ((v - y0) / (y1 - y0)) * (h - t - b),
    at: (e) => {
      const box = (e.target as Element).closest("svg")!.getBoundingClientRect();
      const px = ((e.clientX - box.left) / box.width) * w;
      const py = ((e.clientY - box.top) / box.height) * h;
      return {
        x: clamp(x0 + ((px - l) / (w - l - r)) * (x1 - x0), x0, x1),
        y: clamp(y0 + ((h - b - py) / (h - t - b)) * (y1 - y0), y0, y1),
      };
    },
  }), [x0, x1, y0, y1, w, h, l, r, t, b]);
  const { sx, sy } = frame;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`} role="group" aria-label={label} className={cn("block h-auto w-full rounded-lg bg-bench-deep select-none", onPress && "cursor-crosshair", className)}
      // A click, not a touch: scrolling past the chart must not count, and neither does letting go of a handle.
      onClick={onPress && ((e) => { if (!(e.target as Element).closest(".handle")) onPress(frame.at(e)); })}
    >
      <clipPath id={clip}><rect x={l} y={t} width={w - l - r} height={h - t - b} /></clipPath>
      {axes && (
        <g fontSize={14} fill={C.soft}>
          {ticks(x, 6).map((v) => (
            <g key={v}><line x1={sx(v)} x2={sx(v)} y1={t} y2={h - b} stroke={C.line} strokeWidth={Math.abs(v) < 1e-9 ? 1.5 : 0.5} /><text x={sx(v)} y={h - b + 16} textAnchor="middle">{tickText(v)}</text></g>
          ))}
          {ticks(y, 5).map((v) => (
            <g key={v}><line x1={l} x2={w - r} y1={sy(v)} y2={sy(v)} stroke={C.line} strokeWidth={Math.abs(v) < 1e-9 ? 1.5 : 0.5} /><text x={l - 6} y={sy(v) + 4} textAnchor="end">{tickText(v)}</text></g>
          ))}
          {xLabel && <text x={(l + w - r) / 2} y={h - 6} textAnchor="middle" fill={C.ink}>{xLabel}</text>}
          {yLabel && <text x={l + 8} y={t + 14} fill={C.ink}>{yLabel}</text>}
        </g>
      )}
      <FrameCtx.Provider value={frame}><g clipPath={`url(#${clip})`}>{children}</g></FrameCtx.Provider>
    </svg>
  );
}
const tickText = (v: number) => (Math.abs(v) >= 1000 ? `${+(v / 1000).toFixed(1)}k` : String(+v.toFixed(3)));

export function Curve({ f, pts, color = C.ink, width = 2.5, dash, n = 120, opacity }: {
  f?: (x: number) => number; pts?: [number, number][]; color?: string; width?: number; dash?: string; n?: number; opacity?: number;
}) {
  const { x, y, sx, sy } = useFrame();
  const span = y[1] - y[0];
  const data = pts ?? range(n + 1).map((i) => { const v = x[0] + ((x[1] - x[0]) * i) / n; return [v, f!(v)] as [number, number]; });
  const d = data
    .filter(([, b]) => Number.isFinite(b))
    .map(([a, b], i) => `${i ? "L" : "M"}${sx(a).toFixed(1)} ${sy(clamp(b, y[0] - 4 * span, y[1] + 4 * span)).toFixed(1)}`)
    .join("");
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} opacity={opacity} strokeLinejoin="round" strokeLinecap="round" />;
}

export function Seg({ a, b, color = C.soft, width = 1.5, dash, arrow, opacity }: { a: [number, number]; b: [number, number]; color?: string; width?: number; dash?: string; arrow?: boolean; opacity?: number }) {
  const { sx, sy } = useFrame();
  const [x1, y1, x2, y2] = [sx(a[0]), sy(a[1]), sx(b[0]), sy(b[1])];
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const s = Math.min(12, len / 2);
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={arrow ? x2 - s * 0.7 * Math.cos(ang) : x2} y2={arrow ? y2 - s * 0.7 * Math.sin(ang) : y2} stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" />
      {arrow && len > 2 && <path d={`M${x2} ${y2}L${x2 - s * Math.cos(ang - 0.42)} ${y2 - s * Math.sin(ang - 0.42)}L${x2 - s * Math.cos(ang + 0.42)} ${y2 - s * Math.sin(ang + 0.42)}Z`} fill={color} />}
    </g>
  );
}

export function Dot({ x, y, r = 5, color = C.ink, ring, opacity }: { x: number; y: number; r?: number; color?: string; ring?: string; opacity?: number }) {
  const { sx, sy } = useFrame();
  return <circle cx={sx(x)} cy={sy(y)} r={r} fill={color} stroke={ring ?? C.bench} strokeWidth={ring ? 2.5 : 1} opacity={opacity} />;
}

export function Note({ x, y, children, color = C.ink, dx = 0, dy = 0, anchor = "start", size = 13 }: { x: number; y: number; children: React.ReactNode; color?: string; dx?: number; dy?: number; anchor?: "start" | "middle" | "end"; size?: number }) {
  const { sx, sy } = useFrame();
  return <text x={sx(x) + dx} y={sy(y) + dy} fill={color} fontSize={size} fontWeight={600} textAnchor={anchor} stroke={C.bench} strokeWidth={3} paintOrder="stroke">{children}</text>;
}

export function Bar({ x, width, y, from = 0, color = C.ink, opacity }: { x: number; width: number; y: number; from?: number; color?: string; opacity?: number }) {
  const f = useFrame();
  const [a, b] = [f.sy(Math.max(y, from)), f.sy(Math.min(y, from))];
  return <rect x={f.sx(x - width / 2)} width={Math.max(0.5, f.sx(x + width / 2) - f.sx(x - width / 2) - 1)} y={a} height={Math.max(0, b - a)} fill={color} opacity={opacity} />;
}

/** A point you can drag, or focus and move with the arrow keys. */
export function Handle({ x, y, label, onMove, color = C.goal, r = 9 }: { x: number; y: number; label: string; onMove: (p: { x: number; y: number }) => void; color?: string; r?: number }) {
  const f = useFrame();
  const nudge = (dx: number, dy: number) => onMove({
    x: clamp(x + (dx * (f.x[1] - f.x[0])) / 40, ...f.x),
    y: clamp(y + (dy * (f.y[1] - f.y[0])) / 40, ...f.y),
  });
  return (
    <g
      role="slider" tabIndex={0} aria-label={`${label}. Drag, or use the arrow keys`} aria-valuemin={f.x[0]} aria-valuemax={f.x[1]} aria-valuenow={Math.round(x * 100) / 100} aria-valuetext={`${fmt(x)}, ${fmt(y)}`}
      className="handle cursor-grab touch-none active:cursor-grabbing"
      onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && onMove(f.at(e))}
      onKeyDown={(e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (d) { e.preventDefault(); nudge(d[0], d[1]); }
      }}
    >
      <circle cx={f.sx(x)} cy={f.sy(y)} r={22} fill="transparent" />
      <circle cx={f.sx(x)} cy={f.sy(y)} r={r + 5} fill={color} opacity={0.22} className="halo" />
      <circle cx={f.sx(x)} cy={f.sy(y)} r={r} fill={color} stroke={C.bench} strokeWidth={2} />
    </g>
  );
}

/** Colours the whole chart by a function of position. f returns -1 (blue) to 1 (orange). */
export function Field({ f, n = 44, opacity = 0.55, bands }: { f: (x: number, y: number) => number; n?: number; opacity?: number; bands?: number }) {
  const { x, y, sx, sy } = useFrame();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const g = canvas.getContext("2d")!;
  const img = g.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let v = clamp(f(x[0] + ((i + 0.5) / n) * (x[1] - x[0]), y[1] - ((j + 0.5) / n) * (y[1] - y[0])), -1, 1);
    if (bands) v = Math.round(v * bands) / bands;
    img.data.set([...heat(v), 255], (j * n + i) * 4);
  }
  g.putImageData(img, 0, 0);
  return <image href={canvas.toDataURL()} x={sx(x[0])} y={sy(y[1])} width={sx(x[1]) - sx(x[0])} height={sy(y[0]) - sy(y[1])} preserveAspectRatio="none" opacity={opacity} />;
}

/** A matrix as coloured cells. */
export function Cells({ m, max, rows, cols, digits = 1, size = 40, show = true, onCell, mark, label, color }: {
  m: Mat; max?: number; rows?: string[]; cols?: string[]; digits?: number; size?: number; show?: boolean; onCell?: (i: number, j: number) => void;
  mark?: (i: number, j: number) => boolean; label: string; color?: (v: number) => string;
}) {
  const top = max ?? (Math.max(...m.flat().map(Math.abs)) || 1);
  const left = rows ? Math.max(...rows.map((r) => r.length)) * 7.4 + 10 : 0;
  const head = cols ? (cols.some((c) => c.length * 7.4 > size) ? Math.max(...cols.map((c) => c.length)) * 5.4 + 14 : 20) : 0;
  const slant = head > 20;
  const w = left + m[0].length * size + (slant ? head * 0.75 : 0);
  const h = head + m.length * size;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="group" aria-label={label} style={{ maxWidth: w * 1.35 }} className="block h-auto w-full select-none">
      {cols?.map((c, j) => {
        const cx = left + (j + 0.5) * size;
        return <text key={j} x={cx} y={head - 6} fontSize={14} fill={C.soft} textAnchor={slant ? "start" : "middle"} transform={slant ? `rotate(-45 ${cx} ${head - 6})` : undefined}>{c}</text>;
      })}
      {m.map((row, i) => (
        <g key={i}>
          {rows && <text x={left - 7} y={head + (i + 0.5) * size + 4} fontSize={14} fill={C.soft} textAnchor="end">{rows[i]}</text>}
          {row.map((v, j) => (
            <g
              key={j} onPointerDown={onCell && (() => onCell(i, j))} className={onCell && "cursor-pointer"}
              {...(onCell ? {
                tabIndex: 0, role: "button" as const,
                "aria-label": `${rows?.[i] ?? `Row ${i + 1}`}, ${cols?.[j] ?? `column ${j + 1}`}: ${fmt(v, digits)}. Press Enter to change`,
                onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onCell(i, j); } },
              } : {})}
            >
              <rect x={left + j * size + 1} y={head + i * size + 1} width={size - 2} height={size - 2} rx={3} fill={color ? color(v) : diverge(v / top)} stroke={mark?.(i, j) ? C.goal : "none"} strokeWidth={2.5} />
              {show && <text x={left + (j + 0.5) * size} y={head + (i + 0.5) * size + 4} fontSize={Math.min(13, size / 2.8)} textAnchor="middle" fill={Math.abs(v / top) > 0.62 ? C.bench : C.ink} fontWeight={600}>{fmt(v, digits)}</text>}
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Named horizontal bars from 0 to 1, for probabilities. */
export function Odds({ items, max = 1, digits = 0 }: { items: { name: string; p: number; color?: string; note?: string }[]; max?: number; digits?: number }) {
  return (
    <ul className="grid grid-cols-[fit-content(45%)_1fr_auto] items-center gap-x-3 gap-y-1.5 text-sm">
      {items.map((o, i) => (
        <li key={o.name + i} className="contents">
          <span className="min-w-18 truncate font-semibold">{o.name}</span>
          <span className="h-4 rounded-sm bg-bench-deep"><span className="block h-full rounded-sm transition-[width] duration-200" style={{ width: `${clamp(o.p / max, 0, 1) * 100}%`, background: o.color ?? C.pos }} /></span>
          <span className="min-w-14 text-right whitespace-nowrap tabular-nums">{o.note ?? `${(o.p * 100).toFixed(digits)}%`}</span>
        </li>
      ))}
    </ul>
  );
}

/** A small picture made of numbers. Greys for brightness, or orange and blue when values have a sign. */
export function Pixels({ m, top = 1, signed, label, className }: { m: Mat; top?: number; signed?: boolean; label: string; className?: string }) {
  const canvas = document.createElement("canvas");
  canvas.width = m[0].length;
  canvas.height = m.length;
  const g = canvas.getContext("2d")!;
  const img = g.createImageData(canvas.width, canvas.height);
  m.forEach((row, i) => row.forEach((v, j) => {
    const grey = 12 + clamp(v / top, 0, 1) * 235;
    img.data.set([...(signed ? heat(v / top) : [grey, grey, grey]), Number.isNaN(v) ? 0 : 255], (i * canvas.width + j) * 4);
  }));
  g.putImageData(img, 0, 0);
  // eslint-disable-next-line @next/next/no-img-element -- generated here, nothing to optimise
  return <img src={canvas.toDataURL()} alt={label} draggable={false} className={cn("block h-auto w-full rounded-md bg-bench-deep select-none [image-rendering:pixelated]", className)} />;
}
