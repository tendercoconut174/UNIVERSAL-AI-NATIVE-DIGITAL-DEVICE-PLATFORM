import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Exam } from "@/components/exam";
import { Crumbs } from "@/components/tally";
import { DOMAINS } from "@/domains";
import { keyOf } from "@/domains/compile";
import type { ExamLesson } from "@/lib/exam";
import { sharing } from "@/lib/site";
import { worldOf, type In } from "../../../../of";

export const dynamicParams = false;
export const generateStaticParams = () => DOMAINS.flatMap((d) => d.courses.map((c) => ({ domain: d.id, course: c.id })));

export async function generateMetadata(p: In<{ course: string }>): Promise<Metadata> {
  const [{ domain }, { course }] = [await worldOf(p), await p.params];
  const c = domain.courses.find((x) => x.id === course);
  return c ? sharing(`${c.title} exam`, "Mastery exam: sampled across every chapter, no hints.", `/${domain.id}/courses/${c.id}/exam`) : {};
}

const STOP = new Set("the a an and or of to in is are that it its with for from as by on be this which when what how".split(" "));
const keywords = (text: string) => [...new Set(text.toLowerCase().replace(/[^a-z0-9 -]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w)))].slice(0, 6);

export default async function ExamPage(p: In<{ course: string }>) {
  const { domain } = await worldOf(p);
  const { course } = await p.params;
  const c = domain.courses.find((x) => x.id === course);
  if (!c) notFound();
  const lessons: ExamLesson[] = c.lessons.map((lesson) => {
    const calc = domain.exercises.calculations[lesson.slug];
    const words = lesson.idea?.words ?? [];
    return {
      slug: keyOf(domain, lesson.slug),
      title: lesson.title,
      chapter: lesson.chapter ?? c.title,
      href: `/${domain.id}/learn/${lesson.slug}`,
      quiz: lesson.quiz,
      calculations: calc ? calc.sets.map((set) => ({ ask: calc.ask(...set), answer: calc.answer(...set), how: calc.how(...set) })) : [],
      ...(words.length >= 2 ? {
        explain: {
          ask: `Explain ${lesson.title.toLowerCase()} in your own words: what it is, and when it matters.`,
          points: words.slice(0, 4).map((w) => ({ label: w.term, any: [w.term, ...keywords(w.means)] })),
        },
      } : {}),
    };
  });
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
