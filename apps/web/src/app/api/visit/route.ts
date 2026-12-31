import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { db, hasDb } from "@/server/db";
import { pageAt } from "@/server/pages";
import { countryOf, isBot, isId, openPage, stay } from "@/server/visits";

/** Counts visits. It takes reports in and gives no numbers out: those are only on the pages below /admin. */
const COOKIE = "nudge-visitor";
const YEAR = 365 * 24 * 3600;
/** Only sent back to this address, and no script can read it. */
const remember = (visitor: string, seconds: number) => ({ "set-cookie": `${COOKIE}=${visitor}; Path=/api/visit; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict` });
const nothing = () => new Response(null, { status: 204 });

/** Kept in memory only, and forgotten after a minute. */
const recent = new Map<string, number>();
let since = 0;
function tooMany(ip: string): boolean {
  if (Date.now() - since > 60_000) { recent.clear(); since = Date.now(); }
  const n = (recent.get(ip) ?? 0) + 1;
  recent.set(ip, n);
  return n > 240;
}
const foreign = (r: NextRequest) => {
  const origin = r.headers.get("origin");
  return !origin || !URL.canParse(origin) || new URL(origin).host !== r.headers.get("host");
};

export async function POST(request: NextRequest) {
  // Without a database the site works as before. Previews are not the public site.
  if (!hasDb() || process.env.VERCEL_ENV === "preview" || isBot(request.headers.get("user-agent"))) return nothing();
  if (foreign(request)) return new Response(null, { status: 403 });
  if (tooMany(request.headers.get("x-real-ip") ?? "")) return new Response(null, { status: 429 });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 500) throw new Error("too long");
    body = Object(JSON.parse(text));
  } catch { return new Response(null, { status: 400 }); }

  const known = request.cookies.get(COOKIE)?.value;
  try {
    if (isId(body.view)) {
      const seconds = Math.round(Number(body.seconds));
      if (!isId(known) || !(seconds >= 0 && seconds <= 3600)) return new Response(null, { status: 400 });
      return (await stay(await db(), known, body.view, seconds)) ? nothing() : new Response(null, { status: 410 });
    }
    const page = typeof body.path === "string" ? pageAt(body.path) : null;
    if (!page) return nothing(); // for example the page that says an address does not exist
    const visitor = isId(known) ? known : randomUUID();
    const view = await openPage(await db(), visitor, page, countryOf(request.headers.get("x-vercel-ip-country")));
    return Response.json({ view }, { headers: remember(visitor, YEAR) });
  } catch (e) {
    // The learner never notices that counting failed.
    console.error("visit not counted:", e instanceof Error ? e.message : e);
    return new Response(null, { status: 503 });
  }
}

/** Forgets the browser that asks. */
export const DELETE = () => new Response(null, { status: 204, headers: remember("", 0) });
