import type { NextRequest } from "next/server";
import { answerPlan } from "@/server/planner";
import { RateLimiter, tutorConfig, tutorEnabled } from "@/server/tutor";

/**
 * Session planning with the tutor. GET says only whether it is switched
 * on, so the plan surface can stay purely deterministic when it is not.
 * POST sequences the deterministic candidates the browser proposed —
 * re-checked here against the compiled map — using a compact, consented
 * learner summary. Nothing is logged; plans may be answered from the
 * exact/semantic reply cache by learner-state signature. Without
 * TUTOR_API_KEY/TUTOR_MODEL this route is inert and the deterministic
 * plan stands alone.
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
  if (!tutorEnabled()) return Response.json({ error: "The planning tutor is not switched on here." }, { status: 503 });
  if (foreign(request)) return new Response(null, { status: 403 });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 16_000) throw new Error("too long"); // summary + capped candidates
    body = Object(JSON.parse(text));
  } catch { return Response.json({ error: "That plan could not be read." }, { status: 400 }); }

  const result = await answerPlan(body, {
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
