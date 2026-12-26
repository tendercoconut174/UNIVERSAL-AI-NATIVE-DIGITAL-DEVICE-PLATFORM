"use client";

import Link from "next/link";
import { ArrowRight, Check, Flag } from "lucide-react";
import { known, resume } from "@/lib/guide";
import { cn } from "@/lib/utils";
import { useGuide } from "./guide";

const main = "inline-flex min-h-13 items-center gap-2 rounded-md px-6 text-lg font-semibold";

/** The one button of a subject: begin with its first lesson, or go on where you were. */
export function StartSubject({ courses }: { courses: number }) {
  const g = useGuide();
  const own = g.places.filter((p) => p.home === g.domain.id && p.kind === "lesson").map((p) => p.slug);
  const r = resume(own, g.st, g.seen);
  const to = r ? g.at(r.slug) : null;
  return (
    <div className="mt-7">
      <div className="flex flex-wrap gap-3">
        <Link data-start href={to?.href ?? `/${g.domain.id}/projects`} className={cn(main, "bg-goal text-bench hover:bg-goal/85")}>{!r ? "Build a project" : r.begun ? "Continue" : "Start learning"} <ArrowRight className="size-5" /></Link>
        <Link href={`/${g.domain.id}/courses`} className={cn(main, "bg-bench-raise hover:bg-bench-line")}>{courses === 1 ? "See the course" : `See all ${courses} courses`}</Link>
      </div>
      <p className="mt-3 text-bench-soft">{to ? <>{r!.begun ? "Next" : "First lesson"}: {to.title}</> : "You have finished every lesson."}</p>
    </div>
  );
}

export interface Row { slug: string; title: string; summary: string; href: string; minutes: number }
/** A course from its first lesson to its end, with one button that always leads to the right lesson. */
export function CourseOutline({ rows, goals }: { rows: Row[]; goals: string[] }) {
  const g = useGuide();
  const r = resume(rows.map((x) => x.slug), g.st, g.seen);
  const done = rows.filter((x) => known(g.st.get(x.slug))).length;
  const now = r ? rows.findIndex((x) => x.slug === r.slug) : -1;
  const to = rows[Math.max(0, now)];
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link data-start href={to.href} className={cn(main, "bg-ink text-page hover:bg-ink/85")}>{!r ? "Go through it again" : r.begun ? `Continue with lesson ${now + 1}` : "Start the course"} <ArrowRight className="size-5" /></Link>
        <span className="text-soft">{done ? `${done} of ${rows.length} lessons done` : `${rows.length} lessons, about ${Math.max(1, Math.round(rows.reduce((s, x) => s + x.minutes, 0) / 60))} ${rows.reduce((s, x) => s + x.minutes, 0) < 90 ? "hour" : "hours"}`}</span>
      </div>
      <div className="mt-5 h-2.5 overflow-hidden rounded bg-wash" role="img" aria-label={`${done} of ${rows.length} lessons done`}><div className="h-full bg-good" style={{ width: `${(100 * done) / rows.length}%` }} /></div>
      <ol className="mt-8">
        {rows.map((x, i) => {
          const ok = known(g.st.get(x.slug));
          return (
            <li key={x.slug}>
              <Link href={x.href} className={cn("group flex gap-4 border-t py-4", i === now && "-mx-4 rounded-xl border-t-0 bg-wash px-4")}>
                <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full font-bold tabular-nums", ok ? "bg-good text-page" : i === now ? "bg-ink text-page" : "border text-soft")}>{ok ? <Check className="size-5" aria-label="Done" /> : i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block text-lg font-semibold group-hover:underline group-hover:underline-offset-4">{x.title}</span><span className="block text-soft">{x.summary}</span>{i === now && <span className="mt-1 block text-sm font-semibold">{r?.begun ? "You are here" : "Start here"}</span>}</span>
                <span className="shrink-0 pt-1 text-sm text-soft">{x.minutes} min</span>
              </Link>
            </li>
          );
        })}
        <li className="flex gap-4 border-t py-4">
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", r ? "border text-soft" : "bg-good text-page")}><Flag className="size-4" /></span>
          <div><p className="text-lg font-semibold">The end. Now you can</p><ul className="mt-1 list-disc space-y-1 pl-5 text-soft">{goals.map((x) => <li key={x}>{x}</li>)}</ul></div>
        </li>
      </ol>
    </>
  );
}
