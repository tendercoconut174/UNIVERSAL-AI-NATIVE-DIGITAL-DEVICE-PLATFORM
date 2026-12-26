import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonList, PathProgress } from "@/components/lesson-list";
import { card, level, LEVELS } from "@/curriculum";

export const dynamicParams = false;
export const generateStaticParams = () => LEVELS.map((l) => ({ id: l.id }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const l = level((await params).id);
  return { title: l?.title, description: l?.promise };
}

export default async function LevelPage({ params }: { params: Promise<{ id: string }> }) {
  const l = level((await params).id);
  if (!l) notFound();
  const n = LEVELS.indexOf(l);
  const [before, after] = [LEVELS[n - 1], LEVELS[n + 1]];
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="text-soft">Level {n + 1} of {LEVELS.length}</p>
      <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">{l.title}</h1>
      <p className="mt-4 mb-8 max-w-2xl text-xl text-soft">{l.promise}</p>
      <PathProgress slugs={l.lessons.map((x) => x.slug)} />
      <div className="mt-10"><LessonList cards={l.lessons.map((x) => card({ ...x, level: l.id }))} /></div>
      <p className="mt-10 border-t pt-6 text-soft">
        {before && <>Comes after <Link className="text-ink underline underline-offset-4" href={`/level/${before.id}`}>{before.title}</Link>. </>}
        {after && <>Leads to <Link className="text-ink underline underline-offset-4" href={`/level/${after.id}`}>{after.title}</Link>.</>}
      </p>
    </div>
  );
}
