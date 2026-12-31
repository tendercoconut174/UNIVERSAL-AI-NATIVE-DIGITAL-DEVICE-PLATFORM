import Link from "next/link";
import { Tex } from "@/components/text";
import { about, worldOf, type In } from "../../of";
import { Crumbs } from "@/components/tally";

export const generateMetadata = about("resources", "Resources", () => "Glossary, notation and what to read next.");
const KINDS = [["watch", "To watch and follow along"], ["book", "Books"], ["paper", "Papers and standards"], ["tool", "Tools"]] as const;

export default async function ResourcesPage(p: In) {
  const { domain } = await worldOf(p);
  const { glossary: GLOSSARY, notation: NOTATION, reading: READING } = domain.resources;
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-2"><Crumbs trail={[["All subjects", "/"], [domain.title, `/${domain.id}`]]} /></div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Resources</h1>
      <nav aria-label="On this page" className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-lg">
        {[["glossary", "Glossary"], ["notation", "Reading the formulas"], ["reading", "Where to go next"]].map(([id, t]) => <a key={id} href={`#${id}`} className="underline underline-offset-4 hover:text-brand">{t}</a>)}
      </nav>

      <section id="glossary" className="mt-14 scroll-mt-20">
        <h2 className="text-3xl font-bold tracking-tight">Glossary</h2>
        <dl className="mt-6 gap-x-12 md:columns-2">
          {GLOSSARY.map((g) => (
            <div key={g.term} className="break-inside-avoid border-t py-3.5"><dt className="font-semibold"><Link href={`/${domain.id}/learn/${g.slug}`} className="hover:text-brand hover:underline hover:underline-offset-4">{g.term}</Link></dt><dd className="mt-0.5 text-soft">{g.means}</dd></div>
          ))}
        </dl>
      </section>

      <section id="notation" className="mt-20 scroll-mt-20">
        <h2 className="text-3xl font-bold tracking-tight">Reading the formulas</h2>
        <dl className="mt-6 gap-x-12 md:columns-2">
          {NOTATION.map((n) => <div key={n.tex} className="grid break-inside-avoid grid-cols-[8rem_1fr] items-center gap-4 border-t py-3"><dt className="text-lg"><Tex>{n.tex}</Tex></dt><dd className="text-soft">{n.means}</dd></div>)}
        </dl>
      </section>

      <section id="reading" className="mt-20 scroll-mt-20">
        <h2 className="text-3xl font-bold tracking-tight">Where to go next</h2>
        <div className="mt-6 grid gap-x-12 gap-y-10 md:grid-cols-3">
          {KINDS.filter(([k]) => READING.some((r) => r.kind === k)).map(([k, name]) => (
            <div key={k}><h3 className="mb-3 text-xl font-bold">{name}</h3>
              <ul>{READING.filter((r) => r.kind === k).map((r) => <li key={r.url} className="border-t py-3.5"><a href={r.url} className="font-semibold underline underline-offset-4 hover:text-brand">{r.title}</a><span className="block text-sm text-soft">{r.by}</span><p className="mt-1">{r.why}</p></li>)}</ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
