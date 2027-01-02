import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Capstone } from "@/components/capstone";
import { Crumbs } from "@/components/tally";
import { CAPSTONE_BRIEFS, briefFor } from "@/lib/capstone";
import { sharing } from "@/lib/site";
import { worldOf, type In } from "../../../../of";

export const dynamicParams = false;
export const generateStaticParams = () =>
  CAPSTONE_BRIEFS.map((b) => ({ domain: b.domain, course: b.course }));

export async function generateMetadata(p: In<{ course: string }>): Promise<Metadata> {
  const [{ domain }, { course }] = [await worldOf(p), await p.params];
  const brief = briefFor(domain.id, course);
  return brief ? sharing(`${brief.title} — capstone`, brief.summary, `/${domain.id}/courses/${course}/capstone`) : {};
}

export default async function CapstonePage(p: In<{ course: string }>) {
  const { domain } = await worldOf(p);
  const { course } = await p.params;
  const c = domain.courses.find((x) => x.id === course);
  const brief = briefFor(domain.id, course);
  if (!c || !brief) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Crumbs trail={[[domain.title, `/${domain.id}`], ["Courses", `/${domain.id}/courses`], [c.title, `/${domain.id}/courses/${c.id}`]]}>Capstone</Crumbs>
      <h1 className="mt-1 text-4xl font-bold tracking-tight">{brief.title}</h1>
      <div className="mt-6">
        <Capstone brief={brief} />
      </div>
      <p className="mt-10 border-t pt-6">
        <Link className="underline underline-offset-4" href={`/${domain.id}/courses/${c.id}`}>Back to {c.title}</Link>
        {" · "}
        <Link className="underline underline-offset-4" href={`/${domain.id}/courses/${c.id}/exam`}>Mastery exam</Link>
      </p>
    </div>
  );
}
