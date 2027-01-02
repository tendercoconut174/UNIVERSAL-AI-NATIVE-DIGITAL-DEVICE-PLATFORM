import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Exam } from "@/components/exam";
import { Crumbs } from "@/components/tally";
import { DOMAINS } from "@/domains";
import { examLessons } from "@/server/exam-lessons";
import { sharing } from "@/lib/site";
import { worldOf, type In } from "../../../../of";

export const dynamicParams = false;
export const generateStaticParams = () => DOMAINS.flatMap((d) => d.courses.map((c) => ({ domain: d.id, course: c.id })));

export async function generateMetadata(p: In<{ course: string }>): Promise<Metadata> {
  const [{ domain }, { course }] = [await worldOf(p), await p.params];
  const c = domain.courses.find((x) => x.id === course);
  return c ? sharing(`${c.title} exam`, "Mastery exam: sampled across every chapter, no hints.", `/${domain.id}/courses/${c.id}/exam`) : {};
}

export default async function ExamPage(p: In<{ course: string }>) {
  const { domain } = await worldOf(p);
  const { course } = await p.params;
  const c = domain.courses.find((x) => x.id === course);
  if (!c) notFound();
  const lessons = examLessons(domain.id, c.id) ?? [];
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Crumbs trail={[[domain.title, `/${domain.id}`], ["Courses", `/${domain.id}/courses`], [c.title, `/${domain.id}/courses/${c.id}`]]}>Exam</Crumbs>
      <h1 className="mt-1 text-4xl font-bold tracking-tight">{c.title} exam</h1>
      <div className="mt-6">
        <Exam domain={domain.id} course={c.id} title={c.title} lessons={lessons} />
      </div>
    </div>
  );
}
