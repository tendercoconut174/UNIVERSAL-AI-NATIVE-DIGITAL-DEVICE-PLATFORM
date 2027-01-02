"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { runs } from "@/lib/runs";

/** Kept bench runs across subjects, newest subjects first as stored. */
export function RecentExperiments() {
  const kept = runs.use();
  const entries = Object.entries(kept).filter(([, list]) => list.length).slice(-6).reverse();
  if (!entries.length) return <p className="border-t pt-3.5 text-soft">Runs you keep on a bench appear here.</p>;
  return (
    <ul>{entries.map(([slug, list]) => {
      const cut = slug.indexOf(":"); const [domain, name] = cut > 0 ? [slug.slice(0, cut), slug.slice(cut + 1)] : ["ai", slug];
      const run = list.at(-1)!;
      return (
        <li key={slug} className="border-t">
          <Link href={`/${domain}/learn/${name}#bench`} className="group flex items-center justify-between gap-4 py-3.5">
            <span className="min-w-0"><span className="block truncate font-semibold group-hover:text-brand">{name.replaceAll("-", " ")}</span>
            <span className="block truncate text-sm text-soft">{run.results.map(([k, v]) => `${k}: ${v}`).join(" · ")}</span></span>
            <ArrowRight className="size-5 shrink-0 text-soft group-hover:text-brand" />
          </Link>
        </li>
      );
    })}</ul>
  );
}
