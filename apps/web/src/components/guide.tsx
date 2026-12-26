"use client";

import Link from "next/link";
import { createContext, useContext, useMemo } from "react";
import { ArrowRight, ArrowUpRight, Check, CircleDashed, CircleDot, Star, Circle } from "lucide-react";
import type { Outside, Path, Place } from "@/domains/compile";
import { advise, KIND, route, STATE, standings, type Guidance, type Standings, type State } from "@/lib/guide";
import { useEvidence, useGoal } from "@/lib/progress";
import { cn } from "@/lib/utils";

/** The knowledge map of one domain, without the text of its lessons. */
export interface Atlas { domain: { id: string; title: string }; places: Place[]; paths: Path[]; outside: Record<string, Outside> }
const Ctx = createContext<Atlas>({ domain: { id: "", title: "" }, places: [], paths: [], outside: {} });
/** Gives every page of a domain its map. */
export function MapProvider({ atlas, children }: { atlas: Atlas; children: React.ReactNode }) {
  return <Ctx.Provider value={atlas}>{children}</Ctx.Provider>;
}
export interface Guide { domain: Atlas["domain"]; outside: Atlas["outside"]; places: Place[]; paths: Path[]; at: (slug: string) => Place; st: Standings; goals: string[]; goalId: string; goalName: string; next: Guidance; fresh: boolean }
export const useGuide = (): Guide => useGuideFor(useContext(Ctx));
/** The same for a domain whose pages somebody is not on. */
export function useGuideFor({ domain, places, paths, outside }: Atlas): Guide {
  const e = useEvidence(domain.id, places);
  const goalId = useGoal(domain.id);
  return useMemo(() => {
    const by = new Map(places.map((p) => [p.slug, p]));
    const path = paths.find((p) => p.id === goalId) ?? (by.has(goalId) ? { id: goalId, title: by.get(goalId)!.title, goals: [goalId] } : paths[0]);
    const st = standings(places, e);
    return { domain, outside, places, paths, at: (s: string) => by.get(s)!, st, goals: path.goals, goalId: path.id, goalName: path.title, next: advise(places, e, path.goals, st), fresh: e.seen.length === 0 && !places.some((p) => p.home === domain.id && e.placed.includes(p.slug)) };
  }, [domain, outside, places, paths, e, goalId]);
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
      title: `Finish ${t(a.slug)}`, href: a.todo.length ? `${g.at(a.slug).href}#${KIND[a.todo[0]].part}` : g.at(a.slug).href, act: "Continue",
      why: a.todo.length ? `You have begun. To show that you understood it, ${named(a.todo.slice(0, 2).map((k) => KIND[k].todo))}.` : "You have begun. Set up three experiments or keep a run.",
    };
    case "prepare": return {
      title: `First: ${t(a.slug)}`, href: g.at(a.slug).href, act: "Start here",
      why: `You have looked at ${t(a.for)}. It needs ${t(a.slug)}${reason(a.for, a.slug) ? `: ${lower(reason(a.for, a.slug))}` : " further down."}`,
    };
    case "learn": {
      const from = a.from.at(-1);
      const base = a.from.length ? `You know ${named(a.from.map(t))}, and that is all it needs. ${reason(a.slug, from!)}` : "It needs nothing before it.";
      const opens = a.opens.length ? ` It opens ${named(a.opens.slice(0, 3).map(t))} on your way to “${g.goalName}”.` : g.goals.includes(a.slug) ? ` It is one of the ends of your path “${g.goalName}”.` : "";
      return { title: t(a.slug), href: g.at(a.slug).href + (a.quick && g.at(a.slug).shows.length ? "#in-check" : ""), act: a.quick ? "Go straight to the questions" : "Start this lesson", why: base + opens + (a.quick ? " You got the last lessons right at the first try, so begin with the questions and read only what you miss." : "") };
    }
    case "arrived": return a.slug
      ? { title: `You have reached “${g.goalName}”`, href: `/${g.domain.id}/map`, act: "Choose a new goal", why: `Everything on this path is learned. ${t(a.slug)} is ready for you, or pick another goal on the map.` }
      : { title: "You have learned the whole map", href: `/${g.domain.id}/projects`, act: "Open the projects", why: "Every concept is learned. Now build something." };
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
      <p className={cn("text-sm font-semibold", soft)}>{heading}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight">{x.title}</p>
      <p className="mt-2 max-w-2xl text-[1.05rem] leading-relaxed">{x.why}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link href={x.href} className={cn("inline-flex min-h-11 items-center gap-2 rounded-md px-5 font-semibold", dark ? "bg-goal text-bench hover:bg-goal/85" : "bg-ink text-page hover:bg-ink/85")}>{x.act} <ArrowRight className="size-4" /></Link>
        {g.next.others.length > 0 && <span className={cn("text-[0.95rem]", soft)}>Also ready: {g.next.others.map((s, i) => <span key={s}>{i > 0 && ", "}<Link href={g.at(s).href} className="underline underline-offset-4 hover:text-brand">{g.at(s).title}</Link></span>)}</span>}
      </div>
      <p className={cn("mt-4 text-sm", soft)}>Goal: <Link href={`/${g.domain.id}/map`} className="underline underline-offset-4">{g.goalName}</Link>, {done} of {g.next.total} concepts learned{g.fresh && <>. Not new to this? <Link href={`/${g.domain.id}/start`} className="underline underline-offset-4">Find your starting point</Link></>}</p>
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

