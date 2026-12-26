import { MyProgress } from "@/components/my-progress";
import { about, worldOf, type In } from "../../of";

export const generateMetadata = about("My progress", () => "What you have mastered, what comes next, and your kept experiments.");

export default async function ProgressPage(p: In) {
  const w = await worldOf(p);
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="mb-10 text-4xl font-bold tracking-tight sm:text-5xl">My progress in {w.domain.short}</h1>
      <MyProgress challenges={w.challenges.map((c) => c.id)} />
    </div>
  );
}
