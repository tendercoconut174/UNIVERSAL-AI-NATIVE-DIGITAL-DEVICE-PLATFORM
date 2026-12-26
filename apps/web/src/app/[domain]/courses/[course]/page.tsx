import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonList, PathProgress } from "@/components/lesson-list";
import { card, DOMAINS, ownLessons } from "@/domains";
import { keyOf } from "@/domains/compile";
import { worldOf, type In } from "../../../of";

export const dynamicParams = false;
export const generateStaticParams = () => DOMAINS.flatMap((d) => d.courses.map((c) => ({ domain: d.id, course: c.id })));

export async function generateMetadata(p: In<{ course: string }>): Promise<Metadata> {
  const [{ domain }, { course }] = [await worldOf(p), await p.params];
  const c = domain.courses.find((x) => x.id === course);
  return { title: c?.title, description: c?.promise };
}

export default async function CoursePage(p: In<{ course: string }>) {
  const w = await worldOf(p);
  const { course } = await p.params;
  const { domain } = w;
  const n = domain.courses.findIndex((x) => x.id === course);
  if (n < 0) notFound();
  const c = domain.courses[n];
  const [before, after] = [domain.courses[n - 1], domain.courses[n + 1]];
  const to = (x: typeof c) => <Link className="text-ink underline underline-offset-4" href={`/${domain.id}/courses/${x.id}`}>{x.title}</Link>;
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="text-soft"><Link href={`/${domain.id}/courses`} className="hover:text-ink hover:underline">Course {n + 1} of {domain.courses.length}</Link></p>
      <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">{c.title}</h1>
      <p className="mt-4 mb-8 max-w-2xl text-xl text-soft">{c.promise}</p>
      <PathProgress slugs={c.lessons.map((l) => keyOf(domain, l.slug))} />
      <h2 className="mt-10 font-semibold">At the end you can</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">{c.goals.map((g) => <li key={g}>{g}</li>)}</ul>
      <div className="mt-10"><LessonList cards={ownLessons(w).filter((e) => e.course === c.id).map((e) => card(w, e))} /></div>
      <p className="mt-10 border-t pt-6 text-soft">{before && <>Comes after {to(before)}. </>}{after && <>Leads to {to(after)}.</>}</p>
    </div>
  );
}
