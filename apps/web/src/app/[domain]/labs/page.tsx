import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { labName } from "@/domains/compile";
import { about, worldOf, type In } from "../../of";
import { Crumbs } from "@/components/tally";

export const generateMetadata = about("labs", "Interactive labs", (w) => `Every simulation in ${w.domain.title} in one place.`);

export default async function LabsPage(p: In) {
  const { domain } = await worldOf(p);
  const count = domain.courses.reduce((n, c) => n + c.lessons.length, 0);
  const big = domain.labs.filter((w) => !w.skill);
  const skills = domain.labs.filter((w) => w.skill);
  return (
    <div className="mx-auto max-w-[90rem] px-4 py-12 sm:px-6">
      <div className="mb-2"><Crumbs trail={[["All subjects", "/"], [domain.title, `/${domain.id}`]]} /></div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Interactive labs</h1>
      <p className="mt-4 max-w-2xl text-xl text-soft">{big.length > 0 && <>{big.length === 1 ? "One large lab" : `${big.length} large labs`} where the pieces come together{skills.length > 0 && <>, {skills.length} engineering {skills.length === 1 ? "skill" : "skills"} to practise on real work</>}, and the </>}{count} benches of the lessons. Each runs the real calculation in your browser.</p>
      {big.length > 0 && <section id="large" className="mt-12 scroll-mt-20">
        <h2 className="mb-6 text-2xl font-bold tracking-tight">Large labs</h2>
        <ul className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {big.map((w) => (
            <li key={w.slug}>
              <Link href={`/${domain.id}/labs/${w.slug}`} className="group block">
                <Image src={`/bench/${domain.id}/${labName(w)}.webp`} alt="" width={560} height={360} unoptimized className="aspect-[14/9] w-full rounded-lg bg-bench object-cover object-top ring-brand transition-shadow group-hover:ring-2" />
                <span className="mt-3 block text-xl font-bold tracking-tight group-hover:text-brand">{w.title}</span>
                <span className="mt-1 block text-soft">{w.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>}
      {skills.length > 0 && <h2 className="mt-14 text-2xl font-bold tracking-tight">Engineering skills</h2>}
      <ul className="mt-2 grid gap-x-10 md:grid-cols-2">
        {skills.map((w) => (
          <li key={w.slug} className="-mb-px border-y"><Link href={`/${domain.id}/labs/${w.slug}`} className="group flex h-full items-center justify-between gap-6 py-6"><span><span className="block text-2xl font-bold tracking-tight group-hover:text-brand">{w.title}</span><span className="mt-1 block text-lg text-soft">{w.summary}</span></span><ArrowRight className="size-6 shrink-0 text-soft group-hover:text-brand" /></Link></li>
        ))}
      </ul>
      {domain.courses.map((l) => (
        <section key={l.id} id={l.id} className="mt-14 scroll-mt-20">
          <h2 className="mb-6 text-2xl font-bold tracking-tight">{l.title}</h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
            {l.lessons.map((x) => (
              <li key={x.slug}>
                <Link href={`/${domain.id}/learn/${x.slug}#bench`} className="group block">
                  <Image src={`/bench/${domain.id}/${x.slug}.webp`} alt="" width={560} height={360} unoptimized className="aspect-[14/9] w-full rounded-lg bg-bench object-cover object-top ring-brand transition-shadow group-hover:ring-2" />
                  <span className="mt-2.5 block font-semibold group-hover:text-brand">{x.title}</span>
                  <span className="mt-0.5 hidden text-[0.95rem] text-soft sm:block">{x.bench.replace(/\*\*/g, "")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
