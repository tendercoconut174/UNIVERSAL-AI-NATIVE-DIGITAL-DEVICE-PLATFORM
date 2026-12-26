import type { Metadata } from "next";
import { ChallengeList } from "@/components/challenge-list";
import { LESSONS, level } from "@/curriculum";
import { challengesOf } from "@/curriculum/challenges";

export const metadata: Metadata = { title: "Challenges", description: "Tasks without a recipe. Reach a goal or break the model, and the bench itself decides." };

export default function ChallengesPage() {
  const items = LESSONS.flatMap((l) => challengesOf(l.slug).map((c) => ({ id: c.id, slug: c.slug, kind: c.kind, title: c.title, task: c.task, lesson: l.title, level: level(l.level)!.title })));
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Challenges</h1>
      <p className="mt-4 mb-8 max-w-2xl text-xl text-soft">Tasks without a recipe. Reach a goal, or break the model on purpose. The bench measures whether you did it.</p>
      <ChallengeList items={items} />
    </div>
  );
}
