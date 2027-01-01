"use client";

import Link from "next/link";
import type { Card } from "@/domains";
import { setActiveRoute, setGoal } from "@/lib/progress";
import { counted, inWords, tally } from "@/lib/tally";
import { StateIcon, useGuide, useResume } from "./guide";
import { Bar } from "./tally";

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
export function PathProgress({ title, slugs, path }: { title: string; slugs: string[]; path?: string }) {
  const g = useGuide();
  const t = tally(slugs, g.st);
  const to = useResume(slugs);
  const first = g.at(slugs[0]);
  const what = path ? "steps" : "lessons";
  const mine = path !== undefined && g.goalId === path;
  return (
    <div>
      {t.done + t.begun > 0 && <Bar t={t} label={title} className="mb-4" />}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link href={to?.href ?? first.href} onClick={() => { if (path) setGoal(g.domain.id, path); setActiveRoute(g.domain.id, title, slugs, "path"); }} className="inline-flex min-h-11 items-center rounded-md bg-ink px-5 py-2 font-semibold text-page hover:bg-ink/85">{!to ? "Again" : to.begun ? "Continue" : "Start"}: {to?.title ?? first.title}</Link>
        <span className="text-sm text-soft">{t.done ? `${inWords(t, what)}${to ? `, ${t.total - t.done} left` : ""}` : counted(t.total, what.slice(0, -1))}{mine && ". This is your goal"}</span>
      </div>
    </div>
  );
}
