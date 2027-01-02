import type { NextRequest } from "next/server";
import { briefFor } from "@/lib/capstone";
import { currentLearner } from "@/server/accounts";
import { db } from "@/server/db";
import { courseRef } from "@/server/exam-lessons";
import { credentialEnabled, issueCredential, listCredentials } from "@/server/records";

/**
 * Credential issuance. Only when a recorded exam pass and a recorded
 * capstone pass for the same course exist server-side, and only when
 * signing is switched on (CREDENTIAL_SIGNING_KEY). No client-supplied
 * result is ever consulted.
 */
const foreign = (r: NextRequest) => {
  const origin = r.headers.get("origin");
  return !origin || !URL.canParse(origin) || new URL(origin).host !== r.headers.get("host");
};
const reply = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "cache-control": "no-store" } });

export async function GET() {
  const learner = await currentLearner().catch(() => null);
  if (!learner) return reply({ enabled: credentialEnabled(), credentials: [] });
  return reply({ enabled: credentialEnabled(), credentials: await listCredentials(await db(), learner.id) });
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
  if (!learner)
    return reply({ error: "A credential needs an account, so it belongs to somebody. Learning never does." }, 401);
  const domain = typeof body.domain === "string" ? body.domain : "";
  const course = typeof body.course === "string" ? body.course : "";
  const ref = courseRef(domain, course);
  if (!ref || !briefFor(domain, course))
    return reply({ error: "That course has no credential yet." }, 404);
  try {
    const out = await issueCredential(await db(), learner, {
      domain, course, courseTitle: ref.courseTitle, origin: new URL(request.url).origin,
    });
    return "error" in out ? reply({ error: out.error }, out.status) : reply(out);
  } catch {
    return reply({ error: "Credentials are unavailable just now. Your recorded results are safe." }, 503);
  }
}
