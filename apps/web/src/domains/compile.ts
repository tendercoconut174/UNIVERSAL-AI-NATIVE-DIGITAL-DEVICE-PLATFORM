import { basis } from "../lib/graph.ts";
import type { Challenge, Domain, Kind, Lesson, Links, Workshop } from "./types.ts";

/**
 * Turns the definitions of all domains into what the pages and the learning engine work with.
 * Nothing here knows any domain by name.
 */

/** One place on a knowledge map: a lesson, a laboratory or a skill to practise on real work. */
export interface Place {
  /** Its name in saved progress, unique across all domains. */
  slug: string;
  /** Its name in the address, unique within its domain. */
  name: string;
  /** The domain that it belongs to. */
  home: string;
  title: string; kind: "lesson" | "lab" | "skill"; group: string; href: string;
  why: string;
  needs: string[];
  /** The reason for each prerequisite. */
  because: Record<string, string>;
  near: Record<string, string>;
  /** The ways in which somebody can show here that they have understood. Empty for labs, where doing is what counts. */
  shows: Kind[];
  /** The lesson that a mistake of this kind points back to. */
  leans: Partial<Record<Kind, string>>;
  challenges: string[];
  /** The lesson's own time estimate, so plans and routes quote the same minutes as the lesson page. Labs: a round visit. */
  minutes: number;
}
/** The title and address of something in another domain that is related, but not on this map. */
export interface Outside { title: string; href: string; domain: string }
export interface Path { id: string; title: string; goals: string[] }

/** A lesson as shown inside a domain. It may belong to another one. */
export interface Entry { key: string; owner: Domain; lesson: Lesson; course: string; at: number }
export interface LabEntry { key: string; lab: Workshop }
export interface World {
  domain: Domain;
  /** In teaching order: whatever a place needs stands before it. Shared lessons of other domains stand right before the first place that needs them. */
  places: Place[];
  outside: Record<string, Outside>;
  paths: (Path & { who: string; slugs: string[] })[];
  /** By their name in the address. */
  lessons: Map<string, Entry>;
  labs: Map<string, LabEntry>;
  challenges: (Challenge & { name: string })[];
}

export const labName = (w: Workshop) => w.key ?? `lab-${w.slug}`;
export const keyOf = (d: Domain, name: string) => (d.bareKeys ? name : `${d.id}:${name}`);
/** Shown under another domain, a visit counts for that domain. */
export const trailOf = (domain: Domain, e: { key: string; owner: Domain }) => (e.owner === domain ? e.key : `${domain.id}>${e.key}`);

interface Node { key: string; name: string; owner: Domain; needs: Record<string, string>; near: Record<string, string>; why: string; entry?: Entry; lab?: Workshop }

