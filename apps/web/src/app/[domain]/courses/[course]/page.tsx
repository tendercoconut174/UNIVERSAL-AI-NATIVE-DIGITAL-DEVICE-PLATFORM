import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseOutline } from "@/components/course";
import { Crumbs } from "@/components/tally";
import { card, DOMAINS, ownLessons } from "@/domains";
import { worldOf, type In } from "../../../of";
import { sharing } from "@/lib/site";
import { briefFor } from "@/lib/capstone";

export const dynamicParams = false;
export const generateStaticParams = () => DOMAINS.flatMap((d) => d.courses.map((c) => ({ domain: d.id, course: c.id })));

export async function generateMetadata(p: In<{ course: string }>): Promise<Metadata> {
  const [{ domain }, { course }] = [await worldOf(p), await p.params];
  const c = domain.courses.find((x) => x.id === course);
  return c ? sharing(c.title, c.promise, `/${domain.id}/courses/${c.id}`) : {};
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
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Crumbs trail={[[domain.title, `/${domain.id}`], ["Courses", `/${domain.id}/courses`]]}>Course {n + 1} of {domain.courses.length}</Crumbs>
      <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">{c.title}</h1>
      <p className="mt-4 mb-8 max-w-2xl text-xl text-soft">{c.promise}</p>
      <CourseOutline goals={c.goals} rows={ownLessons(w).filter((e) => e.course === c.id).map((e) => { const { slug, title, summary, href } = card(w, e); return { slug, title, summary, href, minutes: e.lesson.minutes, chapter: e.lesson.chapter }; })} />
      <p className="mt-10 flex flex-wrap gap-3 border-t pt-6">
        <Link className="btn-quiet inline-flex min-h-11 items-center" href={`/${domain.id}/courses/${c.id}/exam`}>Mastery exam</Link>
        {briefFor(domain.id, c.id) && <Link className="btn-quiet inline-flex min-h-11 items-center" href={`/${domain.id}/courses/${c.id}/capstone`}>Capstone</Link>}
      </p>
      <p className="mt-6 text-soft">{before && <>Best after {to(before)}. </>}{after && <>Next course: {to(after)}.</>}</p>
    </div>
  );
}
