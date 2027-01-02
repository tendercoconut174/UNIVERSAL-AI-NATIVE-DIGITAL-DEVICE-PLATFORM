"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Play } from "lucide-react";
import { setSeen, setTried } from "@/lib/progress";
import { recordAttempt } from "@/lib/marks";
import { useLab, type Params } from "@/labs/kit/params";
import { cn } from "@/lib/utils";

const button = "inline-flex min-h-11 items-center gap-2 rounded-md px-4 font-semibold disabled:opacity-35";

/** Guided things to try, one at a time. The button changes the real lab, then says what to look for. */
export function Experiments({ items }: { items: { try: React.ReactNode; see: React.ReactNode; set?: Params }[] }) {
  const { setUp, spot } = useLab();
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState<number[]>([]);
  /** Prediction before reveal: a pick is asked first, then compared. */
  const [picked, setPicked] = useState<Record<number, string>>({});
  const [matched, setMatched] = useState<Record<number, boolean>>({});
  const x = items[at];
  if (!x) return null;
  const open = shown.includes(at);
  const show = () => {
    if (x.set) setUp(x.set);
    setSeen(spot.trail);
    setTried(spot.slug, at);
    if (!open) setShown([...shown, at]);
    // What moves should be on the screen, together with what to look for. The text has to be there first.
    setTimeout(() => {
      const box = document.getElementById("bench")?.getBoundingClientRect();
      if (box && (box.bottom < 200 || box.top > window.innerHeight * 0.4)) window.scrollBy({ top: box.top - window.innerHeight * 0.36, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }, 60);
  };
  return (
    <div data-experiments={items.length} data-at={at} className="rounded-2xl border bg-sheet p-4 sm:p-5">
      <p className="text-sm font-semibold text-brand">Experiment {at + 1} of {items.length}</p>
      <p className="mt-1.5 font-serif text-[1.15rem] leading-relaxed">{x.try}</p>
      {!open && !picked[at] && (
        <div className="mt-3">
          <p className="text-sm font-semibold">What do you expect?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {["A big change", "A small change", "Barely anything"].map((label) => (
              <button key={label} type="button" onClick={() => setPicked({ ...picked, [at]: label })} className="inline-flex min-h-11 items-center rounded-md border px-4 font-semibold hover:bg-wash">{label}</button>
            ))}
            <button type="button" onClick={() => setPicked({ ...picked, [at]: "skipped" })} className="inline-flex min-h-11 items-center px-2 text-sm text-soft underline underline-offset-4">Skip</button>
          </div>
        </div>
      )}
      <div aria-live="polite">{open && <p className="mt-3 border-l-2 border-brand pl-4 font-serif text-[1.08rem] leading-relaxed text-soft">{x.see}</p>}</div>
      {open && picked[at] && picked[at] !== "skipped" && matched[at] === undefined && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">You expected: {picked[at].toLowerCase()}.</span>
          {[["Matched", true], ["Surprised me", false]].map(([label, yes]) => (
            <button key={label as string} type="button" onClick={() => {
              setMatched({ ...matched, [at]: yes as boolean });
              recordAttempt(spot.slug, "prediction", { outcome: yes ? 1 : 0.4, misses: yes ? 0 : 1, firstTry: Boolean(yes), item: at, genItem: `exp:${at}`, bench: { pick: picked[at] } });
            }} className="inline-flex min-h-11 items-center rounded-md border px-4 font-semibold hover:bg-wash">{label}</button>
          ))}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {picked[at] && <button type="button" data-show onClick={show} className={cn(button, open ? "border hover:bg-wash" : "bg-ink text-page hover:bg-ink/85")}><Play className="size-4" /> {open ? "Show again" : "Show me"}</button>}
        {at > 0 && <button type="button" onClick={() => setAt(at - 1)} aria-label="Previous experiment" className={cn(button, "border hover:bg-wash")}><ArrowLeft className="size-4" /></button>}
        {at < items.length - 1 && <button type="button" onClick={() => setAt(at + 1)} className={cn(button, open ? "bg-ink text-page hover:bg-ink/85" : "border hover:bg-wash")}>Next one <ArrowRight className="size-4" /></button>}
      </div>
    </div>
  );
}
