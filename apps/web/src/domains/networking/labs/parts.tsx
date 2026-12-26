"use client";

import { useId, useState } from "react";
import { C } from "@/labs/kit";
import { cn } from "@/lib/utils";
import type { Packet } from "../lib/packet";

export const LAYERS = [C.neg, C.pos, C.goal, C.ink] as const;
const ink = ["bg-neg text-bench", "bg-pos text-bench", "bg-goal text-bench", "bg-bench-ink text-bench"];

/** A packet as bytes. Tap one to learn what it means. `hurt` marks a byte that was changed on the way. */
export function Bytes({ p, names, hurt }: { p: Packet; names: string[]; hurt?: number }) {
  const [at, setAt] = useState(0);
  const f = p.fields[Math.min(at, p.fields.length - 1)];
  return (
    <div className="space-y-3">
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">{names.map((n, i) => p.fields.some((x) => x.layer === i) && <li key={n} className="flex items-center gap-2"><span className={cn("size-3 rounded-sm", ink[i])} />{n}</li>)}</ul>
      <div role="group" aria-label="The bytes, in order" className="flex flex-wrap gap-y-1.5 rounded-lg bg-bench-deep p-3 font-mono text-[0.8rem]">
        {p.fields.map((x, i) => (
          <button key={x.at} type="button" aria-pressed={x === f} aria-label={x.name} onClick={() => setAt(i)} className="group mr-1 flex min-h-8 flex-wrap items-center gap-px">
            {p.bytes.slice(x.at, x.at + x.size).map((b, j) => <span key={j} className={cn("px-1 py-1 opacity-60 group-hover:opacity-100", ink[x.layer], x === f && "opacity-100 outline-2 outline-bench-ink", x.at + j === hurt && "bg-[#ff6b6b] opacity-100")}>{b.toString(16).padStart(2, "0")}</span>)}
          </button>
        ))}
      </div>
      <p className="min-h-12 text-sm" aria-live="polite"><b>{f.name}</b>, {f.size} {f.size === 1 ? "byte" : "bytes"} from position {f.at}. <span className="text-bench-soft">{f.says}.</span></p>
    </div>
  );
}

/** What a terminal shows. */
export function Terminal({ children, label, tall }: { children: string; label: string; tall?: boolean }) {
  return <pre tabIndex={0} aria-label={label} className={cn("overflow-auto rounded-lg bg-bench-deep p-3 font-mono text-[0.78rem] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]", tall ? "h-80" : "min-h-24")}>{children}</pre>;
}

export interface Message { from: number; to: number; text: string; note?: string; tone?: string; lost?: boolean }
/** Messages between two or more parties, time running down. */
export function Ladder({ who, items, label }: { who: string[]; items: Message[]; label: string }) {
  const [w, gap] = [560, 46];
  const h = 44 + Math.max(1, items.length) * gap;
  const x = (i: number) => 64 + (i * (w - 128)) / (who.length - 1);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${label}. ${items.map((m) => `${who[m.from]} to ${who[m.to]}: ${m.text}${m.lost ? ", lost" : ""}`).join(". ")}`} className="block h-auto w-full rounded-lg bg-bench-deep">
      {who.map((n, i) => <g key={n}><line x1={x(i)} x2={x(i)} y1={32} y2={h - 8} stroke={C.line} strokeWidth={2} /><text x={x(i)} y={20} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{n}</text></g>)}
      {items.map((m, i) => {
        const y = 56 + i * gap;
        const [a, b] = [x(m.from), x(m.to)];
        const s = Math.sign(b - a);
        const end = m.lost ? a + (b - a) * 0.55 : b - 3 * s;
        const color = m.lost ? "#ff6b6b" : (m.tone ?? C.goal);
        return (
          <g key={i}>
            <line x1={a} y1={y} x2={end - 6 * s} y2={y} stroke={color} strokeWidth={2.5} />
            {m.lost ? <path d={`M${end - 6} ${y - 6}l12 12m0-12l-12 12`} stroke={color} strokeWidth={2.5} /> : <path d={`M${end} ${y}l${-11 * s} -6v12z`} fill={color} />}
            <text x={(a + b) / 2} y={y - 7} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={C.ink}>{m.text}</text>
            {m.note && <text x={(a + b) / 2} y={y + 15} textAnchor="middle" fontSize={11} fill={C.soft}>{m.note}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export function TextBox({ label, value, onChange, max = 40, wide }: { label: string; value: string; onChange: (v: string) => void; max?: number; wide?: boolean }) {
  const id = useId();
  return (
    <div data-setting={label} data-value={value} className={cn("min-w-0", wide && "sm:col-span-2")}>
      <label htmlFor={id} className="mb-1.5 block text-sm text-bench-soft">{label}</label>
      <input id={id} type="text" value={value} maxLength={max} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" onChange={(e) => onChange(e.target.value)} className="min-h-10 w-full rounded-md border border-bench-line bg-bench-deep px-3 font-mono text-base" />
    </div>
  );
}
