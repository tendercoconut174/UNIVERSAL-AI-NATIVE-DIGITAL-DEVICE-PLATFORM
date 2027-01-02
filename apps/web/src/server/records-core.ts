/**
 * Server-recorded results, portfolio and credential (month 2, stage 3).
 *
 * The rule this file exists to enforce: a recorded pass is created by
 * server code at assessment time, bound to the account, and stored in
 * tables synced client state cannot touch. The browser may send
 * answers or a submission; it may never send a score. Recorded exams
 * are sittings the server issues (random seed, cooldown checked here)
 * and marks by rebuilding the form from authored lessons. Capstone
 * results are persisted by the assessment route the moment judging
 * finishes; if persistence fails, no result is handed back.
 *
 * The credential is an Open Badges-shaped signed JSON document
 * (Ed25519 over canonical JSON), issued only when a recorded exam pass
 * and a recorded capstone pass for the same course both exist here.
 * Signing is env-gated: without CREDENTIAL_SIGNING_KEY there is no
 * credential, and everything else works. Wording stays honest:
 * automated assessment, not proctored, identity is the account.
 * See docs/credential-validity.md.
 */
import {
  createHash, createPrivateKey, createPublicKey, randomBytes, sign, verify,
  type KeyObject,
} from "node:crypto";
import { isMinor } from "../lib/account.ts";
import type { CapstoneBrief, CapstoneResult } from "../lib/capstone.ts";
import { buildExam, retakeAt, scoreExam, type Answer, type ExamAttempt, type ExamLesson } from "../lib/exam.ts";
import type { Learner } from "./accounts-core.ts";
import type { Db } from "./schema.ts";

export interface RecordedResult {
  id: string;
  kind: "exam" | "capstone";
  domain: string;
  course: string;
  briefId: string | null;
  score: number;
  passed: boolean;
  detail: Record<string, unknown>;
  at: string;
}

type ResultRow = {
  id: string; kind: "exam" | "capstone"; domain: string; course: string;
  brief_id: string | null; score: number; passed: boolean;
  detail: Record<string, unknown> | string; created_at: string | Date;
};
const resultOf = (r: ResultRow): RecordedResult => ({
  id: r.id, kind: r.kind, domain: r.domain, course: r.course, briefId: r.brief_id,
  score: Number(r.score), passed: r.passed,
  detail: typeof r.detail === "string" ? JSON.parse(r.detail) : r.detail ?? {},
  at: new Date(r.created_at).toISOString(),
});

const fail = (error: string, status = 400) => ({ error, status }) as const;

/** Consented aggregate counting only; no name, address or free text. */
async function countAnalytics(db: Db, learner: Learner, kind: string, domain: string, course: string, passed: boolean) {
  if (!learner.analyticsConsent) return;
  if (isMinor(learner.ageBand) && !learner.guardianAnalyticsConsent) return;
  const day = new Date().toISOString().slice(0, 10);
  await db.query(
    `insert into analytics_counts (day, kind, domain, slug, bucket, n) values ($1, $2, $3, $4, $5, 1)
     on conflict (day, kind, domain, slug, bucket) do update set n = analytics_counts.n + 1`,
    [day, kind, domain, course, passed ? "passed" : "not-yet"],
  ).catch(() => { /* analytics must never block a recorded result */ });
}

export async function listRecords(db: Db, learnerId: string): Promise<RecordedResult[]> {
  const { rows } = await db.query<ResultRow>(
    "select * from recorded_results where learner = $1 order by created_at asc", [learnerId]);
  return rows.map(resultOf);
}

/* ---------------- Recorded exams ---------------- */

const examAttempts = (records: RecordedResult[]): ExamAttempt[] =>
  records.filter((r) => r.kind === "exam").map((r) => ({
    id: r.id, domain: r.domain, course: r.course, at: r.at,
    score: r.score, passed: r.passed, recorded: true,
    chapters: Array.isArray(r.detail.chapters) ? r.detail.chapters as ExamAttempt["chapters"] : [],
  }));

/**
 * Issue a recorded sitting. The seed is the server's, so a learner
 * cannot shop for an easy form, and the retake cooldown is checked
 * against server records, not browser history.
 */
