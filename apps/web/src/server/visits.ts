import type { Page } from "./pages.ts";
import { VISIT_ENDS, type Db } from "./schema.ts";

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const isId = (x: unknown): x is string => typeof x === "string" && ID.test(x);
/** Cubot makes phones. */
export const isBot = (agent: string | null) => !agent || /(?<!cu)bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|scan|fetch|curl|wget|python|java\/|go-http|axios/i.test(agent);
/** Two letters, or nothing. XX stands for unknown. */
export const countryOf = (x: string | null) => (x && /^[A-Z]{2}$/.test(x) && x !== "XX" ? x : null);

/** Somebody opened a page. Returns the name of this view, which the page reports back with. */
export async function openPage(db: Db, visitor: string, page: Page, country: string | null): Promise<string> {
  const { rows: [v] } = await db.query<{ visit: string; visits: number }>(
    `insert into visitors (id, visit) values ($1, gen_random_uuid())
     on conflict (id) do update set
       visit = case when visitors.seen_at < now() - interval '${VISIT_ENDS}' then excluded.visit else visitors.visit end,
       visits = visitors.visits + case when visitors.seen_at < now() - interval '${VISIT_ENDS}' then 1 else 0 end,
       seen_at = now()
     returning visit, visits`, [visitor]);
  // Loading the same page again is not another view.
  const { rows: [again] } = await db.query<{ id: string }>(
    `update views set seen_at = now()
     where id = (select id from views where visit = $1 order by at desc limit 1) and path = $2 returning id`, [v.visit, page.path]);
  if (again) return again.id;
  const { rows: [view] } = await db.query<{ id: string }>(
    "insert into views (visitor, visit, first_visit, path, course, lesson, country) values ($1, $2, $3, $4, $5, $6, $7) returning id",
    [visitor, v.visit, v.visits === 1, page.path, page.course, page.lesson, country]);
  return view.id;
}

/** The page is still open and was looked at for some more seconds. False if the visit is over, and a new one should begin. */
export async function stay(db: Db, visitor: string, view: string, seconds: number): Promise<boolean> {
  // Nobody can have looked for longer than the page has been open.
  const { rows } = await db.query(
    `with still as (
       update views set seconds = least(seconds + $3, ceil(extract(epoch from now() - at)))::int, seen_at = now()
       where id = $1 and visitor = $2 and seen_at > now() - interval '${VISIT_ENDS}' returning visitor
     ) update visitors set seen_at = now() from still where id = still.visitor returning id`, [view, visitor, seconds]);
  return rows.length > 0;
}
