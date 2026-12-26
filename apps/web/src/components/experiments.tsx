"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { setSeen, setTried } from "@/lib/progress";
import { useLab, type Params } from "@/labs/kit/params";

/** Guided things to try. The button changes the real lab, then says what to look for. */
export function Experiments({ items }: { items: { try: React.ReactNode; see: React.ReactNode; set?: Params }[] }) {
  const { setUp, spot } = useLab();
  const [open, setOpen] = useState<number[]>([]);
  return (
    <ol className="space-y-5">
      {items.map((x, i) => (
        <li key={i} className="border-l-2 border-brand pl-4">
          <p className="font-serif text-[1.125rem] leading-relaxed">{x.try}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {x.set && (
              <button
                type="button" className="inline-flex min-h-10 items-center gap-2 rounded-md bg-ink px-3.5 text-sm font-semibold text-page hover:bg-ink/85"
                onClick={() => {
                  setUp(x.set!);
                  setSeen(spot.trail);
                  setTried(spot.slug, i);
                  const bench = document.getElementById("bench");
                  if (bench && bench.getBoundingClientRect().bottom < 200) bench.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                <SlidersHorizontal className="size-4" /> Set up the bench
              </button>
            )}
            {!open.includes(i) && <button type="button" onClick={() => setOpen([...open, i])} className="min-h-10 rounded-md border px-3.5 text-sm font-semibold hover:bg-wash">What happens?</button>}
          </div>
          {open.includes(i) && <p className="mt-3 font-serif text-[1.125rem] leading-relaxed text-soft">{x.see}</p>}
        </li>
      ))}
    </ol>
  );
}
