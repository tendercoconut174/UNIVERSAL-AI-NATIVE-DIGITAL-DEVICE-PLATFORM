import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Challenges } from "@/components/challenge";
import { CodeButton } from "@/components/code-button";
import { Diagram } from "@/components/diagram";
import { Exercises, Mastery } from "@/components/exercises";
import { ConnectionList, NextStep, WhereYouAre } from "@/components/guide";
import { Experiments } from "@/components/experiments";
import { Quiz } from "@/components/quiz";
import { Paragraphs, Rich, Tex } from "@/components/text";
import { challengesOf } from "@/curriculum/challenges";
import { lesson, LESSONS, level } from "@/curriculum";
import { hasCode } from "@/labs/code/list";
import { LabProvider } from "@/labs/kit/params";
import { Lab } from "@/labs/registry";
import { cn } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => LESSONS.map((l) => ({ slug: l.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const l = lesson((await params).slug);
  return { title: l?.title, description: l?.summary };
}

/** The four stages of every lesson, and the parts each one is made of. */
const STAGES = [
  { name: "Understand", parts: [["intuition", "Intuition"], ["picture", "Picture it"], ["maths", "The maths"]] },
  { name: "Experiment", parts: [["experiments", "Experiments"], ["challenge", "Challenge"]] },
  { name: "Implement", parts: [["hood", "Under the hood"], ["code", "In code"]] },
  { name: "Engineer", parts: [["practice", "In practice"], ["check", "Show that you understand"], ["deeper", "Go deeper"], ["map", "On the map"]] },
] as const;
const PARTS = STAGES.flatMap((s) => s.parts.map(([id, name]) => ({ id, name, stage: s.name })));
type PartId = (typeof PARTS)[number]["id"];

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const l = lesson((await params).slug);
  if (!l) notFound();
  const lev = level(l.level)!;
  const tasks = challengesOf(l.slug);
  const at = LESSONS.findIndex((x) => x.slug === l.slug);
  const [prev, next] = [LESSONS[at - 1], LESSONS[at + 1]];

  return (
    <LabProvider slug={l.slug}>
      <article className="mx-auto max-w-[90rem] px-4 sm:px-6">
        <header className="py-6 lg:py-7">
          <p className="text-sm text-soft"><Link href={`/level/${lev.id}`} className="hover:text-ink hover:underline">{lev.title}</Link>, lesson {lev.lessons.findIndex((x) => x.slug === l.slug) + 1} of {lev.lessons.length} · {l.minutes} min</p>
          <h1 className="mt-1.5 text-4xl font-bold tracking-tight">{l.title}</h1>
          <p className="mt-2 max-w-3xl text-lg text-soft">{l.summary}</p>
          <WhereYouAre slug={l.slug} />
        </header>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
          <section id="bench" aria-label="Lab" className="bench -mx-4 scroll-mt-20 bg-bench p-4 text-bench-ink sm:mx-0 sm:rounded-2xl sm:p-6 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto">
            <p className="mb-4 text-[0.95rem]"><Rich>{l.bench}</Rich></p>
            <Lab slug={l.slug} />
          </section>

          <div className="min-w-0 space-y-14 lg:pt-1">
            <nav aria-label="Parts of this lesson" className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-4">
              {STAGES.map((s) => (
                <div key={s.name}>
                  <p className="border-t-2 border-brand pt-1.5 font-semibold">{s.name}</p>
                  <ul>{s.parts.filter(([id]) => id !== "challenge" || tasks.length > 0).map(([id, name]) => <li key={id}><a href={`#in-${id}`} className="inline-block py-1 text-soft underline-offset-4 hover:text-ink hover:underline">{name}</a></li>)}</ul>
                </div>
              ))}
            </nav>
            <Part id="intuition"><div className="prose-lesson"><Paragraphs items={l.intuition} /></div></Part>
            <Part id="picture">
              <div className="space-y-8">
                {l.picture.map((p, i) => <figure key={i}><Diagram d={p.d} /><figcaption className="prose-lesson mt-3"><Rich>{p.say}</Rich></figcaption></figure>)}
              </div>
            </Part>
            <Part id="maths">
              <ol className="space-y-6">
                {l.maths.map((m, i) => <li key={i}><p className="prose-lesson"><Rich>{m.say}</Rich></p><div className="mt-2 rounded-lg bg-wash px-4 py-3 text-lg"><Tex block>{m.tex}</Tex></div></li>)}
              </ol>
            </Part>
            <Part id="experiments"><Experiments items={l.experiments.map((x) => ({ try: <Rich>{x.try}</Rich>, see: <Rich>{x.see}</Rich>, set: x.set }))} /></Part>
            {tasks.length > 0 && <Part id="challenge"><Challenges items={tasks} /></Part>}
            <Part id="hood">
              <div className="prose-lesson"><Paragraphs items={l.hood} /></div>
            </Part>
            {(l.code || hasCode(l.slug)) && (
              <Part id="code">
                {hasCode(l.slug) && <div className="prose-lesson"><p>The calculation behind the bench is a short program. Open it, move a control and watch the lime parts change. Then edit it and run your own version.</p><p><CodeButton /></p></div>}
                {l.code && <><p className={cn("prose-lesson", hasCode(l.slug) && "mt-6")}>The same idea in Python, as you would write it in a project:</p><pre className="mt-3 overflow-x-auto rounded-lg bg-bench p-4 font-mono text-[0.84rem] leading-relaxed text-bench-ink">{l.code}</pre></>}
              </Part>
            )}
            <Part id="practice"><div className="prose-lesson"><Paragraphs items={l.practice} /></div></Part>
            <Part id="check"><div className="mb-9"><Mastery slug={l.slug} /></div><Quiz slug={l.slug} questions={l.quiz.map((q) => ({ q: <Rich>{q.q}</Rich>, options: q.options.map((o, i) => <Rich key={i}>{o}</Rich>), answer: q.answer, why: <Rich>{q.why}</Rich> }))} /><div className="mt-10"><Exercises slug={l.slug} /></div></Part>
            <NextStep />
            <Part id="deeper"><div className="prose-lesson"><Paragraphs items={l.deeper} /></div></Part>
            <Part id="map"><ConnectionList slug={l.slug} plain /></Part>
          </div>
        </div>

        <nav aria-label="Neighbours in the order of the course" className="mt-16 grid gap-4 border-t pt-6 sm:grid-cols-2">
          {prev ? <Link href={`/learn/${prev.slug}`} className="group flex items-center gap-3 rounded-lg p-3 hover:bg-wash"><ArrowLeft className="size-5 shrink-0" /><span><span className="block text-sm text-soft">Before it in the course</span><span className="font-semibold">{prev.title}</span></span></Link> : <span />}
          {next && <Link href={`/learn/${next.slug}`} className="group flex items-center justify-end gap-3 rounded-lg p-3 text-right hover:bg-wash"><span><span className="block text-sm text-soft">After it in the course</span><span className="font-semibold">{next.title}</span></span><ArrowRight className="size-5 shrink-0" /></Link>}
        </nav>
      </article>
    </LabProvider>
  );
}

function Part({ id, children }: { id: PartId; children: React.ReactNode }) {
  return (
    <section id={`in-${id}`} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="mb-4 text-2xl font-bold tracking-tight">{PARTS.find((p) => p.id === id)!.name}</h2>
      {children}
    </section>
  );
}
