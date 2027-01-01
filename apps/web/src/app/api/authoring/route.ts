import type { NextRequest } from "next/server";
import { isAdmin } from "@/server/admin";
import { answerAuthoring } from "@/server/authoring";
import { RateLimiter, tutorConfig, tutorEnabled } from "@/server/tutor";
import { AUTHORING_LIMITS } from "@/lib/authoring";

/**
 * The authoring copilot. Admin-only: every request must carry the
 * dashboard session, checked here before the core runs (and again in
 * the core). It drafts lessons for review and returns export text for a
 * branch; it cannot write content, publish, or touch the repo. Without
 * an admin session it answers 403 and reveals nothing; without
 * TUTOR_API_KEY/TUTOR_MODEL drafting is inert but validation of an
 * edited draft still works for the admin.
 */
const limiter = new RateLimiter(AUTHORING_LIMITS.rateCount, AUTHORING_LIMITS.rateWindowMs);

const foreign = (r: NextRequest) => {
  const origin = r.headers.get("origin");
  return !origin || !URL.canParse(origin) || new URL(origin).host !== r.headers.get("host");
};

export async function GET() {
  if (!(await isAdmin())) return new Response(null, { status: 403 });
  return Response.json({ enabled: tutorEnabled() }, { headers: { "cache-control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (foreign(request)) return new Response(null, { status: 403 });
  const admin = await isAdmin();
  if (!admin) return Response.json({ error: "Authoring is for the administrator. Log in at /admin first." }, { status: 403 });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > AUTHORING_LIMITS.draftJson + 20_000) throw new Error("too long");
    body = Object(JSON.parse(text));
  } catch { return Response.json({ error: "That drafting request could not be read." }, { status: 400 }); }

  const result = await answerAuthoring(body, {
    config: tutorConfig(),
    limiter,
    address: request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "",
    isAdmin: admin,
  });
  return result.ok
    ? Response.json(result.value, { headers: { "cache-control": "no-store", "x-tutor-cache": result.cache } })
    : Response.json({ error: result.error }, { status: result.status, headers: { "cache-control": "no-store" } });
}
