import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Challenges } from "@/components/challenge";
import { CodeButton } from "@/components/code-button";
import { Diagram } from "@/components/diagram";
import { Mastery } from "@/components/exercises";
import { ConnectionList, NextStep, WhereYouAre } from "@/components/guide";
import { Experiments } from "@/components/experiments";
import { Quiz } from "@/components/quiz";
import { Paragraphs, Rich, Tex } from "@/components/text";
import { ownLessons, world, worlds } from "@/domains";
import { Exercises, Lab } from "@/domains/part";
import { LabProvider } from "@/labs/kit/params";
import { cn } from "@/lib/utils";
import { spotOf, worldOf, type In } from "../../../of";

export const dynamicParams = false;
export const generateStaticParams = () => worlds().flatMap((w) => [...w.lessons.keys()].map((slug) => ({ domain: w.domain.id, slug })));

export async function generateMetadata(p: In<{ slug: string }>): Promise<Metadata> {
  const e = (await worldOf(p)).lessons.get((await p.params).slug);
  // A shared lesson has several addresses. Its own domain has the main one.
  return { title: e?.lesson.title, description: e?.lesson.summary, alternates: { canonical: `/${e?.owner.id}/learn/${e?.lesson.slug}` } };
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

export default async function LessonPage(p: In<{ slug: string }>) {
  const w = await worldOf(p);
  const e = w.lessons.get((await p.params).slug);
  if (!e) notFound();
  const { lesson: l, key, owner } = e;
  const shared = owner !== w.domain;
  const course = owner.courses.find((c) => c.id === e.course)!;
  const tasks = world(owner.id)!.challenges.filter((c) => c.slug === key);
  const spot = spotOf(w, e, l.slug);
  // A shared lesson has no neighbours here: the map says what comes next.
  const [prev, next] = shared ? [] : [ownLessons(w)[e.at - 1]?.lesson, ownLessons(w)[e.at + 1]?.lesson];

  return (
    <LabProvider spot={spot}>
      <article className="mx-auto max-w-[90rem] px-4 sm:px-6">
        <header className="py-6 lg:py-7">
          <p className="text-sm text-soft"><Link href={`/${owner.id}/courses/${course.id}`} className="hover:text-ink hover:underline">{course.title}</Link>, {shared ? <>a lesson shared with <Link href={`/${owner.id}`} className="hover:text-ink hover:underline">{owner.title}</Link>. What you learn here counts in both</> : <>lesson {course.lessons.indexOf(l) + 1} of {course.lessons.length}</>} · {l.minutes} min</p>
          <h1 className="mt-1.5 text-4xl font-bold tracking-tight">{l.title}</h1>
          <p className="mt-2 max-w-3xl text-lg text-soft">{l.summary}</p>
          <WhereYouAre slug={key} />
        </header>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
          <section id="bench" aria-label="Lab" className="bench -mx-4 scroll-mt-20 bg-bench p-4 text-bench-ink sm:mx-0 sm:rounded-2xl sm:p-6 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto">
            <p className="mb-4 text-[0.95rem]"><Rich>{l.bench}</Rich></p>
            <Lab domain={owner.id} name={l.slug} />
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
            {(l.code || spot.code) && (
              <Part id="code">
                {spot.code && <div className="prose-lesson"><p>The calculation behind the bench is a short program. Open it, move a control and watch the lime parts change. Then edit it and run your own version.</p><p><CodeButton /></p></div>}
                {l.code && <><p className={cn("prose-lesson", spot.code && "mt-6")}>The same idea in Python, as you would write it in a project:</p><pre className="mt-3 overflow-x-auto rounded-lg bg-bench p-4 font-mono text-[0.84rem] leading-relaxed text-bench-ink">{l.code}</pre></>}
              </Part>
            )}
            <Part id="practice"><div className="prose-lesson"><Paragraphs items={l.practice} /></div></Part>
            <Part id="check"><div className="mb-9"><Mastery slug={key} /></div><Quiz slug={key} questions={l.quiz.map((q) => ({ q: <Rich>{q.q}</Rich>, options: q.options.map((o, i) => <Rich key={i}>{o}</Rich>), answer: q.answer, why: <Rich>{q.why}</Rich> }))} /><div className="mt-10"><Exercises domain={owner.id} name={l.slug} slug={key} /></div></Part>
            <NextStep />
            <Part id="deeper"><div className="prose-lesson"><Paragraphs items={l.deeper} /></div></Part>
            <Part id="map"><ConnectionList slug={key} plain /></Part>
          </div>
        </div>

        <nav aria-label="Neighbours in the order of the course" className="mt-16 grid gap-4 border-t pt-6 empty:hidden sm:grid-cols-2">
          {prev ? <Link href={`/${w.domain.id}/learn/${prev.slug}`} className="group flex items-center gap-3 rounded-lg p-3 hover:bg-wash"><ArrowLeft className="size-5 shrink-0" /><span><span className="block text-sm text-soft">Before it in the course</span><span className="font-semibold">{prev.title}</span></span></Link> : next && <span />}
          {next && <Link href={`/${w.domain.id}/learn/${next.slug}`} className="group flex items-center justify-end gap-3 rounded-lg p-3 text-right hover:bg-wash"><span><span className="block text-sm text-soft">After it in the course</span><span className="font-semibold">{next.title}</span></span><ArrowRight className="size-5 shrink-0" /></Link>}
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
