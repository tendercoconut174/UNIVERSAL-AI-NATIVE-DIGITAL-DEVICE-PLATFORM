"use client";

import Link from "next/link";
import { Check, Circle, CircleDot } from "lucide-react";
import { counted, inWords, STAGE, stageOf, tally, type Tally } from "@/lib/tally";
import type { State } from "@/lib/guide";
import { cn } from "@/lib/utils";
import { useGuide } from "./guide";

/** The same bar for a course, a subject and the whole site. */
export function Bar({ t, label, className, on = "wash" }: { t: Tally; label: string; className?: string; /** What it stands on. */ on?: "wash" | "page" | "bench" }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={t.percent} aria-valuetext={inWords(t)} className={cn("h-2.5 overflow-hidden rounded", on === "bench" ? "bg-bench-raise" : on === "page" ? "bg-page" : "bg-wash", className)}>
      <div className={cn("h-full", on === "bench" ? "bg-goal" : "bg-good")} style={{ width: `${t.percent}%` }} />
    </div>
  );
}

const SIGN = { done: [Check, "text-good"], begun: [CircleDot, "text-brand"], open: [Circle, "text-soft"] } as const;
/** Done, in progress or not started, as a sign and in words. */
export function StageTag({ state, className }: { state: State; className?: string }) {
  const stage = stageOf(state);
  const [Icon, look] = SIGN[stage];
  return <span data-stage={stage} className={cn("inline-flex items-center gap-1.5 whitespace-nowrap", className)}><Icon className={cn("size-4 shrink-0", look)} aria-hidden />{STAGE[stage]}</span>;
}

/** One course in a list of courses. */
export function CourseShare({ title, slugs }: { title: string; slugs: string[] }) {
  const t = tally(slugs, useGuide().st);
  if (!t.done && !t.begun) return <>{counted(t.total)}</>;
  return <span data-share className="block w-40"><Bar t={t} label={title} className="mb-1.5 h-2" />{t.done === t.total ? t.total === 1 ? "Done" : `All ${t.total} lessons done` : inWords(t)}</span>;
}

/** The way back up. The page itself is named by its heading. */
export function Crumbs({ trail, children }: { trail: [title: string, href: string][]; children?: React.ReactNode }) {
  return (
    <nav aria-label="Where you are" className="text-sm text-soft">
      <ol className="flex flex-wrap items-center">
        {trail.map(([title, href], i) => <li key={href}>{i > 0 && <span aria-hidden className="mx-2">/</span>}<Link href={href} className="inline-block py-1 underline-offset-4 hover:text-ink hover:underline">{title}</Link></li>)}
        {children && <li><span aria-hidden className="mx-2">/</span><span aria-current="page">{children}</span></li>}
      </ol>
    </nav>
  );
}
