import type { Metadata } from "next";
import Link from "next/link";
import { LessonList, PathProgress } from "@/components/lesson-list";
import { card, lesson, LEVELS, PATHS } from "@/curriculum";

export const metadata: Metadata = { title: "Learning paths", description: "Short routes for a goal, or all six levels in order." };

export default function PathsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Learning paths</h1>
      <p className="mt-4 max-w-2xl text-xl text-soft">Pick a goal. Each path holds everything the goal builds on, in an order that prepares every step, and nothing else. Skip what you know with the <Link href="/start" className="text-ink underline underline-offset-4 hover:text-brand">starting check</Link>, or see the paths on the <Link href="/map" className="text-ink underline underline-offset-4 hover:text-brand">knowledge map</Link>.</p>
      <div className="mt-12 grid gap-12 lg:grid-cols-3">
        {PATHS.map((p) => (
          <section key={p.id} id={p.id}>
            <h2 className="text-2xl font-bold tracking-tight">{p.title}</h2>
            <p className="mt-2 mb-5 text-soft lg:min-h-12">{p.who}</p>
            <PathProgress slugs={p.slugs} path={p.id} />
            <div className="mt-6"><LessonList compact cards={p.slugs.map((s) => card(lesson(s)!))} /></div>
          </section>
        ))}
      </div>
      <h2 className="mt-20 text-3xl font-bold tracking-tight">The full course</h2>
      {LEVELS.map((l, i) => (
        <section key={l.id} className="mt-12">
          <h3 className="text-xl font-bold"><Link href={`/level/${l.id}`} className="hover:text-brand">{i + 1}. {l.title}</Link></h3>
          <p className="mt-1 mb-5 text-soft">{l.promise}</p>
          <LessonList cards={l.lessons.map((x) => card({ ...x, level: l.id }))} />
        </section>
      ))}
    </div>
  );
}
