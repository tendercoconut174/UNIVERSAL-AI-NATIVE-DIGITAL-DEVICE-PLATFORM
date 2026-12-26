/** How the lessons hang together. Works on any list with `slug` and `needs`, in teaching order. */
export interface Topic { slug: string; needs?: string[] }

/** Lessons that name this one as a prerequisite. */
export const leadsTo = (all: Topic[], slug: string): string[] => all.filter((t) => t.needs?.includes(slug)).map((t) => t.slug);
/** Everything a lesson builds on, directly or not, in teaching order. */
export function basis(all: Topic[], slug: string): string[] {
  const by = new Map(all.map((t) => [t.slug, t]));
  const found = new Set<string>();
  const visit = (s: string) => by.get(s)?.needs?.forEach((n) => { if (!found.has(n)) { found.add(n); visit(n); } });
  visit(slug);
  return all.filter((t) => found.has(t.slug)).map((t) => t.slug);
}
/** Everything that builds on a lesson, directly or not. */
export function reach(all: Topic[], slug: string): string[] {
  const found = new Set([slug]);
  for (const t of all) if (t.needs?.some((n) => found.has(n))) found.add(t.slug);
  found.delete(slug);
  return [...found];
}
/** Neighbours that are neither a prerequisite nor a follow-up: they share what they build on, or what is built on them. */
export function related(all: Topic[], slug: string, most = 3): string[] {
  const me = all.find((t) => t.slug === slug)!;
  const at = all.indexOf(me);
  const next = new Set(leadsTo(all, slug));
  const near = new Set(basis(all, slug));
  const score = (t: Topic) => 2 * (t.needs ?? []).filter((n) => me.needs?.includes(n)).length + leadsTo(all, t.slug).filter((s) => next.has(s)).length;
  return all
    .filter((t) => t !== me && !next.has(t.slug) && !near.has(t.slug) && score(t) > 0)
    .sort((a, b) => score(b) - score(a) || Math.abs(all.indexOf(a) - at) - Math.abs(all.indexOf(b) - at))
    .slice(0, most).map((t) => t.slug);
}
/** The first lessons whose prerequisites are all done. */
export const ready = (all: Topic[], done: ReadonlySet<string>): string[] => all.filter((t) => !done.has(t.slug) && (t.needs ?? []).every((n) => done.has(n))).map((t) => t.slug);

/** Columns by depth: a lesson stands right of everything it needs. Within a column, lines are kept short. */
export function layout(all: Topic[]): { slug: string; col: number; row: number }[] {
  const col = new Map<string, number>();
  for (const t of all) col.set(t.slug, Math.max(-1, ...(t.needs ?? []).map((n) => col.get(n) ?? -1)) + 1);
  const cols: string[][] = [];
  for (const t of all) (cols[col.get(t.slug)!] ??= []).push(t.slug);
  const needs = new Map(all.map((t) => [t.slug, t.needs ?? []]));
  const next = new Map(all.map((t) => [t.slug, leadsTo(all, t.slug)]));
  const most = Math.max(...cols.map((c) => c.length));
  const row = new Map<string, number>();
  const settle = (c: string[]) => c.forEach((s, i) => row.set(s, i + (most - c.length) / 2));
  cols.forEach(settle);
  const mean = (v: number[], or: number) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : or);
  for (let turn = 0; turn < 8; turn++) for (const c of turn % 2 ? [...cols].reverse() : cols) {
    const pull = new Map(c.map((s) => [s, mean([...needs.get(s)!, ...next.get(s)!].map((n) => row.get(n)!), row.get(s)!)]));
    c.sort((a, b) => pull.get(a)! - pull.get(b)!);
    settle(c);
  }
  return all.map((t) => ({ slug: t.slug, col: col.get(t.slug)!, row: row.get(t.slug)! }));
}
