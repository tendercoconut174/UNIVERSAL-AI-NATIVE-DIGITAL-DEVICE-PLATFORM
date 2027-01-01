"use client";

import Link from "next/link";
import { createContext, useContext, useMemo } from "react";
import { ArrowRight, ArrowUpRight, Check, CircleDashed, CircleDot, Star, Circle } from "lucide-react";
import type { Outside, Path, Place } from "@/domains/compile";
import { advise, KIND, known, resume, route, STATE, standings, type Evidence, type Guidance, type Standings, type State } from "@/lib/guide";
import { setActiveRoute, useAt, useEvidence, useGoal } from "@/lib/progress";
import { cn } from "@/lib/utils";

/** The knowledge map of one domain, without the text of its lessons. */
export interface Atlas { domain: { id: string; title: string }; places: Place[]; paths: Path[]; outside: Record<string, Outside> }
const Ctx = createContext<Atlas>({ domain: { id: "", title: "" }, places: [], paths: [], outside: {} });
/** Gives every page of a domain its map. */
export function MapProvider({ atlas, children }: { atlas: Atlas; children: React.ReactNode }) {
  return <Ctx.Provider value={atlas}>{children}</Ctx.Provider>;
}
export interface Guide { domain: Atlas["domain"]; outside: Atlas["outside"]; places: Place[]; paths: Path[]; at: (slug: string) => Place; st: Standings; goals: string[]; goalId: string; goalName: string; next: Guidance; seen: string[]; evidence: Evidence }
export const useGuide = (): Guide => useGuideFor(useContext(Ctx));
/** The same for a domain whose pages somebody is not on. */
export function useGuideFor({ domain, places, paths, outside }: Atlas): Guide {
  const e = useEvidence(domain.id, places);
  const goalId = useGoal(domain.id);
  return useMemo(() => {
    const by = new Map(places.map((p) => [p.slug, p]));
    const path = paths.find((p) => p.id === goalId) ?? (by.has(goalId) ? { id: goalId, title: by.get(goalId)!.title, goals: [goalId] } : paths[0]);
    const st = standings(places, e);
    return { domain, outside, places, paths, at: (s: string) => by.get(s)!, st, goals: path.goals, goalId: path.id, goalName: path.title, next: advise(places, e, path.goals, st), seen: e.seen, evidence: e };
  }, [domain, outside, places, paths, e, goalId]);
}

export const placeIn = (href: string, step: string | undefined) => (step && step !== "idea" && href.includes("/learn/") ? `${href}#${step}` : href);
/** Where to go on in a list of lessons, down to the step that was open. Null when all of it is done. */
export function useResume(order: string[]): { title: string; href: string; begun: boolean; at: number } | null {
  const g = useGuide();
  const steps = useAt();
  const r = resume(order, g.st, g.seen);
  return r && { title: g.at(r.slug).title, href: placeIn(g.at(r.slug).href, steps[r.slug]), begun: r.begun, at: order.indexOf(r.slug) };
}

