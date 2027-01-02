"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, Flag, Minus, Plus, RotateCcw, Search } from "lucide-react";
import { basis, layout, reach } from "@/lib/graph";
import { branches, route, STATE, type State } from "@/lib/guide";
import { setActiveRoute, setGoal } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { ConnectionList, named, NextStep, StateIcon, useGuide } from "./guide";

const [W, H, GAP, TOP] = [204, 36, 62, 14];
const LOOK: Record<State, string> = { mastered: "fill-good stroke-good", learned: "fill-good/20 stroke-good", learning: "fill-brand/15 stroke-brand", ready: "fill-sheet stroke-ink", early: "fill-page stroke-soft/60" };
const ORDER: State[] = ["mastered", "learned", "learning", "ready", "early"];

const listen = (cb: () => void) => { window.addEventListener("hashchange", cb); return () => window.removeEventListener("hashchange", cb); };
/** The whole curriculum as one picture. Choose a goal, see the way, open any place. */
export function KnowledgeMap() {
  const g = useGuide();
  const [all, setAll] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const suggested = "slug" in g.next.advice && g.next.advice.slug ? g.next.advice.slug : g.goals.at(-1)!;
  // A lesson links to its own place here. Names need no decoding, and a broken link leads to the suggested place.
  const linked = useSyncExternalStore(listen, () => window.location.hash.slice(1), () => "");
  const at = picked ?? (g.places.some((p) => p.slug === linked) ? linked : suggested);
  const box = useRef<HTMLDivElement>(null);
  const nodes = useMemo(() => {
    const filtered = g.places.filter((p) => (!groupFilter || p.group === groupFilter) && (!statusFilter || g.st.get(p.slug)!.state === statusFilter));
    if (groupFilter || statusFilter) return filtered;
    if (all) return g.places;
    // The way to the goal, and whatever is being looked at.
    const on = new Set([...g.goals, at].flatMap((s) => [s, ...basis(g.places, s)]));
    return g.places.filter((p) => on.has(p.slug));
  }, [all, g.places, g.goals, at, groupFilter, statusFilter, g.st]);
  const spots = useMemo(() => new Map(layout(nodes).map((q) => [q.slug, { x: q.col * (W + GAP) + 4, y: q.row * (H + 14) + TOP }])), [nodes]);
  const [wide, high] = [Math.max(...[...spots.values()].map((s) => s.x)) + W + 8, Math.max(...[...spots.values()].map((s) => s.y)) + H + TOP];
  const [before, after] = useMemo(() => [new Set(basis(g.places, at)), new Set(reach(g.places, at))], [g.places, at]);
  const inWay = (s: string) => s === at || before.has(s);
  const me = g.at(at);
  const st = g.st.get(at)!;
  const way = route(g.places, g.st, [at]);
  const arms = branches(g.places, g.st, at);
  const near = Object.keys(me.near).filter((s) => spots.has(s));
  useEffect(() => {
    const b = box.current;
    const s = spots.get(at);
    if (b && s) b.scrollTo({ left: s.x - b.clientWidth / 2 + W / 2, top: s.y - b.clientHeight / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [at, spots]);
  const curve = (a: { x: number; y: number }, b: { x: number; y: number }) => { const [x1, y1, x2, y2] = [a.x + W, a.y + H / 2, b.x, b.y + H / 2]; const m = Math.max(24, Math.min(60, Math.abs(x2 - x1) / 2)); return `M${x1} ${y1}C${x1 + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}`; };
  const shared = [...new Set(nodes.filter((p) => p.home !== g.domain.id).map((p) => p.group.replace("Shared: ", "")))];
  const groups = [...new Set(g.places.map((p) => p.group))];
  const field = "min-h-11 w-full rounded-md border bg-sheet px-3 text-base";
  return (
    <div>
      <NextStep />
      <div className="mt-8 grid items-end gap-4 md:grid-cols-[1fr_1fr_auto]">
        <label className="block"><span className="mb-1.5 block text-sm text-soft">My goal</span>
          <select value={g.goalId} onChange={(e) => { setGoal(g.domain.id, e.target.value); setPicked(null); }} className={field}>
            <optgroup label="Paths">{g.paths.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</optgroup>
            {groups.map((l) => <optgroup key={l} label={l}>{g.places.filter((p) => p.group === l).map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}</optgroup>)}
          </select>
        </label>
        <label className="block"><span className="mb-1.5 block text-sm text-soft">Look at</span>
          <select value={at} onChange={(e) => setPicked(e.target.value)} className={field}>{groups.map((l) => <optgroup key={l} label={l}>{g.places.filter((p) => p.group === l).map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}</optgroup>)}</select>
        </label>
        <div role="group" aria-label="How much to show" className="flex rounded-md border p-1">{([[false, "My way"], [true, "Everything"]] as const).map(([v, name]) => <button key={name} type="button" aria-pressed={all === v} onClick={() => setAll(v)} className={cn("min-h-9 flex-1 rounded px-4 text-sm font-semibold whitespace-nowrap", all === v && "bg-ink text-page")}>{name}</button>)}</div>
      </div>
      <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">{ORDER.map((k) => <li key={k} className="flex items-center gap-2"><svg width="24" height="16" aria-hidden><rect x="1" y="1" width="22" height="14" rx="4" strokeWidth="2" strokeDasharray={k === "early" ? "3 3" : undefined} className={LOOK[k]} /></svg>{STATE[k]}</li>)}</ul>
      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto_auto] md:items-end">
        <label className="block"><span className="mb-1.5 flex items-center gap-1.5 text-sm text-soft"><Search className="size-4" /> Search concepts</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Gradient, cache, subnet…" className={field} />
        </label>
        <label className="block"><span className="mb-1.5 block text-sm text-soft">Group</span>
          <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} className={field}><option value="">All groups</option>{groups.map((l) => <option key={l} value={l}>{l}</option>)}</select>
        </label>
        <label className="block"><span className="mb-1.5 block text-sm text-soft">Status</span>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={field}><option value="">Any status</option>{ORDER.map((k) => <option key={k} value={k}>{STATE[k]}</option>)}</select>
        </label>
        <div role="group" aria-label="Map zoom" className="flex items-center gap-1 rounded-md border p-1">
          <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))} className="flex size-9 items-center justify-center rounded hover:bg-wash"><Minus className="size-4" /></button>
          <span className="min-w-12 text-center text-sm tabular-nums">{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2, +(z + 0.25).toFixed(2)))} className="flex size-9 items-center justify-center rounded hover:bg-wash"><Plus className="size-4" /></button>
          <button type="button" aria-label="Reset zoom" onClick={() => setZoom(1)} className="flex size-9 items-center justify-center rounded hover:bg-wash"><RotateCcw className="size-4" /></button>
        </div>
      </div>
      {query.trim() && (
        <ul aria-label="Matching concepts" className="mt-2 flex flex-wrap gap-2">
          {g.places.filter((p) => p.title.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8).map((p) => (
            <li key={p.slug}><button type="button" onClick={() => { setPicked(p.slug); setQuery(""); }} className="chip min-h-9 hover:border-primary">{p.title}</button></li>
          ))}
          {g.places.every((p) => !p.title.toLowerCase().includes(query.trim().toLowerCase())) && <li className="text-soft">No concept matches.</li>}
        </ul>
      )}
      <div ref={box} tabIndex={0} role="region" aria-label="Knowledge map. It scrolls in both directions. Drag to pan." className="mt-3 max-h-[68vh] cursor-grab overflow-auto rounded-xl border bg-page active:cursor-grabbing"
        onPointerDown={(e) => { const el = box.current; if (!el || e.pointerType !== "mouse") return; const [x, y, l, t] = [e.clientX, e.clientY, el.scrollLeft, el.scrollTop]; const move = (ev: PointerEvent) => { el.scrollLeft = l - (ev.clientX - x); el.scrollTop = t - (ev.clientY - y); }; const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); }; window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); }}>
        <svg width={wide * zoom} height={high * zoom} viewBox={`0 0 ${wide} ${high}`} className="block" aria-hidden="true">
          {[false, true].map((lit) => nodes.map((n) => n.needs.filter((q) => spots.has(q)).map((q) => {
            const on = inWay(n.slug) && inWay(q);
            const ahead = (q === at || after.has(q)) && after.has(n.slug);
            if ((on || ahead) !== lit) return null;
            return <path key={`${q}>${n.slug}`} d={curve(spots.get(q)!, spots.get(n.slug)!)} fill="none" className={on ? "stroke-brand" : ahead ? "stroke-soft" : "stroke-rule"} strokeWidth={on ? 2.5 : 1.25} strokeDasharray={ahead && !on ? "4 4" : undefined} opacity={lit ? 1 : 0.55} />;
          })))}
          {near.map((s) => <path key={s} d={curve(spots.get(at)!, spots.get(s)!)} fill="none" className="stroke-ink" strokeWidth={1.5} strokeDasharray="1.5 5" strokeLinecap="round" />)}
          {nodes.map((n) => {
            const s = spots.get(n.slug)!;
            const k = g.st.get(n.slug)!.state;
            const lit = inWay(n.slug) || after.has(n.slug) || near.includes(n.slug);
            return (
              <g key={n.slug} data-place={n.slug} data-state={k} transform={`translate(${s.x} ${s.y})`} onClick={() => setPicked(n.slug)} className="cursor-pointer">
                <rect width={W} height={H} rx={n.kind === "lesson" ? 7 : H / 2} strokeWidth={n.slug === at ? 3.5 : 1.5} strokeDasharray={k === "early" && n.slug !== at ? "4 4" : undefined} className={cn(LOOK[k], n.slug === at && "stroke-brand")} opacity={lit ? 1 : 0.45} />
                {n.home !== g.domain.id && <rect x={3} y={7} width={4} height={H - 14} rx={2} className="fill-ink" />}
                <text x={W / 2} y={H / 2 + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={600} className={k === "mastered" ? "fill-page" : "fill-ink"} textLength={n.title.length > 28 ? W - 14 : undefined} lengthAdjust="spacingAndGlyphs">{n.title}</text>
                {n.slug === suggested && <circle cx={W} cy={0} r={6} className="fill-brand stroke-page" strokeWidth={2} />}
              </g>
            );
          })}
        </svg>
      </div>
      <details className="mt-3">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold">All concepts as a list</summary>
        {groups.map((l) => (
          <div key={l} className="mt-3">
            <h3 className="text-sm font-semibold tracking-wide text-soft uppercase">{l}</h3>
            <ul className="mt-1 columns-1 gap-8 sm:columns-2 lg:columns-3">
              {g.places.filter((p) => p.group === l).map((p) => (
                <li key={p.slug}><button type="button" onClick={() => setPicked(p.slug)} aria-current={p.slug === at ? "true" : undefined} className="inline-flex min-h-11 items-center gap-2 text-left hover:text-brand"><StateIcon state={g.st.get(p.slug)!.state} />{p.title}<span className="text-sm text-soft">{STATE[g.st.get(p.slug)!.state]}</span></button></li>
              ))}
            </ul>
          </div>
        ))}
      </details>
      <p className="mt-2 text-sm text-soft">Lines: builds on · dashed: leads to · dotted: related · dot: next step · round: lab/skill.{shared.length > 0 && ` Bar: shared with ${named(shared)}.`}</p>

      <section aria-live="polite" className="mt-9">
        <h2 className="flex flex-wrap items-center gap-x-3 text-3xl font-bold tracking-tight">{me.title}<span className="inline-flex items-center gap-1.5 text-base font-semibold text-soft"><StateIcon state={st.state} />{STATE[st.state]}{me.shows.length > 0 && st.mastery > 0 && `, ${Math.round(st.mastery * 100)}% shown`}</span></h2>
        <p className="mt-2 max-w-3xl text-lg">{me.why}</p>
        {way.length > 1 && (
          <div className="mt-4 max-w-3xl">
            <p>{way.length - 1 === 1 ? "One concept comes first" : `${way.length - 1} concepts come first`}: {way.slice(0, -1).map((s, i) => <span key={s}>{i > 0 && ", "}<button type="button" onClick={() => setPicked(s)} className="underline underline-offset-4 hover:text-brand">{g.at(s).title}</button></span>)}.</p>
            {arms.length > 1 && <p className="mt-2 text-soft">{arms.length} ways lead here: {arms.map((a) => `${g.at(a.slug).title} (${a.steps.length} ${a.steps.length === 1 ? "step" : "steps"})`).join(", ")}.</p>}
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          {way.length > 1 && <Link href={g.at(way[0]).href} onClick={() => setActiveRoute(g.domain.id, `Route to ${me.title}`, [...way, at], "map")} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85">Begin with {g.at(way[0]).title} <ArrowRight className="size-4" /></Link>}
          <Link href={me.href} onClick={() => setActiveRoute(g.domain.id, `Route to ${me.title}`, [...way, at], "map")} className={cn("inline-flex min-h-11 items-center rounded-md px-5 font-semibold", way.length > 1 ? "border hover:bg-wash" : "bg-ink text-page hover:bg-ink/85")}>{st.state === "early" ? "Look ahead anyway" : me.kind === "lesson" ? "Open this lesson" : "Open"}</Link>
          {g.goalId !== at && <button type="button" onClick={() => setGoal(g.domain.id, at)} className="inline-flex min-h-11 items-center gap-2 rounded-md border px-5 font-semibold hover:bg-wash"><Flag className="size-4" /> Make this my goal</button>}
        </div>
        <div className="mt-9"><ConnectionList slug={at} /></div>
      </section>
    </div>
  );
}
