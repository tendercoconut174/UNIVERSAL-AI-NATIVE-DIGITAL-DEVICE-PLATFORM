import { card, labCard, ownLessons, worlds } from "@/domains";
import type { Hit } from "@/lib/search";

export const dynamic = "force-static";
const PAGES = [
  ["map", "Knowledge map", "Every concept and what it builds on.", ["graph", "prerequisites", "order", "path"]],
  ["start", "Find your starting point", "A few short calculations show where you should begin.", ["placement", "test", "level", "skip"]],
  ["projects", "Projects", "Larger pieces of work with a result to show.", ["practice", "build"]],
  ["challenges", "Challenges", "Tasks without a recipe.", ["exercise", "task", "break"]],
  ["progress", "My progress", "What you have mastered, what comes next and your kept experiments.", ["mastery", "history", "experiments"]],
  ["resources", "Resources", "Glossary, notation and what to read next.", ["glossary", "words", "terms", "reading", "books"]],
  ["paths", "Learning paths", "Short routes for a goal.", ["route", "goal", "plan"]],
  ["labs", "Interactive labs", "Every simulation in one place.", ["lab", "simulation", "bench", "playground"]],
  ["courses", "Courses", "The courses of this subject, in order.", ["course", "curriculum", "syllabus"]],
] as const;
/** One line, however long the original was. The search list is a signpost, not the page. */
const brief = (text: string) => (text.length > 110 ? `${text.slice(0, 107).trimEnd()}…` : text);
/** Everything that can be found: lessons, labs, courses, projects, challenges, glossary terms and the pages around them. Fetched when somebody opens the search. */
export const GET = () => Response.json(worlds().flatMap((w): Hit[] => {
  const at = { domain: w.domain.short, home: w.domain.id };
  const id = w.domain.id;
  return [
    { slug: id, title: w.domain.title, summary: w.domain.promise, also: [w.domain.short, "subject", "domain"], href: `/${id}`, ...at },
    ...w.domain.courses.map((c): Hit => ({ slug: `${id}/course:${c.id}`, title: c.title, summary: brief(c.promise), also: ["course"], href: `/${id}/courses/${c.id}`, kind: "Course", ...at })),
    ...ownLessons(w).map((e) => ({ ...card(w, e), ...at })),
    ...[...w.labs.values()].map((e) => ({ ...labCard(w, e), ...at })),
    ...w.domain.projects.map((p): Hit => ({ slug: `${id}/project:${p.slug}`, title: p.title, summary: brief(p.brief), also: ["project", "build"], href: `/${id}/projects#${p.slug}`, kind: "Project", ...at })),
    ...w.challenges.map((c): Hit => ({ slug: `${id}/challenge:${c.id}`, title: c.title, summary: brief(c.task), also: ["challenge", c.kind === "break" ? "break it" : "reach the goal"], href: `/${id}/learn/${c.name}#in-challenge`, kind: "Challenge", ...at })),
    ...w.domain.resources.glossary.map((g): Hit => ({ slug: `${id}/term:${g.term}`, title: g.term, summary: brief(g.means), also: [], href: `/${id}/learn/${g.slug}`, kind: "Glossary", ...at })),
    ...PAGES.map(([p, title, summary, also]): Hit => ({ slug: `${id}/${p}`, title, summary, also: [...also], href: `/${id}/${p}`, ...at })),
  ];
}));
