import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { after, before as first, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { axis, duration, groups } from "../src/lib/figures.ts";
import { before, queryOf, rangeOf, today, zoneOf } from "../src/lib/range.ts";
import { changePassword, isIn, logIn, logOut, setUp, setupOpen, whoIs } from "../src/server/auth.ts";
import { COURSES, pageAt } from "../src/server/pages.ts";
import { SCHEMA, type Db } from "../src/server/schema.ts";
import * as stats from "../src/server/stats.ts";
import { countryOf, isBot, openPage, stay } from "../src/server/visits.ts";

let pg: PGlite, db: Db;
first(async () => {
  pg = new PGlite();
  db = { query: async <R>(text: string, params?: unknown[]) => ({ rows: (await pg.query<R>(text, params)).rows }) };
  // Twice, because every new server does this again.
  for (const s of [...SCHEMA, ...SCHEMA]) await db.query(s);
});
after(() => pg.close());

const course = COURSES[0];
const at = (slug: string) => pageAt(`/ai/learn/${slug}`)!;
/** Moves all that happened so far into the past. */
const pass = async (time: string) => {
  await db.query(`update visitors set seen_at = seen_at - interval '${time}', first_at = first_at - interval '${time}'`);
  await db.query(`update views set seen_at = seen_at - interval '${time}', at = at - interval '${time}'`);
};
const NOW = today("UTC");
const month = rangeOf({}, NOW, "2020-01-01");

test("only real pages are counted, and a lesson belongs to the course that it comes from", () => {
  for (const c of COURSES) for (const l of c.lessons) assert.deepEqual(pageAt(`/${c.id.split("/")[0]}/learn/${l.slug}`), { path: `/${c.id.split("/")[0]}/learn/${l.slug}`, course: c.id, lesson: l.slug });
  assert.equal(pageAt(`/${course.id.replace("/", "/courses/")}`)?.course, course.id);
  assert.equal(pageAt("/linux/courses")?.course, null);
  for (const path of ["/admin", "/ai/learn/nothing", "/ai/nothing", "/nothing", "/ai/learn/vectors/more", "", "/ai/", "//"]) assert.equal(pageAt(path), null, path);
});

test("views, visits, new and returning visitors come from what happened", async () => {
  const [a, b, c] = [randomUUID(), randomUUID(), randomUUID()];
  const [one, two] = course.lessons;
  const view = await openPage(db, a, at(one.slug), "DE");
  assert.equal(await openPage(db, a, at(one.slug), "DE"), view, "loading a page again is not another view");
  await openPage(db, a, at(two.slug), "DE");
  await openPage(db, b, pageAt("/")!, "IN");
  let t = await stats.totals(db, month, "UTC");
  assert.deepEqual(t, { visitors: 2, returning: 0, visits: 2, views: 3, seconds: 0, courseVisitors: 1 });

  await pass("2 days");
  await openPage(db, a, at(one.slug), "FR");
  await openPage(db, c, at(one.slug), null);
  t = await stats.totals(db, month, "UTC");
  assert.deepEqual([t.visitors, t.returning, t.visits, t.views, t.courseVisitors], [3, 1, 4, 5, 2]);

  const usage = await stats.byCourse(db, month, "UTC");
  assert.deepEqual(usage.map((x) => [x.id, x.visitors, x.visits, x.views]), [[course.id, 2, 3, 4]]);
  assert.deepEqual((await stats.byLesson(db, month, "UTC", course.id)).map((x) => [x.id, x.visitors, x.visits]), [[one.slug, 2, 3], [two.slug, 1, 1]]);
  // The one who moved from Germany to France counts once, so the countries add up to all visitors.
  assert.deepEqual((await stats.byCountry(db, month, "UTC")).map((x) => [x.code, x.visitors]).sort(), [["FR", 1], ["IN", 1], [null, 1]].sort());

  for (const grain of ["day", "week", "month"] as const) {
    const points = await stats.trend(db, { ...month, grain }, "UTC");
    assert.equal(points.reduce((s, p) => s + p.views, 0), 5);
    if (grain === "day") assert.deepEqual([points.length, points.at(-1)!.on, points.at(-1)!.visitors, points.at(-1)!.returning, points.at(-3)!.visitors], [30, NOW, 2, 1, 2]);
  }
  const live = await stats.rightNow(db, "UTC");
  assert.deepEqual([live.now, live.today, live.week, live.ever], [2, 2, 3, 3]);
  assert.deepEqual(await stats.hereNow(db), { [course.id]: 2 });
  assert.equal(await stats.firstDay(db, "UTC"), new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10));
});

