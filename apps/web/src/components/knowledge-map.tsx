"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { basis, layout, leadsTo, reach } from "@/lib/graph";
import { STAGES, useDone, useStages, type Stage } from "@/lib/progress";
import { cn } from "@/lib/utils";

export interface Node { slug: string; title: string; needs: string[]; level: string }
const [W, H, GAP, TOP] = [204, 34, 62, 14];
const LOOK: Record<Stage, string> = { new: "fill-sheet stroke-rule", begun: "fill-sheet stroke-brand", done: "fill-good/20 stroke-good", mastered: "fill-good stroke-good" };

/** Every lesson, with lines from what it builds on. Choose one to see its way there and where it leads. */
export function KnowledgeMap({ nodes }: { nodes: Node[] }) {
  const [at, setAt] = useState(nodes.find((n) => n.slug === "transformers")!.slug);
  const stage = useStages();
  const done = useDone();
  const box = useRef<HTMLDivElement>(null);
  const spots = useMemo(() => { const l = layout(nodes); return new Map(l.map((q) => [q.slug, { x: q.col * (W + GAP) + 4, y: q.row * (H + 14) + TOP }])); }, [nodes]);
  const [wide, high] = [Math.max(...[...spots.values()].map((s) => s.x)) + W + 8, Math.max(...[...spots.values()].map((s) => s.y)) + H + TOP];
  const [before, after] = useMemo(() => [new Set(basis(nodes, at)), new Set(reach(nodes, at))], [nodes, at]);
  const inWay = (s: string) => s === at || before.has(s);
  const by = new Map(nodes.map((n) => [n.slug, n]));
  const me = by.get(at)!;
  const todo = [...before].filter((s) => !done.has(s));
  const next = leadsTo(nodes, at);
  useEffect(() => {
    const b = box.current;
    const s = spots.get(at)!;
    b?.scrollTo({ left: s.x - b.clientWidth / 2 + W / 2, top: s.y - b.clientHeight / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [at, spots]);
  const list = (slugs: string[]) => slugs.map((s, i) => <span key={s}>{i > 0 && ", "}<button type="button" onClick={() => setAt(s)} className="underline underline-offset-4 hover:text-brand">{by.get(s)!.title}</button></span>);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <label className="block w-full max-w-sm"><span className="mb-1.5 block text-sm text-soft">Lesson</span>
          <select value={at} onChange={(e) => setAt(e.target.value)} className="min-h-11 w-full rounded-md border bg-sheet px-3 text-base">
            {[...new Set(nodes.map((n) => n.level))].map((l) => <optgroup key={l} label={l}>{nodes.filter((n) => n.level === l).map((n) => <option key={n.slug} value={n.slug}>{n.title}</option>)}</optgroup>)}
          </select>
        </label>
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">{(Object.keys(STAGES) as Stage[]).map((k) => <li key={k} className="flex items-center gap-2"><svg width="22" height="14" aria-hidden><rect x="1" y="1" width="20" height="12" rx="3" strokeWidth="2" className={LOOK[k]} /></svg>{STAGES[k]}</li>)}</ul>
      </div>
      <div ref={box} tabIndex={0} role="region" aria-label="Map of all lessons. It scrolls in both directions." className="mt-5 max-h-[68vh] overflow-auto rounded-xl border bg-page">
        <svg width={wide} height={high} viewBox={`0 0 ${wide} ${high}`} className="block" role="group" aria-label="Lessons and what they build on">
          {[false, true].map((lit) => nodes.map((n) => n.needs.map((q) => {
            const on = inWay(n.slug) && inWay(q);
            const ahead = (q === at || after.has(q)) && after.has(n.slug);
            if ((on || ahead) !== lit) return null;
            const [a, b] = [spots.get(q)!, spots.get(n.slug)!];
            const [x1, y1, x2, y2] = [a.x + W, a.y + H / 2, b.x, b.y + H / 2];
            const mid = Math.min(60, (x2 - x1) / 2);
            return <path key={`${q}>${n.slug}`} d={`M${x1} ${y1}C${x1 + mid} ${y1} ${x2 - mid} ${y2} ${x2} ${y2}`} fill="none" className={on ? "stroke-brand" : ahead ? "stroke-soft" : "stroke-rule"} strokeWidth={on ? 2.5 : 1.25} strokeDasharray={ahead && !on ? "4 4" : undefined} opacity={lit ? 1 : 0.55} />;
          })))}
          {nodes.map((n) => {
            const s = spots.get(n.slug)!;
            const k = stage(n.slug);
            const near = inWay(n.slug) || after.has(n.slug);
            return (
              <g key={n.slug} transform={`translate(${s.x} ${s.y})`} role="button" tabIndex={-1} aria-label={`${n.title}, ${STAGES[k].toLowerCase()}`} onClick={() => setAt(n.slug)} className={cn("cursor-pointer transition-opacity", !near && "opacity-40 hover:opacity-100")}>
                <rect width={W} height={H} rx={7} strokeWidth={n.slug === at ? 3.5 : 1.5} className={cn(LOOK[k], n.slug === at && "stroke-brand")} />
                <text x={W / 2} y={H / 2 + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={600} className={k === "mastered" ? "fill-page" : "fill-ink"} textLength={n.title.length > 29 ? W - 14 : undefined} lengthAdjust="spacingAndGlyphs">{n.title}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <section aria-live="polite" className="mt-7 max-w-3xl">
        <h2 className="text-2xl font-bold tracking-tight">{me.title} <span className="ml-1 text-base font-semibold text-soft">{STAGES[stage(at)]}</span></h2>
        <p className="mt-2">{before.size === 0 ? "You can begin here. It builds on nothing else." : todo.length === 0 ? "You have done everything it builds on." : <>On the way there, {todo.length === 1 ? "one lesson is" : `${todo.length} lessons are`} still open: {list(todo)}.</>}</p>
        {next.length > 0 && <p className="mt-2 text-soft">It leads on to {list(next)}.</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          {todo.length > 0 && <Link href={`/learn/${todo[0]}`} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85">Begin with {by.get(todo[0])!.title} <ArrowRight className="size-4" /></Link>}
          <Link href={`/learn/${at}`} className={cn("inline-flex min-h-11 items-center rounded-md px-5 font-semibold", todo.length ? "border hover:bg-wash" : "bg-ink text-page hover:bg-ink/85")}>Open this lesson</Link>
        </div>
      </section>
    </div>
  );
}
