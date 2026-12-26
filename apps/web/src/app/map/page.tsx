import type { Metadata } from "next";
import { KnowledgeMap } from "@/components/knowledge-map";
import { LESSONS, level } from "@/curriculum";

export const metadata: Metadata = { title: "Knowledge map", description: "Every lesson and what it builds on, with your progress." };

export default function MapPage() {
  return (
    <div className="mx-auto max-w-[90rem] px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Knowledge map</h1>
      <p className="mt-4 mb-8 max-w-2xl text-xl text-soft">Choose where you want to get to. The orange lines show everything it builds on.</p>
      <KnowledgeMap nodes={LESSONS.map((l) => ({ slug: l.slug, title: l.title, needs: l.needs ?? [], level: level(l.level)!.title }))} />
    </div>
  );
}
