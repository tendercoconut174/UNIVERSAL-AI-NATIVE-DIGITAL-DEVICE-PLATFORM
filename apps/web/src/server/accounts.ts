import "server-only";
import { cookies, headers } from "next/headers";
import { accountsConfig, learnerFor, SESSION_DAYS, type Learner } from "./accounts-core";
import { whoIs } from "./auth";
import { db, hasDb } from "./db";

export { accountsConfig, accountsEnabled } from "./accounts-core";

/** Same shape as the admin cookie: HTTPS-only, this exact site. */
const COOKIE = "__Host-nudge-learner";

export const learnerToken = async () => (await cookies()).get(COOKIE)?.value;
export async function keepLearnerToken(token: string) {
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 24 * 3600 });
}
export async function dropLearnerToken() {
  (await cookies()).set(COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
}
export async function learnerKey() {
  const h = await headers();
  return whoIs(h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? null);
}
/** The signed-in learner, or null. Null is a perfectly good way to learn here. */
export async function currentLearner(): Promise<Learner | null> {
  if (!accountsConfig() || !hasDb()) return null;
  return learnerFor(await db(), await learnerToken());
}

/** Sends the reset link through Resend. Only called when email is configured. */
export async function sendResetEmail(to: string, token: string, origin: string): Promise<boolean> {
  const config = accountsConfig();
  if (!config?.email) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${config.email.key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: config.email.from, to,
        subject: "Reset your Nudge password",
        text: `Somebody asked to reset the password for this Nudge account.\n\nOpen this link within an hour to choose a new one:\n${origin}/account?reset=${token}\n\nIf this was not you, ignore this message — nothing has changed. Your progress in your browser is unaffected either way.`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return r.ok;
  } catch { return false; }
}
