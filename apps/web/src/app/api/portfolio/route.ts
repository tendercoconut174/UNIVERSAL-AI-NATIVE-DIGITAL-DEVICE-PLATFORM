import type { NextRequest } from "next/server";
import { currentLearner } from "@/server/accounts";
import { db } from "@/server/db";
import { ownPortfolio, setPortfolio } from "@/server/records";

/**
 * The learner's own portfolio: server-recorded results, credentials,
 * mastery summary, visibility. Private by default; publishing is
 * explicit, revocable, and guardian-gated for under-18s.
 */
const foreign = (r: NextRequest) => {
  const origin = r.headers.get("origin");
  return !origin || !URL.canParse(origin) || new URL(origin).host !== r.headers.get("host");
};
const reply = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "cache-control": "no-store" } });

export async function GET() {
  const learner = await currentLearner().catch(() => null);
  if (!learner) return reply({ signedIn: false });
  try {
    return reply({ signedIn: true, portfolio: await ownPortfolio(await db(), learner) });
  } catch {
    return reply({ error: "Your portfolio is unavailable just now." }, 503);
  }
}

export async function POST(request: NextRequest) {
  if (foreign(request)) return new Response(null, { status: 403 });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 4_000) throw new Error("too long");
    body = Object(JSON.parse(text));
  } catch { return reply({ error: "That could not be read." }, 400); }
  const learner = await currentLearner().catch(() => null);
  if (!learner) return reply({ error: "Sign in first — or keep learning without an account." }, 401);
  try {
    const out = await setPortfolio(await db(), learner, body);
    return "error" in out ? reply({ error: out.error }, out.status) : reply(out);
  } catch {
    return reply({ error: "Your portfolio is unavailable just now. Nothing was changed." }, 503);
  }
}
