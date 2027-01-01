"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Play } from "lucide-react";
import { setSeen, setTried } from "@/lib/progress";
import { useLab, type Params } from "@/labs/kit/params";
import { cn } from "@/lib/utils";

const button = "inline-flex min-h-11 items-center gap-2 rounded-md px-4 font-semibold disabled:opacity-35";

/** Guided things to try, one at a time. The button changes the real lab, then says what to look for. */
export function Experiments({ items }: { items: { try: React.ReactNode; see: React.ReactNode; set?: Params }[] }) {
  const { setUp, spot } = useLab();
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState<number[]>([]);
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
      <div aria-live="polite">{open && <p className="mt-3 border-l-2 border-brand pl-4 font-serif text-[1.08rem] leading-relaxed text-soft">{x.see}</p>}</div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" data-show onClick={show} className={cn(button, open ? "border hover:bg-wash" : "bg-ink text-page hover:bg-ink/85")}><Play className="size-4" /> {open ? "Show again" : "Show me"}</button>
        {at > 0 && <button type="button" onClick={() => setAt(at - 1)} aria-label="Previous experiment" className={cn(button, "border hover:bg-wash")}><ArrowLeft className="size-4" /></button>}
        {at < items.length - 1 && <button type="button" onClick={() => setAt(at + 1)} className={cn(button, open ? "bg-ink text-page hover:bg-ink/85" : "border hover:bg-wash")}>Next one <ArrowRight className="size-4" /></button>}
      </div>
    </div>
  );
}
