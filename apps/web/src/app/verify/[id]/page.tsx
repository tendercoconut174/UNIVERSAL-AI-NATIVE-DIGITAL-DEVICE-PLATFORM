import type { Metadata } from "next";
import { hasDb, db } from "@/server/db";
import { verifyCredential } from "@/server/records";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Verify credential · Nudge", robots: { index: false, follow: false } };

/** Public credential verification. No account needed. */
export default async function VerifyPage(p: { params: Promise<{ id: string }> }) {
  const { id } = await p.params;
  const out = hasDb()
    ? await verifyCredential(await db(), decodeURIComponent(id)).catch(() => null)
    : null;
  const subject = (out?.credential?.credentialSubject ?? {}) as {
    name?: string;
    achievement?: { name?: string; description?: string };
  };
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight">Credential</h1>
      {!out?.found ? (
        <p className="mt-4 text-lg text-soft">No credential with that id was issued here.</p>
      ) : (
        <>
          <p className="mt-4 text-2xl font-semibold" aria-live="polite">
            {out.valid ? "Valid" : out.revoked ? "Revoked" : "Not valid"}
          </p>
          {subject.achievement?.name && <p className="mt-2 text-lg">{subject.achievement.name}</p>}
          {subject.name && <p className="mt-1 text-soft">{subject.name}</p>}
          {out.issuedAt && <p className="mt-1 text-soft">Issued {new Date(out.issuedAt).toLocaleDateString()} by Nudge.</p>}
          {subject.achievement?.description && <p className="mt-4">{subject.achievement.description}</p>}
          {out.reason && <p className="mt-2 text-soft">{out.reason}</p>}
          <details className="mt-8 border-t pt-3">
            <summary className="min-h-11 cursor-pointer font-medium">Signed JSON</summary>
            <pre className="mt-2 overflow-x-auto rounded-lg border bg-sheet p-3 text-sm">
              {JSON.stringify(out.credential, null, 1)}
            </pre>
          </details>
        </>
      )}
    </div>
  );
}
