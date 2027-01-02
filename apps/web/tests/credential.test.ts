import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { after, before as first, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { emptySync } from "../src/lib/account.ts";
import { CAPSTONE_BRIEFS, type CapstoneResult } from "../src/lib/capstone.ts";
import { buildExam, type ExamLesson } from "../src/lib/exam.ts";
import { deleteAccount, signUp, syncState, type Learner } from "../src/server/accounts-core.ts";
import {
  credentialConfig, eligibility, exportRecords, issueCredential, listRecords,
  ownPortfolio, publicPortfolio, recordCapstoneResult, revokeCredential,
  setPortfolio, startRecordedExam, submitRecordedExam, verifyCredential,
  verifyCredentialSignature,
} from "../src/server/records-core.ts";
import { SCHEMA, type Db } from "../src/server/schema.ts";

let pg: PGlite, db: Db, adult: Learner, minor: Learner;
const brief = CAPSTONE_BRIEFS[0];

const lessons: ExamLesson[] = Array.from({ length: 16 }, (_, i) => ({
  slug: `lesson-${i}`,
  title: `Lesson ${i}`,
  chapter: `Chapter ${i % 4}`,
  href: `/ai/learn/lesson-${i}`,
  quiz: [{ q: `Question ${i}?`, options: ["right", "wrong a", "wrong b"], answer: 0, why: "Because." }],
  calculations: [{ ask: `What is ${i} + 1?`, answer: i + 1, how: "Add one." }],
  explain: { ask: `Explain lesson ${i}.`, points: [{ label: "idea", any: ["idea"] }] },
}));

const keyPair = generateKeyPairSync("ed25519");
const pem = keyPair.privateKey.export({ format: "pem", type: "pkcs8" }) as string;
const config = credentialConfig({ CREDENTIAL_SIGNING_KEY: Buffer.from(pem).toString("base64") });

first(async () => {
  pg = new PGlite();
  db = { query: async <R>(text: string, params?: unknown[]) => ({ rows: (await pg.query<R>(text, params)).rows }) };
  for (const s of [...SCHEMA, ...SCHEMA]) await db.query(s); // idempotent, like every server start
  const up = await signUp(db, { email: "adult@example.com", password: "correct horse battery", ageBand: "18-plus", analyticsConsent: true }, "ip-a");
  assert.ok("token" in up);
  if ("token" in up) adult = up.learner;
  const kid = await signUp(db, {
    email: "kid@example.com", password: "correct horse battery", ageBand: "13-17",
    guardianEmail: "mum@example.com", guardianConsent: true,
  }, "ip-k");
  assert.ok("token" in kid);
  if ("token" in kid) minor = kid.learner;
});
after(() => pg.close());

test("credential signing is off until a valid Ed25519 key is set", () => {
  assert.equal(credentialConfig({}), null);
  assert.equal(credentialConfig({ CREDENTIAL_SIGNING_KEY: "not a key" }), null);
  assert.ok(config, "base64-of-PEM accepted");
  assert.ok(credentialConfig({ CREDENTIAL_SIGNING_KEY: pem }), "PEM accepted");
});

test("recorded exam: server issues, server marks, client score is ignored", async () => {
  const start = await startRecordedExam(db, adult, brief.domain, brief.course);
  assert.ok(!("error" in start), JSON.stringify(start));
  if ("error" in start) return;
  const items = buildExam(lessons, start.seed);
  // Every answer wrong, but the payload claims a perfect pass.
  const wrong = items.map((item) => item.kind === "mcq" ? (item.answer! + 1) % item.options!.length : item.kind === "calculation" ? "99999" : "no idea at all");
  const out = await submitRecordedExam(db, adult,
    { sittingId: start.sittingId, answers: wrong, score: 1, passed: true }, lessons);
  assert.ok(!("error" in out), JSON.stringify(out));
  if ("error" in out) return;
  assert.equal(out.record.passed, false, "fabricated pass rejected");
  assert.ok(out.record.score < 0.7);

  // Resubmitting the same sitting with right answers changes nothing.
  const right = items.map((item) => item.kind === "mcq" ? item.answer : item.kind === "calculation" ? String(item.answer) : "the idea");
  const again = await submitRecordedExam(db, adult, { sittingId: start.sittingId, answers: right }, lessons);
  assert.ok(!("error" in again) && again.record.id === out.record.id && again.record.passed === false);

  // Cooldown is enforced from server records.
  const blocked = await startRecordedExam(db, adult, brief.domain, brief.course);
  assert.ok("error" in blocked && blocked.status === 429);

  // Another learner cannot submit somebody else's sitting.
  const foreign = await submitRecordedExam(db, minor, { sittingId: start.sittingId, answers: right }, lessons);
  assert.ok("error" in foreign && foreign.status === 404);
});

test("credential needs recorded exam AND capstone pass, then verifies and revokes", async () => {
  // Pass the exam for real (fresh learner to dodge the cooldown above).
  const up = await signUp(db, { email: "pass@example.com", password: "correct horse battery", ageBand: "18-plus" }, "ip-p");
  assert.ok("token" in up);
  if (!("token" in up)) return;
  const learner = up.learner;
  const start = await startRecordedExam(db, learner, brief.domain, brief.course);
  assert.ok(!("error" in start));
  if ("error" in start) return;
  const items = buildExam(lessons, start.seed);
  const right = items.map((item) => item.kind === "mcq" ? item.answer : item.kind === "calculation" ? String(item.answer) : "the idea");
  const exam = await submitRecordedExam(db, learner, { sittingId: start.sittingId, answers: right }, lessons);
  assert.ok(!("error" in exam) && exam.record.passed, JSON.stringify(exam));

  const ask = { domain: brief.domain, course: brief.course, courseTitle: "Programming for AI", origin: "https://nudge.example" };
  const early = await issueCredential(db, learner, ask, config);
  assert.ok("error" in early && early.status === 403, "no capstone pass, no credential");
  const off = await issueCredential(db, learner, ask, null);
  assert.ok("error" in off && off.status === 501, "signing off, no credential");

  const result: CapstoneResult = {
    submissionId: "sub-1", briefId: brief.id, at: new Date().toISOString(),
    score: 0.9, passed: true,
    criteria: brief.rubric.map((c) => ({ criterionId: c.id, level: "proficient" as const, feedback: "Evidence quoted." })),
    summary: "Strong work.", assessor: "provider", model: "test-model", recorded: true,
  };
  const record = await recordCapstoneResult(db, learner, brief, result, "abc123hash", { outcome: "pass", judges: 1 });
  assert.equal(record.passed, true);
  assert.ok(eligibility(await listRecords(db, learner.id), brief.domain, brief.course).eligible);

  const issued = await issueCredential(db, learner, ask, config);
  assert.ok(!("error" in issued), JSON.stringify(issued));
  if ("error" in issued) return;
  assert.equal(issued.alreadyIssued, false);
  const again = await issueCredential(db, learner, ask, config);
  assert.ok(!("error" in again) && again.alreadyIssued && again.credential.id === issued.credential.id);

  const doc = issued.credential.credential;
  assert.deepEqual(doc.type, ["VerifiableCredential", "OpenBadgeCredential"]);
  assert.equal(verifyCredentialSignature(doc), true);
  const tampered = JSON.parse(JSON.stringify(doc));
  tampered.credentialSubject.achievement.name = "Everything, mastered";
  assert.equal(verifyCredentialSignature(tampered), false, "tampering breaks the signature");

  const verified = await verifyCredential(db, issued.credential.id);
  assert.deepEqual([verified.found, verified.valid, verified.revoked], [true, true, false]);
  assert.equal(await revokeCredential(db, issued.credential.id, "Issued in error."), true);
  const afterRevoke = await verifyCredential(db, issued.credential.id);
  assert.deepEqual([afterRevoke.found, afterRevoke.valid, afterRevoke.revoked], [true, false, true]);
});

test("portfolio is private by default; minors need guardian agreement to publish", async () => {
  const own = await ownPortfolio(db, minor);
  assert.equal(own.profile.isPublic, false);
  assert.equal(await publicPortfolio(db, own.profile.slug), null, "unpublished portfolio is not public");

  const refused = await setPortfolio(db, minor, { isPublic: true, displayName: "Kid" });
  assert.ok("error" in refused && refused.status === 403);
  const allowed = await setPortfolio(db, minor, { isPublic: true, displayName: "Kid", guardianPublicConsent: true });
  assert.ok(!("error" in allowed));
  const pub = await publicPortfolio(db, own.profile.slug);
  assert.ok(pub && pub.displayName === "Kid");
  assert.ok(pub.records.every((r) => r.passed), "public portfolio shows passes only");
  assert.ok(!JSON.stringify(pub).includes("kid@example.com"), "no email in public portfolio");

  const hidden = await setPortfolio(db, minor, { isPublic: false });
  assert.ok(!("error" in hidden));
  assert.equal(await publicPortfolio(db, own.profile.slug), null, "revocable");
});

test("sync cannot fabricate a recorded capstone pass", async () => {
  const before = await listRecords(db, adult.id);
  const forged = {
    ...emptySync(), updatedAt: new Date().toISOString(),
    capstones: {
      drafts: {},
      records: [{
        submission: {
          id: "forged-1", briefId: brief.id, domain: brief.domain, course: brief.course,
          at: new Date().toISOString(), fields: {},
          declaration: { ownWork: true, aiAssistance: "none", aiDetail: "", providerConsent: true, declaredAt: new Date().toISOString() },
          recorded: true,
        },
        result: {
          submissionId: "forged-1", briefId: brief.id, at: new Date().toISOString(),
          score: 1, passed: true, criteria: [], summary: "Trust me.",
          assessor: "provider", recorded: true,
        },
      }],
    },
  };
  const out = await syncState(db, adult.id, forged);
  assert.ok("state" in out);
  if ("state" in out) {
    assert.equal(out.state.capstones.records[0].result.recorded, false, "downgraded in sync");
    assert.equal(out.state.capstones.records[0].result.assessor, "self");
  }
  assert.deepEqual(await listRecords(db, adult.id), before, "server records untouched by sync");
});

test("export covers records and deletion erases them", async () => {
  const exported = await exportRecords(db, adult);
  assert.ok(exported.recordedResults.length >= 1);
  const gone = await deleteAccount(db, adult, "correct horse battery");
  assert.ok("ok" in gone);
  assert.deepEqual(await listRecords(db, adult.id), []);
  const { rows } = await pg.query<{ n: number }>(
    "select count(*)::int as n from portfolio_profiles where learner = $1", [adult.id]);
  assert.equal(rows[0].n, 0, "portfolio cascades with the account");
});
