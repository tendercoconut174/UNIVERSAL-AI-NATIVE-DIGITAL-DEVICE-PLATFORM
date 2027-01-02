/**
 * Learner accounts: sign-up, sign-in, sync, erasure, stage-1 analytics.
 *
 * Optional in every sense. Accounts exist only when the deployment sets
 * a database and LEARNER_SESSION_SECRET; learning never requires one, and
 * nothing here is consulted by lessons, the tutor, planning, practice or
 * goal routing. An account buys sync across devices (and, later, a
 * credential) — local-only progress stays a first-class permanent option.
 *
 * Passwords are scrypt hashes (shared with admin auth), session and reset
 * tokens are random and stored hashed, analytics rows hold no name,
 * address or free text. Plain errors, no faked email: password reset
 * needs a configured email provider and says so when there is none.
 */
import { createHash, createHmac, randomBytes } from "node:crypto";
import { checkSignup, cleanEmail, emptySync, isMinor, mergeSync, parseSync, SHORTEST_PASSWORD, type AgeBand, type SyncState } from "../lib/account.ts";
import { parseAnalytics } from "../lib/analytics.ts";
import { hash, verifyPassword } from "./auth.ts";
import type { Db } from "./schema.ts";

export interface AccountsConfig { secret: string; email: { key: string; from: string } | null }

/** Accounts are off unless a database and a long session secret are both set. */
export function accountsConfig(env: Record<string, string | undefined> = process.env): AccountsConfig | null {
  const secret = env.LEARNER_SESSION_SECRET;
  if (!(env.DATABASE_URL || env.POSTGRES_URL) || !secret || secret.length < 32) return null;
  const email = env.RESEND_API_KEY && env.EMAIL_FROM ? { key: env.RESEND_API_KEY, from: env.EMAIL_FROM } : null;
  return { secret, email };
}
export const accountsEnabled = (env?: Record<string, string | undefined>) => accountsConfig(env) !== null;

const sha = (x: string) => createHash("sha256").update(x).digest("hex");
export const SESSION_DAYS = 30;
const TRIES = 8;

export interface Learner { id: string; email: string; ageBand: AgeBand; analyticsConsent: boolean; guardianEmail: string | null; guardianAnalyticsConsent?: boolean }
type Row = { id: string; email: string; password: string; age_band: AgeBand; guardian_email: string | null; analytics_consent: boolean; guardian_analytics_consent?: boolean };
const learnerOf = (r: Row): Learner => ({ id: r.id, email: r.email, ageBand: r.age_band, analyticsConsent: r.analytics_consent, guardianEmail: r.guardian_email, guardianAnalyticsConsent: r.guardian_analytics_consent === true });

/** Notes a try first, so many tries at once cannot slip through. */
async function mayTry(db: Db, who: string): Promise<boolean> {
  await db.query("delete from learner_tries where at < now() - interval '15 minutes'");
  await db.query("insert into learner_tries (who) values ($1)", [who]);
  const { rows: [{ n }] } = await db.query<{ n: number }>("select count(*)::int as n from learner_tries where who = $1", [who]);
  return n <= TRIES;
}
const forgive = (db: Db, who: string) => db.query("delete from learner_tries where who = $1", [who]);

async function begin(db: Db, learner: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.query("delete from learner_sessions where ends_at < now()");
  await db.query(`insert into learner_sessions (token, learner, ends_at) values ($1, $2, now() + interval '${SESSION_DAYS} days')`, [sha(token), learner]);
  return token;
}

export type AuthOutcome = { token: string; learner: Learner } | { error: string; status: number };
const fail = (error: string, status = 400): AuthOutcome => ({ error, status });

export async function signUp(db: Db, body: unknown, who: string): Promise<AuthOutcome> {
  const checked = checkSignup(body);
  if (!checked.ok) return fail(checked.error);
  if (!(await mayTry(db, `signup:${who}`))) return fail("Too many tries. Wait a few minutes and try again.", 429);
  const v = checked.value;
  const { rows } = await db.query<Row>(
    `insert into learners (email, password, age_band, guardian_email, guardian_consent_at, analytics_consent, guardian_analytics_consent)
     values ($1, $2, $3, $4, ${v.guardianConsent ? "now()" : "null"}, $5, $6)
     on conflict (email) do nothing returning *`,
    [v.email, await hash(v.password), v.ageBand, v.guardianEmail ?? null, v.analyticsConsent === true, v.guardianAnalyticsConsent === true]);
  if (!rows.length) return fail("An account with that email already exists. Sign in instead.", 409);
  await forgive(db, `signup:${who}`);
  return { token: await begin(db, rows[0].id), learner: learnerOf(rows[0]) };
}

