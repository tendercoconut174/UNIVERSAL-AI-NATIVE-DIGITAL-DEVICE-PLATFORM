import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { NextStep } from "@/components/guide";
import { ownLessons, world } from "@/domains";
import { Hero } from "@/domains/part";
import { LabProvider } from "@/labs/kit/params";
import { worldOf, type In } from "../of";

export async function generateMetadata(p: In): Promise<Metadata> {
  const { domain } = await worldOf(p);
  return { title: domain.title, description: domain.promise };
}

export default async function DomainHome(p: In) {
  const w = await worldOf(p);
  const { domain } = w;
  const at = (page: string) => `/${domain.id}/${page}`;
  const lenders = [...new Set([...w.lessons.values()].map((e) => e.owner))].filter((o) => o !== domain);
  const row = "group flex items-center justify-between gap-4 py-4 text-lg font-semibold hover:text-brand";
  return (
    <>
      <section className="bench bg-bench text-bench-ink">
        <div className="mx-auto grid max-w-[90rem] items-center gap-x-14 gap-y-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:py-16">
          <div>
            <p className="mb-3 font-semibold text-bench-soft">{domain.title}</p>
            <h1 className="text-[2.6rem] leading-[1.04] font-bold tracking-tight sm:text-6xl">{domain.headline}</h1>
            <p className="mt-5 max-w-lg text-lg text-bench-soft">{ownLessons(w).length} lessons, each with a working model that you can change, break and understand. {domain.intro}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={at("map")} className="inline-flex min-h-12 items-center rounded-md bg-goal px-6 font-semibold text-bench hover:bg-goal/85">Open the knowledge map</Link>
              <Link href={at("start")} className="inline-flex min-h-12 items-center rounded-md bg-bench-raise px-6 font-semibold hover:bg-bench-line">Find my starting point</Link>
            </div>
          </div>
          <div className="min-w-0">
            <p className="mb-3 text-[0.95rem] text-bench-soft">{domain.hero}</p>
            <div className="min-h-[34rem] sm:min-h-[25rem]"><LabProvider><Hero domain={domain.id} /></LabProvider></div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
        <div className="mt-10 lg:mt-14"><NextStep /></div>
        <section className="mt-16 lg:mt-24">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">{domain.courses.length === 1 ? "One course to begin with" : `${domain.courses.length} courses, each built on the ones before`}</h2>
          <ol className="mt-8">
            {domain.courses.map((c, i) => (
              <li key={c.id} className="border-t">
                <Link href={at(`courses/${c.id}`)} className="group grid gap-x-8 gap-y-1.5 py-6 md:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1.5fr)_auto] md:items-baseline">
                  <span className="hidden text-2xl font-bold text-soft tabular-nums md:block">{i + 1}</span>
                  <span className="text-2xl font-bold tracking-tight group-hover:text-brand">{c.title}</span>
                  <span><span className="block text-lg">{c.promise}</span><span className="mt-1 block text-[0.95rem] text-soft">{c.lessons.slice(0, 5).map((x) => x.title.replace("?", "")).join(", ")}{c.lessons.length > 5 && " and more"}</span></span>
                  <span className="text-sm text-soft">{c.lessons.length} lessons</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 grid gap-x-14 gap-y-8 lg:mt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Or start in the middle</h2>
            <p className="mt-4 max-w-md text-lg text-soft">Every lesson tells you which concepts you are missing, so you can look ahead where you are curious and go back when you need to.</p>
          </div>
          <ul>
            {domain.tastes.map((t) => <li key={t.line} className="border-t"><Link href={at(t.lab ? `labs/${t.lab}` : `learn/${t.lesson}`)} className={row}>{t.line}<ArrowRight className="size-5 shrink-0 text-soft group-hover:text-brand" /></Link></li>)}
            {domain.projects.length > 0 && <li className="border-t"><Link href={at("projects")} className={row}>Build something: {domain.projects.length} projects with a result to show<ArrowRight className="size-5 shrink-0 text-soft group-hover:text-brand" /></Link></li>}
          </ul>
        </section>

        {lenders.length > 0 && (
          <section className="mt-16 lg:mt-24">
            <h2 className="text-3xl font-bold tracking-tight">Shared with other subjects</h2>
            <p className="mt-3 max-w-2xl text-lg text-soft">Some concepts are needed in several subjects. You learn them once, and they count everywhere.</p>
            <ul className="mt-6 grid gap-x-10 md:grid-cols-2">{lenders.map((o) => <li key={o.id} className="border-t py-4"><Link href={`/${o.id}`} className="font-semibold hover:text-brand">{o.title}</Link><span className="mt-1 block">{[...world(domain.id)!.lessons.values()].filter((e) => e.owner === o).map((e, i) => <span key={e.key}>{i > 0 && ", "}<Link href={at(`learn/${e.lesson.slug}`)} className="underline underline-offset-4 hover:text-brand">{e.lesson.title}</Link></span>)}</span></li>)}</ul>
          </section>
        )}
      </div>
    </>
  );
}
