import type { Grain, Range } from "../lib/range.ts";
import { HERE_NOW, type Db } from "./schema.ts";

/**
 * Every number on the dashboard, worked out from the recorded views.
 * A returning visitor made at least one visit in the period that was not their first ever. All others are new.
 */
export interface Totals { visitors: number; returning: number; visits: number; views: number; seconds: number; courseVisitors: number }
export interface Point { on: string; visitors: number; returning: number; visits: number; views: number }
export interface Usage { id: string; visitors: number; visits: number; views: number; seconds: number }
export interface Now { now: number; today: number; week: number; month: number; ever: number }
type Days = Pick<Range, "from" | "to">;

const COUNTS = `count(distinct visitor)::int as visitors,
  count(distinct visitor) filter (where not first_visit)::int as "returning",
  count(distinct visit)::int as visits, count(*)::int as views`;
// The bounds are turned into moments first, so that the index on "at" can be used.
const WITHIN = "at >= ($1::date)::timestamp at time zone $3 and at < ($2::date + 1)::timestamp at time zone $3 and ($4::text is null or course = $4)";

export async function firstDay(db: Db, zone: string): Promise<string | null> {
  return (await db.query<{ day: string | null }>("select (min(at) at time zone $1)::date::text as day from views", [zone])).rows[0].day;
}

export async function totals(db: Db, d: Days, zone: string, course: string | null = null): Promise<Totals> {
  return (await db.query<Totals>(`select ${COUNTS}, coalesce(sum(seconds), 0)::float8 as seconds,
    count(distinct visitor) filter (where course is not null)::int as "courseVisitors" from views where ${WITHIN}`, [d.from, d.to, zone, course])).rows[0];
}

export async function trend(db: Db, d: Days & { grain: Grain }, zone: string, course: string | null = null): Promise<Point[]> {
  return (await db.query<Point>(`with counted as (
      select date_trunc($5, at at time zone $3)::date as day, ${COUNTS} from views where ${WITHIN} group by 1
    ) select s::date::text as on, coalesce(visitors, 0) as visitors, coalesce("returning", 0) as "returning", coalesce(visits, 0) as visits, coalesce(views, 0) as views
    from generate_series(date_trunc($5, $1::date::timestamp), $2::date::timestamp, ('1 ' || $5)::interval) s left join counted on day = s::date order by s`,
  [d.from, d.to, zone, course, d.grain])).rows;
}

const usage = (by: "course" | "lesson") => async (db: Db, d: Days, zone: string, course: string | null = null): Promise<Usage[]> =>
  (await db.query<Usage>(`select ${by} as id, ${COUNTS}, coalesce(sum(seconds), 0)::float8 as seconds from views where ${WITHIN} and ${by} is not null
    group by 1 order by visitors desc, visits desc, views desc, 1`, [d.from, d.to, zone, course])).rows;
export const byCourse = usage("course");
/** Lesson names are only unique within a course, so this needs one. */
export const byLesson = usage("lesson") as (db: Db, d: Days, zone: string, course: string) => Promise<Usage[]>;

/** Each visitor counts once, for the country that they were last seen in. */
export async function byCountry(db: Db, d: Days, zone: string, course: string | null = null): Promise<{ code: string | null; visitors: number }[]> {
  return (await db.query<{ code: string | null; visitors: number }>(`select code, count(*)::int as visitors from (
      select distinct on (visitor) country as code from views where ${WITHIN} order by visitor, at desc
    ) x group by 1 order by 2 desc, 1`, [d.from, d.to, zone, course])).rows;
}

/** Whole days in the given time zone, today included. Does not depend on the chosen range. */
export async function rightNow(db: Db, zone: string, course: string | null = null): Promise<Now> {
  const since = (n: number) => `count(distinct visitor) filter (where at >= (date_trunc('day', now() at time zone $1) - interval '${n} days') at time zone $1)::int`;
  return (await db.query<Now>(`select count(distinct visitor) filter (where seen_at > now() - interval '${HERE_NOW}')::int as now,
    ${since(0)} as today, ${since(6)} as week, ${since(29)} as month, count(distinct visitor)::int as ever
    from views where ($2::text is null or course = $2)`, [zone, course])).rows[0];
}

/** Course → how many people have it open. Somebody counts for the page that they looked at last. */
export async function hereNow(db: Db): Promise<Record<string, number>> {
  const { rows } = await db.query<{ course: string; n: number }>(`select course, count(*)::int as n from (
      select distinct on (visitor) course from views where seen_at > now() - interval '${HERE_NOW}' order by visitor, seen_at desc
    ) x where course is not null group by 1`);
  return Object.fromEntries(rows.map((r) => [r.course, r.n]));
}
