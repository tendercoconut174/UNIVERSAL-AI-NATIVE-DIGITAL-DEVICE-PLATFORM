"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import type { Card } from "@/curriculum";
import { useDone, useStages } from "@/lib/progress";
import { cn } from "@/lib/utils";

export function LessonList({ cards, compact }: { cards: Card[]; compact?: boolean }) {
  const done = useDone();
  const stage = useStages();
  return (
    <ol className={cn("grid", compact ? "gap-0" : "gap-x-10 sm:grid-cols-2")}>
      {cards.map((c, i) => (
        <li key={c.slug} className="border-t">
          <Link href={`/learn/${c.slug}`} className="group flex gap-3.5 py-3.5">
            <span className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums", done.has(c.slug) && "border-good bg-good text-page")}>
              {done.has(c.slug) ? <Check className="size-3.5" aria-label="Done" /> : i + 1}
            </span>
            <span className="min-w-0">
              <span className="font-semibold group-hover:text-brand group-hover:underline group-hover:underline-offset-4">{c.title}</span>{stage(c.slug) === "mastered" && <span className="ml-2 text-sm font-semibold text-good">Mastered</span>}
              {!compact && <span className="mt-0.5 block text-[0.95rem] text-soft">{c.summary}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function PathProgress({ slugs }: { slugs: string[] }) {
  const done = useDone();
  const n = slugs.filter((s) => done.has(s)).length;
  const next = slugs.find((s) => !done.has(s)) ?? slugs[0];
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Link href={`/learn/${next}`} className="inline-flex min-h-11 items-center rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85">
        {n === 0 ? "Start" : n === slugs.length ? "Go again" : "Continue"}
      </Link>
      <span className="text-sm text-soft">{n ? `${n} of ${slugs.length} done` : `${slugs.length} lessons`}</span>
    </div>
  );
}
