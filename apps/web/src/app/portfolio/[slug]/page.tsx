import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasDb, db } from "@/server/db";
import { publicPortfolio } from "@/server/records";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Portfolio · Nudge", robots: { index: false, follow: false } };

const pct = (n: number) => `${Math.round(n * 100)}%`;

/** Public portfolio: only when the learner published it. Passed results and counts only. */
export default async function PublicPortfolioPage(p: { params: Promise<{ slug: string }> }) {
  const { slug } = await p.params;
  const portfolio = hasDb() ? await publicPortfolio(await db(), slug).catch(() => null) : null;
  if (!portfolio) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight">{portfolio.displayName}</h1>
      <p className="mt-2 text-lg text-soft">
        {portfolio.mastery.lessonsDone} lessons done · {portfolio.mastery.lessonsMastered} mastered
      </p>

      {portfolio.credentials.length > 0 && (
        <>
          <h2 className="mt-10 text-2xl font-bold">Credentials</h2>
          <ul className="mt-3 space-y-3">
            {portfolio.credentials.map((c) => (
              <li key={c.id} className="border-t pt-3">
                <span className="font-semibold">{c.course}</span> · issued {new Date(c.issuedAt).toLocaleDateString()}{" "}
                <Link className="underline underline-offset-4" href={`/verify/${encodeURIComponent(c.id)}`}>Verify</Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="mt-10 text-2xl font-bold">Passed</h2>
      {portfolio.records.length === 0
        ? <p className="mt-2 text-soft">No recorded passes yet.</p>
        : (
          <ul className="mt-3 space-y-3">
            {[...portfolio.records].reverse().map((r) => (
              <li key={r.id} className="border-t pt-3">
                <span className="font-semibold">{r.kind === "exam" ? "Exam" : "Capstone"} · {r.course}</span>
                {" "}· {pct(r.score)} · {new Date(r.at).toLocaleDateString()}
                {Array.isArray(r.detail.criteria) && (
                  <span className="block text-soft">
                    {(r.detail.criteria as { criterionId: string; level: string }[])
                      .map((c) => `${c.criterionId}: ${c.level}`).join(" · ")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      <p className="mt-10 text-soft">Recorded on Nudge. Automated assessment, not proctored.</p>
    </div>
  );
}
