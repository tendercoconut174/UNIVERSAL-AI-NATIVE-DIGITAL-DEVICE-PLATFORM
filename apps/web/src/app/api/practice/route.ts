import type { NextRequest } from "next/server";
import { answerPractice } from "@/server/practice";
import { RateLimiter, tutorConfig, tutorEnabled } from "@/server/tutor";

/**
 * Generated practice with the tutor. GET says only whether it is switched
 * on, so the lesson stays purely authored when it is not. POST either
 * generates a validated practice set for one lesson (cached by
 * lesson+difficulty+misconception scope, shared across learners) or marks
 * a free-text answer against its rubric (never cached, never logged).
 * Without TUTOR_API_KEY/TUTOR_MODEL this route is inert and the authored
 * questions stand alone.
 */
const limiter = new RateLimiter(20, 10 * 60_000);

const foreign = (r: NextRequest) => {
  const origin = r.headers.get("origin");
  return !origin || !URL.canParse(origin) || new URL(origin).host !== r.headers.get("host");
};

export function GET() {
  return Response.json({ enabled: tutorEnabled() }, { headers: { "cache-control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!tutorEnabled()) return Response.json({ error: "Generated practice is not switched on here." }, { status: 503 });
  if (foreign(request)) return new Response(null, { status: 403 });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 16_000) throw new Error("too long"); // free-text answer + rubric at most
    body = Object(JSON.parse(text));
  } catch { return Response.json({ error: "That practice request could not be read." }, { status: 400 }); }

  const result = await answerPractice(body, {
    config: tutorConfig(),
    limiter,
    address: request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "",
  });
  return result.ok
    ? Response.json(result.value, {
        headers: { "cache-control": "no-store", "x-tutor-cache": result.cache },
      })
    : Response.json({ error: result.error }, { status: result.status, headers: { "cache-control": "no-store" } });
}
