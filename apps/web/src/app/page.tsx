import Link from "next/link";
import { ArrowRight, FlaskConical, FolderKanban, Map, Route } from "lucide-react";
import { DomainIcon } from "@/components/domain-icon";
import { MySubjects } from "@/components/my-subjects";
import { ownLessons, worlds } from "@/domains";
import { Hero } from "@/domains/part";
import { LabProvider } from "@/labs/kit/params";
import { sharing } from "@/lib/site";

export const metadata = sharing("Nudge: learn how technology works by moving the parts", "Every subject has its own courses, map, labs and projects. Every lesson has a working model that you can change, break and understand.", "/");

/** The front page: what this is, a bench to move, then the ways in. */
export default function Home() {
  const all = worlds();
  const ai = all[0];
  const labs = all.flatMap((w) => w.domain.labs.filter((l) => !l.skill).slice(0, 2).map((l) => ({ domain: w.domain, lab: l }))).slice(0, 3);
  const paths = all.flatMap((w) => w.domain.paths.slice(0, 2).map((p) => ({ domain: w.domain, path: p }))).slice(0, 3);
  const projects = all.flatMap((w) => w.domain.projects.slice(0, 2).map((p) => ({ domain: w.domain, project: p }))).slice(0, 3);
  return (
    <>
      <section className="bench bg-bench text-bench-ink">
        <div className="mx-auto grid max-w-[90rem] items-center gap-x-14 gap-y-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:py-16">
          <div>
            <p className="eyebrow text-bench-soft">AI · Networking · Linux</p>
            <h1 className="mt-3 text-[2.6rem] leading-[1.04] font-bold tracking-tight sm:text-6xl">Learn how technology works by moving the parts.</h1>
            <p className="mt-5 max-w-xl text-lg text-bench-soft">Free. No account needed. Every lesson is a working model.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={`/${ai.domain.id}`} className="btn-primary min-h-12 px-6 text-base">Start exploring <ArrowRight className="size-4" /></Link>
              <Link href={`/${ai.domain.id}/map`} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-bench-line px-6 font-semibold hover:bg-bench-raise"><Map className="size-4" /> Knowledge map</Link>
            </div>
            <dl className="mt-9 flex flex-wrap gap-x-10 gap-y-3 text-sm text-bench-soft">
              <div><dt className="sr-only">Lessons</dt><dd><b className="text-xl text-bench-ink">{all.reduce((s, w) => s + ownLessons(w).length, 0)}</b> lessons</dd></div>
              <div><dt className="sr-only">Subjects</dt><dd><b className="text-xl text-bench-ink">{all.length}</b> subjects</dd></div>
              <div><dt className="sr-only">Labs</dt><dd><b className="text-xl text-bench-ink">{all.reduce((s, w) => s + w.domain.labs.length, 0)}</b> labs</dd></div>
            </dl>
          </div>
          <div className="min-w-0">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-bench-soft"><FlaskConical className="size-4" /> Try it — this bench is live</p>
            <div className="min-h-[16rem] rounded-2xl border border-bench-line p-4 sm:min-h-[22rem] sm:p-6"><LabProvider><Hero domain={ai.domain.id} /></LabProvider></div>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
        <MySubjects domains={all.map((w) => ({ id: w.domain.id, title: w.domain.title, bare: !!w.domain.bareKeys, lessons: ownLessons(w).length }))} />
        <section className="mt-12 lg:mt-16">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Choose a subject</h2>
          <ul className="mt-8 grid gap-5 lg:grid-cols-3">
            {all.map((w) => {
              const d = w.domain;
              return (
                <li key={d.id}>
                  <Link href={`/${d.id}`} data-domain={d.id} className="card card-hover group flex h-full flex-col p-6" style={{ "--light": d.accent.light, "--dark": d.accent.dark } as React.CSSProperties}>
                    <span className="flex size-14 items-center justify-center rounded-xl bg-wash text-(--light) dark:text-(--dark)"><DomainIcon d={d.icon} className="size-8" /></span>
                    <span className="mt-5 block text-2xl font-bold tracking-tight group-hover:underline group-hover:underline-offset-4">{d.title}</span>
                    <span className="mt-1.5 block text-lg">{d.promise}</span>
                    <span className="mt-2 block text-soft">{d.courses.map((c) => c.title).join(", ")}</span>
                    <span className="mt-auto flex items-center justify-between pt-6 text-sm text-soft"><span>{ownLessons(w).length} lessons</span><ArrowRight className="size-5 group-hover:text-ink" /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mt-16 grid gap-10 lg:mt-24 lg:grid-cols-3">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight"><FlaskConical className="size-5 text-brand" /> Featured labs</h2>
            <ul className="mt-4">{labs.map(({ domain, lab }) => <li key={`${domain.id}-${lab.slug}`} className="border-t"><Link href={`/${domain.id}/labs/${lab.slug}`} className="group block py-4"><span className="font-semibold group-hover:text-brand">{lab.title}</span><span className="mt-0.5 block text-soft">{lab.summary}</span></Link></li>)}</ul>
          </div>
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight"><Route className="size-5 text-brand" /> Learning pathways</h2>
            <ul className="mt-4">{paths.map(({ domain, path }) => <li key={`${domain.id}-${path.id}`} className="border-t"><Link href={`/${domain.id}/paths`} className="group block py-4"><span className="font-semibold group-hover:text-brand">{path.title}</span><span className="mt-0.5 block text-soft">{path.who}</span></Link></li>)}</ul>
          </div>
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight"><FolderKanban className="size-5 text-brand" /> Featured projects</h2>
            <ul className="mt-4">{projects.map(({ domain, project }) => <li key={`${domain.id}-${project.slug}`} className="border-t"><Link href={`/${domain.id}/projects`} className="group block py-4"><span className="font-semibold group-hover:text-brand">{project.title}</span><span className="mt-0.5 block text-soft">{project.brief}</span></Link></li>)}</ul>
          </div>
        </section>
      </div>
    </>
  );
}
