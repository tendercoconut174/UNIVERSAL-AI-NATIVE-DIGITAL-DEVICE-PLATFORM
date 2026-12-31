import { ChallengeList } from "@/components/challenge-list";
import { about, worldOf, type In } from "../../of";
import { Crumbs } from "@/components/tally";

export const generateMetadata = about("challenges", "Challenges", () => "Tasks without a recipe. Reach a goal or break something, and the bench itself decides.");

export default async function ChallengesPage(p: In) {
  const w = await worldOf(p);
  const items = [...w.lessons].flatMap(([name, e]) => w.challenges.filter((c) => c.name === name && e.owner === w.domain).map((c) => ({ id: c.id, slug: c.slug, href: `/${w.domain.id}/learn/${name}`, kind: c.kind, title: c.title, task: c.task, lesson: e.lesson.title, level: w.domain.courses.find((x) => x.id === e.course)!.title })));
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-2"><Crumbs trail={[["All subjects", "/"], [w.domain.title, `/${w.domain.id}`]]} /></div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Challenges</h1>
      <p className="mt-4 mb-8 max-w-2xl text-xl text-soft">Tasks without a recipe. Reach a goal, or break something on purpose. The bench measures whether you did it.</p>
      <ChallengeList items={items} />
    </div>
  );
}