export async function signIn(db: Db, body: unknown, who: string): Promise<AuthOutcome> {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const email = cleanEmail(b.email);
  const password = typeof b.password === "string" ? b.password : "";
  if (!email || !password || password.length > 1000) return fail("Email or password is not right.", 401);
  if (!(await mayTry(db, `login:${who}`)) || !(await mayTry(db, `login:${sha(email)}`)))
    return fail("Too many tries. Wait a few minutes and try again.", 429);
  const { rows: [row] } = await db.query<Row>("select * from learners where email = $1", [email]);
  // Hash either way, so timing does not say whether the account exists.
  const ok = row ? await verifyPassword(password, row.password) : (await hash(password), false);
  if (!ok || !row) return fail("Email or password is not right.", 401);
  await forgive(db, `login:${who}`); await forgive(db, `login:${sha(email)}`);
  return { token: await begin(db, row.id), learner: learnerOf(row) };
}

export async function learnerFor(db: Db, token: string | undefined): Promise<Learner | null> {
  if (!token) return null;
  const { rows: [row] } = await db.query<Row>(
    `select l.* from learner_sessions s join learners l on l.id = s.learner
     where s.token = $1 and s.ends_at > now()`, [sha(token)]);
  return row ? learnerOf(row) : null;
}
export const signOut = (db: Db, token: string) => db.query("delete from learner_sessions where token = $1", [sha(token)]);

export async function setAnalyticsConsent(db: Db, learner: string, on: boolean): Promise<void> {
  // A minor can switch analytics off any time; switching on needs the
  // guardian analytics consent recorded at sign-up.
  await db.query(
    `update learners set analytics_consent = $2 and (age_band = '18-plus' or guardian_analytics_consent)
     where id = $1`, [learner, on]);
}

/**
 * Sync: the browser sends its whole state, the server merges it with the
 * stored copy (merge-never-loses) and returns the merged state for the
 * browser to adopt. Two devices racing therefore converge instead of
 * overwriting each other.
 */
/**
 * Synced capstone records are a display copy only. Recorded results
 * live in recorded_results, written by server code at assessment
 * time; anything arriving through sync that claims to be recorded is
 * downgraded to self-assessed, so sync can never fabricate or
 * overwrite a server-recorded pass.
 */
const unrecord = (state: SyncState): SyncState => ({
  ...state,
  capstones: {
    ...state.capstones,
    records: state.capstones.records.map((r) => r.result.recorded || r.result.assessor === "provider"
      ? { submission: { ...r.submission, recorded: false }, result: { ...r.result, recorded: false, assessor: "self" as const } }
      : r),
  },
});

export async function syncState(db: Db, learner: string, body: unknown): Promise<{ state: SyncState } | { error: string; status: number }> {
  const parsed = parseSync(body);
  if (!parsed) return { error: "That progress could not be read, so nothing was changed.", status: 400 };
  const incoming = unrecord(parsed);
  const { rows: [row] } = await db.query<{ state: unknown }>("select state from learner_state where learner = $1", [learner]);
  const stored = unrecord(row ? parseSync(row.state) ?? emptySync() : emptySync());
  const merged = mergeSync(stored, incoming);
  await db.query(
    `insert into learner_state (learner, state, updated_at) values ($1, $2, now())
     on conflict (learner) do update set state = excluded.state, updated_at = now()`,
    [learner, JSON.stringify(merged)]);
  return { state: merged };
}

export async function exportAccount(db: Db, learner: Learner): Promise<Record<string, unknown>> {
  const { rows: [row] } = await db.query<{ state: unknown }>("select state from learner_state where learner = $1", [learner.id]);
  return {
    format: "nudge-account-export-1", exportedAt: new Date().toISOString(),
    email: learner.email, ageBand: learner.ageBand, guardianEmail: learner.guardianEmail,
    analyticsConsent: learner.analyticsConsent,
    state: row ? parseSync(row.state) : null,
  };
}

/** Right to erasure: password-confirmed, cascades to sessions, state and resets. */
export async function deleteAccount(db: Db, learner: Learner, password: unknown): Promise<{ ok: true } | { error: string; status: number }> {
  const { rows: [row] } = await db.query<Row>("select * from learners where id = $1", [learner.id]);
  if (!row || typeof password !== "string" || !(await verifyPassword(password, row.password)))
    return { error: "Password is not right, so the account was kept.", status: 401 };
  await db.query("delete from learners where id = $1", [learner.id]);
  return { ok: true };
}

/**
 * Password reset. Without an email provider this fails plainly — it never
 * pretends a message was sent. With one, the caller (route layer) sends
 * the token; it is never returned to the browser that asked.
 */