export async function startRecordedExam(
  db: Db, learner: Learner, domain: string, course: string, now = Date.now(),
): Promise<{ sittingId: string; seed: string; startedAt: string } | { error: string; status: number }> {
  const blocked = retakeAt(examAttempts(await listRecords(db, learner.id)), domain, course, now);
  if (blocked) return fail(`Next recorded attempt from ${new Date(blocked).toLocaleString()}. Practice forms stay open.`, 429);
  const seed = `${domain}:${course}:${randomBytes(18).toString("base64url")}`;
  const { rows: [row] } = await db.query<{ id: string; started_at: string | Date }>(
    "insert into exam_sittings (learner, domain, course, seed) values ($1, $2, $3, $4) returning id, started_at",
    [learner.id, domain, course, seed]);
  return { sittingId: row.id, seed, startedAt: new Date(row.started_at).toISOString() };
}

/**
 * Mark a recorded sitting. Answers come from the browser; the form,
 * the score and the pass decision are rebuilt here from authored
 * lessons. Any score/passed fields in the payload are ignored.
 * Resubmitting the same sitting returns the stored result unchanged.
 */
export async function submitRecordedExam(
  db: Db, learner: Learner, body: unknown, lessons: ExamLesson[],
): Promise<{ record: RecordedResult; scores: number[] } | { error: string; status: number }> {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  if (typeof b.sittingId !== "string" || !Array.isArray(b.answers))
    return fail("That sitting could not be read.");
  const { rows: [sitting] } = await db.query<{ id: string; domain: string; course: string; seed: string; submitted_at: string | Date | null }>(
    "select * from exam_sittings where id = $1 and learner = $2", [b.sittingId, learner.id]);
  if (!sitting) return fail("That recorded sitting does not exist for this account.", 404);

  const existing = (await listRecords(db, learner.id))
    .find((r) => r.kind === "exam" && r.detail.sittingId === sitting.id);
  if (existing) return { record: existing, scores: (existing.detail.scores as number[]) ?? [] };

  const items = buildExam(lessons, sitting.seed);
  if (b.answers.length > items.length) return fail("That sitting could not be read.");
  const answers: Answer[] = [];
  for (const a of b.answers) {
    if (a === null || a === undefined) answers.push(undefined);
    else if (typeof a === "number" && Number.isFinite(a)) answers.push(a);
    else if (typeof a === "string" && a.length <= 4000) answers.push(a);
    else return fail("That sitting could not be read.");
  }
  const r = scoreExam(items, answers);
  const detail = {
    sittingId: sitting.id,
    chapters: r.chapters.map(({ chapter, score, of }) => ({ chapter, score, of })),
    scores: r.scores,
    items: items.map((i) => i.id),
  };
  const { rows: [row] } = await db.query<ResultRow>(
    `insert into recorded_results (learner, kind, domain, course, score, passed, detail, source_key)
     values ($1, 'exam', $2, $3, $4, $5, $6, $7)
     on conflict (learner, kind, source_key) do update set source_key = excluded.source_key
     returning *`,
    [learner.id, sitting.domain, sitting.course, r.score, r.passed, JSON.stringify(detail), sitting.id]);
  await db.query("update exam_sittings set submitted_at = now() where id = $1", [sitting.id]);
  const record = resultOf(row);
  await countAnalytics(db, learner, "recorded_exam", record.domain, record.course, record.passed);
  return { record, scores: r.scores };
}

/* ---------------- Recorded capstones ---------------- */

/**
 * Persist a capstone assessment the server just produced. Called by
 * the assessment route before the result reaches the browser; the
 * submission text itself is not stored, only its hash and the rubric
 * outcome. A client-supplied result has no path in here.
 */
export async function recordCapstoneResult(
  db: Db, learner: Learner, brief: CapstoneBrief, result: CapstoneResult,
  submissionHash: string, assessment: Record<string, unknown>,
): Promise<RecordedResult> {
  const detail = {
    submissionId: result.submissionId,
    submissionHash,
    criteria: result.criteria,
    summary: result.summary,
    assessor: result.assessor,
    ...(result.model ? { model: result.model } : {}),
    outcome: assessment.outcome ?? (result.passed ? "pass" : "revise"),
    judges: assessment.judges ?? 1,
  };
  const sourceKey = createHash("sha256").update(`${result.submissionId}:${submissionHash}`).digest("hex");
  const { rows: [row] } = await db.query<ResultRow>(
    `insert into recorded_results (learner, kind, domain, course, brief_id, score, passed, detail, source_key)
     values ($1, 'capstone', $2, $3, $4, $5, $6, $7, $8)
     on conflict (learner, kind, source_key) do update set source_key = excluded.source_key
     returning *`,
    [learner.id, brief.domain, brief.course, brief.id, result.score, result.passed, JSON.stringify(detail), sourceKey]);
  const record = resultOf(row);
  await countAnalytics(db, learner, "recorded_capstone", record.domain, record.course, record.passed);
  return record;
}

