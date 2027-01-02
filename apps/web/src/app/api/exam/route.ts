import type { NextRequest } from "next/server";
import { currentLearner } from "@/server/accounts";
import { db } from "@/server/db";
import { courseRef, examLessons } from "@/server/exam-lessons";
import { listRecords, startRecordedExam, submitRecordedExam } from "@/server/records";

/**
 * Recorded mastery exams. The server issues the sitting (random seed,
 * cooldown from server records) and marks it by rebuilding the form
 * from authored lessons; the browser sends answers only, never a
 * score. Practice forms never touch this route and need no account.
 */
const foreign = (r: NextRequest) => {
  const origin = r.headers.get("origin");
  return !origin || !URL.canParse(origin) || new URL(origin).host !== r.headers.get("host");
};
const reply = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "cache-control": "no-store" } });

export async function GET(request: NextRequest) {
  const learner = await currentLearner().catch(() => null);
  if (!learner) return reply({ records: [] });
  const domain = request.nextUrl.searchParams.get("domain") ?? "";
  const course = request.nextUrl.searchParams.get("course") ?? "";
  const records = (await listRecords(await db(), learner.id))
    .filter((r) => r.kind === "exam" && (!domain || r.domain === domain) && (!course || r.course === course));
  return reply({ records });
}

export async function POST(request: NextRequest) {
  if (foreign(request)) return new Response(null, { status: 403 });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 64_000) throw new Error("too long");
    body = Object(JSON.parse(text));
  } catch { return reply({ error: "That could not be read." }, 400); }

  const learner = await currentLearner().catch(() => null);
  if (!learner)
    return reply({ error: "A recorded exam needs an account, so the result is yours to keep. Practice forms never do." }, 401);
  const domain = typeof body.domain === "string" ? body.domain : "";
  const course = typeof body.course === "string" ? body.course : "";
  if (!courseRef(domain, course)) return reply({ error: "That course does not exist." }, 404);

  try {
    const d = await db();
    if (body.action === "start") {
      const out = await startRecordedExam(d, learner, domain, course);
      return "error" in out ? reply({ error: out.error }, out.status) : reply(out);
    }
    if (body.action === "submit") {
      const lessons = examLessons(domain, course);
      if (!lessons) return reply({ error: "That course does not exist." }, 404);
      const out = await submitRecordedExam(d, learner, body, lessons);
      return "error" in out ? reply({ error: out.error }, out.status) : reply(out);
    }
    return reply({ error: "Unknown action." }, 400);
  } catch {
    return reply({ error: "Recorded exams are unavailable just now. Nothing was recorded; practice forms still work." }, 503);
  }
}
