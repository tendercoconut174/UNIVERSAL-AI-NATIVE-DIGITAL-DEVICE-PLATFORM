import Link from "next/link";
import { PathProgress } from "@/components/lesson-list";
import { keyOf } from "@/domains/compile";
import { about, worldOf, type In } from "../../of";
import { Crumbs } from "@/components/tally";

export const generateMetadata = about("courses", "Courses", (w) => w.domain.promise);

export default async function CoursesPage(p: In) {
  const { domain } = await worldOf(p);
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-2"><Crumbs trail={[["All subjects", "/"], [domain.title, `/${domain.id}`]]} /></div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Courses</h1>
      <p className="mt-4 max-w-2xl text-xl text-soft">{domain.intro}</p>
      <ol className="mt-10">
        {domain.courses.map((c, i) => (
          <li key={c.id} className="grid gap-x-12 gap-y-5 border-t py-9 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div>
              <h2 className="text-3xl font-bold tracking-tight"><Link href={`/${domain.id}/courses/${c.id}`} className="hover:text-brand">{i + 1}. {c.title}</Link></h2>
              <p className="mt-2 mb-5 text-lg text-soft">{c.promise}</p>
              <PathProgress title={c.title} slugs={c.lessons.map((l) => keyOf(domain, l.slug))} />
            </div>
            <div><h3 className="font-semibold">You will be able to</h3><ul className="mt-2 list-disc space-y-1 pl-5">{c.goals.map((g) => <li key={g}>{g}</li>)}</ul></div>
          </li>
        ))}
      </ol>
    </div>
  );
}
