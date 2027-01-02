import { DOMAINS } from "../domains/index.ts";
import { keyOf } from "../domains/compile.ts";
import type { ExamLesson } from "../lib/exam.ts";

/**
 * The exam item bank for one course, built from authored lessons.
 * Shared by the exam page (which renders a form) and the recorded-exam
 * endpoint (which rebuilds the same form server-side and scores it),
 * so the form a learner sat and the form the server marks cannot drift.
 */

const STOP = new Set("the a an and or of to in is are that it its with for from as by on be this which when what how".split(" "));
const keywords = (text: string) => [...new Set(text.toLowerCase().replace(/[^a-z0-9 -]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w)))].slice(0, 6);

export interface CourseRef { domain: string; domainTitle: string; course: string; courseTitle: string }

export function courseRef(domainId: string, courseId: string): CourseRef | null {
  const domain = DOMAINS.find((d) => d.id === domainId);
  const course = domain?.courses.find((c) => c.id === courseId);
  return domain && course
    ? { domain: domain.id, domainTitle: domain.title, course: course.id, courseTitle: course.title }
    : null;
}

export function examLessons(domainId: string, courseId: string): ExamLesson[] | null {
  const domain = DOMAINS.find((d) => d.id === domainId);
  const c = domain?.courses.find((x) => x.id === courseId);
  if (!domain || !c) return null;
  return c.lessons.map((lesson) => {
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
}
