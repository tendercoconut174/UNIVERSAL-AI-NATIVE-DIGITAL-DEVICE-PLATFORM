import Link from "next/link";
import { ProjectSteps } from "@/components/project-steps";
import { keyOf } from "@/domains/compile";
import { about, worldOf, type In } from "../../of";
import { Crumbs } from "@/components/tally";
import { CAPSTONE_BRIEFS } from "@/lib/capstone";

export const generateMetadata = about("projects", "Projects", (w) => `Practical work in ${w.domain.title}, with a result to show.`);

export default async function ProjectsPage(p: In) {
  const w = await worldOf(p);
  const { domain } = w;
  const link = "font-semibold underline underline-offset-4 hover:text-brand";
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-2"><Crumbs trail={[["All subjects", "/"], [w.domain.title, `/${w.domain.id}`]]} /></div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Projects</h1>
      {CAPSTONE_BRIEFS.filter((b) => b.domain === domain.id).length > 0 && (
        <div className="mt-10">
          <h2 className="text-2xl font-bold tracking-tight">Course capstones</h2>
          <p className="mt-2 text-soft">One assessed build per course, judged against a published rubric.</p>
          <ul className="mt-4 space-y-2">
            {CAPSTONE_BRIEFS.filter((b) => b.domain === domain.id).map((b) => (
              <li key={b.id} className="border-t pt-2">
                <Link href={`/${domain.id}/courses/${b.course}/capstone`} className={link}>{b.title}</Link>
                <span className="text-soft"> — {b.summary}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-10">
        {domain.projects.map((x) => (
          <article key={x.slug} id={x.slug} className="grid scroll-mt-20 gap-x-12 gap-y-6 border-t py-9 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">{x.title}</h2>
              <p className="mt-2 text-lg">{x.brief}</p>
              {x.needs && <p className="mt-3 text-soft">You need: {x.needs}</p>}
              {x.lab && <p className="mt-4"><Link href={`/${domain.id}/labs/${x.lab}`} className="inline-flex min-h-11 items-center rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85">Open the {w.labs.get(x.lab)!.lab.title.toLowerCase()}</Link></p>}
              <p className="mt-4 text-[0.95rem] text-soft">Helps to know: {x.lessons.map((s, i) => { const name = s.split(":").at(-1)!; return <span key={s}>{i > 0 && ", "}<Link href={`/${domain.id}/learn/${name}`} className={link}>{w.lessons.get(name)!.lesson.title}</Link></span>; })}</p>
            </div>
            <div><ProjectSteps id={keyOf(domain, x.slug)} steps={x.steps} /><p className="mt-4"><b className="font-semibold">Done when</b> {x.done.charAt(0).toLowerCase() + x.done.slice(1)}</p></div>
          </article>
        ))}
      </div>
    </div>
  );
}
