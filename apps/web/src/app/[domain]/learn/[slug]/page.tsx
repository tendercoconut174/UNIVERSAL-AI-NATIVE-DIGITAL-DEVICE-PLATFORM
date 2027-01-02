import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { Challenges } from "@/components/challenge";
import { CodeButton } from "@/components/code-button";
import { Diagram } from "@/components/diagram";
import { Mastery } from "@/components/exercises";
import { ConnectionList, WhereYouAre } from "@/components/guide";
import { Experiments } from "@/components/experiments";
import { LessonAround, LessonPlace } from "@/components/lesson-place";
import { LessonSteps } from "@/components/lesson-steps";
import { Quiz } from "@/components/quiz";
import { Crumbs } from "@/components/tally";
import { Paragraphs, Rich, Tex } from "@/components/text";
import { LessonIdea, Sheet } from "@/components/lesson-idea";
import { ownLessons, world, worlds } from "@/domains";
import { keyOf } from "@/domains/compile";
import { Exercises, Lab } from "@/domains/part";
import { LabProvider } from "@/labs/kit/params";
import { spotOf, worldOf, type In } from "../../../of";
import { misconceptionTag } from "@/lib/misconceptions";
import { deriveBeats, misconceptionResponse, quizHints } from "@/lib/tutor";
import { Tutor } from "@/components/tutor";
import { GeneratedPractice } from "@/components/generated-practice";
import { sharing } from "@/lib/site";
import { CopyCode, ReadingProgress } from "@/components/lesson-tools";
import { LabFrame } from "@/components/lab-frame";

export const dynamicParams = false;
export const generateStaticParams = () => worlds().flatMap((w) => [...w.lessons.keys()].map((slug) => ({ domain: w.domain.id, slug })));

export async function generateMetadata(p: In<{ slug: string }>): Promise<Metadata> {
  const e = (await worldOf(p)).lessons.get((await p.params).slug);
  // A shared lesson has several addresses. Its own domain has the main one.
  return e ? sharing(e.lesson.title, e.lesson.summary, `/${e.owner.id}/learn/${e.lesson.slug}`) : {};
}

