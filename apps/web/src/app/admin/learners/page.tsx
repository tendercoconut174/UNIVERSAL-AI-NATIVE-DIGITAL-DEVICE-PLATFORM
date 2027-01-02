import type { Metadata } from "next";
import { Shell } from "@/components/admin/shell";
import { accountsConfig } from "@/server/accounts";
import { accountsSummary } from "@/server/accounts-core";
import { requireAdmin } from "@/server/admin";
import { db } from "@/server/db";

export const metadata: Metadata = { title: "Learners" };

/** Stage-1 analytics: aggregates only, consented only, nothing that names a learner. */
export default async function Learners() {
  await requireAdmin();
  const on = !!accountsConfig();
  const s = on ? await accountsSummary(await db()).catch(() => null) : null;
  return (
    <Shell>
      <h1 className="text-3xl font-bold tracking-tight">Learners</h1>
      {!on || !s ? (
        <p className="mt-4 max-w-2xl text-soft">
          Optional learner accounts are not switched on. Set a database and <code>LEARNER_SESSION_SECRET</code> to enable them;
          learning works without accounts either way.
        </p>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {([["Accounts", s.accounts], ["Active learners, 7 days", s.active7], ["Active learners, 30 days", s.active30], ["Lessons completed (counted)", s.lessonsCompleted]] as const).map(([label, n]) => (
            <section key={label} className="rounded-lg border bg-sheet p-5">
              <p className="text-soft">{label}</p>
              <p className="mt-1 text-4xl font-bold tabular-nums">{n}</p>
            </section>
          ))}
          <section className="rounded-lg border bg-sheet p-5 sm:col-span-2 lg:col-span-4">
            <h2 className="font-bold">Learners by lessons done (synced)</h2>
            <ul className="mt-3 grid gap-1">
              {Object.entries(s.masteryBands).map(([band, n]) => (
                <li key={band} className="flex justify-between border-t py-2"><span>{band} lessons</span><strong className="tabular-nums">{n}</strong></li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-soft">Aggregates only. Analytics are counted solely for learners who switched them on; no name, address or free text is stored in analytics tables.</p>
          </section>
        </div>
      )}
    </Shell>
  );
}