export async function requestReset(db: Db, body: unknown, who: string, config: AccountsConfig):
  Promise<{ email: string; token: string } | { error: string; status: number } | { ok: true }> {
  if (!config.email) return { error: "Password reset by email is not switched on here yet. Your progress in this browser is unaffected.", status: 501 };
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const email = cleanEmail(b.email);
  if (!email) return { ok: true }; // same answer either way
  if (!(await mayTry(db, `reset:${who}`))) return { error: "Too many tries. Wait a few minutes and try again.", status: 429 };
  const { rows: [row] } = await db.query<Row>("select * from learners where email = $1", [email]);
  if (!row) return { ok: true };
  const token = randomBytes(32).toString("base64url");
  await db.query("delete from learner_resets where learner = $1 or ends_at < now()", [row.id]);
  await db.query("insert into learner_resets (token, learner, ends_at) values ($1, $2, now() + interval '1 hour')", [sha(token), row.id]);
  return { email, token };
}

export async function confirmReset(db: Db, body: unknown): Promise<{ ok: true } | { error: string; status: number }> {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  if (typeof b.token !== "string" || typeof b.password !== "string" || b.password.length < SHORTEST_PASSWORD || b.password.length > 1000)
    return { error: `Choose a password of at least ${SHORTEST_PASSWORD} characters.`, status: 400 };
  const { rows: [row] } = await db.query<{ learner: string }>(
    "delete from learner_resets where token = $1 and ends_at > now() returning learner", [sha(b.token)]);
  if (!row) return { error: "That reset link has expired or was already used. Ask for a new one.", status: 400 };
  await db.query("update learners set password = $2 where id = $1", [row.learner, await hash(b.password)]);
  await db.query("delete from learner_sessions where learner = $1", [row.learner]);
  return { ok: true };
}

/**
 * Stage-1 analytics ingestion. Consented only — the account's stored
 * consent and the payload's consent must both say yes — aggregated into
 * daily counters, with a day-scoped HMAC so active learners can be
 * counted without storing who they are.
 */
export async function ingestAnalytics(db: Db, learner: Learner, body: unknown, secret: string):
  Promise<{ ok: true; counted: number } | { error: string; status: number }> {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  if (b.consent !== true || !learner.analyticsConsent) return { error: "Analytics are off for this account, so nothing was counted.", status: 403 };
  if (isMinor(learner.ageBand) && !learner.guardianAnalyticsConsent)
    return { error: "Analytics for under-18 accounts need guardian consent, so nothing was counted.", status: 403 };
  const events = parseAnalytics(b.events);
  if (!events) return { error: "Those events could not be read.", status: 400 };
  const day = new Date().toISOString().slice(0, 10);
  const learnerHash = createHmac("sha256", secret).update(`${day}:${learner.id}`).digest("hex");
  await db.query("insert into analytics_learners (day, learner_hash) values ($1, $2) on conflict do nothing", [day, learnerHash]);
  for (const e of events)
    await db.query(
      `insert into analytics_counts (day, kind, domain, slug, bucket, n) values ($1, $2, $3, $4, $5, $6)
       on conflict (day, kind, domain, slug, bucket) do update set n = analytics_counts.n + excluded.n`,
      [day, e.kind, e.domain, e.slug ?? "", e.bucket ?? "", e.count ?? 1]);
  return { ok: true, counted: events.reduce((a, e) => a + (e.count ?? 1), 0) };
}

export interface AccountsSummary {
  accounts: number; active7: number; active30: number; lessonsCompleted: number;
  /** Learners by lessons-done band, from synced state. Aggregates only. */
  masteryBands: Record<string, number>;
}

export async function accountsSummary(db: Db): Promise<AccountsSummary> {
  const one = async (sql: string) => (await db.query<{ n: number }>(sql)).rows[0].n;
  const [accounts, active7, active30, lessonsCompleted] = await Promise.all([
    one("select count(*)::int as n from learners"),
    one("select count(*)::int as n from analytics_learners where day > current_date - 7"),
    one("select count(*)::int as n from analytics_learners where day > current_date - 30"),
    one("select coalesce(sum(n),0)::int as n from analytics_counts where kind = 'lesson_completed'"),
  ]);
  const { rows } = await db.query<{ state: unknown }>("select state from learner_state");
  const masteryBands: Record<string, number> = { "0": 0, "1-9": 0, "10-49": 0, "50+": 0 };
  for (const r of rows) {
    const done = parseSync(r.state)?.progress.done.length ?? 0;
    masteryBands[done === 0 ? "0" : done < 10 ? "1-9" : done < 50 ? "10-49" : "50+"]++;
  }
  return { accounts, active7, active30, lessonsCompleted, masteryBands };
}
