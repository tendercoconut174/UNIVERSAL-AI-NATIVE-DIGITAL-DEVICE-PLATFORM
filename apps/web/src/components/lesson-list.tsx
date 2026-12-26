"use client";

import Link from "next/link";
import type { Card } from "@/curriculum";
import { known, route, STATE } from "@/lib/guide";
import { goal } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { StateIcon, useGuide } from "./guide";

/** Lessons with their place on the map: learned, ready, or what is needed first. */
export function LessonList({ cards, compact }: { cards: Card[]; compact?: boolean }) {
  const g = useGuide();
  return (
    <ol className={cn("grid", compact ? "gap-0" : "gap-x-10 sm:grid-cols-2")}>
      {cards.map((c) => {
        const s = g.st.get(c.slug)!;
        return (
          <li key={c.slug} className="border-t">
            <Link href={`/learn/${c.slug}`} className="group flex gap-3 py-3.5">
              <StateIcon state={s.state} className="mt-1 size-[1.1rem]" />
              <span className="min-w-0">
                <span className="font-semibold group-hover:text-brand group-hover:underline group-hover:underline-offset-4">{c.title}</span>
                {!compact && <span className="mt-0.5 block text-[0.95rem] text-soft">{c.summary}</span>}
                {!compact && <span className={cn("mt-1 block text-sm", s.state === "early" ? "text-soft" : "font-semibold", (s.state === "mastered" || s.state === "learned") && "text-good")}>{s.state === "early" ? `First: ${s.missing.map((m) => g.at(m).title).join(", ")}` : STATE[s.state]}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/** How far along somebody is, and the next step that is ready. With `path`, it also makes this path the goal. */
export function PathProgress({ slugs, path }: { slugs: string[]; path?: string }) {
  const g = useGuide();
  const n = slugs.filter((s) => known(g.st.get(s))).length;
  const next = route(g.places, g.st, slugs)[0] ?? slugs.at(-1)!;
  const mine = path !== undefined && g.goalId === path;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Link href={g.at(next).href} onClick={() => { if (path) goal.set(path); }} className="inline-flex min-h-11 items-center rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85">{n === 0 ? "Start" : n === slugs.length ? "Look again" : "Continue"}: {g.at(next).title}</Link>
      <span className="text-sm text-soft">{n ? `${n} of ${slugs.length} learned` : `${slugs.length} lessons`}{mine && ". This is your goal"}</span>
    </div>
  );
}
