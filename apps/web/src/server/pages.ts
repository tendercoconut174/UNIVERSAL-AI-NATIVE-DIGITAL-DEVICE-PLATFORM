import { DOMAINS, world } from "../domains/index.ts";

/** What an address shows. A course is named by its subject and its own name, such as "ai/foundations". */
export interface Page { path: string; course: string | null; lesson: string | null }

const LISTS = new Set(["challenges", "courses", "labs", "map", "paths", "progress", "projects", "resources", "start"]);

/** Only real pages are counted, so nobody can fill the database with invented addresses. */
export function pageAt(path: string): Page | null {
  const plain: Page = { path, course: null, lesson: null };
  if (path === "/" || path === "/progress" || path === "/privacy") return plain;
  const [, id, kind, name, ...more] = path.split("/");
  const w = world(id);
  if (!w || more.length) return null;
  if (kind === undefined) return plain;
  if (name === undefined) return LISTS.has(kind) ? plain : null;
  if (kind === "labs") return w.labs.has(name) ? plain : null;
  if (kind === "courses") return w.domain.courses.some((c) => c.id === name) ? { ...plain, course: `${id}/${name}` } : null;
  if (kind !== "learn") return null;
  // A lesson shared with another subject counts for the course that it comes from.
  const e = w.lessons.get(name);
  return e ? { path, course: `${e.owner.id}/${e.course}`, lesson: e.lesson.slug } : null;
}

export interface CourseInfo { id: string; title: string; subject: string; lessons: { slug: string; title: string }[] }
export const COURSES: CourseInfo[] = DOMAINS.flatMap((d) => d.courses.map((c) => ({ id: `${d.id}/${c.id}`, title: c.title, subject: d.title, lessons: c.lessons.map(({ slug, title }) => ({ slug, title })) })));
