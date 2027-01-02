import type { Metadata } from "next";
import { Shell } from "@/components/admin/shell";
import { accountsConfig } from "@/server/accounts";
import { analyticsReport } from "@/server/analytics";
import { requireAdmin } from "@/server/admin";
import { db } from "@/server/db";

export const metadata: Metadata = { title: "Analytics" };

const pct = (r: number | null | undefined) => (r === null || r === undefined ? "suppressed" : `${Math.round(r * 100)}%`);
const num = (n: number | null) => (n === null ? "suppressed" : String(n));

/**
 * Consented, aggregated learning analytics. Estimates with sample sizes;
 * cells under the suppression threshold are never shown as exact counts.
 */
export default async function Analytics() {
  await requireAdmin();
  const on = !!accountsConfig();
  const r = on ? await analyticsReport(await db()).catch(() => null) : null;
  return (
    <Shell>
      <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
      {!on || !r ? (
        <p className="mt-4 max-w-2xl text-soft">Accounts are not switched on, so no learning analytics are counted.</p>
      ) : (
        <div className="mt-6 grid gap-6">
          <p className="text-sm text-soft">
            Last {r.days} days, consented learners only. Estimates, with n. Cells under {r.suppressBelow} suppressed
            ({r.suppressedCells} hidden). Method: <code>docs/analytics-outcomes-methodology.md</code>.
          </p>
          <section className="rounded-lg border bg-sheet p-5">
            <h2 className="font-bold">Lesson funnel (counted transitions)</h2>
            <ul className="mt-3 grid gap-1">
              <li className="flex justify-between border-t py-2"><span>Started</span><strong className="tabular-nums">{num(r.funnel.started)}</strong></li>
              <li className="flex justify-between border-t py-2"><span>Completed</span><strong className="tabular-nums">{num(r.funnel.completed)}</strong></li>
              <li className="flex justify-between border-t py-2"><span>Mastered</span><strong className="tabular-nums">{num(r.funnel.mastered)}</strong></li>
              <li className="flex justify-between border-t py-2"><span>Placement probes right</span><strong className="tabular-nums">{pct(r.placement.rate)} (n={num(r.placement.attempts)})</strong></li>
            </ul>
          </section>
          <section className="rounded-lg border bg-sheet p-5">
            <h2 className="font-bold">Hardest items (share right, 95% interval)</h2>
            {r.hardestItems.length === 0 ? <p className="mt-2 text-soft">Not enough consented attempts yet.</p> : (
              <ul className="mt-3 grid gap-1">
                {r.hardestItems.map((i) => (
                  <li key={`${i.domain}-${i.slug}-${i.item}`} className="flex flex-wrap justify-between gap-2 border-t py-2">
                    <span>{i.slug} · {i.item}</span>
                    <span className="tabular-nums">
                      {pct(i.difficulty?.rate)} [{pct(i.difficulty?.low)}–{pct(i.difficulty?.high)}], n={i.attempts},
                      first-try {pct(i.firstTryRate)}, hints {pct(i.hintRate)},
                      discrimination {i.discrimination === null ? "—" : i.discrimination.toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-lg border bg-sheet p-5">
              <h2 className="font-bold">Hardest lessons</h2>
              <ul className="mt-3 grid gap-1">
                {r.hardestLessons.map((l) => (
                  <li key={`${l.domain}-${l.slug}`} className="flex justify-between border-t py-2">
                    <span>{l.slug}</span><strong className="tabular-nums">{pct(l.rate)} (n={l.attempts})</strong>
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-lg border bg-sheet p-5">
              <h2 className="font-bold">Top misconceptions</h2>
              <ul className="mt-3 grid gap-1">
                {r.misconceptions.map((m) => (
                  <li key={`${m.slug}-${m.tag}`} className="flex justify-between border-t py-2">
                    <span>{m.tag} · {m.slug}</span><strong className="tabular-nums">{m.n}</strong>
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-lg border bg-sheet p-5">
              <h2 className="font-bold">Retention by gap since last attempt</h2>
              <ul className="mt-3 grid gap-1">
                {r.retention.map((x) => (
                  <li key={x.gap} className="flex justify-between border-t py-2">
                    <span>{x.gap}</span><strong className="tabular-nums">{pct(x.rate)} (n={num(x.attempts)})</strong>
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-lg border bg-sheet p-5">
              <h2 className="font-bold">AI use (consented) · cache hit {pct(r.aiCacheHitRate)}</h2>
              <ul className="mt-3 grid gap-1">
                {r.aiUse.map((u) => (
                  <li key={u.bucket} className="flex justify-between border-t py-2">
                    <span>{u.bucket}</span><strong className="tabular-nums">{u.n}</strong>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </Shell>
  );
}
