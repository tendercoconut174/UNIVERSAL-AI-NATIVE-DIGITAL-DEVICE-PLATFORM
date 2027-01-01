import type { NextRequest } from "next/server";
import { answerGoal } from "@/server/goal";
import { RateLimiter, tutorConfig, tutorEnabled } from "@/server/tutor";

/**
 * Goal routing with the tutor. GET says only whether it is switched
 * on, so the goal surface can stay purely deterministic when it is
 * not. POST interprets a goal in the learner's own words and chooses
 * the ends of the route from candidates rebuilt here against the
 * compiled map — or asks one clarifying question. The route itself
 * (prerequisite closure, skips) is built in the browser either way.
 * Nothing is logged; routings may be answered from the exact/semantic
 * reply cache by normalised goal. Without TUTOR_API_KEY/TUTOR_MODEL
 * this route is inert and lexical routing stands alone.
 */
const limiter = new RateLimiter(10, 10 * 60_000);

const foreign = (r: NextRequest) => {
  const origin = r.headers.get("origin");
  return !origin || !URL.canParse(origin) || new URL(origin).host !== r.headers.get("host");
};

export function GET() {
  return Response.json({ enabled: tutorEnabled() }, { headers: { "cache-control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!tutorEnabled()) return Response.json({ error: "The routing tutor is not switched on here." }, { status: 503 });
  if (foreign(request)) return new Response(null, { status: 403 });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 4_000) throw new Error("too long"); // goal + compact summary
    body = Object(JSON.parse(text));
  } catch { return Response.json({ error: "That goal could not be read." }, { status: 400 }); }

  const result = await answerGoal(body, {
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
