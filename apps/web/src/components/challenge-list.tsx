"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { useSolved } from "@/lib/challenge";
import { known } from "@/lib/guide";
import { useGuide } from "./guide";
import { cn } from "@/lib/utils";

export interface Item { id: string; slug: string; href: string; kind: "reach" | "break"; title: string; task: string; lesson: string; level: string }
const SHOW = [["all", "All"], ["mine", "Ready for you"], ["reach", "Reach a goal"], ["break", "Break it"], ["open", "Not solved yet"]] as const;

export function ChallengeList({ items }: { items: Item[] }) {
  const solved = useSolved();
  const g = useGuide();
  const early = (slug: string) => { const s = g.st.get(slug)!; return known(s) ? [] : s.missing; };
  const [show, setShow] = useState<(typeof SHOW)[number][0]>("all");
  const seen = items.filter((c) => show === "all" || (show === "mine" ? !solved[c.id] && early(c.slug).length === 0 : show === "open" ? !solved[c.id] : c.kind === show));
  const n = items.filter((c) => solved[c.id]).length;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Which challenges">
        {SHOW.map(([k, name]) => <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)} className={cn("min-h-10 rounded-md px-4 text-sm font-semibold", show === k ? "bg-ink text-page" : "border hover:bg-wash")}>{name}</button>)}
        <p className="ml-auto text-soft">{n} of {items.length} solved</p>
      </div>
      {seen.length === 0 && <p className="mt-10 text-lg">{show === "mine" ? "Nothing is ready yet — the lessons these build on come first. The full list shows what each one needs." : show === "open" ? "Every challenge here is solved. Well done." : "Nothing is left here. Well done."}</p>}
      {[...new Set(seen.map((c) => c.level))].map((l) => (
        <section key={l} className="mt-10">
          <h2 className="mb-3 text-2xl font-bold tracking-tight">{l}</h2>
          <ul className="grid gap-x-10 md:grid-cols-2">
            {seen.filter((c) => c.level === l).map((c) => (
              <li key={c.id} className="border-t">
                <Link href={`${c.href}#in-challenge`} className="group block py-4">
                  <span className="flex flex-wrap items-baseline gap-x-3"><span className="text-lg font-bold group-hover:text-brand">{c.title}</span><span className={cn("text-sm font-semibold", c.kind === "break" ? "text-bad" : "text-brand")}>{c.kind === "break" ? "Break it" : "Reach it"}</span>{solved[c.id] && <span className="inline-flex items-center gap-1 text-sm font-semibold text-good"><Check className="size-4" /> Solved</span>}</span>
                  <span className="mt-1 block">{c.task}</span>
                  <span className="mt-1 block text-sm text-soft">{c.lesson}{early(c.slug).length > 0 && `. First: ${early(c.slug).map((m) => g.at(m).title).join(", ")}`}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
