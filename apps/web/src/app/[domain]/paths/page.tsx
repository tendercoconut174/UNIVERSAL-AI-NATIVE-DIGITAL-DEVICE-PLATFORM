import { LessonList, PathProgress } from "@/components/lesson-list";
import { AdaptivePathNote } from "@/components/session-plan";
import { GoalRoute } from "@/components/goal-route";
import { card } from "@/domains";
import { about, worldOf, type In } from "../../of";
import { Crumbs } from "@/components/tally";

export const generateMetadata = about("paths", "Learning paths", (w) => `Short routes for a goal in ${w.domain.title}.`);

export default async function PathsPage(p: In) {
  const w = await worldOf(p);
  const byKey = new Map([...w.lessons.values()].map((e) => [e.key, e]));
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-2"><Crumbs trail={[["All subjects", "/"], [w.domain.title, `/${w.domain.id}`]]} /></div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Learning paths</h1>
      <div className="mt-10"><GoalRoute /></div>
      <div className="mt-12 grid gap-12 lg:grid-cols-3">
        {w.paths.map((x) => (
          <section key={x.id} id={x.id}>
            <h2 className="text-2xl font-bold tracking-tight">{x.title}</h2>
            <p className="mt-2 mb-5 text-soft lg:min-h-12">{x.who}</p>
            <PathProgress title={x.title} slugs={x.slugs} path={x.id} />
            <AdaptivePathNote slugs={x.slugs} />
            <div className="mt-6"><LessonList cards={x.slugs.flatMap((s) => (byKey.has(s) ? [card(w, byKey.get(s)!)] : []))} /></div>
          </section>
        ))}
      </div>
    </div>
  );
}
