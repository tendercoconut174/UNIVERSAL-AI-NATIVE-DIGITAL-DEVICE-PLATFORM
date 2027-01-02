import type { Metadata } from "next";
import { MySubjects } from "@/components/my-subjects";
import { ProgressFile } from "@/components/progress-file";
import { AccountPanel } from "@/components/account";
import { ownLessons, worlds } from "@/domains";
import { Crumbs } from "@/components/tally";
import { sharing } from "@/lib/site";
import { RecentExperiments } from "@/components/dashboard-extras";
import Link from "next/link";

export const metadata: Metadata = sharing("Learning dashboard", "How far you have come in each subject, and your progress as a file.", "/progress");

export default function AllProgressPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-2"><Crumbs trail={[["All subjects", "/"]]} /></div>
      <p className="eyebrow">Dashboard</p>
      <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">Your learning</h1>
      <MySubjects domains={worlds().map((w) => ({ id: w.domain.id, title: w.domain.title, bare: !!w.domain.bareKeys, lessons: ownLessons(w).length }))} all />
      <section className="mt-16 grid gap-10 md:grid-cols-2">
        <div><h2 className="mb-3 text-2xl font-bold tracking-tight">Recent experiments</h2><RecentExperiments /></div>
        <div><h2 className="mb-3 text-2xl font-bold tracking-tight">Suggested projects</h2>
          <ul>{worlds().flatMap((w) => w.domain.projects.slice(0, 1).map((pr) => ({ w, pr }))).map(({ w, pr }) => (
            <li key={`${w.domain.id}-${pr.slug}`} className="border-t"><Link href={`/${w.domain.id}/projects`} className="group block py-3.5"><span className="font-semibold group-hover:text-brand">{pr.title}</span><span className="block text-sm text-soft">{w.domain.title}</span></Link></li>
          ))}</ul>
          <h2 className="mt-8 mb-3 text-2xl font-bold tracking-tight">Goals</h2>
          <ul>{worlds().map((w) => <li key={w.domain.id} className="border-t"><Link href={`/${w.domain.id}/paths`} className="group flex items-center justify-between py-3.5 font-semibold hover:text-brand">{w.domain.title} pathways<span aria-hidden>→</span></Link></li>)}</ul>
        </div>
      </section>
      <p className="mt-16 text-lg"><Link className="font-semibold underline underline-offset-4" href="/portfolio">Portfolio — recorded exams, capstones, credentials</Link></p>
      <div className="mt-10 grid gap-10"><AccountPanel /><ProgressFile /></div>
    </div>
  );
}
