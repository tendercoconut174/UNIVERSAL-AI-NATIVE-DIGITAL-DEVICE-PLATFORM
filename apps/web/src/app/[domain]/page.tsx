import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StartSubject } from "@/components/course";
import { SessionPlan } from "@/components/session-plan";
import { GoalRoute } from "@/components/goal-route";
import { CourseShare } from "@/components/tally";
import { ownLessons } from "@/domains";
import { keyOf } from "@/domains/compile";
import { Hero } from "@/domains/part";
import { LabProvider } from "@/labs/kit/params";
import { worldOf, type In } from "../of";
import { sharing } from "@/lib/site";

export async function generateMetadata(p: In): Promise<Metadata> {
  const { domain } = await worldOf(p);
  return sharing(domain.title, domain.promise, `/${domain.id}`);
}

export default async function DomainHome(p: In) {
  const w = await worldOf(p);
  const { domain } = w;
  const at = (page: string) => `/${domain.id}/${page}`;
  const row = "group flex items-center justify-between gap-4 py-4 text-lg font-semibold hover:text-brand";
  return (
    <>
      <section className="bench bg-bench text-bench-ink">
        <div className="mx-auto grid max-w-[90rem] items-center gap-x-14 gap-y-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:py-16">
          <div>
            <p className="mb-3 font-semibold text-bench-soft">{domain.title}</p>
            <h1 className="text-[2.6rem] leading-[1.04] font-bold tracking-tight sm:text-6xl">{domain.headline}</h1>
            <p className="mt-5 max-w-lg text-lg text-bench-soft">{ownLessons(w).length} lessons, each with a working model that you can change, break and understand. {domain.intro}</p>
            <StartSubject courses={domain.courses.length} />
          </div>
          <div className="min-w-0">
            <p className="mb-3 text-[0.95rem] text-bench-soft">{domain.hero}</p>
            <div className="min-h-[16rem] sm:min-h-[25rem]"><LabProvider><Hero domain={domain.id} /></LabProvider></div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
        <div className="mt-12 max-w-4xl lg:mt-16"><SessionPlan /></div>
        <div className="mt-8 max-w-4xl"><GoalRoute /></div>
        <section className="mt-12 lg:mt-16">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">{domain.courses.length === 1 ? "One course to begin with" : `${domain.courses.length} courses. Take them in this order`}</h2>
          <ol className="mt-8">
            {domain.courses.map((c, i) => (
              <li key={c.id} className="border-t">
                <Link href={at(`courses/${c.id}`)} className="group grid gap-x-8 gap-y-1.5 py-6 md:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1.5fr)_10rem] md:items-baseline">
                  <span className="hidden text-2xl font-bold text-soft tabular-nums md:block">{i + 1}</span>
                  <span className="text-2xl font-bold tracking-tight group-hover:text-brand">{c.title}</span>
                  <span><span className="block text-lg">{c.promise}</span><span className="mt-1 block text-[0.95rem] text-soft">{c.lessons.slice(0, 5).map((x) => x.title.replace("?", "")).join(", ")}{c.lessons.length > 5 && " and more"}</span></span>
                  <span className="text-sm text-soft"><CourseShare title={c.title} slugs={c.lessons.map((l) => keyOf(domain, l.slug))} /></span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 grid gap-x-14 gap-y-8 lg:mt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Just curious?</h2>
            <p className="mt-4 max-w-md text-lg text-soft">Open any of these without preparation. The course waits for you.</p>
          </div>
          <ul>
            {domain.tastes.map((t) => <li key={t.line} className="border-t"><Link href={at(t.lab ? `labs/${t.lab}` : `learn/${t.lesson}`)} className={row}>{t.line}<ArrowRight className="size-5 shrink-0 text-soft group-hover:text-brand" /></Link></li>)}
            {domain.projects.length > 0 && <li className="border-t"><Link href={at("projects")} className={row}>Build something: {domain.projects.length} {domain.projects.length === 1 ? "project" : "projects"} with a result to show<ArrowRight className="size-5 shrink-0 text-soft group-hover:text-brand" /></Link></li>}
          </ul>
        </section>
      </div>
    </>
  );
}
