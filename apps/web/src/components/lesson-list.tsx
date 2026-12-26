"use client";

import Link from "next/link";
import type { Card } from "@/domains";
import { known } from "@/lib/guide";
import { setGoal } from "@/lib/progress";
import { StateIcon, useGuide } from "./guide";

/** Lessons with a sign for how far you are. */
export function LessonList({ cards }: { cards: Card[] }) {
  const g = useGuide();
  return (
    <ol className="grid">
      {cards.map((c) => {
        const s = g.st.get(c.slug)!;
        return (
          <li key={c.slug} className="border-t">
            <Link href={c.href} className="group flex gap-3 py-3.5">
              <StateIcon state={s.state} className="mt-1 size-[1.1rem]" />
              <span className="min-w-0">
                <span className="font-semibold group-hover:text-brand group-hover:underline group-hover:underline-offset-4">{c.title}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/** How far along somebody is, and the next step. With `path`, it also makes this path the goal. */
export function PathProgress({ slugs, path }: { slugs: string[]; path?: string }) {
  const g = useGuide();
  const n = slugs.filter((s) => known(g.st.get(s))).length;
  const next = slugs.find((s) => !known(g.st.get(s))) ?? slugs[0];
  const mine = path !== undefined && g.goalId === path;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Link href={g.at(next).href} onClick={() => { if (path) setGoal(g.domain.id, path); }} className="inline-flex min-h-11 items-center rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85">{n === 0 ? "Start" : n === slugs.length ? "Again" : "Continue"}: {g.at(next).title}</Link>
      <span className="text-sm text-soft">{n ? `${n} of ${slugs.length} done` : `${slugs.length} lessons`}{mine && ". This is your goal"}</span>
    </div>
  );
}