test("time only counts while the page is open, and a long break begins a new visit", async () => {
  const me = randomUUID();
  const view = await openPage(db, me, at(course.lessons[2].slug), null);
  await pass("1 minute");
  assert.equal(await stay(db, me, view, 3600), true);
  const seconds = async () => (await db.query<{ seconds: number }>("select seconds from views where id = $1", [view])).rows[0].seconds;
  assert.ok((await seconds()) >= 60 && (await seconds()) <= 65, "nobody looks for an hour within a minute");
  assert.equal(await stay(db, randomUUID(), view, 5), false, "only the same visitor can report");
  await pass("31 minutes");
  assert.equal(await stay(db, me, view, 5), false);
  assert.notEqual(await openPage(db, me, at(course.lessons[2].slug), null), view);
  assert.equal((await db.query<{ visits: number }>("select visits from visitors where id = $1", [me])).rows[0].visits, 2);
});

test("only the right password opens the dashboard, and only a few tries are allowed", async () => {
  const code = "a long setup code 1";
  assert.equal(await setupOpen(db, undefined), false);
  assert.equal(await setupOpen(db, "short"), false);
  assert.deepEqual(await logIn(db, "anything at all", "x"), { error: "wrong" });
  assert.deepEqual(await setUp(db, code, "a long setup code 2", "correct horse 1", "s"), { error: "wrong" });
  assert.deepEqual(await setUp(db, code, code, "short", "s"), { error: "short" });
  const made = await setUp(db, code, code, "correct horse 1", "s") as { token: string };
  assert.equal(await isIn(db, made.token), true);
  assert.deepEqual(await setUp(db, code, code, "somebody else 1", "s"), { error: "closed" }, "a code works once");
  const kept = JSON.stringify((await db.query("select * from admin, admin_sessions")).rows);
  for (const secret of ["correct horse 1", code, made.token]) assert.ok(!kept.includes(secret), "nothing secret is stored as it is");

  for (const bad of [undefined, "", "x", made.token.slice(1)]) assert.equal(await isIn(db, bad), false);
  for (let i = 0; i < 5; i++) assert.deepEqual(await logIn(db, "wrong password", "thief"), { error: "wrong" });
  assert.deepEqual(await logIn(db, "correct horse 1", "thief"), { error: "wait" });
  const other = await logIn(db, "correct horse 1", "me") as { token: string };
  assert.equal(await isIn(db, other.token), true, "others can still log in");
  await logOut(db, other.token);
  assert.equal(await isIn(db, other.token), false);

  assert.deepEqual(await changePassword(db, "not the old one", "correct horse 2", "me"), { error: "wrong" });
  const fresh = await changePassword(db, "correct horse 1", "correct horse 2", "me") as { token: string };
  assert.deepEqual([await isIn(db, made.token), await isIn(db, fresh.token)], [false, true], "other sessions end");
  assert.deepEqual(await logIn(db, "correct horse 1", "me"), { error: "wrong" });
  await db.query("update admin_sessions set ends_at = now() - interval '1 second'");
  assert.equal(await isIn(db, fresh.token), false, "a session ends by itself");
  assert.equal(whoIs("2001:db8:1:2:3:4:5:6"), whoIs("2001:db8:1:2:9:9:9:9"));
});

