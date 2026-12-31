import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Experiments } from "@/components/experiments";
import { ConnectionList, NextStep, WhereYouAre } from "@/components/guide";
import { Crumbs } from "@/components/tally";
import { Rich } from "@/components/text";
import { worlds } from "@/domains";
import { labName } from "@/domains/compile";
import { Lab } from "@/domains/part";
import { LabProvider } from "@/labs/kit/params";
import { spotOf, worldOf, type In } from "../../../of";
import { sharing } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => worlds().flatMap((w) => [...w.labs.keys()].map((lab) => ({ domain: w.domain.id, lab })));
export async function generateMetadata(p: In<{ lab: string }>): Promise<Metadata> {
  const w = await worldOf(p);
  const x = w.labs.get((await p.params).lab);
  return x ? sharing(x.lab.title, x.lab.summary, `/${w.domain.id}/labs/${x.lab.slug}`) : {};
}

export default async function LabPage(p: In<{ lab: string }>) {
  const w = await worldOf(p);
  const x = w.labs.get((await p.params).lab);
  if (!x) notFound();
  const { lab, key } = x;
  const { domain } = w;
  const lesson = (s: string) => { const name = s.split(":").at(-1)!; return { href: `/${domain.id}/learn/${name}`, title: w.lessons.get(name)!.lesson.title }; };
  return (
    <LabProvider spot={spotOf(w, { key, owner: domain }, labName(lab))}>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Crumbs trail={[[domain.title, `/${domain.id}`], ["Interactive labs", `/${domain.id}/labs`]]} />
        <h1 className="mt-1.5 text-4xl font-bold tracking-tight">{lab.title}</h1>
        <p className="mt-2 max-w-3xl text-lg text-soft">{lab.summary}</p>
        <div className="mt-3"><WhereYouAre slug={key} /></div>
        <section id="bench" aria-label="Lab" className="bench -mx-4 mt-7 min-h-[40rem] scroll-mt-20 bg-bench p-4 text-bench-ink sm:mx-0 sm:rounded-2xl sm:p-7">
          <p className="mb-4 text-[0.95rem]"><Rich>{lab.start}</Rich></p>
          <Lab domain={domain.id} name={labName(lab)} />
        </section>
        <div className="mt-14 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="space-y-12">
            {lab.experiments.length > 0 && (
              <section id="in-experiments" aria-labelledby="experiments-title">
                <h2 id="experiments-title" className="mb-5 text-2xl font-bold tracking-tight">Experiments</h2>
                <Experiments items={lab.experiments.map((e) => ({ try: <Rich>{e.try}</Rich>, see: <Rich>{e.see}</Rich>, set: e.set }))} />
              </section>
            )}
            {lab.tasks && (
              <section>
                <h2 className="mb-4 text-2xl font-bold tracking-tight">Things to try</h2>
                <ol>{lab.tasks.map((t) => <li key={t.t} className="border-t py-4"><p className="text-lg">{t.t}</p>{t.see && <p className="mt-1 text-[0.95rem] text-soft">Stuck? See <Link href={lesson(t.see).href} className="text-ink underline underline-offset-4 hover:text-brand">{lesson(t.see).title}</Link>.</p>}</li>)}</ol>
              </section>
            )}
            <section><h2 className="mb-3 text-2xl font-bold tracking-tight">What is real here</h2><div className="prose-lesson"><p>{lab.real}</p><p>{lab.simpler}</p></div></section>
          </div>
          <section><h2 className="mb-3 text-2xl font-bold tracking-tight">Lessons behind this lab</h2><ul>{lab.lessons.map((s) => <li key={s} className="border-t"><Link href={lesson(s).href} className="block py-2.5 font-semibold hover:text-brand">{lesson(s).title}</Link></li>)}</ul></section>
        </div>
        <div className="mt-14 space-y-10"><ConnectionList slug={key} /><NextStep /></div>
      </div>
    </LabProvider>
  );
}
