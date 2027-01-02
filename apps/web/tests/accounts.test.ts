import assert from "node:assert/strict";
import { after, before as first, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { checkSignup, emptySync, mergeSync, parseAnalytics, parseSync, type SyncState } from "../src/lib/account.ts";
import {
  accountsConfig, accountsSummary, confirmReset, deleteAccount, exportAccount,
  ingestAnalytics, learnerFor, requestReset, signIn, signOut, signUp, syncState,
} from "../src/server/accounts-core.ts";
import { SCHEMA, type Db } from "../src/server/schema.ts";

let pg: PGlite, db: Db;
first(async () => {
  pg = new PGlite();
  db = { query: async <R>(text: string, params?: unknown[]) => ({ rows: (await pg.query<R>(text, params)).rows }) };
  for (const s of [...SCHEMA, ...SCHEMA]) await db.query(s); // idempotent, like every server start
});
after(() => pg.close());

const state = (done: string[], updatedAt: string, extra: Partial<SyncState> = {}): SyncState => ({
  ...emptySync(), updatedAt, ...extra,
  progress: { ...emptySync().progress, done, marks: { vectors: { questions: { score: 0.5, misses: 1, on: "2027-01-01" } } } },
});

test("accounts are off by default and need both a database and a long secret", () => {
  assert.equal(accountsConfig({}), null);
  assert.equal(accountsConfig({ DATABASE_URL: "postgres://x" }), null);
  assert.equal(accountsConfig({ LEARNER_SESSION_SECRET: "x".repeat(40) }), null);
  assert.equal(accountsConfig({ DATABASE_URL: "postgres://x", LEARNER_SESSION_SECRET: "short" }), null);
  const on = accountsConfig({ POSTGRES_URL: "postgres://x", LEARNER_SESSION_SECRET: "x".repeat(40) });
  assert.ok(on && on.email === null, "email reset stays off until a provider is configured");
});

test("signup rules: age bands, guardian consent for minors, password length", () => {
  assert.equal(checkSignup({ email: "a@b.co", password: "long-enough", ageBand: "18-plus" }).ok, true);
  assert.equal(checkSignup({ email: "a@b.co", password: "short", ageBand: "18-plus" }).ok, false);
  assert.equal(checkSignup({ email: "nope", password: "long-enough", ageBand: "18-plus" }).ok, false);
  assert.equal(checkSignup({ email: "kid@b.co", password: "long-enough", ageBand: "13-17" }).ok, false, "minor without guardian");
  assert.equal(checkSignup({ email: "kid@b.co", password: "long-enough", ageBand: "under-13", guardianEmail: "kid@b.co", guardianConsent: true }).ok, false, "guardian must differ");
  assert.equal(checkSignup({ email: "kid@b.co", password: "long-enough", ageBand: "13-17", guardianEmail: "mum@b.co", guardianConsent: false }).ok, false);
  assert.equal(checkSignup({ email: "kid@b.co", password: "long-enough", ageBand: "13-17", guardianEmail: "mum@b.co", guardianConsent: true }).ok, true);
});

test("sync payloads are checked and merging never loses work", () => {
  assert.equal(parseSync({ progress: { done: "no" } }), null);
  assert.equal(parseSync(null), null);
  const a = state(["vectors"], "2027-01-01T10:00:00Z", { tutorConsent: true });
  const b = state(["probability"], "2027-01-02T10:00:00Z", { tutorConsent: false, guided: { vectors: { at: "check", done: ["explain", "predict"], on: true } } });
  const merged = mergeSync(a, b);
  assert.deepEqual([...merged.progress.done].sort(), ["probability", "vectors"], "both devices' lessons survive");
  assert.equal(merged.tutorConsent, false, "newer consent withdrawal wins");
  assert.equal(merged.guided.vectors.done.length, 2);
  assert.deepEqual(mergeSync(merged, a).progress.done.sort(), merged.progress.done.sort(), "re-syncing an old copy loses nothing");
  assert.equal(parseAnalytics([{ kind: "lesson_completed", domain: "ai", slug: "vectors" }])?.length, 1);
  assert.equal(parseAnalytics([{ kind: "free_text", domain: "ai" }]), null);
  assert.equal(parseAnalytics([{ kind: "session_started", domain: "ai", slug: "a b" }]), null);
});

test("sign up, sign in, session, sync conflict, analytics consent, export and erasure", async () => {
  const up = await signUp(db, { email: "Learner@Example.com", password: "correct horse battery", ageBand: "18-plus", analyticsConsent: true }, "ip1");
  assert.ok("token" in up, JSON.stringify(up));
  if (!("token" in up)) return;
  assert.equal(up.learner.email, "learner@example.com");
  const again = await signUp(db, { email: "learner@example.com", password: "correct horse battery", ageBand: "18-plus" }, "ip2");
  assert.ok("error" in again && again.status === 409);
  const wrong = await signIn(db, { email: "learner@example.com", password: "wrong wrong wrong" }, "ip3");
  assert.ok("error" in wrong && wrong.status === 401);
  const ghost = await signIn(db, { email: "ghost@example.com", password: "wrong wrong wrong" }, "ip4");
  assert.ok("error" in ghost && ghost.error === ("error" in wrong ? wrong.error : ""), "no account-existence leak");
  const me = await learnerFor(db, up.token);
  assert.equal(me?.id, up.learner.id);
  assert.equal(await learnerFor(db, "forged"), null);

  // Two devices sync different progress; both survive.
  const one = await syncState(db, up.learner.id, state(["vectors"], "2027-01-01T10:00:00Z"));
  assert.ok("state" in one);
  const two = await syncState(db, up.learner.id, state(["probability"], "2027-01-01T11:00:00Z"));
  assert.ok("state" in two && two.state.progress.done.includes("vectors") && two.state.progress.done.includes("probability"));
  const bad = await syncState(db, up.learner.id, { progress: { done: [1] } });
  assert.ok("error" in bad);

  const counted = await ingestAnalytics(db, up.learner, { consent: true, events: [{ kind: "lesson_completed", domain: "ai", slug: "vectors" }] }, "s".repeat(40));
  assert.ok("counted" in counted && counted.counted === 1);
  const refused = await ingestAnalytics(db, { ...up.learner, analyticsConsent: false }, { consent: true, events: [{ kind: "session_started", domain: "ai" }] }, "s".repeat(40));
  assert.ok("error" in refused && refused.status === 403, "opt-out honoured");
  const summary = await accountsSummary(db);
  assert.equal(summary.accounts, 1);
  assert.equal(summary.lessonsCompleted, 1);
  assert.equal(summary.active7, 1);
  assert.equal(summary.masteryBands["1-9"], 1);

  const exported = await exportAccount(db, up.learner);
  assert.equal(exported.email, "learner@example.com");
  assert.ok(exported.state);
  const kept = await deleteAccount(db, up.learner, "not the password");
  assert.ok("error" in kept);
  assert.deepEqual(await deleteAccount(db, up.learner, "correct horse battery"), { ok: true });
  assert.equal(await learnerFor(db, up.token), null, "sessions cascade away");
  assert.equal((await accountsSummary(db)).accounts, 0);
});

test("minor signup records guardian consent; login rate limit bites", async () => {
  const kid = await signUp(db, { email: "kid@example.com", password: "long-enough-1", ageBand: "13-17", guardianEmail: "mum@example.com", guardianConsent: true }, "ip5");
  assert.ok("token" in kid);
  if ("token" in kid) {
    const { rows } = await db.query<{ guardian_email: string; guardian_consent_at: string | null }>("select guardian_email, guardian_consent_at from learners where id = $1", [kid.learner.id]);
    assert.equal(rows[0].guardian_email, "mum@example.com");
    assert.ok(rows[0].guardian_consent_at);
    await signOut(db, kid.token);
    assert.equal(await learnerFor(db, kid.token), null);
  }
  for (let i = 0; i < 8; i++) await db.query("insert into learner_tries (who) values ('login:ip9')");
  const limited = await signIn(db, { email: "kid@example.com", password: "long-enough-1" }, "ip9");
  assert.ok("error" in limited && limited.status === 429);
});

test("password reset fails plainly without email, and works with a token when configured", async () => {
  const noEmail = await requestReset(db, { email: "kid@example.com" }, "ip6", { secret: "s".repeat(40), email: null });
  assert.ok("error" in noEmail && noEmail.status === 501);
  const config = { secret: "s".repeat(40), email: { key: "k", from: "Nudge <n@example.com>" } };
  const asked = await requestReset(db, { email: "kid@example.com" }, "ip7", config);
  assert.ok("token" in asked);
  const ghost = await requestReset(db, { email: "ghost@example.com" }, "ip8", config);
  assert.deepEqual(ghost, { ok: true }, "same outward answer for unknown email");
  if ("token" in asked) {
    assert.deepEqual(await confirmReset(db, { token: asked.token, password: "a brand new password" }), { ok: true });
    const reuse = await confirmReset(db, { token: asked.token, password: "a brand new password" });
    assert.ok("error" in reuse, "token works once");
    const back = await signIn(db, { email: "kid@example.com", password: "a brand new password" }, "ip10");
    assert.ok("token" in back);
  }
});

test("minor analytics ingestion needs guardian analytics consent", async () => {
  const no = await signUp(db, { email: "kid2@example.com", password: "long-enough-1", ageBand: "13-17", guardianEmail: "mum@example.com", guardianConsent: true, analyticsConsent: true }, "ip11");
  assert.ok("token" in no);
  if ("token" in no) {
    assert.equal(no.learner.analyticsConsent, false, "learner tick alone stays off");
    const refused = await ingestAnalytics(db, { ...no.learner, analyticsConsent: true }, { consent: true, events: [{ kind: "session_started", domain: "ai" }] }, "s".repeat(40));
    assert.ok("error" in refused && refused.status === 403, "server excludes minor without guardian analytics consent");
  }
  const yes = await signUp(db, { email: "kid3@example.com", password: "long-enough-1", ageBand: "13-17", guardianEmail: "mum@example.com", guardianConsent: true, analyticsConsent: true, guardianAnalyticsConsent: true }, "ip12");
  assert.ok("token" in yes);
  if ("token" in yes) {
    const counted = await ingestAnalytics(db, yes.learner, { consent: true, events: [{ kind: "item_attempt", domain: "ai", slug: "vectors", bucket: "questions-0-right-low", count: 4 }] }, "s".repeat(40));
    assert.ok("counted" in counted && counted.counted === 4, "aggregated counts ingest");
  }
});