test("every admin page asks who is there, and no address gives numbers out", () => {
  const all = readdirSync("src/app", { recursive: true, encoding: "utf8" });
  const pages = all.filter((f) => /^admin\/.*page\.tsx$/.test(f) && !/^admin\/(login|setup)\//.test(f));
  assert.ok(pages.length >= 3);
  for (const f of pages) assert.match(readFileSync(`src/app/${f}`, "utf8"), /await (requireAdmin|report)\(/, f);
  assert.match(readFileSync("src/server/admin.ts", "utf8"), /export async function report\([^{]*\{\s*await requireAdmin\(\);/);
  assert.deepEqual(all.filter((f) => /^(admin|api)\/.*route\.ts$/.test(f)).sort(), ["api/account/route.ts", "api/authoring/route.ts", "api/capstone/assess/route.ts", "api/credential/route.ts", "api/credential/verify/route.ts", "api/exam/route.ts", "api/goal/route.ts", "api/plan/route.ts", "api/portfolio/route.ts", "api/practice/route.ts", "api/tutor/route.ts", "api/visit/route.ts"]);
  // The tutor addresses give no numbers out either: only whether they are on.
  assert.doesNotMatch(readFileSync("src/app/api/tutor/route.ts", "utf8"), /stats|visits|db\(/);
  assert.doesNotMatch(readFileSync("src/app/api/plan/route.ts", "utf8"), /stats|visits|db\(/);
  assert.doesNotMatch(readFileSync("src/app/api/practice/route.ts", "utf8"), /stats|visits|db\(/);
  assert.doesNotMatch(readFileSync("src/app/api/goal/route.ts", "utf8"), /stats|visits|db\(/);
  // The capstone assessment address gives no numbers out either. It does
  // write the recorded result to the database before replying.
  assert.doesNotMatch(readFileSync("src/app/api/capstone/assess/route.ts", "utf8"), /stats|visits/);
  assert.match(readFileSync("src/app/api/capstone/assess/route.ts", "utf8"), /recordCapstoneResult/);
  // Recorded-result addresses give out only the signed-in learner's own
  // records, or a credential's public verification.
  assert.match(readFileSync("src/app/api/exam/route.ts", "utf8"), /currentLearner/);
  assert.match(readFileSync("src/app/api/portfolio/route.ts", "utf8"), /currentLearner/);
  assert.match(readFileSync("src/app/api/credential/route.ts", "utf8"), /currentLearner/);
  assert.doesNotMatch(readFileSync("src/app/api/credential/verify/route.ts", "utf8"), /stats|visits|email/);
  // The authoring address is the administrator's alone and gives no numbers out.
  assert.match(readFileSync("src/app/api/authoring/route.ts", "utf8"), /await isAdmin\(\)/);
  assert.doesNotMatch(readFileSync("src/app/api/authoring/route.ts", "utf8"), /stats|visits|db\(/);
  assert.doesNotMatch(readFileSync("src/app/api/visit/route.ts", "utf8"), /export (const|async function|function) (GET|HEAD)|stats/);
});

test("dates, groups and axes", () => {
  assert.deepEqual([month.days, month.grain, month.to, month.preset], [30, "day", NOW, "30d"]);
  assert.deepEqual(rangeOf({ from: "2026-05-10", to: "2026-05-01" }, "2026-06-01", "2026-05-04"), { from: "2026-05-04", to: "2026-05-10", grain: "day", preset: "custom", days: 7 });
  assert.deepEqual(before({ from: "2026-05-04", to: "2026-05-10", grain: "day", preset: "custom", days: 7 }), { from: "2026-04-27", to: "2026-05-03" });
  assert.equal(rangeOf({ range: "12m", by: "day" }, NOW, "2020-01-01").grain, "week");
  for (const q of [{ range: "x", by: "x" }, { from: "2026-02-31", to: "2026-03-01" }, { from: ["2026-01-01"], to: "'; drop" }]) assert.deepEqual(rangeOf(q, NOW, "2020-01-01"), month);
  assert.equal(queryOf(month, { by: "week" }), "range=30d&by=week");
  assert.deepEqual([zoneOf("Asia/Tokyo"), zoneOf("nowhere"), zoneOf(null)], ["Asia/Tokyo", "UTC", "UTC"]);
  for (const n of [0, 1, 3, 7, 41, 999, 123456]) { const a = axis(n); assert.ok(a.at(-1)! >= n && a.length <= 6 && a.every(Number.isInteger), `${n}: ${a}`); }
  for (const n of [1, 4, 6, 50, 9000]) { const g = groups(n); assert.ok(g[0][0] === 1 && g.at(-1)![1] === n && g.every(([a, b], i) => a <= b && (!i || a === g[i - 1][1] + 1)), `${n}`); }
  assert.deepEqual([duration(42), duration(300), duration(3900)], ["42 s", "5 min", "1 h 5 min"]);
  assert.deepEqual([countryOf("DE"), countryOf("XX"), countryOf("T1"), countryOf(null)], ["DE", null, null, null]);
  assert.ok(isBot("Googlebot/2.1") && isBot(null) && !isBot("Mozilla/5.0 (Linux; Android 14; CUBOT P80)") && !isBot("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1"));
});
