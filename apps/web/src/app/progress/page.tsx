import type { Metadata } from "next";
import { MyProgress } from "@/components/my-progress";
import { LESSONS, level } from "@/curriculum";
import { CHALLENGES } from "@/curriculum/challenges";
import { WORKSHOPS } from "@/curriculum/workshops";

export const metadata: Metadata = { title: "My progress", description: "What you have mastered, what comes next, and your kept experiments." };

export default function ProgressPage() {
  const places = Object.fromEntries([
    ...LESSONS.map((l) => [l.slug, { title: l.title, href: `/learn/${l.slug}#bench` }]),
    ...WORKSHOPS.map((w) => [`lab-${w.slug}`, { title: w.title, href: `/labs/${w.slug}` }]),
    ["lab-clinic", { title: "Model clinic", href: "/labs/clinic" }],
  ]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="mb-10 text-4xl font-bold tracking-tight sm:text-5xl">My progress</h1>
      <MyProgress lessons={LESSONS.map((l) => ({ slug: l.slug, title: l.title, needs: l.needs ?? [], level: level(l.level)!.title }))} places={places} challenges={CHALLENGES.length} />
    </div>
  );
}
