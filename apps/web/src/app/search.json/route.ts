import { card, labCard, ownLessons, worlds } from "@/domains";

export const dynamic = "force-static";
export interface Hit { slug: string; title: string; summary: string; also: string[]; href: string; domain: string; home: string }
const PAGES = [
  ["map", "Knowledge map", "Every concept and what it builds on.", ["graph", "prerequisites", "order", "path"]],
  ["start", "Find your starting point", "A few short calculations show where you should begin.", ["placement", "test", "level", "skip"]],
  ["projects", "Projects", "Larger pieces of work with a result to show.", ["practice", "build"]],
  ["challenges", "Challenges", "Tasks without a recipe.", ["exercise", "task", "break"]],
  ["progress", "My progress", "What you have mastered, what comes next and your kept experiments.", ["mastery", "history", "experiments"]],
] as const;
/** Everything that can be found. Fetched when somebody opens the search. */
export const GET = () => Response.json(worlds().flatMap((w): Hit[] => {
  const at = { domain: w.domain.short, home: w.domain.id };
  return [
    { slug: w.domain.id, title: w.domain.title, summary: w.domain.promise, also: [w.domain.short, "subject", "domain"], href: `/${w.domain.id}`, ...at },
    ...ownLessons(w).map((e) => ({ ...card(w, e), ...at })),
    ...[...w.labs.values()].map((e) => ({ ...labCard(w, e), ...at })),
    ...PAGES.map(([p, title, summary, also]) => ({ slug: `${w.domain.id}/${p}`, title, summary, also: [...also], href: `/${w.domain.id}/${p}`, ...at })),
  ];
}));
