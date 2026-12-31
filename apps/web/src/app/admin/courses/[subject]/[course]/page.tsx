import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Countries } from "@/components/admin/countries";
import { Card, commonTiles, Filters, Live, Ranking, Tiles } from "@/components/admin/parts";
import { Refresh } from "@/components/admin/refresh";
import { Shell } from "@/components/admin/shell";
import { Trend } from "@/components/admin/trend";
import { num, share } from "@/lib/figures";
import { queryOf } from "@/lib/range";
import { report, requireAdmin } from "@/server/admin";
import { COURSES } from "@/server/pages";

export const metadata: Metadata = { title: "Course" };

export default async function CourseReport({ params, searchParams }: { params: Promise<{ subject: string; course: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const { subject, course } = await params;
  const c = COURSES.find((x) => x.id === `${subject}/${course}`);
  if (!c) notFound();
  const r = await report(await searchParams, c.id);
  const rank = r.courses.findIndex((x) => x.id === c.id) + 1;
  const used = new Map(r.lessons.map((l, i) => [l.id, { ...l, i }]));
  const none = { visitors: 0, visits: 0, views: 0, seconds: 0, i: Infinity };
  const lessons = c.lessons.map((l) => ({ ...none, ...used.get(l.slug), key: l.slug, name: l.title })).sort((a, b) => (a.i === b.i ? 0 : a.i - b.i));
  const opened = lessons.filter((l) => l.visitors).length;
  return (
    <Shell>
      <Refresh />
      <p className="text-soft"><Link href={`/admin?${queryOf(r.range)}`} className="underline underline-offset-4 hover:text-ink">All courses</Link> · {c.subject}</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight">{c.title}</h1>
      <Live live={r.live} />
      <Filters path={`/admin/courses/${c.id}`} range={r.range} today={r.today} zone={r.zone} />
      <Tiles items={[{ label: "Popularity", value: rank ? `#${rank}` : "None", about: rank ? `of ${COURSES.length} courses, by visitors` : "no visitors in this period" }, ...commonTiles(r)]} />
      <div className="mt-3 space-y-3">
        <Card title="Use over time"><Trend points={r.trend} grain={r.range.grain} /></Card>
        <Card title="Lessons by use" note={`${num(opened)} of ${num(lessons.length)} lessons were opened in this period (${share(opened, lessons.length)}).`}><Ranking what="Lesson" rows={lessons} /></Card>
        <Card title="Countries" note="Each visitor counts once, for the country they were last seen in."><Countries rows={r.countries} /></Card>
      </div>
    </Shell>
  );
}
