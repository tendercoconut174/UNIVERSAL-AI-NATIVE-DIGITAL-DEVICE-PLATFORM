import type { Metadata } from "next";
import { revoke } from "@/app/admin/actions";
import { Shell } from "@/components/admin/shell";
import { accountsConfig } from "@/server/accounts";
import { requireAdmin } from "@/server/admin";
import { db } from "@/server/db";
import { credentialEnabled, recordsSummary } from "@/server/records";

export const metadata: Metadata = { title: "Credentials" };
export const dynamic = "force-dynamic";

/** Recorded results and issued credentials. Revocation lives here. */
export default async function Credentials() {
  await requireAdmin();
  const on = !!accountsConfig();
  const s = on ? await recordsSummary(await db()).catch(() => null) : null;
  return (
    <Shell>
      <h1 className="text-3xl font-bold tracking-tight">Credentials</h1>
      <p className="mt-2 text-soft">
        Signing {credentialEnabled() ? "on" : "off — set CREDENTIAL_SIGNING_KEY to issue"}.
        Recorded results are written by the server at assessment time.
      </p>
      {!on || !s ? (
        <p className="mt-4 max-w-2xl text-soft">Accounts are not switched on, so nothing is recorded.</p>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {([
              ["Exam attempts", s.examAttempts], ["Exam passes", s.examPasses],
              ["Capstone assessments", s.capstoneAssessments], ["Capstone passes", s.capstonePasses],
              ["Credentials issued", s.credentialsIssued], ["Credentials revoked", s.credentialsRevoked],
            ] as const).map(([label, n]) => (
              <section key={label} className="rounded-lg border bg-sheet p-5">
                <p className="text-soft">{label}</p>
                <p className="mt-1 text-4xl font-bold tabular-nums">{n}</p>
              </section>
            ))}
          </div>
          <h2 className="mt-10 text-xl font-bold">Recent credentials</h2>
          {s.recent.length === 0
            ? <p className="mt-2 text-soft">None issued yet.</p>
            : (
              <ul className="mt-3 space-y-3">
                {s.recent.map((c) => (
                  <li key={c.id} className="border-t pt-3">
                    <span className="font-semibold">{c.course}</span> · {c.email} · issued {new Date(c.issuedAt).toLocaleDateString()}
                    {c.revokedAt
                      ? <span className="block text-soft">Revoked {new Date(c.revokedAt).toLocaleDateString()}</span>
                      : (
                        <form action={revoke} className="mt-2 flex flex-wrap gap-2">
                          <input type="hidden" name="id" value={c.id} />
                          <label className="sr-only" htmlFor={`reason-${c.id}`}>Revocation reason</label>
                          <input id={`reason-${c.id}`} name="reason" placeholder="Reason"
                            className="min-h-11 rounded-lg border bg-sheet px-3" />
                          <button className="btn-quiet min-h-11">Revoke</button>
                        </form>
                      )}
                  </li>
                ))}
              </ul>
            )}
        </>
      )}
    </Shell>
  );
}