/* ---------------- Portfolio ---------------- */

export interface PortfolioProfile {
  slug: string; displayName: string; isPublic: boolean; guardianPublicConsent: boolean;
}
type ProfileRow = { slug: string; display_name: string; is_public: boolean; guardian_public_consent: boolean };
const profileOf = (r: ProfileRow): PortfolioProfile => ({
  slug: r.slug, displayName: r.display_name, isPublic: r.is_public,
  guardianPublicConsent: r.guardian_public_consent,
});

/** Private by default: a profile row is created unpublished. */
export async function portfolioProfile(db: Db, learnerId: string): Promise<PortfolioProfile> {
  const { rows: [row] } = await db.query<ProfileRow>(
    `insert into portfolio_profiles (learner, slug) values ($1, $2)
     on conflict (learner) do update set learner = excluded.learner
     returning *`,
    [learnerId, randomBytes(9).toString("base64url").toLowerCase()]);
  return profileOf(row);
}

export async function setPortfolio(
  db: Db, learner: Learner, body: unknown,
): Promise<{ profile: PortfolioProfile } | { error: string; status: number }> {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const current = await portfolioProfile(db, learner.id);
  const displayName = typeof b.displayName === "string"
    ? b.displayName.replace(/\s+/g, " ").trim().slice(0, 60) : current.displayName;
  const isPublic = typeof b.isPublic === "boolean" ? b.isPublic : current.isPublic;
  const guardian = b.guardianPublicConsent === true || current.guardianPublicConsent;
  if (isPublic && isMinor(learner.ageBand) && !guardian)
    return fail("A public portfolio for a learner under 18 needs parent or guardian agreement. It stays private until then.", 403);
  const { rows: [row] } = await db.query<ProfileRow>(
    `update portfolio_profiles set display_name = $2, is_public = $3,
       guardian_public_consent = $4, updated_at = now()
     where learner = $1 returning *`,
    [learner.id, displayName, isPublic, guardian]);
  return { profile: profileOf(row) };
}

interface Mastery { lessonsDone: number; lessonsMastered: number; projects: { slug: string; stepsDone: number }[] }

/** Mastery/project summary from synced state. Display only — never credential evidence. */
async function masteryOf(db: Db, learnerId: string): Promise<Mastery> {
  const { rows: [row] } = await db.query<{ state: unknown }>(
    "select state from learner_state where learner = $1", [learnerId]);
  const state = (row?.state && typeof row.state === "object" ? row.state : {}) as Record<string, unknown>;
  const progress = (state.progress && typeof state.progress === "object" ? state.progress : {}) as Record<string, unknown>;
  const done = Array.isArray(progress.done) ? progress.done.length : 0;
  const marks = (progress.marks && typeof progress.marks === "object" ? progress.marks : {}) as Record<string, Record<string, { score?: number }>>;
  let mastered = 0;
  for (const kinds of Object.values(marks)) {
    const scores = Object.values(kinds ?? {}).map((m) => m?.score).filter((s): s is number => typeof s === "number");
    if (scores.length >= 2 && scores.reduce((a, s) => a + s, 0) / scores.length >= 0.85) mastered++;
  }
  const steps = (progress.steps && typeof progress.steps === "object" ? progress.steps : {}) as Record<string, unknown>;
  const projects = Object.entries(steps)
    .filter(([, v]) => Array.isArray(v) && v.length > 0)
    .map(([slug, v]) => ({ slug, stepsDone: (v as unknown[]).length }));
  return { lessonsDone: done, lessonsMastered: mastered, projects };
}

