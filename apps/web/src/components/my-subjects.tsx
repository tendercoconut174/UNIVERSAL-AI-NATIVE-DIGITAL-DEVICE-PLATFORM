"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { evidence, visited } from "@/lib/evidence";
import { resume, standings, type Standings } from "@/lib/guide";
import { useAt, useSaved } from "@/lib/progress";
import { inWords, tally, together, type Tally } from "@/lib/tally";
import { placeIn, type Atlas } from "./guide";
import { Bar } from "./tally";

export interface Subject { id: string; title: string; bare: boolean; lessons: number }
interface Report { map: Atlas; st: Standings; seen: string[]; own: string[]; t: Tally }

/** How far somebody has come in everything, and the subjects that they have begun, the latest first. Each one keeps its own progress. */
export function MySubjects({ domains, all }: { domains: Subject[]; all?: boolean }) {
  const saved = useSaved();
  const bare = domains.find((d) => d.bare)?.id;
  const real = (id: string) => domains.some((d) => d.id === id);
  const begun = visited(saved.seen, bare).filter(real);
  const show = all ? [...begun, ...domains.map((d) => d.id).filter((id) => !begun.includes(id))] : begun.slice(0, 3);
  // Something can also be done in a subject without a visit there, in a lesson that it shares or in the starting check.
  const touched = [...new Set([...show, ...begun, ...visited([...saved.done, ...saved.placed, ...Object.keys(saved.marks)], bare).filter(real)])];
  const maps = useMaps(touched);
  const reports = useMemo(() => Object.fromEntries(Object.entries(maps).map(([id, map]): [string, Report] => {
    const e = evidence(id, map.places, saved);
    const st = standings(map.places, e);
    const own = map.places.filter((p) => p.home === id && p.kind === "lesson").map((p) => p.slug);
    return [id, { map, st, seen: e.seen, own, t: tally(own, st) }];
  })), [maps, saved]);
  if (!show.length) return null;
  const whole = touched.every((id) => reports[id]) ? together(touched.map((id) => reports[id].t), domains.reduce((s, d) => s + d.lessons, 0)) : null;
  return (
    <section className="mt-10 lg:mt-14">
      {!all && <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">Continue</h2>}
      <div data-whole className="mb-7 min-h-11 max-w-xl">{whole && <><Bar t={whole} label="All subjects" /><p className="mt-2 text-soft">{inWords(whole)}</p></>}</div>
      <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{show.map((id) => (
        <li key={id} data-subject={id} className="min-h-60 rounded-2xl bg-wash p-5 sm:p-6">{reports[id] ? <Card {...reports[id]} /> : <p className="text-2xl font-bold tracking-tight"><Link href={`/${id}`}>{domains.find((d) => d.id === id)!.title}</Link></p>}</li>
      ))}</ul>
    </section>
  );
}

/** Maps are fetched only for the subjects that are needed, so the front page stays light with any number of them. */
function useMaps(ids: string[]): Record<string, Atlas> {
  const [maps, setMaps] = useState<Record<string, Atlas>>({});
  const list = [...ids].sort().join();
  useEffect(() => {
    let on = true;
    for (const id of list ? list.split(",") : []) fetch(`/${id}/map.json`).then((r) => r.json()).then((m: Atlas) => { if (on) setMaps((now) => ({ ...now, [id]: m })); }, () => {});
    return () => { on = false; };
  }, [list]);
  return maps;
}

function Card({ map: { domain, places }, st, seen, own, t }: Report) {
  const steps = useAt();
  const r = resume(own, st, seen);
  const to = r && places.find((p) => p.slug === r.slug)!;
  const next = to ? { title: to.title, href: placeIn(to.href, steps[to.slug]), act: r.begun ? "Continue" : "Start" } : { title: "Build a project", href: `/${domain.id}/projects`, act: "Open the projects" };
  return (
    <div className="flex h-full flex-col">
      <p className="text-2xl font-bold tracking-tight"><Link href={`/${domain.id}`} className="hover:underline hover:underline-offset-4">{domain.title}</Link></p>
      <p className="mt-1 text-soft">{inWords(t)}{t.begun > 0 && `. ${t.begun} in progress`}</p>
      <Bar t={t} label={domain.title} on="page" className="mt-2" />
      <p className="mt-3 text-sm text-soft">{own.filter((slug) => st.get(slug)?.state === "mastered").length} mastered · {own.filter((slug) => st.get(slug)?.state === "learned").length} learned</p>
      <p className="mt-2 mb-4 flex-1">Recommended next: <b className="font-semibold">{next.title}</b></p>
      <div className="flex flex-wrap gap-3"><Link href={next.href} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85">{next.act} <ArrowRight className="size-4" /></Link><Link href={`/${domain.id}/progress`} className="inline-flex min-h-11 items-center px-2 underline underline-offset-4">Details</Link></div>
    </div>
  );
}
