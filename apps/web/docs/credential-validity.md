# Credential validity, setup and verification

Internal document. No public claims are made from it until Aslam decides
to publish outcomes with methodology.

## What the credential is

One credential per course, issued only when both exist as
**server-recorded** results for the same course:

- a recorded mastery exam pass (70% overall, every chapter at half or
  better; see `docs/exam-validity.md`), and
- a recorded capstone pass (75% of the weighted rubric, essential
  criteria proficient; see `docs/capstone-assessment-validity.md`).

Recorded results are written by server code at assessment time and
bound to the account (`recorded_results`). The browser sends answers
or a submission, never a score. Recorded exam sittings are issued by
the server (random seed, retake cooldown from server records) and
marked by rebuilding the form from authored lessons. Capstone results
are persisted by the assessment route before they reach the browser;
if that write fails, no result is handed back. Synced client state
cannot create or overwrite recorded results — anything arriving
through sync that claims to be recorded is downgraded to
self-assessed. Deleting the account erases records, portfolio and
credentials; export covers them.

The credential document is Open Badges-shaped signed JSON
(`VerifiableCredential` + `OpenBadgeCredential`, achievement,
criteria, evidence record ids and scores) signed with Ed25519 over
canonical JSON (sorted keys). The proof embeds the public key (JWK),
so verification survives key rotation; the verification endpoint is
authoritative for issuance and revocation. This is compatibility of
shape and verifiability, not a claim of formal Open Badges 3.0
conformance certification — the proof type is `NudgeEd25519Proof2027`,
documented here, rather than a standard cryptosuite.

## What it does not prove

- **Identity beyond the account.** Assessment is automated and not
  proctored. The credential says so in its own description.
- **Unaided capstone authorship.** AI assistance is declared, not
  reliably detectable; the rubric judges the work and its evidence.
- **Item calibration.** Pass standards are documented defaults until
  analytics item data (consented aggregates) calibrates them.
- **Provider terms.** Before recorded capstone assessment is promoted,
  the assessment provider's retention/training terms for submission
  text, including minors', must be checked, and the eval harness run
  against the production model. Neither is done yet.

## Switching signing on (Aslam)

Credentials are off until `CREDENTIAL_SIGNING_KEY` is set. Recorded
results and portfolios work without it; issuance answers plainly that
signing is not switched on.

1. Generate an Ed25519 key pair somewhere private:

   ```sh
   openssl genpkey -algorithm ED25519 -out nudge-credential-key.pem
   base64 -w0 nudge-credential-key.pem
   ```

2. In Vercel → Settings → Environment Variables (Production), add
   `CREDENTIAL_SIGNING_KEY` with the base64 output (a raw PEM also
   works). Never paste it into chat, code or GitHub. Keep the PEM
   file somewhere safe and private; losing it means rotating (below),
   leaking it means anyone can sign credentials that verify against
   the embedded key — though the verification endpoint only honours
   credentials this server issued and has not revoked.
3. Optionally set `CREDENTIAL_KEY_ID` (default `nudge-credential-1`)
   and `CREDENTIAL_ISSUER_ID` (default: the site origin).
4. Redeploy. `/admin/credentials` shows signing on.

Accounts must also be on (database + `LEARNER_SESSION_SECRET`), since
a credential belongs to an account. Sign-up stays optional; learning
never needs one.

## Rotation and revocation

- **Rotation:** generate a new key, set `CREDENTIAL_SIGNING_KEY` and a
  new `CREDENTIAL_KEY_ID`, redeploy. Existing credentials keep
  verifying: each proof embeds its public key, and the endpoint
  checks issuance and revocation in the database.
- **Revocation:** `/admin/credentials` → Revoke with a reason.
  Verification then reports revoked. A revoked credential can be
  re-issued if the recorded passes still stand.
- **Erasure:** deleting the account deletes its credentials;
  verification then finds nothing.

## Verification

- Page: `/verify/<credential-id>` — valid / revoked / not found, with
  the signed JSON.
- API: `GET /api/credential/verify?id=<credential-id>` — the same,
  as JSON, no account needed.
- Offline: recompute canonical JSON (sorted keys, proof removed) and
  check the Ed25519 `proofValue` against `proof.publicKeyJwk`; then
  check revocation at the endpoint, since only the issuer knows.