export interface CredentialView {
  id: string; domain: string; course: string; issuedAt: string;
  revokedAt: string | null; credential: Record<string, unknown>;
}
type CredentialRow = {
  id: string; domain: string; course: string; credential: Record<string, unknown> | string;
  issued_at: string | Date; revoked_at: string | Date | null;
};
const credentialOf = (r: CredentialRow): CredentialView => ({
  id: r.id, domain: r.domain, course: r.course,
  issuedAt: new Date(r.issued_at).toISOString(),
  revokedAt: r.revoked_at ? new Date(r.revoked_at).toISOString() : null,
  credential: typeof r.credential === "string" ? JSON.parse(r.credential) : r.credential,
});

export async function listCredentials(db: Db, learnerId: string): Promise<CredentialView[]> {
  const { rows } = await db.query<CredentialRow>(
    "select * from credentials where learner = $1 order by issued_at asc", [learnerId]);
  return rows.map(credentialOf);
}

export interface Portfolio {
  profile: PortfolioProfile;
  records: RecordedResult[];
  credentials: CredentialView[];
  mastery: Mastery;
  credentialEnabled: boolean;
}

export async function ownPortfolio(db: Db, learner: Learner): Promise<Portfolio> {
  const [profile, records, credentials, mastery] = await Promise.all([
    portfolioProfile(db, learner.id), listRecords(db, learner.id),
    listCredentials(db, learner.id), masteryOf(db, learner.id),
  ]);
  return { profile, records, credentials, mastery, credentialEnabled: !!credentialConfig() };
}

/**
 * The public face: only when explicitly published. Passed results,
 * active credentials and counts — no email, no age band, no failures,
 * no submission text.
 */
export async function publicPortfolio(db: Db, slug: string): Promise<Omit<Portfolio, "profile"> & { displayName: string } | null> {
  if (!/^[a-z0-9_-]{6,40}$/.test(slug)) return null;
  const { rows: [row] } = await db.query<ProfileRow & { learner: string }>(
    "select * from portfolio_profiles where slug = $1 and is_public = true", [slug]);
  if (!row) return null;
  const [records, credentials, mastery] = await Promise.all([
    listRecords(db, row.learner), listCredentials(db, row.learner), masteryOf(db, row.learner),
  ]);
  return {
    displayName: row.display_name || "Nudge learner",
    records: records.filter((r) => r.passed),
    credentials: credentials.filter((c) => !c.revokedAt),
    mastery,
    credentialEnabled: !!credentialConfig(),
  };
}

/* ---------------- Credential ---------------- */

export interface CredentialConfig { key: KeyObject; keyId: string; issuerId: string | null }

/**
 * Signing is off until Aslam sets CREDENTIAL_SIGNING_KEY (an Ed25519
 * private key, PEM or base64-of-PEM; see docs/credential-validity.md).
 * Like the session secret it lives only in deployment env vars.
 */
export function credentialConfig(env: Record<string, string | undefined> = process.env): CredentialConfig | null {
  const raw = env.CREDENTIAL_SIGNING_KEY?.trim();
  if (!raw) return null;
  const candidates = [
    raw.replace(/\\n/g, "\n"),
    Buffer.from(raw, "base64").toString("utf8"),
  ];
  for (const candidate of candidates) {
    try {
      const key = createPrivateKey(candidate);
      if (key.asymmetricKeyType !== "ed25519") return null;
      return { key, keyId: env.CREDENTIAL_KEY_ID?.trim() || "nudge-credential-1", issuerId: env.CREDENTIAL_ISSUER_ID?.trim() || null };
    } catch { /* try the next encoding */ }
  }
  try {
    const key = createPrivateKey({ key: Buffer.from(raw, "base64"), format: "der", type: "pkcs8" });
    if (key.asymmetricKeyType !== "ed25519") return null;
    return { key, keyId: env.CREDENTIAL_KEY_ID?.trim() || "nudge-credential-1", issuerId: env.CREDENTIAL_ISSUER_ID?.trim() || null };
  } catch { return null; }
}
export const credentialEnabled = (env?: Record<string, string | undefined>) => credentialConfig(env) !== null;

