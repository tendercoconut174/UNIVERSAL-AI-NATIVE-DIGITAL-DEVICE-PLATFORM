"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { visited } from "@/lib/evidence";
import { known, resume } from "@/lib/guide";
import { useSeen } from "@/lib/progress";
import { useGuideFor, type Atlas } from "./guide";

export interface Subject { id: string; title: string; bare: boolean }

/** The subjects that somebody has begun, the latest first, with the next step in each. Each one keeps its own progress. */
export function MySubjects({ domains, all }: { domains: Subject[]; all?: boolean }) {
  const seen = useSeen();
  const begun = visited(seen, domains.find((d) => d.bare)?.id).filter((id) => domains.some((d) => d.id === id));
  const show = all ? [...begun, ...domains.map((d) => d.id).filter((id) => !begun.includes(id))] : begun.slice(0, 3);
  if (!show.length) return null;
  return (
    <section className="mt-10 lg:mt-14">
      {!all && <h2 className="mb-6 text-3xl font-bold tracking-tight sm:text-4xl">Go on where you were</h2>}
      <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{show.map((id) => <Begun key={id} subject={domains.find((d) => d.id === id)!} />)}</ul>
    </section>
  );
}

function Begun({ subject }: { subject: Subject }) {
  const [map, setMap] = useState<Atlas | null>(null);
  // Maps are fetched only for these subjects, so the front page stays light with any number of them.
  useEffect(() => { let on = true; fetch(`/${subject.id}/map.json`).then((r) => r.json()).then((m) => { if (on) setMap(m); }, () => {}); return () => { on = false; }; }, [subject.id]);
  return <li data-subject={subject.id} className="min-h-60 rounded-2xl bg-wash p-5 sm:p-6">{map ? <Standing map={map} /> : <p className="text-2xl font-bold tracking-tight"><Link href={`/${subject.id}`}>{subject.title}</Link></p>}</li>;
}
function Standing({ map }: { map: Atlas }) {
  const g = useGuideFor(map);
  const own = g.places.filter((p) => p.home === map.domain.id);
  const r = resume(own.filter((p) => p.kind === "lesson").map((p) => p.slug), g.st, g.seen);
  const next = r ? { title: g.at(r.slug).title, href: g.at(r.slug).href, act: r.begun ? "Continue" : "Start" } : { title: "Build a project", href: `/${map.domain.id}/projects`, act: "Open the projects" };
  const n = own.filter((p) => known(g.st.get(p.slug))).length;
  const percent = Math.round((100 * n) / own.length);
  return (
    <div className="flex h-full flex-col">
      <p className="text-2xl font-bold tracking-tight"><Link href={`/${map.domain.id}`} className="hover:underline hover:underline-offset-4">{map.domain.title}</Link></p>
      <p className="mt-1 text-soft">{n} of {own.length} lessons and labs done</p>
      <div className="mt-2 h-2.5 overflow-hidden rounded bg-page" role="img" aria-label={`${percent}% done`}><div className="h-full bg-good" style={{ width: `${percent}%` }} /></div>
      <p className="mt-4 mb-4 flex-1">Next: <b className="font-semibold">{next.title}</b></p>
      <div className="flex flex-wrap gap-3"><Link href={next.href} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85">{next.act} <ArrowRight className="size-4" /></Link><Link href={`/${map.domain.id}/progress`} className="inline-flex min-h-11 items-center px-2 underline underline-offset-4">Details</Link></div>
    </div>
  );
}