const LOOK = { mastered: [Star, "text-good fill-good"], learned: [Check, "text-good"], learning: [CircleDot, "text-brand"], ready: [Circle, "text-ink"], early: [CircleDashed, "text-soft"] } as const;
export function StateIcon({ state, className }: { state: State; className?: string }) {
  const [Icon, look] = LOOK[state];
  return <Icon className={cn("size-4 shrink-0", look, className)} aria-label={STATE[state]} />;
}
export const named = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** What to do next and why, in words. The same everywhere on the site. */
export function explain(g: Guide): { title: string; why: string; href: string; act: string } {
  const a = g.next.advice;
  const t = (s: string) => g.at(s).title;
  const reason = (of: string, from: string) => g.at(of).because[from];
  switch (a.do) {
    case "repair": return {
      title: `Go back to ${t(a.slug)}`, href: g.at(a.slug).href, act: "Close this gap",
      why: `${t(a.because)} did not go well yet, and the ${KIND[a.kind].name.toLowerCase()} there rests on ${t(a.slug)}. ${reason(a.because, a.slug) ?? ""} Then return to ${t(a.because)}.`,
    };
    case "support": return {
      title: `Try ${t(a.slug)} on the bench`, href: `${g.at(a.slug).href}#in-experiments`, act: "Go to the experiments",
      why: `You know everything it builds on, but the ${KIND[a.kind].name.toLowerCase()} did not work out yet. Do the experiments, watch what changes, and then try again with new numbers.`,
    };
    case "finish": return {
      title: `Finish ${t(a.slug)}`, href: g.at(a.slug).href, act: "Continue",
      why: a.todo.length ? "You have begun this lesson. Go through it to the end, and the next one opens." : "You have begun. Set up three experiments or keep a run.",
    };
    case "prepare": return {
      title: `First: ${t(a.slug)}`, href: g.at(a.slug).href, act: "Start here",
      why: `You have looked at ${t(a.for)}. It needs ${t(a.slug)}${reason(a.for, a.slug) ? `: ${lower(reason(a.for, a.slug))}` : " further down."}`,
    };
    case "learn": {
      const from = a.from.at(-1);
      const base = a.from.length ? `You know ${named(a.from.map(t))}, and that is all it needs. ${reason(a.slug, from!)}` : "It needs nothing before it.";
      const opens = a.opens.length ? ` It opens ${named(a.opens.slice(0, 3).map(t))} on your way to “${g.goalName}”.` : g.goals.includes(a.slug) ? ` It is one of the ends of your path “${g.goalName}”.` : "";
      return { title: t(a.slug), href: g.at(a.slug).href, act: "Start this lesson", why: base + opens + (a.quick ? " You got the last lessons right at the first try, so you may skip to the last step if this looks familiar." : "") };
    }
    case "arrived": return a.slug
      ? { title: `You have reached “${g.goalName}”`, href: `/${g.domain.id}/map`, act: "Choose a new goal", why: `Everything on this path is done. ${t(a.slug)} is ready for you, or pick another goal on the map.` }
      : { title: "You have finished the whole map", href: `/${g.domain.id}/projects`, act: "Open the projects", why: "Every concept is done. Now build something." };
  }
}
const lower = (s = "") => s.charAt(0).toLowerCase() + s.slice(1);

export function NextStep({ heading = "Your next step", dark }: { heading?: string; dark?: boolean }) {
  const g = useGuide();
  const x = explain(g);
  const done = g.next.total - g.next.left;
  const soft = dark ? "text-bench-soft" : "text-soft";
  return (
    <section aria-label={heading} data-next={g.next.advice.do} className={cn("rounded-2xl p-5 sm:p-6", dark ? "bg-bench-raise text-bench-ink" : "bg-wash")}>
      <h2 className={cn("text-sm font-semibold", soft)}>{heading}</h2>
      <p className="mt-1 text-2xl font-bold tracking-tight">{x.title}</p>
      <p className="mt-2 max-w-2xl text-[1.05rem] leading-relaxed">{x.why}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link href={x.href} onClick={() => setActiveRoute(g.domain.id, `Route to ${g.goalName}`, route(g.places, g.st, g.goals), "map")} className={cn("inline-flex min-h-11 items-center gap-2 rounded-md px-5 font-semibold", dark ? "bg-goal text-bench hover:bg-goal/85" : "bg-ink text-page hover:bg-ink/85")}>{x.act} <ArrowRight className="size-4" /></Link>
        {g.next.others.length > 0 && <span className={cn("text-[0.95rem]", soft)}>Also ready: {g.next.others.map((s, i) => <span key={s}>{i > 0 && ", "}<Link href={g.at(s).href} className="underline underline-offset-4 hover:text-brand">{g.at(s).title}</Link></span>)}</span>}
      </div>
      <p className={cn("mt-4 text-sm", soft)}>Goal: <Link href={`/${g.domain.id}/map`} className="underline underline-offset-4">{g.goalName}</Link>, {done} of {g.next.total} concepts done{g.next.left > 0 && `, ${g.next.left} left`}</p>
    </section>
  );
}