/** Canonical JSON: sorted keys at every depth, so signing is stable. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
}

const publicJwk = (key: KeyObject) => createPublicKey(key).export({ format: "jwk" }) as Record<string, unknown>;

/** What a course credential requires, checked only against server records. */
export function eligibility(records: RecordedResult[], domain: string, course: string) {
  const exam = records.filter((r) => r.kind === "exam" && r.domain === domain && r.course === course && r.passed).at(-1);
  const capstone = records.filter((r) => r.kind === "capstone" && r.domain === domain && r.course === course && r.passed).at(-1);
  return { exam: exam ?? null, capstone: capstone ?? null, eligible: !!exam && !!capstone };
}

export async function issueCredential(
  db: Db, learner: Learner,
  ask: { domain: string; course: string; courseTitle: string; origin: string },
  config: CredentialConfig | null = credentialConfig(),
): Promise<{ credential: CredentialView; alreadyIssued: boolean } | { error: string; status: number }> {
  if (!config)
    return fail("Credentials are not switched on here yet. Your recorded exam and capstone results are safe in your portfolio.", 501);
  const existing = (await listCredentials(db, learner.id))
    .find((c) => c.domain === ask.domain && c.course === ask.course && !c.revokedAt);
  if (existing) return { credential: existing, alreadyIssued: true };

  const { exam, capstone, eligible } = eligibility(await listRecords(db, learner.id), ask.domain, ask.course);
  if (!eligible || !exam || !capstone)
    return fail(
      `A ${ask.courseTitle} credential needs a recorded exam pass and a recorded capstone pass for that course. `
      + `${exam ? "Exam: passed." : "Exam: not passed yet."} ${capstone ? "Capstone: passed." : "Capstone: not passed yet."}`,
      403);

  const profile = await portfolioProfile(db, learner.id);
  const id = `urn:nudge:credential:${randomBytes(12).toString("base64url")}`;
  const issuer = config.issuerId || `${ask.origin}/`;
  const issuedAt = new Date().toISOString();
  const unsigned: Record<string, unknown> = {
    "@context": [
      "https://www.w3.org/ns/credentials/v2",
      "https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json",
    ],
    id,
    type: ["VerifiableCredential", "OpenBadgeCredential"],
    issuer: { id: issuer, type: ["Profile"], name: "Nudge" },
    validFrom: issuedAt,
    credentialSubject: {
      id: `urn:nudge:learner:${createHash("sha256").update(learner.id).digest("hex").slice(0, 32)}`,
      type: ["AchievementSubject"],
      ...(profile.displayName ? { name: profile.displayName } : {}),
      achievement: {
        id: `${ask.origin}/${ask.domain}/courses/${ask.course}`,
        type: ["Achievement"],
        name: `${ask.courseTitle} — Nudge course credential`,
        description:
          `Passed the ${ask.courseTitle} mastery exam and capstone on Nudge. `
          + "Assessment is automated and not proctored: the exam is a randomised sampled form taken unaided, "
          + "the capstone is proof of work judged against a published rubric. Identity is the learner account.",
        criteria: {
          narrative:
            "Recorded mastery exam pass (70% overall, every chapter at half or better) and recorded capstone pass "
            + "(75% of the weighted rubric, essential criteria proficient), both assessed and stored server-side.",
        },
      },
    },
    evidence: [
      { id: `urn:nudge:record:${exam.id}`, type: ["Evidence"], name: "Mastery exam", score: exam.score, at: exam.at },
      { id: `urn:nudge:record:${capstone.id}`, type: ["Evidence"], name: "Capstone", score: capstone.score, at: capstone.at },
    ],
    credentialStatus: {
      id: `${ask.origin}/api/credential/verify?id=${encodeURIComponent(id)}`,
      type: "NudgeRevocationCheck",
    },
  };
  const proofValue = sign(null, Buffer.from(canonicalJson(unsigned)), config.key).toString("base64url");
  const credential = {
    ...unsigned,
    proof: {
      type: "NudgeEd25519Proof2027",
      created: issuedAt,
      verificationMethod: `${issuer}#${config.keyId}`,
      proofPurpose: "assertionMethod",
      publicKeyJwk: publicJwk(config.key),
      proofValue,
    },
  };
  const { rows: [row] } = await db.query<CredentialRow>(
    `insert into credentials (id, learner, domain, course, credential)
     values ($1, $2, $3, $4, $5) returning *`,
    [id, learner.id, ask.domain, ask.course, JSON.stringify(credential)]);
  await countAnalytics(db, learner, "credential_issued", ask.domain, ask.course, true);
  return { credential: credentialOf(row), alreadyIssued: false };
}

