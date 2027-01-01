import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DomainIcon } from "@/components/domain-icon";
import { MySubjects } from "@/components/my-subjects";
import { ownLessons, worlds } from "@/domains";
import { sharing } from "@/lib/site";

export const metadata = sharing("Nudge: learn how technology works by moving the parts", "Every subject has its own courses, map, labs and projects. Every lesson has a working model that you can change, break and understand.", "/");

/** The front page of the platform: choose a subject, or go on where you were. */
export default function Home() {
  const all = worlds();
  return (
    <>
      <section className="bg-bench text-bench-ink">
        <div className="mx-auto max-w-[90rem] px-4 py-14 sm:px-6 lg:py-20">
          <h1 className="max-w-4xl text-[2.6rem] leading-[1.04] font-bold tracking-tight sm:text-6xl">Learn how technology works by moving the parts.</h1>
          <p className="mt-5 max-w-2xl text-lg text-bench-soft">Every subject has its own courses, map, labs and projects. Every lesson has a working model that you can change, break and understand.</p>
          <p className="mt-4 max-w-2xl text-bench-soft">Free, no account, and made for curious beginners and working engineers alike. Start with any subject — a placement check finds your level, and your progress stays on this device.</p>
        </div>
      </section>
      <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
        <MySubjects domains={all.map((w) => ({ id: w.domain.id, title: w.domain.title, bare: !!w.domain.bareKeys, lessons: ownLessons(w).length }))} />
        <section className="mt-12 lg:mt-16">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Choose a subject</h2>
          <ul className="mt-8">
            {all.map((w) => {
              const d = w.domain;
              return (
                <li key={d.id} className="border-t">
                  <Link href={`/${d.id}`} data-domain={d.id} className="group grid gap-x-8 gap-y-4 py-8 md:grid-cols-[4.5rem_minmax(0,1.1fr)_minmax(0,1fr)_auto]" style={{ "--light": d.accent.light, "--dark": d.accent.dark } as React.CSSProperties}>
                    <span className="flex size-16 items-center justify-center rounded-xl bg-wash text-(--light) dark:text-(--dark)"><DomainIcon d={d.icon} className="size-9" /></span>
                    <span><span className="block text-3xl font-bold tracking-tight group-hover:underline group-hover:underline-offset-4">{d.title}</span><span className="mt-1.5 block max-w-xl text-lg">{d.promise}</span><span className="mt-2 block text-soft">{d.courses.map((c) => c.title).join(", ")}</span></span>
                    <span><span className="font-semibold">You will be able to</span><span className="mt-1 block space-y-1 text-soft">{d.goals.map((g) => <span key={g} className="block">{g}</span>)}</span></span>
                    <span className="flex items-center gap-3 text-sm text-soft md:flex-col md:items-end md:justify-between"><span className="whitespace-nowrap">{ownLessons(w).length} lessons</span><ArrowRight className="size-6 group-hover:text-ink" /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