export default async function LessonPage(p: In<{ slug: string }>) {
  const w = await worldOf(p);
  const e = w.lessons.get((await p.params).slug);
  if (!e) notFound();
  const { lesson: l, key, owner } = e;
  const shared = owner !== w.domain;
  const course = owner.courses.find((c) => c.id === e.course)!;
  const tasks = world(owner.id)!.challenges.filter((c) => c.slug === key);
  const spot = spotOf(w, e, l.slug);
  const at = `/${w.domain.id}`;
  // A shared lesson has no neighbours here. It leads back to what it was opened for.
  const following = shared ? undefined : ownLessons(w)[e.at + 1]?.lesson;
  const n = owner.courses.indexOf(course);
  const after = owner.courses[n + 1];
  const user = shared ? w.places.find((x) => x.home === w.domain.id && x.kind === "lesson" && x.needs.includes(key)) : undefined;
  const next = following ? { title: following.title, href: `${at}/learn/${following.slug}` } : user ? { title: user.title, href: user.href } : null;
  const back = shared ? { title: w.domain.title, href: at } : { title: course.title, href: `${at}/courses/${course.id}` };

  const lessons = course.lessons.map((x) => keyOf(owner, x.slug));
  const chapters = Object.fromEntries(course.lessons.flatMap((x) => (x.chapter ? [[keyOf(owner, x.slug), x.chapter]] : [])));
  const onward = after ? { label: "Next course", title: after.title, href: `${at}/courses/${after.id}` } : { label: "Next", title: "Build a project", href: `${at}/projects` };
  const previous = shared ? undefined : ownLessons(w)[e.at - 1]?.lesson;

  return (
    <LabProvider spot={spot}>
      <ReadingProgress />
      <article className="mx-auto max-w-[90rem] px-4 sm:px-6">
        <header className="pt-5">
          <Crumbs trail={[[w.domain.title, at], ...(shared ? [[`Shared with ${owner.title}`, `/${owner.id}`] as [string, string]] : course.title === w.domain.title ? [] : [[course.title, back.href] as [string, string]])]} />
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{l.title}</h1>
          <LessonPlace slug={key} minutes={l.minutes} line={l.summary} course={shared ? undefined : { title: course.title, href: back.href, lessons, chapters }} />
        </header>
        <Tutor slug={key} domain={w.domain.id} lesson={l.slug} beats={deriveBeats({
          lesson: l,
          kinds: ["questions", ...(owner.exercises.calculations[l.slug] ? ["calculation" as const] : []), ...(owner.exercises.predictions[l.slug] ? ["prediction" as const] : []), ...(owner.exercises.code[l.slug] ? ["code" as const] : []), ...(tasks.length ? ["challenge" as const] : [])],
          prediction: owner.exercises.predictions[l.slug],
          challenges: tasks.length,
        })} />
        <LessonSteps
          slug={key} next={next} back={back}
          course={shared ? undefined : { title: course.title, href: back.href, lessons, goals: course.goals, after: onward }}
          bench={
            <LabFrame instruction={<Rich>{l.bench}</Rich>} guidedHref="#try">
              <Lab domain={owner.id} name={l.slug} />
            </LabFrame>
          }
          idea={
            <div className="space-y-8">
              {l.idea ? <LessonIdea lesson={l} idea={l.idea} /> : <>
                <div className="prose-lesson"><Paragraphs items={l.intuition} /></div>
                {l.picture.map((x, i) => <figure key={i}><Diagram d={x.d} /><figcaption className="prose-lesson mt-3"><Rich>{x.say}</Rich></figcaption></figure>)}
              </>}
              <WhereYouAre slug={key} />
            </div>
          }
          experiments={<div id="in-experiments" className="scroll-mt-20"><Experiments items={l.experiments.map((x) => ({ try: <Rich>{x.try}</Rich>, see: <Rich>{x.see}</Rich>, set: x.set }))} /></div>}
          how={
            <div className="space-y-12">
              {l.detail && <Part title="Step by step"><div className="prose-lesson"><Paragraphs items={l.hood} /></div></Part>}
              <Part title="The maths">
                <ol className="space-y-6">{l.maths.map((m, i) => (
                  <li key={i}>
                    <p className="prose-lesson"><Rich>{m.say}</Rich></p><div className="mt-2 rounded-lg bg-wash px-4 py-3 text-lg"><Tex block>{m.tex}</Tex></div>
                    {m.where && <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">{m.where.map(([s, means]) => <Fragment key={s}><dt><Tex>{s}</Tex></dt><dd className="text-soft"><Rich>{means}</Rich></dd></Fragment>)}</dl>}
                  </li>
                ))}</ol>
              </Part>
              {!l.detail && <Part title="Under the hood"><div className="prose-lesson"><Paragraphs items={l.hood} /></div></Part>}
              {l.code && <Part title={(!/^import /.test(l.code) && owner.examples) || "In Python"}><div className="mb-2 flex justify-end"><span className="bench rounded-md bg-bench p-1"><CopyCode code={l.code} /></span></div><pre className="overflow-x-auto rounded-lg bg-bench p-4 font-mono text-[0.84rem] leading-relaxed whitespace-pre-wrap text-bench-ink [overflow-wrap:anywhere]">{l.code}</pre></Part>}
              {l.detail && <>
                <Part title="Good to know" expandable><div className="prose-lesson"><Paragraphs items={l.deeper} /></div></Part>
                {l.detail.compare && <Part title="Which method when" expandable><Sheet {...l.detail.compare} /></Part>}
                <Part title="When to use it"><List items={l.detail.use} /><h3 className="mt-6 mb-2 text-lg font-bold">When not to</h3><List items={l.detail.avoid} /></Part>
                <Part title="What goes wrong"><dl className="space-y-4">{l.detail.mistakes.map((m) => <div key={m.see}><dt className="font-semibold"><Rich>{m.see}</Rich></dt><dd className="prose-lesson mt-1"><Rich>{m.fix}</Rich></dd></div>)}</dl></Part>
              </>}
              <Part title="In practice"><div className="prose-lesson"><Paragraphs items={l.practice} /></div></Part>
            </div>
          }
          check={
            <section id="in-check" className="scroll-mt-20">
              <h2 className="text-2xl font-bold tracking-tight">{l.quiz.length === 1 ? "One quick question" : `${l.quiz.length} quick questions`}</h2>
              <p className="mt-1 mb-7 text-soft">Only to help you remember. You can skip them and finish the lesson.</p>
              <Quiz slug={key} questions={l.quiz.map((q, item) => ({ q: <Rich>{q.q}</Rich>, options: q.options.map((o, i) => <Rich key={i}>{o}</Rich>), answer: q.answer, why: <Rich>{q.why}</Rich>, tags: q.options.map((o, choice) => choice === q.answer ? undefined : misconceptionTag({ slug: key, item, choice, option: o, why: q.why, mistakes: l.detail?.mistakes, terms: l.idea?.words.map((w) => w.term) })),
                hints: quizHints({ why: q.why, mistakes: l.detail?.mistakes, terms: l.idea?.words.map((w) => w.term) }),
                replies: q.options.map((o, choice) => choice === q.answer ? undefined : misconceptionResponse(misconceptionTag({ slug: key, item, choice, option: o, why: q.why, mistakes: l.detail?.mistakes, terms: l.idea?.words.map((w) => w.term) }), { mistakes: l.detail?.mistakes, title: l.title })),
              }))} />
              <div id="in-generated-practice" className="scroll-mt-20">
                <GeneratedPractice domain={w.domain.id} slug={key} lesson={l.slug} />
              </div>
            </section>
          }
          more={
            <div className="space-y-12">
              <Part title="Practise more"><Mastery slug={key} /></Part>
              {tasks.length > 0 && <div id="in-challenge" className="scroll-mt-20"><Part title={tasks.length === 1 ? "Challenge" : "Challenges"}><Challenges items={tasks} /></Part></div>}
              <Exercises domain={owner.id} name={l.slug} slug={key} />
              {spot.code && <Part title="The program behind the bench"><div className="prose-lesson"><p>Open it, move a control and watch the lime parts change. Then edit it and run your own version.</p><p><CodeButton /></p></div></Part>}
              {!l.detail && <Part title="Go deeper"><div className="prose-lesson"><Paragraphs items={l.deeper} /></div></Part>}
              <Part title="On the map"><ConnectionList slug={key} plain /></Part>
            </div>
          }
        />
        <LessonAround slug={key} before={previous ? { title: previous.title, href: `${at}/learn/${previous.slug}` } : null} after={next ? { ...next, label: "Next lesson" } : shared ? { ...back, label: "Back to" } : onward} />
      </article>
    </LabProvider>
  );
}

const List = ({ items }: { items: string[] }) => <ul className="prose-lesson list-disc space-y-2 pl-5">{items.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ul>;
const Part = ({ title, children, expandable }: { title: string; children: React.ReactNode; expandable?: boolean }) => expandable
  ? <details className="group rounded-2xl border bg-sheet px-5 py-4"><summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-xl font-bold tracking-tight [&::-webkit-details-marker]:hidden">{title}<span className="text-sm font-semibold text-soft group-open:hidden">Show</span><span className="hidden text-sm font-semibold text-soft group-open:inline">Hide</span></summary><div className="mt-4">{children}</div></details>
  : <section><h2 className="mb-4 text-2xl font-bold tracking-tight">{title}</h2>{children}</section>;
