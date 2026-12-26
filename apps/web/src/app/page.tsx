import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LESSONS, LEVELS } from "@/curriculum";
import { NextStep } from "@/components/guide";
import { LabProvider } from "@/labs/kit/params";
import { FirstNetwork } from "@/labs/registry";

const TASTE = [
  ["linear-regression", "Move a line by hand, then let gradient descent do it"],
  ["convolutional-networks", "Draw a picture and slide a filter over it"],
  ["transformers", "Watch two layers of attention continue a pattern"],
  ["rlhf", "Vote on answers until an assistant copies your taste"],
] as const;

export default function Home() {
  return (
    <>
      <section className="bench bg-bench text-bench-ink">
        <div className="mx-auto grid max-w-[90rem] items-center gap-x-14 gap-y-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:py-16">
          <div>
            <h1 className="text-[2.6rem] leading-[1.04] font-bold tracking-tight sm:text-6xl">Learn how AI works by moving the parts.</h1>
            <p className="mt-5 max-w-lg text-lg text-bench-soft">{LESSONS.length} lessons take you from a single arrow to transformers and agents. Each one has a working model that you can change, break and understand.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/map" className="inline-flex min-h-12 items-center rounded-md bg-goal px-6 font-semibold text-bench hover:bg-goal/85">Open the knowledge map</Link>
              <Link href="/start" className="inline-flex min-h-12 items-center rounded-md bg-bench-raise px-6 font-semibold hover:bg-bench-line">Find my starting point</Link>
            </div>
          </div>
          <div>
            <p className="mb-3 text-[0.95rem] text-bench-soft">This network is learning right now, in your browser. Give it new points and it changes its mind.</p>
            <div className="min-h-[34rem] sm:min-h-[25rem]"><LabProvider><FirstNetwork /></LabProvider></div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
        <div className="mt-10 lg:mt-14"><NextStep /></div>
        <section className="mt-16 lg:mt-24">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Six levels, each built on the one before</h2>
          <ol className="mt-8">
            {LEVELS.map((l, i) => (
              <li key={l.id} className="border-t">
                <Link href={`/level/${l.id}`} className="group grid gap-x-8 gap-y-1.5 py-6 md:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1.5fr)_auto] md:items-baseline">
                  <span className="hidden text-2xl font-bold text-soft tabular-nums md:block">{i + 1}</span>
                  <span className="text-2xl font-bold tracking-tight group-hover:text-brand">{l.title}</span>
                  <span><span className="block text-lg">{l.promise}</span><span className="mt-1 block text-[0.95rem] text-soft">{l.lessons.slice(0, 5).map((x) => x.title.replace("?", "")).join(", ")} and more</span></span>
                  <span className="text-sm text-soft">{l.lessons.length} lessons</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 grid gap-x-14 gap-y-8 lg:mt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Or start in the middle</h2>
            <p className="mt-4 max-w-md text-lg text-soft">Every lesson tells you which concepts you are missing, so you can look ahead where you are curious and go back when you need to.</p>
          </div>
          <ul>
            {TASTE.map(([slug, line]) => (
              <li key={slug} className="border-t"><Link href={`/learn/${slug}`} className="group flex items-center justify-between gap-4 py-4 text-lg font-semibold hover:text-brand">{line}<ArrowRight className="size-5 shrink-0 text-soft group-hover:text-brand" /></Link></li>
            ))}
            <li className="border-t"><Link href="/labs/transformer" className="group flex items-center justify-between gap-4 py-4 text-lg font-semibold hover:text-brand">Train a whole transformer and look inside it<ArrowRight className="size-5 shrink-0 text-soft group-hover:text-brand" /></Link></li>
            <li className="border-t"><Link href="/playground" className="group flex items-center justify-between gap-4 py-4 text-lg font-semibold hover:text-brand">Build your own network in the playground<ArrowRight className="size-5 shrink-0 text-soft group-hover:text-brand" /></Link></li>
          </ul>
        </section>
      </div>
    </>
  );
}
