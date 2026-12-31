import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { before, rangeOf, today, zoneOf } from "@/lib/range";
import { HOURS, isIn, whoIs } from "./auth";
import { db, hasDb } from "./db";
import * as stats from "./stats";

/** The browser only accepts a cookie with this prefix over HTTPS and from this exact site. */
const COOKIE = "__Host-nudge-admin";

export const tokenOf = async () => (await cookies()).get(COOKIE)?.value;
export async function keepToken(token: string) {
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: HOURS * 3600 });
}
export async function dropToken() {
  (await cookies()).set(COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
}
export async function visitorKey() {
  const h = await headers();
  return whoIs(h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? null);
}

export const isAdmin = cache(async (): Promise<boolean> => {
  const token = await tokenOf();
  return !!token && hasDb() && isIn(await db(), token);
});
/** Stops everybody else. Every page and every action of the dashboard begins with this. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

/** The only way from a page to the numbers. It checks who is asking before it reads anything. */
export async function report(q: Record<string, string | string[] | undefined>, course: string | null = null) {
  await requireAdmin();
  const d = await db();
  const zone = zoneOf((await headers()).get("x-vercel-ip-timezone"));
  const now = today(zone);
  const first = (await stats.firstDay(d, zone)) ?? now;
  const range = rangeOf(q, now, first);
  const last = before(range);
  // A period from before the counting began would make any growth look too large, so it is not compared with.
  const [live, totals, earlier, trend, courses, countries, here, lessons] = await Promise.all([
    stats.rightNow(d, zone, course), stats.totals(d, range, zone, course), last.from < first ? null : stats.totals(d, last, zone, course), stats.trend(d, range, zone, course),
    stats.byCourse(d, range, zone), stats.byCountry(d, range, zone, course), stats.hereNow(d), course ? stats.byLesson(d, range, zone, course) : [],
  ]);
  // Somebody who has gone on to another course is not in this one any more.
  if (course) live.now = here[course] ?? 0;
  return { zone, range, live, totals, earlier, trend, courses, countries, here, lessons, today: now };
}
export type Report = Awaited<ReturnType<typeof report>>;
