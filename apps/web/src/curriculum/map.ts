import { LESSONS, level } from "./index.ts";
import { CHALLENGES } from "./challenges.ts";
import { CONNECTIONS } from "./connections.ts";
import { CALCULATIONS, CODE_TASKS, PREDICTIONS, type Kind } from "./exercises.ts";
import { WORKSHOPS } from "./workshops.ts";

/** One place on the knowledge map: a lesson, a laboratory or a skill to practise on real work. */
export interface Place {
  slug: string; title: string; kind: "lesson" | "lab" | "skill"; group: string; href: string;
  needs: string[];
  /** The ways in which somebody can show here that they have understood. Empty for labs, where doing is what counts. */
  shows: Kind[];
  /** The lesson that a mistake of this kind points back to. */
  leans: Partial<Record<Kind, string>>;
}
const shows = (slug: string): Kind[] => ["questions", ...(CALCULATIONS[slug] ? ["calculation" as const] : []), ...(PREDICTIONS[slug] ? ["prediction" as const] : []), ...(CODE_TASKS[slug] ? ["code" as const] : []), ...(CHALLENGES.some((c) => c.slug === slug) ? ["challenge" as const] : [])];
const leans = (slug: string): Place["leans"] => Object.fromEntries(([["calculation", CALCULATIONS], ["prediction", PREDICTIONS], ["code", CODE_TASKS]] as const).flatMap(([k, all]) => (all[slug]?.leans ? [[k, all[slug].leans]] : [])));
const needs = (slug: string) => Object.keys(CONNECTIONS[slug]?.needs ?? {});

/** In teaching order: whatever a place needs stands before it. */
export const PLACES: Place[] = [
  ...LESSONS.map((l): Place => ({ slug: l.slug, title: l.title, kind: "lesson", group: level(l.level)!.title, href: `/learn/${l.slug}`, needs: l.needs, shows: shows(l.slug), leans: leans(l.slug) })),
  ...WORKSHOPS.map((w): Place => ({ slug: `lab-${w.slug}`, title: w.title, kind: "lab", group: "Laboratories", href: `/labs/${w.slug}`, needs: needs(`lab-${w.slug}`), shows: [], leans: {} })),
  { slug: "lab-clinic", title: "Model clinic", kind: "skill", group: "Engineering skills", href: "/labs/clinic", needs: needs("lab-clinic"), shows: [], leans: {} },
  { slug: "workbench", title: "Model workbench", kind: "skill", group: "Engineering skills", href: "/playground/workbench", needs: needs("workbench"), shows: [], leans: {} },
];
const at = new Map(PLACES.map((p) => [p.slug, p]));
export const place = (slug: string) => at.get(slug);
