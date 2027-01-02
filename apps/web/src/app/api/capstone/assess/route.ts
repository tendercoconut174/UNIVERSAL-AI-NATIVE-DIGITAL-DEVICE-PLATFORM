import type { NextRequest } from "next/server";
import { assessCapstone, RateLimiter } from "@/server/capstone-assess";
import { currentLearner } from "@/server/accounts";
import { tutorConfig, tutorEnabled } from "@/server/tutor";

/**
 * Recorded capstone assessment. POST { submission } -> { result,
 * assessment }, where result is the CapstoneResult the portfolio keeps
 * and assessment carries the outcome (pass / revise / not-yet), the
 * deterministic checks, reasons and specific next steps.
 *
 * The brief and rubric are resolved server-side from the authored
 * briefs; the client cannot supply its own. A recorded result needs a
 * signed-in account (the age band comes from the account, never the
 * client, so under-18 guardian gating cannot be talked around) and
 * explicit consent to send the submission to the provider.
 * Deterministic gates run before any provider call, borderline results
 * are judged twice, and submission text is never logged, stored or
 * cached here. Without TUTOR_API_KEY/TUTOR_MODEL this route answers
 * 501 and self-assessment is the honest fallback. See
 * docs/capstone-assessment-validity.md.
 */
// Assessment is the most expensive call on the site (up to two judge
// passes over a long submission), so the limit is tight: a capstone is
// days of work, and six recorded assessments an hour is generous.
const limiter = new RateLimiter(6, 60 * 60_000);

const foreign = (r: NextRequest) => {
  const origin = r.headers.get("origin");
  return !origin || !URL.canParse(origin) || new URL(origin).host !== r.headers.get("host");
};
const reply = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "cache-control": "no-store" } });

export function GET() {
  return reply({ enabled: tutorEnabled() });
}

export async function POST(request: NextRequest) {
  if (foreign(request)) return new Response(null, { status: 403 });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    // Code (60k) + report (30k) + declaration, with headroom.
    if (text.length > 128_000) throw new Error("too long");
    body = Object(JSON.parse(text));
  } catch { return reply({ error: "That submission could not be read." }, 400); }

  const learner = await currentLearner().catch(() => null);
  const out = await assessCapstone(
    { submission: body.submission, guardianProviderConsent: body.guardianProviderConsent },
    {
      config: tutorConfig(),
      limiter,
      address: request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "",
      learner: learner ? { ageBand: learner.ageBand } : null,
    },
  );
  return out.ok
    ? reply({ result: out.result, assessment: out.assessment })
    : reply(
        { error: out.error, ...(out.problems ? { problems: out.problems } : {}),
          ...(out.assessment ? { assessment: out.assessment } : {}) },
        out.status,
      );
}
