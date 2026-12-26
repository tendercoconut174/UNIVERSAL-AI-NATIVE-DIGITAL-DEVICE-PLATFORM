"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronDown, Map } from "lucide-react";
import { inWords, tally } from "@/lib/tally";
import { cn } from "@/lib/utils";
import { related, useGuide } from "./guide";
import { Bar, StageTag } from "./tally";

/** Below the title of a lesson: where it stands in its course, how much of that is done, and the contents. */
export function LessonPlace({ slug, minutes, line, course }: { slug: string; minutes: number; /** What the lesson is about. */ line: string; /** Missing for a lesson shared by another subject. */ course?: { title: string; href: string; lessons: string[]; /** Lesson → its chapter, for those that have one. */ chapters: Record<string, string> } }) {
  const g = useGuide();
  const state = g.st.get(slug)!.state;
  const about = <p className="mt-2 max-w-3xl text-lg text-soft">{line}</p>;
  if (!course) return <>{about}<p className="mt-2 flex flex-wrap gap-x-4 text-sm"><StageTag state={state} className="font-semibold" /><span className="text-soft">{minutes} min</span></p></>;
  const t = tally(course.lessons, g.st);
  const { lessons, chapters } = course;
  const chapter = chapters[slug] && lessons.filter((s) => chapters[s] === chapters[slug]);
  return (
    <div data-place>
      {about}
      {chapter && <p data-chapter className="mt-3 font-semibold">Chapter: {chapters[slug]}, part {chapter.indexOf(slug) + 1} of {chapter.length}</p>}
      <p className="mt-2 flex flex-wrap gap-x-4 text-sm"><span>Lesson {course.lessons.indexOf(slug) + 1} of {course.lessons.length}</span><StageTag state={state} className="font-semibold" /><span className="text-soft">{minutes} min</span></p>
      <details className="group mt-2">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 rounded-md [&::-webkit-details-marker]:hidden">
          <Bar t={t} label={`Course: ${course.title}`} className="h-2 w-full sm:w-64" />
          <span className="text-sm text-soft">{inWords(t)}</span>
          <span className="ml-auto inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold sm:ml-0">Course contents <ChevronDown className="size-4 transition-transform group-open:rotate-180" /></span>
        </summary>
        <ol className="mt-1 max-w-3xl border-b">
          {course.lessons.map((s, i) => (
            <li key={s} className={cn("border-t", chapters[s] && "border-l-4 border-l-rule pl-2")}>
              {chapters[s] && chapters[s] !== chapters[lessons[i - 1]] && <p className="pt-2.5 pl-2 text-sm font-semibold text-soft">Chapter: {chapters[s]}</p>}
              <Link href={g.at(s).href} aria-current={s === slug ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 py-2 hover:text-brand", s === slug && "font-bold")}>
                <span className="w-6 shrink-0 text-right text-soft tabular-nums">{i + 1}</span><span className="min-w-0 flex-1">{g.at(s).title} {s === slug && <span className="ml-1 text-sm font-semibold whitespace-nowrap text-brand">You are here</span>}</span><StageTag state={g.st.get(s)!.state} className="text-sm font-normal text-soft" />
              </Link>
            </li>
          ))}
        </ol>
        <p className="py-3 text-sm"><Link href={course.href} className="underline underline-offset-4 hover:text-brand">Open the course page</Link></p>
      </details>
    </div>
  );
}

interface To { title: string; href: string }
/** Below a lesson: its neighbours, what is related, and its place on the map. */
export function LessonAround({ slug, before, after }: { slug: string; before: To | null; after: To & { label: string } | null }) {
  const g = useGuide();
  const near = related(g, slug).filter((x) => x.href !== before?.href && x.href !== after?.href).slice(0, 3);
  const side = "group flex min-h-14 flex-col justify-center rounded-lg border px-4 py-3 hover:bg-wash";
  return (
    <nav aria-label="Around this lesson" className="mx-auto mt-10 max-w-3xl">
      <div className="grid gap-3 sm:grid-cols-2">
        {before && <Link href={before.href} rel="prev" className={side}><span className="flex items-center gap-1.5 text-sm text-soft"><ArrowLeft className="size-4" /> Previous lesson</span><span className="font-semibold">{before.title}</span></Link>}
        {after && <Link href={after.href} rel="next" className={cn(side, "sm:col-start-2 sm:text-right")}><span className="flex items-center gap-1.5 text-sm text-soft sm:justify-end">{after.label} <ArrowRight className="size-4" /></span><span className="font-semibold">{after.title}</span></Link>}
      </div>
      <p className="mt-5 leading-loose">{near.length > 0 && <>Related: {near.map((x, i) => <span key={x.href}>{i > 0 && ", "}<Link href={x.href} className="underline underline-offset-4 hover:text-brand">{x.title}</Link></span>)}. </>}<Link href={`/${g.domain.id}/map#${slug}`} className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap underline underline-offset-4 hover:text-brand"><Map className="size-4" /> See it on the knowledge map</Link></p>
    </nav>
  );
}