/** At the top of a lesson or lab: why it matters, and whether you are ready for it. A look ahead is always allowed. */
export function WhereYouAre({ slug }: { slug: string }) {
  const g = useGuide();
  const me = g.st.get(slug)!;
  const first = route(g.places, g.st, me.missing)[0];
  return (
    <div className="mt-3 max-w-3xl">
      <p><b className="font-semibold">Why it matters.</b> {g.at(slug).why}</p>
      {g.at(slug).needs.length > 0 && <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.95rem]"><span className="text-soft">Builds on</span>{g.at(slug).needs.map((n) => <Link key={n} href={g.at(n).href} title={g.at(slug).because[n]} className="inline-flex min-h-8 items-center gap-1.5 underline-offset-4 hover:text-brand hover:underline"><StateIcon state={g.st.get(n)!.state} />{g.at(n).title}</Link>)}</p>}
      {first && me.state !== "learned" && me.state !== "mastered" && (
        <p data-early className="mt-3 rounded-lg border border-brand/50 px-4 py-3 text-[0.98rem]">Look around freely, but {me.missing.length === 1 ? "one concept" : `${me.missing.length} concepts`} it rests on {me.missing.length === 1 ? "is" : "are"} still missing: {named(me.missing.map((m) => g.at(m).title))}. From where you are, begin with <Link href={g.at(first).href} className="font-semibold underline underline-offset-4 hover:text-brand">{g.at(first).title}</Link>.</p>
      )}
    </div>
  );
}

/** At the end: what this rests on, where it leads, and what is close to it in other fields. */
export function ConnectionList({ slug, plain }: { slug: string; plain?: boolean }) {
  const g = useGuide();
  const me = g.at(slug);
  const onward = g.places.filter((p) => p.needs.includes(slug));
  // A link between two fields can be followed from both ends.
  const near = [...Object.entries(me.near), ...g.places.flatMap((p) => (p.near[slug] && !me.near[p.slug] ? [[p.slug, `Seen from there: ${lower(p.near[slug])}`]] : []))].filter(([s]) => !onward.some((o) => o.slug === s) && !me.because[s]);
  const lists: [string, [string, string][]][] = [["Rests on", Object.entries(me.because)], ["Opens the way to", onward.map((p) => [p.slug, p.because[slug]])], ["Related", near as [string, string][]]];
  return (
    <div className={cn("grid gap-x-10 gap-y-8", !plain && "sm:grid-cols-2")}>
      {lists.filter(([, l]) => l.length > 0).map(([name, l]) => <div key={name}><h3 className="mb-2 text-lg font-bold">{name}</h3><ul>{l.map(([s, why]) => <Reason key={s} slug={s} why={why} g={g} />)}</ul></div>)}
    </div>
  );
}
