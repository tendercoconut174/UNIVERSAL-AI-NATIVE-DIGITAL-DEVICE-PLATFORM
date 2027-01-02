"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useSolved } from "@/lib/challenge";
import type { Place } from "@/domains/compile";
import { STATE, type State } from "@/lib/guide";
import { dueForReview } from "@/lib/learner";
import { useEvents } from "@/lib/progress";
import { dropRun, runs } from "@/lib/runs";
import { tally } from "@/lib/tally";
import { NextStep, useGuide } from "./guide";
import { SessionPlan } from "./session-plan";
import { ProgressFile } from "./progress-file";
import { AccountPanel } from "./account";
import { Bar } from "./tally";

const FILL: Record<State, string> = { mastered: "bg-good", learned: "bg-good/45", learning: "bg-brand/50", ready: "bg-wash", early: "bg-wash" };
const ORDER: State[] = ["mastered", "learned", "learning", "ready", "early"];

export function MyProgress({ challenges, courses }: { /** Ids of this domain. */ challenges: string[]; /** Title → id. */ courses: Record<string, string> }) {
  const g = useGuide();
  const solved = useSolved();
  const kept = runs.use();
  const levels = [...new Set(g.places.map((l) => l.group))];
  const lessons = g.places.filter((p) => p.home === g.domain.id && p.kind === "lesson");
  const t = tally(lessons.map((p) => p.slug), g.st);
  const count = (k: State, of: Place[]) => of.filter((l) => g.st.get(l.slug)!.state === k).length;
  const again = g.places.filter((l) => { const s = g.st.get(l.slug)!; return s.stuck || (s.state === "learned" && !s.assumed); }).sort((a, b) => g.st.get(a.slug)!.mastery - g.st.get(b.slug)!.mastery).slice(0, 4);
  const open = g.places.filter((p) => g.st.get(p.slug)!.state === "ready").slice(0, 6);
  const histories = Object.entries(kept).filter(([s]) => g.places.some((p) => p.slug === s));
  const log = useEvents();
  const due = useMemo(() => dueForReview(g.places, g.evidence, log, new Date(), g.st), [g.places, g.evidence, log, g.st]);
  const day = (on: string) => new Date(`${on}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  return (
    <div className="space-y-16">
      <SessionPlan />
      <NextStep />
      <section>
        <h2 className="text-3xl font-bold tracking-tight">{t.percent}% of {g.domain.title}</h2>
        <Bar t={t} label={g.domain.title} className="mt-4 h-4" />
        <p className="mt-2 text-soft">{t.done} of {t.total} lessons done{t.done < t.total && `, ${t.total - t.done} left`}</p>
        <dl className="mt-7 flex flex-wrap gap-x-12 gap-y-5">{([["Done", t.done], ["In progress", t.begun], ["Not started", t.open], ["Mastered", count("mastered", lessons)], ["Challenges solved", `${challenges.filter((c) => solved[c]).length} of ${challenges.length}`]] as const).map(([k, v]) => <div key={k}><dt className="text-soft">{k}</dt><dd className="text-4xl font-bold tabular-nums">{v}</dd></div>)}</dl>
        <p className="mt-4 max-w-2xl text-soft">A lesson is done when you have gone through it to the end. It is mastered when you have also solved most of its optional exercises.</p>
        <ul className="mt-8 space-y-4">
          {levels.map((l) => {
            const mine = g.places.filter((x) => x.group === l);
            const share = tally(mine.map((x) => x.slug), g.st);
            return <li key={l} className="grid items-center gap-x-6 gap-y-1.5 sm:grid-cols-[14rem_1fr_8rem]"><span className="font-semibold">{courses[l] ? <Link href={`/${g.domain.id}/courses/${courses[l]}`} className="underline-offset-4 hover:text-brand hover:underline">{l}</Link> : l}</span><span className="flex h-4 overflow-hidden rounded bg-wash" role="img" aria-label={ORDER.map((k) => `${count(k, mine)} ${STATE[k].toLowerCase()}`).join(", ")}>{ORDER.map((k) => <span key={k} className={FILL[k]} style={{ width: `${(count(k, mine) / mine.length) * 100}%` }} />)}</span><span className="text-sm text-soft tabular-nums sm:text-right">{share.done} of {share.total}, {share.percent}%</span></li>;
          })}
        </ul>
      </section>
      <section className="grid gap-12 md:grid-cols-2">
        <div><h2 className="mb-3 text-2xl font-bold tracking-tight">Ready for you</h2><ul>{open.map((l) => <li key={l.slug} className="border-t"><Link href={l.href} className="group flex items-center justify-between py-3.5 font-semibold hover:text-brand">{l.title}<ArrowRight className="size-5 text-soft group-hover:text-brand" /></Link></li>)}</ul><p className="mt-3 text-soft"><Link href={`/${g.domain.id}/map`} className="text-ink underline underline-offset-4 hover:text-brand">See them on the map</Link></p></div>
        <div><h2 className="mb-3 text-2xl font-bold tracking-tight">Worth another look</h2>{again.length ? <ul>{again.map((l) => <li key={l.slug} className="border-t"><Link href={`${l.href}#in-check`} className="group flex items-center justify-between py-3.5 font-semibold hover:text-brand">{l.title}<ArrowRight className="size-5 text-soft group-hover:text-brand" /></Link></li>)}</ul> : <p className="border-t pt-3.5 text-soft">Concepts that are shaky or not yet mastered appear here.</p>}</div>
      </section>
      {due.length > 0 && (
        <section>
          <h2 className="mb-3 text-2xl font-bold tracking-tight">Due for review</h2>
          <p className="max-w-2xl text-soft">You showed these earlier, and they stay done. Showing something once is not the same as keeping it, so after time away a short return is worth it. The kept figure is an estimate from when you last showed it, not a new mark.</p>
          <ul className="mt-4">{due.slice(0, 8).map((l) => (
            <li key={l.slug} className="border-t">
              <Link href={`${l.href}#in-check`} className="group flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3.5 hover:text-brand">
                <span className="font-semibold">{l.title}</span>
                <span className="flex items-center gap-3 text-sm text-soft tabular-nums">Last shown {day(l.lastShown)} · shown {Math.round(l.demonstrated * 100)}%, kept about {Math.round(l.retained * 100)}%<ArrowRight className="size-5 group-hover:text-brand" /></span>
              </Link>
            </li>
          ))}</ul>
          {due.length > 8 && <p className="mt-3 text-soft">And {due.length - 8} more, in the order they faded.</p>}
        </section>
      )}
      <section>
        <h2 className="mb-3 text-2xl font-bold tracking-tight">Your experiments</h2>
        {histories.length === 0 && <p className="border-t pt-3.5 text-soft">Press “Keep this run” on any bench. Your runs are collected here, with their settings and results.</p>}
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">{histories.map(([slug, list]) => (
          <div key={slug} className="min-w-0 border-t pt-3.5">
            <h3 className="font-semibold"><Link href={g.at(slug).href} className="hover:text-brand hover:underline hover:underline-offset-4">{g.at(slug).title}</Link></h3>
            <ul className="mt-2 space-y-3">{list.map((r) => <li key={r.id} className="flex gap-4 text-sm"><span className="font-semibold tabular-nums">No. {r.id}</span><span className="min-w-0 flex-1"><span className="block">{r.results.map(([k, v]) => `${k}: ${v}`).join(" · ")}</span><span className="mt-0.5 block text-soft">{r.settings.map(([k, v]) => `${k} ${v}`).join(", ")}</span></span><button type="button" onClick={() => dropRun(slug, r.id)} aria-label={`Remove run ${r.id} of ${g.at(slug).title}`} className="self-start text-soft underline underline-offset-4 hover:text-bad">Remove</button></li>)}</ul>
          </div>
        ))}</div>
      </section>
      <AccountPanel />
      <ProgressFile />
    </div>
  );
}
