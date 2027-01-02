import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { Db } from "./schema.ts";

/** The one administrator. There is no way to register, and nothing here knows about anybody else. */
export const HOURS = 12;
export const SHORTEST = 12;
const TRIES = 5;
const COST = { N: 2 ** 17, r: 8, p: 1, maxmem: 2 ** 28 };

const sha = (x: string) => createHash("sha256").update(x).digest("hex");
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const stretch = (password: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(password.normalize("NFKC"), salt, 64, COST, (e, key) => (e ? no(e) : ok(key))));

export async function hash(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}.${(await stretch(password, salt)).toString("base64")}`;
}
/** Whether a password matches a stored scrypt hash. Shared with learner accounts. */
export async function verifyPassword(password: string, kept: string): Promise<boolean> {
  try { return await fitsInner(password, kept); } catch { return false; }
}
async function fitsInner(password: string, kept: string): Promise<boolean> {
  const [salt, key] = kept.split(".").map((x) => Buffer.from(x, "base64"));
  return timingSafeEqual(await stretch(password, salt), key);
}

/** For an IPv6 address the first half, because one household owns all of the second. */
export const whoIs = (ip: string | null) => sha(ip?.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip ?? "unknown");
/** Notes a try and says whether it is allowed. Noted first, so that many tries at once do not slip through. */
async function mayTry(db: Db, who: string): Promise<boolean> {
  await db.query("delete from admin_tries where at < now() - interval '15 minutes'");
  await db.query("insert into admin_tries (who) values ($1)", [who]);
  const { rows: [{ n }] } = await db.query<{ n: number }>("select count(*)::int as n from admin_tries where who = $1", [who]);
  return n <= TRIES;
}
const forgive = (db: Db, who: string) => db.query("delete from admin_tries where who = $1", [who]);

/** A code must be long, because it is as good as the password until it has been used. */
const usable = (code: string | undefined): code is string => !!code && code.length >= 16;
/** A code works once. After that a password can only be set with a different one. */
export async function setupOpen(db: Db, code: string | undefined): Promise<boolean> {
  if (!usable(code)) return false;
  const { rows } = await db.query<{ used_code: string }>("select used_code from admin");
  return !rows.length || rows[0].used_code !== sha(code);
}
export const hasPassword = async (db: Db) => (await db.query("select 1 from admin")).rows.length > 0;

export type Outcome = { token: string } | { error: "wrong" | "wait" | "short" | "closed" };

async function begin(db: Db): Promise<{ token: string }> {
  const token = randomBytes(32).toString("base64url");
  await db.query("delete from admin_sessions where ends_at < now()");
  await db.query(`insert into admin_sessions (token, ends_at) values ($1, now() + interval '${HOURS} hours')`, [sha(token)]);
  return { token };
}

export async function setUp(db: Db, code: string | undefined, given: string, password: string, who: string): Promise<Outcome> {
  if (!usable(code) || !(await setupOpen(db, code))) return { error: "closed" };
  if (!(await mayTry(db, who))) return { error: "wait" };
  if (!same(given, code)) return { error: "wrong" };
  if (password.length < SHORTEST) return { error: "short" };
  const { rows } = await db.query(
    `insert into admin (password, used_code) values ($1, $2)
     on conflict (only_one) do update set password = excluded.password, used_code = excluded.used_code, changed_at = now()
     where admin.used_code <> excluded.used_code returning 1`, [await hash(password), sha(code)]);
  if (!rows.length) return { error: "closed" };
  await db.query("delete from admin_sessions");
  await forgive(db, who);
  return begin(db);
}

export async function logIn(db: Db, password: string, who: string): Promise<Outcome> {
  if (!(await mayTry(db, who))) return { error: "wait" };
  const { rows: [admin] } = await db.query<{ password: string }>("select password from admin");
  if (!admin || password.length > 1000 || !(await verifyPassword(password, admin.password))) return { error: "wrong" };
  await forgive(db, who);
  return begin(db);
}

/** Ends every other session too. */
export async function changePassword(db: Db, old: string, password: string, who: string): Promise<Outcome> {
  if (password.length < SHORTEST || password.length > 1000) return { error: "short" };
  const known = await logIn(db, old, who);
  if ("error" in known) return known;
  await db.query("update admin set password = $1, changed_at = now()", [await hash(password)]);
  await db.query("delete from admin_sessions");
  return begin(db);
}

export async function isIn(db: Db, token: string | undefined): Promise<boolean> {
  return !!token && (await db.query("select 1 from admin_sessions where token = $1 and ends_at > now()", [sha(token)])).rows.length > 0;
}
export const logOut = (db: Db, token: string) => db.query("delete from admin_sessions where token = $1", [sha(token)]);
