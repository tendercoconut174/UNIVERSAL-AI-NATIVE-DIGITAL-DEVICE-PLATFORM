import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LEVELS, LESSONS } from "@/curriculum";
import { WORKSHOPS } from "@/curriculum/workshops";

export const metadata: Metadata = { title: "Interactive labs", description: "Every simulation on this site in one place." };

const BESIDES = [
  ["/labs/clinic", "Model clinic", "Eleven ways in which models go wrong. Cause them, find them and cure them."],
  ["/playground/workbench", "Model workbench", "Train a real model on your own table of data and take it with you."],
] as const;

export default function LabsPage() {
  return (
    <div className="mx-auto max-w-[90rem] px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Interactive labs</h1>
      <p className="mt-4 max-w-2xl text-xl text-soft">Six large labs where the pieces come together, and the {LESSONS.length} benches of the lessons. Each runs the real calculation in your browser.</p>
      <section id="architecture" className="mt-12 scroll-mt-20">
        <h2 className="mb-6 text-2xl font-bold tracking-tight">Architecture labs</h2>
        <ul className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {WORKSHOPS.map((w) => (
            <li key={w.slug}>
              <Link href={`/labs/${w.slug}`} className="group block">
                <Image src={`/labs/lab-${w.slug}.webp`} alt="" width={560} height={360} unoptimized className="aspect-[14/9] w-full rounded-lg bg-bench object-cover object-top ring-brand transition-shadow group-hover:ring-2" />
                <span className="mt-3 block text-xl font-bold tracking-tight group-hover:text-brand">{w.title}</span>
                <span className="mt-1 block text-soft">{w.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <ul className="mt-14 grid gap-x-10 md:grid-cols-2">
        {BESIDES.map(([href, title, about]) => (
          <li key={href} className="border-y max-md:first:border-b-0"><Link href={href} className="group flex h-full items-center justify-between gap-6 py-6"><span><span className="block text-2xl font-bold tracking-tight group-hover:text-brand">{title}</span><span className="mt-1 block text-lg text-soft">{about}</span></span><ArrowRight className="size-6 shrink-0 text-soft group-hover:text-brand" /></Link></li>
        ))}
      </ul>
      {LEVELS.map((l) => (
        <section key={l.id} id={l.id} className="mt-14 scroll-mt-20">
          <h2 className="mb-6 text-2xl font-bold tracking-tight">{l.title}</h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
            {l.lessons.map((x) => (
              <li key={x.slug}>
                <Link href={`/learn/${x.slug}#bench`} className="group block">
                  <Image src={`/labs/${x.slug}.webp`} alt="" width={560} height={360} unoptimized className="aspect-[14/9] w-full rounded-lg bg-bench object-cover object-top ring-brand transition-shadow group-hover:ring-2" />
                  <span className="mt-2.5 block font-semibold group-hover:text-brand">{x.title}</span>
                  <span className="mt-0.5 hidden text-[0.95rem] text-soft sm:block">{x.bench.replace(/\*\*/g, "")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
