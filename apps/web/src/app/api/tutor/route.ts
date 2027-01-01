import type { NextRequest } from "next/server";
import { answerTutor, RateLimiter, tutorConfig, tutorEnabled } from "@/server/tutor";

/**
 * The gated LLM tutor. GET says only whether it is switched on, so the
 * lesson page can leave the asking box out entirely when it is not.
 * POST answers one conversational turn about one lesson, grounded server-side in
 * that lesson's authored material. Nothing is logged; learner messages are
 * never stored. Identical asks may be answered from the exact-match reply
 * cache (see server/tutor-cache.ts) instead of a fresh provider call.
 * Without TUTOR_API_KEY/TUTOR_MODEL this route is inert and the site is
 * exactly the scripted tutor it was.
 */
const limiter = new RateLimiter();

const foreign = (r: NextRequest) => {
  const origin = r.headers.get("origin");
  return !origin || !URL.canParse(origin) || new URL(origin).host !== r.headers.get("host");
};

export function GET() {
  return Response.json({ enabled: tutorEnabled() }, { headers: { "cache-control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!tutorEnabled()) return Response.json({ error: "The asking tutor is not switched on here." }, { status: 503 });
  if (foreign(request)) return new Response(null, { status: 403 });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 16_000) throw new Error("too long"); // question + capped transcript + bench summary
    body = Object(JSON.parse(text));
  } catch { return Response.json({ error: "That question could not be read." }, { status: 400 }); }

  const result = await answerTutor(body, {
    config: tutorConfig(),
    limiter,
    address: request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "",
  });
  return result.ok
    ? Response.json(result.value, {
        // Observability without content: was this a fresh provider call,
        // or served from memory/Redis at no credit cost?
        headers: { "cache-control": "no-store", "x-tutor-cache": result.cache },
      })
    : Response.json({ error: result.error }, { status: result.status, headers: { "cache-control": "no-store" } });
}
