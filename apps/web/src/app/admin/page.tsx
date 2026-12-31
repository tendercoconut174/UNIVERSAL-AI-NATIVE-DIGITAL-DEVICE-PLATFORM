import type { Metadata } from "next";
import { Countries } from "@/components/admin/countries";
import { Card, commonTiles, Filters, Live, Ranking, Tiles } from "@/components/admin/parts";
import { Refresh } from "@/components/admin/refresh";
import { Shell } from "@/components/admin/shell";
import { Trend } from "@/components/admin/trend";
import { short } from "@/lib/figures";
import { queryOf } from "@/lib/range";
import { report } from "@/server/admin";
import { COURSES } from "@/server/pages";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const r = await report(await searchParams);
  const used = new Map(r.courses.map((c, i) => [c.id, { ...c, i }]));
  const none = { visitors: 0, visits: 0, views: 0, seconds: 0, i: Infinity };
  // Every course is listed, also those that nobody opened, in the order of use.
  const courses = COURSES.map((c) => ({ ...none, ...used.get(c.id), key: c.id, name: c.title, under: c.subject, href: `/admin/courses/${c.id}?${queryOf(r.range)}`, now: r.here[c.id] ?? 0 }))
    .sort((a, b) => (a.i === b.i ? 0 : a.i - b.i));
  return (
    <Shell>
      <Refresh />
      <h1 className="text-3xl font-bold tracking-tight">Visitors and courses</h1>
      <Live live={r.live} />
      <Filters path="/admin" range={r.range} today={r.today} zone={r.zone} />
      <Tiles items={[...commonTiles(r).slice(0, 1), { label: "Course visitors", value: short(r.totals.courseVisitors), now: r.totals.courseVisitors, then: r.earlier?.courseVisitors }, ...commonTiles(r).slice(1)]} />
      <div className="mt-3 space-y-3">
        <Card title="Visitors over time"><Trend points={r.trend} grain={r.range.grain} /></Card>
        <Card title="Courses by use" note="Ranked by visitors. Open a course for its lessons, countries and trend."><Ranking what="Course" rows={courses} /></Card>
        <Card title="Countries" note="Each visitor counts once, for the country they were last seen in."><Countries rows={r.countries} /></Card>
      </div>
    </Shell>
  );
}
