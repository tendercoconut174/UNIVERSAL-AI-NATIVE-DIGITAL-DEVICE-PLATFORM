import { MyProgress } from "@/components/my-progress";
import { about, worldOf, type In } from "../../of";
import { Crumbs } from "@/components/tally";

export const generateMetadata = about("progress", "My progress", () => "What you have mastered, what comes next, and your kept experiments.");

export default async function ProgressPage(p: In) {
  const w = await worldOf(p);
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-2"><Crumbs trail={[["All subjects", "/"], [w.domain.title, `/${w.domain.id}`]]} /></div>
      <h1 className="mb-10 text-4xl font-bold tracking-tight sm:text-5xl">My progress in {w.domain.short}</h1>
      <MyProgress challenges={w.challenges.map((c) => c.id)} courses={Object.fromEntries(w.domain.courses.map((c) => [c.title, c.id]))} />
    </div>
  );
}
