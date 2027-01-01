"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, Flag, Lightbulb } from "lucide-react";
import type { Challenge } from "@/domains/types";
import { useLab } from "@/labs/kit/params";
import { activeId, begin, lastReading, listen, useSolved } from "@/lib/challenge";
import { setSeen } from "@/lib/progress";
import { kept, met } from "@/lib/rules";
import { cn } from "@/lib/utils";

const toBench = () => { const b = document.getElementById("bench"); if (b && b.getBoundingClientRect().bottom < 200) b.scrollIntoView({ behavior: "smooth", block: "start" }); };

/** Goals without a recipe. The bench checks them by itself. */
export function Challenges({ items }: { items: Challenge[] }) {
  const { setUp, spot } = useLab();
  const now = useSyncExternalStore(listen, activeId, () => null);
  const reading = useSyncExternalStore(listen, lastReading, () => null);
  const solved = useSolved();
  const [open, setOpen] = useState<Record<string, "hint" | "answer">>({});
  useEffect(() => () => begin(null), []);
  return (
    <ul className="space-y-6">
      {items.map((c) => {
        const on = now === c.id;
        const done = !!solved[c.id];
        const here = on && reading?.slug === c.slug ? reading : null;
        const broken = here && (c.rules ?? []).some((q) => !kept(q, here));
        return (
          <li key={c.id} data-challenge={c.id} data-solved={done} className={cn("rounded-xl border p-5", on && "border-brand", done && "border-good")}>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="text-xl font-bold">{c.title}</span><span className={cn("text-sm font-semibold", c.kind === "break" ? "text-bad" : "text-brand")}>{c.kind === "break" ? "Break it" : "Reach it"}</span>{done && <span className="inline-flex items-center gap-1 text-sm font-semibold text-good"><Check className="size-4" /> Solved</span>}</p>
            <p className="mt-2 font-serif text-[1.125rem] leading-relaxed">{c.task}</p>
            {here && (
              <ul className="mt-3 space-y-1.5" aria-live="polite">
                {c.goals.map((g, i) => { const ok = met(g, here); return <li key={i} className={cn("flex items-baseline gap-2", ok ? "text-good" : "text-soft")}><span className="font-bold" aria-label={ok ? "met" : "not met"}>{ok ? "✓" : "○"}</span><span>{g.what}: {g.is} {g.value}. Now {here.results.find((r) => r[0] === g.what)?.[1] ?? "–"}</span></li>; })}
                {broken && <li className="text-bad">You changed something that the task keeps fixed.</li>}
              </ul>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => { setUp(c.start); begin(c, items.map((x) => x.id), false, !!open[c.id]); setSeen(spot.trail); toBench(); }} className="inline-flex min-h-10 items-center gap-2 rounded-md bg-ink px-3.5 text-sm font-semibold text-page hover:bg-ink/85"><Flag className="size-4" /> {on ? "Set up again" : "Take it on"}</button>
              {!open[c.id] && <button type="button" onClick={() => { setOpen({ ...open, [c.id]: "hint" }); if (on) begin(c, items.map((x) => x.id), false, true); }} className="inline-flex min-h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-semibold hover:bg-wash"><Lightbulb className="size-4" /> Hint</button>}
              {open[c.id] === "hint" && <button type="button" onClick={() => { begin(c, items.map((x) => x.id), true); setUp({ ...c.start, ...c.solution }); setOpen({ ...open, [c.id]: "answer" }); toBench(); }} className="min-h-10 rounded-md border px-3.5 text-sm font-semibold hover:bg-wash">Show one solution</button>}
            </div>
            {open[c.id] && <p className="mt-3 text-soft">{c.hint}</p>}
            {(open[c.id] === "answer" || done) && <p className="mt-2 font-serif text-[1.08rem] leading-relaxed">{c.because}</p>}
          </li>
        );
      })}
    </ul>
  );
}
