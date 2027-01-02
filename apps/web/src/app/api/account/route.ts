import type { NextRequest } from "next/server";
import {
  confirmReset, deleteAccount, exportAccount, ingestAnalytics, requestReset,
  setAnalyticsConsent, signIn, signOut, signUp, syncState,
} from "@/server/accounts-core";
import {
  accountsConfig, currentLearner, dropLearnerToken, keepLearnerToken,
  learnerKey, learnerToken, sendResetEmail,
} from "@/server/accounts";
import { db } from "@/server/db";
import { exportRecords } from "@/server/records";

/**
 * Optional learner accounts. GET says whether accounts are switched on
 * and who is signed in, so the header and progress page can offer —
 * never require — an account. POST carries every account action.
 * Without a database and LEARNER_SESSION_SECRET this route is inert
 * and the site is exactly the local-only site it was: every lesson,
 * the tutor, planning, practice and goal routing work signed out.
 */
const foreign = (r: NextRequest) => {
  const origin = r.headers.get("origin");
  return !origin || !URL.canParse(origin) || new URL(origin).host !== r.headers.get("host");
};
const reply = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "cache-control": "no-store" } });

export async function GET() {
  const config = accountsConfig();
  if (!config) return reply({ enabled: false });
  const learner = await currentLearner().catch(() => null);
  return reply({ enabled: true, emailReset: !!config.email, learner: learner && { email: learner.email, ageBand: learner.ageBand, analyticsConsent: learner.analyticsConsent } });
}

export async function POST(request: NextRequest) {
  const config = accountsConfig();
  if (!config) return reply({ error: "Accounts are not switched on here. Learning works without one." }, 503);
  if (foreign(request)) return new Response(null, { status: 403 });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 2_000_000) throw new Error("too long"); // a whole sync state, capped
    body = Object(JSON.parse(text));
  } catch { return reply({ error: "That could not be read." }, 400); }

  try {
    const d = await db();
    const who = await learnerKey();
    switch (body.action) {
      case "signup": case "login": {
        const out = body.action === "signup" ? await signUp(d, body, who) : await signIn(d, body, who);
        if ("error" in out) return reply({ error: out.error }, out.status);
        await keepLearnerToken(out.token);
        return reply({ learner: { email: out.learner.email, ageBand: out.learner.ageBand, analyticsConsent: out.learner.analyticsConsent } });
      }
      case "logout": {
        const token = await learnerToken();
        if (token) await signOut(d, token);
        await dropLearnerToken();
        return reply({ ok: true });
      }
      case "reset-request": {
        const out = await requestReset(d, body, who, config);
        if ("error" in out) return reply({ error: out.error }, out.status);
        if ("token" in out) {
          const sent = await sendResetEmail(out.email, out.token, new URL(request.url).origin);
          if (!sent) return reply({ error: "The reset email could not be sent. Try again in a few minutes." }, 502);
        }
        return reply({ ok: true, said: "If that email has an account, a reset link is on its way." });
      }
      case "reset": {
        const out = await confirmReset(d, body);
        return "error" in out ? reply({ error: out.error }, out.status) : reply({ ok: true });
      }
    }
    // Everything below needs a signed-in learner.
    const learner = await currentLearner();
    if (!learner) return reply({ error: "Sign in first — or keep learning without an account." }, 401);
    switch (body.action) {
      case "sync": {
        const out = await syncState(d, learner.id, body.state);
        return "error" in out ? reply({ error: out.error }, out.status) : reply({ state: out.state });
      }
      case "analytics": {
        const out = await ingestAnalytics(d, learner, body, config.secret);
        return "error" in out ? reply({ error: out.error }, out.status) : reply(out);
      }
      case "analytics-consent": {
        await setAnalyticsConsent(d, learner.id, body.on === true);
        return reply({ ok: true, analyticsConsent: body.on === true });
      }
      case "export": return reply({ export: { ...(await exportAccount(d, learner)), ...(await exportRecords(d, learner)) } });
      case "delete": {
        const out = await deleteAccount(d, learner, body.password);
        if ("error" in out) return reply({ error: out.error }, out.status);
        await dropLearnerToken();
        return reply({ ok: true });
      }
      default: return reply({ error: "Unknown action." }, 400);
    }
  } catch {
    return reply({ error: "Accounts are unavailable just now. Your progress in this browser is safe and learning continues without one." }, 503);
  }
}
