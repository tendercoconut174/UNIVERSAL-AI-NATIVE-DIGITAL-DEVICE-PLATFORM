"use client";

import { ACT, clamp, sigmoid, type Net, type Trace, type Vec } from "@/domains/ai/lib/ml";
import { cn, fmt } from "@/lib/utils";
import { C, diverge } from "@/labs/kit/plot";

export interface Picked { l: number; j: number; i: number } // i = -1 means the bias of unit j
/** A network drawn as units and weighted lines. Orange is positive, blue is negative, thickness is size. */
export function NetGraph({ net, trace, delta, reveal = 99, picked, onPick, off, inputs = ["x₁", "x₂"], output = "p", h = 260, w = 560 }: {
  net: Net; trace?: Trace; delta?: Vec[]; reveal?: number; picked?: Picked; onPick?: (p: Picked) => void; off?: (l: number, j: number) => boolean; inputs?: string[]; output?: string; h?: number; w?: number;
}) {
  const L = net.sizes.length;
  const tall = Math.max(...net.sizes);
  const r = clamp((h - 20) / tall / 2 - 3, 5, 23);
  const px = (l: number) => 34 + (l * (w - 78)) / (L - 1);
  const py = (l: number, j: number) => h / 2 + (j - (net.sizes[l] - 1) / 2) * Math.min((h - 14) / net.sizes[l], 82);
  const text = r > 15;
  const back = !!delta;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="group" aria-label="The network" className="block h-auto w-full rounded-lg bg-bench-deep select-none">
      {net.W.map((W, l) => W.map((row, j) => row.map((v, i) => {
        const on = picked?.l === l && picked.j === j && picked.i === i;
        const live = back ? L - 2 - l < reveal : l < reveal;
        const g = back && trace ? delta[l][j] * trace.a[l][i] : v;
        const d = `M${px(l)} ${py(l, i)}L${px(l + 1)} ${py(l + 1, j)}`;
        const hide = off && ((l > 0 && off(l - 1, i)) || (l < L - 2 && off(l, j)));
        return (
          <g key={`${l}.${j}.${i}`} opacity={hide ? 0.08 : live ? 1 : 0.25}>
            <path d={d} stroke={on ? C.goal : g >= 0 ? C.pos : C.neg} strokeWidth={clamp(Math.abs(g) * (text ? 2.2 : 1.3), 0.4, text ? 8 : 4)} fill="none" className={cn(text && live && reveal < 99 && (back ? "flow-back" : "flow"))} />
            {onPick && <path d={d} stroke="transparent" strokeWidth={16} className="cursor-pointer" onPointerDown={() => onPick({ l, j, i })} />}
          </g>
        );
      })))}
      {net.sizes.map((n, l) => Array.from({ length: n }, (_, j) => {
        const last = l === L - 1;
        const seen = back ? L - 1 - l < reveal : l <= reveal;
        const value = back ? (l ? delta[l - 1][j] : 0) : trace ? (last ? sigmoid(trace.a[l][j]) : trace.a[l][j]) : 0;
        const on = l > 0 && picked?.l === l - 1 && picked.j === j && picked.i === -1;
        return (
          <g key={`${l}.${j}`} opacity={l > 0 && !last && off?.(l - 1, j) ? 0.2 : 1} className={cn(onPick && l > 0 && "cursor-pointer")} onPointerDown={onPick && l > 0 ? () => onPick({ l: l - 1, j, i: -1 }) : undefined}>
            <circle cx={px(l)} cy={py(l, j)} r={r} fill={seen && trace ? diverge(value) : C.raise} stroke={on ? C.goal : C.soft} strokeWidth={on ? 3.5 : 1.2} />
            {text && trace && <text x={px(l)} y={py(l, j) + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={seen && Math.abs(value) > 0.62 ? C.bench : C.ink}>{!seen ? "?" : back && !l ? "" : fmt(value)}</text>}
            {text && l === 0 && <text x={px(l)} y={py(l, j) + r + 15} textAnchor="middle" fontSize={12} fill={C.soft}>{inputs[j]}</text>}
            {text && last && <text x={px(l)} y={py(l, j) + r + 15} textAnchor="middle" fontSize={12} fill={C.soft}>{output}</text>}
          </g>
        );
      }))}
    </svg>
  );
}

/** Copy of a network with new weights, so React sees a change. */
export const copyNet = (n: Net): Net => ({ ...n, W: n.W.map((m) => m.map((r) => [...r])), B: n.B.map((b) => [...b]) });
export const actName = { relu: "ReLU", tanh: "tanh", sigmoid: "Sigmoid", gelu: "GELU", linear: "None" } as const satisfies Record<keyof typeof ACT, string>;
