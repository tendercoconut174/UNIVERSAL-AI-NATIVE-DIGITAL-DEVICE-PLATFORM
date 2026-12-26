import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Experiments } from "@/components/experiments";
import { ConnectionList, NextStep, WhereYouAre } from "@/components/guide";
import { Rich } from "@/components/text";
import { lesson } from "@/curriculum";
import { workshop, WORKSHOPS } from "@/curriculum/workshops";
import { LabProvider } from "@/labs/kit/params";
import { Lab } from "@/labs/registry";

export const dynamicParams = false;
export const generateStaticParams = () => WORKSHOPS.map((w) => ({ lab: w.slug }));
export async function generateMetadata({ params }: { params: Promise<{ lab: string }> }): Promise<Metadata> {
  const w = workshop((await params).lab);
  return { title: w?.title, description: w?.summary };
}

export default async function WorkshopPage({ params }: { params: Promise<{ lab: string }> }) {
  const w = workshop((await params).lab);
  if (!w) notFound();
  return (
    <LabProvider slug={`lab-${w.slug}`}>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <p className="text-sm text-soft"><Link href="/labs" className="hover:text-ink hover:underline">Interactive labs</Link></p>
        <h1 className="mt-1.5 text-4xl font-bold tracking-tight">{w.title}</h1>
        <p className="mt-2 max-w-3xl text-lg text-soft">{w.summary}</p>
        <WhereYouAre slug={`lab-${w.slug}`} />
        <section id="bench" aria-label="Lab" className="bench -mx-4 mt-7 scroll-mt-20 bg-bench p-4 text-bench-ink sm:mx-0 sm:rounded-2xl sm:p-7">
          <p className="mb-4 text-[0.95rem]"><Rich>{w.start}</Rich></p>
          <Lab slug={`lab-${w.slug}`} />
        </section>
        <div className="mt-14 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section id="in-experiments" aria-labelledby="experiments-title">
            <h2 id="experiments-title" className="mb-5 text-2xl font-bold tracking-tight">Experiments</h2>
            <Experiments items={w.experiments.map((x) => ({ try: <Rich>{x.try}</Rich>, see: <Rich>{x.see}</Rich>, set: x.set }))} />
          </section>
          <div className="space-y-9">
            <section><h2 className="mb-3 text-2xl font-bold tracking-tight">What is real here</h2><div className="prose-lesson"><p>{w.real}</p><p>{w.simpler}</p></div></section>
            <section><h2 className="mb-3 text-2xl font-bold tracking-tight">Lessons behind this lab</h2><ul>{w.lessons.map((s) => <li key={s} className="border-t"><Link href={`/learn/${s}`} className="block py-2.5 font-semibold hover:text-brand">{lesson(s)!.title}</Link></li>)}</ul></section>
          </div>
        </div>
        <div className="mt-14 space-y-10"><ConnectionList slug={`lab-${w.slug}`} /><NextStep /></div>
      </div>
    </LabProvider>
  );
}
