"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useLab } from "@/labs/kit/params";
import { routeSpot } from "@/lib/active-route";
import { known } from "@/lib/guide";
import { setAt, setDone, setSeen, useActiveRoute } from "@/lib/progress";
import { STEPS, stepOf, type Step } from "@/lib/steps";
import { tally } from "@/lib/tally";
import { cn } from "@/lib/utils";
import { useGuide } from "./guide";
import { Bar } from "./tally";

const listen = (cb: () => void) => { window.addEventListener("hashchange", cb); window.addEventListener("popstate", cb); return () => { window.removeEventListener("hashchange", cb); window.removeEventListener("popstate", cb); }; };
const main = "inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85";
const side = "inline-flex min-h-12 items-center justify-center gap-2 rounded-md border px-4 font-semibold hover:bg-wash";

export interface CourseSpot { title: string; href: string; /** Lessons in order, by their key. */ lessons: string[]; goals: string[]; /** Where to go when all of it is done. */ after: { label: string; title: string; href: string } }
interface To { title: string; href: string }

/** One lesson, one step at a time. The step stands in the address, so that going back works as everywhere else. */
export function LessonSteps({ slug, course, next, back, bench, idea, experiments, how, check, more }: {
  slug: string; /** Missing for a lesson shared by another subject. */ course?: CourseSpot; next: To | null; back: To;
  bench: React.ReactNode; idea: React.ReactNode; experiments: React.ReactNode; how: React.ReactNode; check: React.ReactNode; more: React.ReactNode;
}) {
  const { spot } = useLab();
  const g = useGuide();
  const hash = useSyncExternalStore(listen, () => window.location.hash, () => "");
  const step = stepOf(hash);
  const n = STEPS.findIndex(([s]) => s === step);
  const [ended, setEnded] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useEffect(() => {
    const begin = first.current;
    first.current = false;
    setSeen(spot.trail);
    setAt(slug, step);
    if (!hash) { if (!begin) window.scrollTo({ top: 0 }); return; }
    const id = hash.slice(1);
    if (id === step) { top.current?.scrollIntoView({ block: "start" }); return; }
    // A part inside a step may still be loading.
    let tries = 0;
    const timer = setInterval(() => { const part = document.getElementById(id); if (part || ++tries > 30) { clearInterval(timer); part?.scrollIntoView({ block: "start" }); } }, 100);
    return () => clearInterval(timer);
  }, [hash, step, slug, spot.trail]);

  const finish = () => { setDone(slug); setSeen(spot.trail); setEnded(true); top.current?.scrollIntoView({ block: "start" }); };
  const t = tally(course?.lessons ?? [], g.st);
  const whole = course && t.done === t.total;
  // At the last lesson with others left out, the course is not over yet.
  const left = course?.lessons.at(-1) === slug ? course.lessons.find((s) => s !== slug && !known(g.st.get(s))) : undefined;
  // Following a route (map, goal, session, path) beats course order: Next is the next step on that route.
  const active = useActiveRoute(g.domain.id);
  const onRoute = routeSpot(active, g.domain.id, slug);
  const routeNext = onRoute?.after && g.places.some((p) => p.slug === onRoute.after) ? g.at(onRoute.after) : null;
  const onward = onRoute
    ? routeNext
      ? { title: routeNext.title, href: routeNext.href, label: "Next on your route" }
      : { title: "Knowledge map", href: `/${g.domain.id}/map`, label: "Route complete — back to" }
    : whole ? course.after : left ? { title: g.at(left).title, href: g.at(left).href, label: "Still open" } : next ? { ...next, label: "Next lesson" } : { ...back, label: "Back to" };
  const benched = step === "try" || step === "more";

  return (
    <div ref={top} className="scroll-mt-16">
      <nav aria-label="Steps of this lesson" className="border-b pt-3 pb-3">
        <ol className="grid grid-cols-4 gap-1.5 sm:gap-3">
          {STEPS.map(([s, name], i) => (
            <li key={s}><a href={`#${s}`} aria-current={s === step ? "step" : undefined} className={cn("block border-t-4 pt-2 text-[0.8rem] leading-tight sm:text-base", s === step ? "border-brand font-bold" : i < n || step === "more" ? "border-brand/45" : "text-soft")}>{i + 1}<span className="max-sm:block sm:ml-1.5">{name}</span></a></li>
          ))}
        </ol>
      </nav>

      <div className={cn("pt-7 pb-24 lg:pt-9", benched && "grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]")}>
        {/* On a phone, what to do stands above the bench. */}
        {benched && <div className={cn("min-w-0 lg:sticky lg:top-20 lg:self-start", step === "try" && "max-lg:order-2")}>{bench}</div>}
        <div className={cn("min-w-0", !benched && "mx-auto max-w-3xl")}>
          <div hidden={step !== "idea"}>{idea}</div>
          <div hidden={step !== "try"}>{experiments}</div>
          <div hidden={step !== "how"}>{how}</div>
          <div hidden={step !== "finish"}>
            {ended && (
              <section aria-live="polite" data-ended className="rounded-2xl bg-wash p-5 sm:p-7">
                <p className="flex items-center gap-2 font-semibold text-good"><Check className="size-5" /> Lesson done</p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight">{whole ? `You have finished ${course.title}` : course ? `${t.done} of ${t.total} lessons done` : "This lesson counts in both subjects"}</h2>
                {course && <><Bar t={t} label={`Course: ${course.title}`} on="page" className="mt-4" /><p className="mt-2 text-soft">{t.percent}% of {course.title}{t.done < t.total && `, ${t.total - t.done} left`}</p></>}
                {whole && <><p className="mt-5 font-semibold">This course covered</p><p className="mt-1 text-soft">Finishing is going through it; what you have shown in the checks is what counts as mastered on your progress page.</p><ul className="mt-1 list-disc space-y-1 pl-5">{course.goals.map((x) => <li key={x}>{x}</li>)}</ul></>}
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href={onward.href} className={main}>{onward.label}: {onward.title} <ArrowRight className="size-4 shrink-0" /></Link>
                  <a href="#more" className={side}>Practise more (optional)</a>
                </div>
              </section>
            )}
            <div hidden={ended}>{check}</div>
          </div>
          {step === "more" && more}
        </div>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 border-t bg-page px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          {n > 0 ? <a href={`#${STEPS[n - 1][0]}`} className={side} aria-label={`Back to ${STEPS[n - 1][1]}`}><ArrowLeft className="size-4" /><span className="max-sm:sr-only">Back</span></a> : step === "more" ? <a href="#finish" className={side} aria-label="Back to the end of the lesson"><ArrowLeft className="size-4" /><span className="max-sm:sr-only">Back</span></a> : <Link href={back.href} className={side} aria-label={`Back to ${back.title}`}><ArrowLeft className="size-4" /><span className="max-sm:sr-only">{course ? "Course" : "Back"}</span></Link>}
          {step === "more" || (step === "finish" && ended) ? <Link href={onward.href} className={cn(main, "min-w-0 flex-1")}><span className="truncate">{onward.label}: {onward.title}</span><ArrowRight className="size-4 shrink-0" /></Link>
            : step === "finish" ? <button type="button" onClick={finish} className={cn(main, "flex-1")}><Check className="size-4" /> Finish lesson</button>
              : <a href={`#${STEPS[n + 1][0] as Step}`} className={cn(main, "flex-1")}>Next: {STEPS[n + 1][1]} <ArrowRight className="size-4" /></a>}
        </div>
      </div>
    </div>
  );
}