/** Verify a credential document's signature against its embedded public key. */
export function verifyCredentialSignature(credential: Record<string, unknown>): boolean {
  try {
    const { proof, ...unsigned } = credential as { proof?: Record<string, unknown> } & Record<string, unknown>;
    if (!proof || typeof proof.proofValue !== "string" || !proof.publicKeyJwk) return false;
    const key = createPublicKey({ key: proof.publicKeyJwk as never, format: "jwk" });
    return verify(null, Buffer.from(canonicalJson(unsigned)), key, Buffer.from(proof.proofValue, "base64url"));
  } catch { return false; }
}

export interface Verification {
  found: boolean;
  valid: boolean;
  revoked: boolean;
  credential?: Record<string, unknown>;
  issuedAt?: string;
  reason?: string;
}

/** Public verification: issued here, signature sound, not revoked. */
export async function verifyCredential(db: Db, id: string): Promise<Verification> {
  if (!/^urn:nudge:credential:[A-Za-z0-9_-]{8,64}$/.test(id)) return { found: false, valid: false, revoked: false };
  const { rows: [row] } = await db.query<CredentialRow>("select * from credentials where id = $1", [id]);
  if (!row) return { found: false, valid: false, revoked: false };
  const view = credentialOf(row);
  const signature = verifyCredentialSignature(view.credential);
  return {
    found: true,
    valid: signature && !view.revokedAt,
    revoked: !!view.revokedAt,
    credential: view.credential,
    issuedAt: view.issuedAt,
    ...(view.revokedAt ? { reason: "Revoked by the issuer." } : signature ? {} : { reason: "Signature does not verify." }),
  };
}

export async function revokeCredential(db: Db, id: string, reason: string): Promise<boolean> {
  const { rows } = await db.query(
    `update credentials set revoked_at = now(), revocation_reason = $2
     where id = $1 and revoked_at is null returning id`,
    [id, reason.slice(0, 200) || "Revoked by the issuer."]);
  return rows.length > 0;
}

/* ---------------- Admin + export ---------------- */

export interface RecordsSummary {
  examAttempts: number; examPasses: number;
  capstoneAssessments: number; capstonePasses: number;
  credentialsIssued: number; credentialsRevoked: number;
  recent: { id: string; email: string; domain: string; course: string; issuedAt: string; revokedAt: string | null }[];
}

export async function recordsSummary(db: Db): Promise<RecordsSummary> {
  const one = async (sql: string) => (await db.query<{ n: number }>(sql)).rows[0].n;
  const [examAttempts, examPasses, capstoneAssessments, capstonePasses, credentialsIssued, credentialsRevoked] =
    await Promise.all([
      one("select count(*)::int as n from recorded_results where kind = 'exam'"),
      one("select count(*)::int as n from recorded_results where kind = 'exam' and passed"),
      one("select count(*)::int as n from recorded_results where kind = 'capstone'"),
      one("select count(*)::int as n from recorded_results where kind = 'capstone' and passed"),
      one("select count(*)::int as n from credentials"),
      one("select count(*)::int as n from credentials where revoked_at is not null"),
    ]);
  const { rows } = await db.query<{ id: string; email: string; domain: string; course: string; issued_at: string | Date; revoked_at: string | Date | null }>(
    `select c.id, l.email, c.domain, c.course, c.issued_at, c.revoked_at
     from credentials c join learners l on l.id = c.learner
     order by c.issued_at desc limit 50`);
  return {
    examAttempts, examPasses, capstoneAssessments, capstonePasses, credentialsIssued, credentialsRevoked,
    recent: rows.map((r) => ({
      id: r.id, email: r.email, domain: r.domain, course: r.course,
      issuedAt: new Date(r.issued_at).toISOString(),
      revokedAt: r.revoked_at ? new Date(r.revoked_at).toISOString() : null,
    })),
  };
}

/** Everything recorded about one learner, for account export. */
export async function exportRecords(db: Db, learner: Learner) {
  const [profile, records, credentials] = await Promise.all([
    portfolioProfile(db, learner.id), listRecords(db, learner.id), listCredentials(db, learner.id),
  ]);
  return { portfolio: profile, recordedResults: records, credentials };
}