const Reason = ({ slug, why, g }: { slug: string; why: string; g: Guide }) => {
  const out = g.outside[slug];
  return (
    <li className="flex gap-3 border-t py-3">
      {out ? <ArrowUpRight className="mt-1 size-4 shrink-0 text-soft" aria-hidden /> : <StateIcon state={g.st.get(slug)!.state} className="mt-1" />}
      <span><Link href={out?.href ?? g.at(slug).href} className="font-semibold underline-offset-4 hover:text-brand hover:underline">{out?.title ?? g.at(slug).title}</Link>{out && <span className="ml-2 text-sm text-soft">{out.domain}</span>}<span className="block text-[0.98rem] text-soft">{why}</span></span>
    </li>
  );
};

/** Why it matters, and one line for somebody who came here too early. A look ahead is always allowed. */
export function WhereYouAre({ slug }: { slug: string }) {
  const g = useGuide();
  const me = g.st.get(slug)!;
  const first = route(g.places, g.st, me.missing).find((s) => g.st.get(s)!.missing.length === 0);
  return (
    <div className="max-w-3xl">
      <p className="text-lg"><b className="font-semibold">Why it matters.</b> {g.at(slug).why}</p>
      {first && !known(me) && <p data-early className="mt-2 text-[0.98rem] text-soft">It builds on {named(me.missing.map((m) => g.at(m).title))}. {me.missing.includes(first)
        ? <>If that is new to you, <Link href={g.at(first).href} className="text-ink underline underline-offset-4 hover:text-brand">begin with {g.at(first).title}</Link>.</>
        : <>That rests in turn on earlier ideas, so if it is new to you, <Link href={g.at(first).href} className="text-ink underline underline-offset-4 hover:text-brand">begin with {g.at(first).title}</Link> and work forward from there.</>}</p>}
    </div>
  );
}

/** Links between fields, which can be followed from both ends. */
function nearTo(g: Guide, slug: string): [string, string][] {
  const me = g.at(slug);
  const back = g.places.flatMap((p): [string, string][] => (p.near[slug] && !me.near[p.slug] ? [[p.slug, `Seen from there: ${lower(p.near[slug])}`]] : []));
  return [...Object.entries(me.near), ...back].filter(([s]) => !me.because[s] && !g.places.some((p) => p.slug === s && p.needs.includes(slug)));
}
/** What else may interest somebody here: related topics first, then what builds on this. */
export const related = (g: Guide, slug: string): { title: string; href: string }[] => [...nearTo(g, slug).map(([s]) => g.outside[s] ?? g.at(s)), ...g.places.filter((p) => p.needs.includes(slug))];

/** At the end: what this rests on, where it leads, and what is close to it in other fields. */
export function ConnectionList({ slug, plain }: { slug: string; plain?: boolean }) {
  const g = useGuide();
  const me = g.at(slug);
  const onward = g.places.filter((p) => p.needs.includes(slug));
  const lists: [string, [string, string][]][] = [["Rests on", Object.entries(me.because)], ["Opens the way to", onward.map((p) => [p.slug, p.because[slug]])], ["Related", nearTo(g, slug)]];
  return (
    <div className={cn("grid gap-x-10 gap-y-8", !plain && "sm:grid-cols-2")}>
      {lists.filter(([, l]) => l.length > 0).map(([name, l]) => <div key={name}><h3 className="mb-2 text-lg font-bold">{name}</h3><ul>{l.map(([s, why]) => <Reason key={s} slug={s} why={why} g={g} />)}</ul></div>)}
    </div>
  );
}