export function compile(domains: Domain[]): Map<string, World> {
  const byId = new Map(domains.map((d) => [d.id, d]));
  /** "domain:slug", or the slug of something in the same domain. */
  const resolve = (home: Domain, ref: string): string => {
    const i = ref.indexOf(":");
    if (i < 0) return keyOf(home, ref);
    const d = byId.get(ref.slice(0, i));
    if (!d) throw new Error(`${home.id} refers to ${ref}, but there is no such domain`);
    return keyOf(d, ref.slice(i + 1));
  };
  const nodes = new Map<string, Node>();
  for (const d of domains) {
    const add = (name: string, more: Pick<Node, "lab" | "entry">) => {
      const c: Links | undefined = d.connections[name];
      if (!c) throw new Error(`${d.id}: ${name} is missing in connections`);
      const keyed = (r: Record<string, string> = {}) => Object.fromEntries(Object.entries(r).map(([n, why]) => [resolve(d, n), why]));
      nodes.set(keyOf(d, name), { key: keyOf(d, name), name, owner: d, why: c.why, needs: keyed(c.needs), near: keyed(c.near), ...more });
    };
    let at = 0;
    for (const c of d.courses) for (const l of c.lessons) add(l.slug, { entry: { key: keyOf(d, l.slug), owner: d, lesson: l, course: c.id, at: at++ } });
    for (const w of d.labs) add(labName(w), { lab: w });
  }
  for (const n of nodes.values()) for (const [k, to] of [["needs", n.needs], ["near", n.near]] as const) for (const x of Object.keys(to)) if (!nodes.has(x)) throw new Error(`${n.key}: “${k}” names ${x}, which does not exist`);

  const titleOf = (n: Node) => n.entry?.lesson.title ?? n.lab!.title;
  const pathOf = (n: Node) => (n.entry ? `learn/${n.name}` : `labs/${n.lab!.slug}`);

  return new Map(domains.map((d) => {
    const own = [...nodes.values()].filter((n) => n.owner === d);
    const order: Node[] = [];
    const state = new Map<string, "open" | "done">();
    const visit = (n: Node) => {
      if (state.get(n.key) === "done") return;
      if (state.has(n.key)) throw new Error(`${n.key} builds on itself`);
      state.set(n.key, "open");
      for (const k of Object.keys(n.needs)) visit(nodes.get(k)!);
      state.set(n.key, "done");
      order.push(n);
    };
    own.forEach(visit);
    // The domain's places stay exactly in the order of its courses. Shared lessons come right before the first place that needs them, in the order of their own courses.
    const borrowed = new Set(order.filter((n) => n.owner !== d));
    state.clear();
    order.length = 0;
    for (const n of nodes.values()) if (borrowed.has(n)) visit(n);
    const guests = [...order];
    const shown: Node[] = [];
    const under = (n: Node, all = new Set<Node>()): Set<Node> => { for (const k of Object.keys(n.needs)) { const m = nodes.get(k)!; if (!all.has(m)) under(m, all.add(m)); } return all; };
    for (const n of own) { const below = under(n); shown.push(...guests.filter((g) => below.has(g) && !shown.includes(g)), n); }
    const places = shown.map((n): Place => {
      const o = n.owner;
      const { calculations: calc, predictions: guess, code } = o.exercises;
      const tasks = n.entry ? o.challenges.filter((c) => c.slug === n.name) : [];
      const leans = ([["calculation", calc], ["prediction", guess], ["code", code]] as const).flatMap(([k, all]) => (all[n.name]?.leans ? [[k, resolve(o, all[n.name].leans!)]] : []));
      return {
        slug: n.key, name: n.name, home: o.id, title: titleOf(n), kind: n.entry ? "lesson" : n.lab!.skill ? "skill" : "lab",
        group: o !== d ? `Shared: ${o.title}` : n.entry ? d.courses.find((c) => c.id === n.entry!.course)!.title : n.lab!.skill ? "Engineering skills" : "Laboratories",
        href: `/${d.id}/${pathOf(n)}`, why: n.why, needs: Object.keys(n.needs), because: n.needs, near: { ...n.near },
        shows: n.entry ? ["questions", ...(calc[n.name] ? ["calculation" as const] : []), ...(guess[n.name] ? ["prediction" as const] : []), ...(code[n.name] ? ["code" as const] : []), ...(tasks.length ? ["challenge" as const] : [])] : [],
        leans: Object.fromEntries(leans), challenges: tasks.map((c) => keyOf(o, c.id)), minutes: n.entry ? n.entry.lesson.minutes : 15,
      };
    });
    const here = new Set(places.map((p) => p.slug));
    const outside: World["outside"] = {};
    for (const p of places) for (const k of Object.keys(p.near)) if (!here.has(k)) { const n = nodes.get(k)!; outside[k] = { title: titleOf(n), href: `/${n.owner.id}/${pathOf(n)}`, domain: n.owner.title }; }
    // The same relation seen from the other side, if another domain mentions one of our places.
    const ownKeys = new Set(own.map((n) => n.key));
    for (const n of nodes.values()) if (!here.has(n.key)) for (const [k, why] of Object.entries({ ...n.needs, ...n.near })) if (ownKeys.has(k)) {
      places.find((p) => p.slug === k)!.near[n.key] ??= `In ${n.owner.title}: ${why}`;
      outside[n.key] = { title: titleOf(n), href: `/${n.owner.id}/${pathOf(n)}`, domain: n.owner.title };
    }
    const lessons = new Map<string, Entry>();
    for (const n of shown) if (n.entry) {
      if (lessons.has(n.name)) throw new Error(`${d.id}: two lessons are called ${n.name}, its own and a shared one`);
      lessons.set(n.name, n.entry);
    }
    return [d.id, {
      domain: d, places, outside, lessons,
      paths: d.paths.map((p) => {
        const goals = p.goals.map((g) => resolve(d, g));
        const on = new Set(goals.flatMap((g) => [g, ...basis(places, g)]));
        return { ...p, goals, slugs: places.filter((x) => on.has(x.slug)).map((x) => x.slug) };
      }),
      labs: new Map(d.labs.map((w) => [w.slug, { key: keyOf(d, labName(w)), lab: w }])),
      challenges: d.challenges.map((c) => ({ ...c, name: c.slug, id: keyOf(d, c.id), slug: keyOf(d, c.slug) })),
    } satisfies World];
  }));
}
