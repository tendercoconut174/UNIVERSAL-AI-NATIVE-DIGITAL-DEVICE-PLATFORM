"use client";

import Link from "next/link";
import { ArrowRight, Check, Flag } from "lucide-react";
import { known } from "@/lib/guide";
import { counted, inWords, tally } from "@/lib/tally";
import { cn } from "@/lib/utils";
import { useGuide, useResume } from "./guide";
import { Bar, StageTag } from "./tally";

const main = "inline-flex min-h-13 items-center gap-2 rounded-md px-6 text-lg font-semibold";

/** The one button of a subject: begin with its first lesson, or go on where you were. */
export function StartSubject({ courses }: { courses: number }) {
  const g = useGuide();
  const own = g.places.filter((p) => p.home === g.domain.id && p.kind === "lesson").map((p) => p.slug);
  const to = useResume(own);
  const t = tally(own, g.st);
  return (
    <div className="mt-7">
      <div className="flex flex-wrap gap-3">
        <Link data-start href={to?.href ?? `/${g.domain.id}/projects`} className={cn(main, "bg-goal text-bench hover:bg-goal/85")}>{!to ? "Build a project" : to.begun ? "Continue" : "Start learning"} <ArrowRight className="size-5" /></Link>
        <Link href={`/${g.domain.id}/courses`} className={cn(main, "bg-bench-raise hover:bg-bench-line")}>{courses === 1 ? "See the course" : `See all ${courses} courses`}</Link>
      </div>
      <p className="mt-3 text-bench-soft">{to ? <>{to.begun ? "Next" : "First lesson"}: {to.title}</> : "You have finished every lesson."}</p>
      {t.done + t.begun > 0 && <div data-share className="mt-4 max-w-md"><Bar t={t} label={g.domain.title} on="bench" /><p className="mt-2 text-sm text-bench-soft">{inWords(t)}{t.begun > 0 && `. ${t.begun} in progress`}. <Link href={`/${g.domain.id}/progress`} className="underline underline-offset-4 hover:text-bench-ink">My progress</Link></p></div>}
    </div>
  );
}

export interface Row { slug: string; title: string; summary: string; href: string; minutes: number; chapter?: string }
/** A course from its first lesson to its end, with one button that always leads to the right lesson. */
export function CourseOutline({ rows, goals }: { rows: Row[]; goals: string[] }) {
  const g = useGuide();
  const slugs = rows.map((x) => x.slug);
  const to = useResume(slugs);
  const t = tally(slugs, g.st);
  const now = to?.at ?? -1;
  const left = rows.filter((x) => !known(g.st.get(x.slug))).reduce((s, x) => s + x.minutes, 0);
  const time = left < 90 ? `about ${left} minutes` : `about ${Math.round(left / 60)} hours`;
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link data-start href={to?.href ?? rows[0].href} className={cn(main, "bg-ink text-page hover:bg-ink/85")}>{!to ? "Go through it again" : to.begun ? `Continue with lesson ${now + 1}` : "Start the course"} <ArrowRight className="size-5" /></Link>
        <span className="text-soft">{!to ? (t.total === 1 ? "Done" : `All ${t.total} lessons done`) : t.done ? `${counted(t.total - t.done)} left, ${time}` : `${counted(t.total)}, ${time}`}</span>
      </div>
      <Bar t={t} label="This course" className="mt-5" />
      <p data-share className="mt-2 flex flex-wrap gap-x-5 text-sm text-soft"><b className="text-ink">{t.percent}% done</b><span>{t.done} done</span><span>{t.begun} in progress</span><span>{t.open} not started</span></p>
      <ol className="mt-8">
        {rows.map((x, i) => {
          const ok = known(g.st.get(x.slug));
          return (
            <li key={x.slug} className={cn(x.chapter && "border-l-4 border-rule pl-4")}>
              {x.chapter && x.chapter !== rows[i - 1]?.chapter && <h2 className="border-t pt-4 pb-3 font-semibold text-soft">Chapter: {x.chapter}</h2>}
              <Link href={x.href} className={cn("group flex gap-4 border-t py-4", i === now && "-mx-4 rounded-xl border-t-0 bg-wash px-4")}>
                <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full font-bold tabular-nums", ok ? "bg-good text-page" : i === now ? "bg-ink text-page" : "border text-soft")}>{ok ? <Check className="size-5" aria-label="Done" /> : i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block text-lg font-semibold group-hover:underline group-hover:underline-offset-4">{x.title}</span><span className="block text-soft">{x.summary}</span>{i === now && <span className="mt-1 block text-sm font-semibold">{to?.begun ? "You are here" : "Start here"}</span>}</span>
                <span className="flex shrink-0 flex-col items-end gap-1 pt-1 text-sm text-soft">{x.minutes} min<StageTag state={g.st.get(x.slug)!.state} /></span>
              </Link>
            </li>
          );
        })}
        <li className="flex gap-4 border-t py-4">
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", to ? "border text-soft" : "bg-good text-page")}><Flag className="size-4" /></span>
          <div><p className="text-lg font-semibold">The end. Now you can</p><ul className="mt-1 list-disc space-y-1 pl-5 text-soft">{goals.map((x) => <li key={x}>{x}</li>)}</ul></div>
        </li>
      </ol>
    </>
  );
}
