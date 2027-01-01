import Link from "next/link";
import { KnowledgeMap } from "@/components/knowledge-map";
import { GoalRoute } from "@/components/goal-route";
import { about, worldOf, type In } from "../../of";
import { Crumbs } from "@/components/tally";

export const generateMetadata = about("map", "Knowledge map", () => "Every concept, what it builds on and why, what you have learned and what you are ready for.");

export default async function MapPage(p: In) {
  const { domain } = await worldOf(p);
  return (
    <div className="mx-auto max-w-[90rem] px-4 py-10 sm:px-6">
      <div className="mb-2"><Crumbs trail={[["All subjects", "/"], [domain.title, `/${domain.id}`]]} /></div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Knowledge map</h1>
      <p className="mt-4 mb-8 max-w-2xl text-xl text-soft">Where you are, what you are ready for, and why it comes next. Know some of this already? <Link href={`/${domain.id}/start`} className="text-ink underline underline-offset-4 hover:text-brand">Find your starting point</Link>.</p>
      <div className="mb-10 max-w-4xl"><GoalRoute /></div>
      <KnowledgeMap />
    </div>
  );
}
