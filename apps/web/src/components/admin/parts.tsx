import Link from "next/link";
import { dayName, duration, num, share, short } from "@/lib/figures";
import { GRAINS, PRESETS, queryOf, type Range } from "@/lib/range";
import { cn } from "@/lib/utils";
import type { Report } from "@/server/admin";

export const Card = ({ title, note, children, className }: { title: string; note?: string; children: React.ReactNode; className?: string }) => (
  <section className={cn("min-w-0 rounded-xl border bg-sheet p-4 sm:p-6", className)}>
    <h2 className="text-lg font-bold">{title}</h2>
    {note && <p className="mt-0.5 text-sm text-soft">{note}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

/** Numbers that do not follow the date filter, so they stand above it. */
export function Live({ live }: { live: Report["live"] }) {
  const rows: [string, number][] = [["Today", live.today], ["Last 7 days", live.week], ["Last 30 days", live.month], ["All time", live.ever]];
  return (
    <section aria-label="Visitors right now and in total" className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 rounded-xl border bg-sheet p-4 sm:grid-cols-[1.4fr_repeat(4,1fr)] sm:p-6">
      <div className="col-span-2 sm:col-span-1">
        <p className="text-sm text-soft">Active now</p>
        <p className="text-5xl font-semibold tracking-tight" data-now>{num(live.now)}</p>
        <p className="mt-1 text-sm text-soft">people here in the last 5 minutes</p>
      </div>
      {rows.map(([label, n]) => <div key={label}><p className="text-sm text-soft">{label}</p><p className="mt-1 text-2xl font-semibold">{short(n)}</p><p className="text-sm text-soft">{n === 1 ? "visitor" : "visitors"}</p></div>)}
    </section>
  );
}

/** Links and a plain form: the range is in the address, so it can be bookmarked. */
export function Filters({ path, range: r, today, zone }: { path: string; range: Range; today: string; zone: string }) {
  const pill = (on: boolean) => cn("flex min-h-11 items-center rounded-md px-3 text-sm font-semibold whitespace-nowrap", on ? "bg-ink text-page" : "hover:bg-wash");
  const field = "h-11 min-w-0 rounded-lg border bg-sheet px-2 text-sm";
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3" role="group" aria-label="Filters">
      <nav aria-label="Period" className="flex flex-wrap rounded-lg border bg-sheet p-0.5">
        {PRESETS.map(([id, label]) => <Link key={id} href={`${path}?range=${id}`} scroll={false} aria-current={r.preset === id ? "true" : undefined} className={pill(r.preset === id)}>{label}</Link>)}
      </nav>
      <form action={path} key={`${r.from}${r.to}`} className="flex flex-wrap items-center gap-2 text-sm">
        <label className="flex items-center gap-2">From <input type="date" name="from" required defaultValue={r.from} max={today} className={field} /></label>
        <label className="flex items-center gap-2">to <input type="date" name="to" required defaultValue={r.to} max={today} className={field} /></label>
        <button className="h-11 rounded-lg border px-4 font-semibold hover:bg-wash">Show</button>
      </form>
      <nav aria-label="Group by" className="flex items-center rounded-lg border bg-sheet p-0.5">
        {GRAINS.map((g) => <Link key={g} href={`${path}?${queryOf(r, { by: g })}`} scroll={false} aria-current={r.grain === g ? "true" : undefined} className={pill(r.grain === g)}>{{ day: "Daily", week: "Weekly", month: "Monthly" }[g]}</Link>)}
      </nav>
      <p className="w-full text-sm text-soft">{dayName(r.from)} to {dayName(r.to)}. Days begin at midnight in {zone.replaceAll("_", " ")}.</p>
    </div>
  );
}

function Change({ now, then }: { now: number; then?: number }) {
  if (!then) return <span className="text-soft">no earlier period to compare</span>;
  const p = Math.round(((now - then) / then) * 100);
  return <span className="text-soft"><span className={cn("font-semibold", p > 0 && "text-good", p < 0 && "text-bad")}>{p > 0 ? `▲ ${num(p)}%` : p < 0 ? `▼ ${num(-p)}%` : "No change"}</span> vs {num(then)} before</span>;
}
export interface Tile { label: string; value: string; about?: string; now?: number; then?: number }
export const Tiles = ({ items }: { items: Tile[] }) => (
  <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
    {items.map((t) => (
      <div key={t.label} className="rounded-xl border bg-sheet p-4">
        <dt className="text-sm text-soft">{t.label}</dt>
        <dd><span className="block text-3xl font-semibold tracking-tight">{t.value}</span><span className="mt-1 block text-sm">{t.now !== undefined ? <Change now={t.now} then={t.then} /> : <span className="text-soft">{t.about}</span>}</span></dd>
      </div>
    ))}
  </dl>
);
/** What the overview and a course have in common. */
export function commonTiles({ totals: t, earlier: e }: Report): Tile[] {
  return [
    { label: "Visitors", value: short(t.visitors), now: t.visitors, then: e?.visitors },
    { label: "Visits", value: short(t.visits), now: t.visits, then: e?.visits },
    { label: "Page views", value: short(t.views), now: t.views, then: e?.views },
    { label: "Returning visitors", value: share(t.returning, t.visitors), about: `${num(t.returning)} returning, ${num(t.visitors - t.returning)} new` },
    { label: "Time per visit", value: duration(t.visits ? t.seconds / t.visits : 0), about: "with the page in view" },
  ];
}

export interface Row { key: string; name: string; under?: string; href?: string; visitors: number; visits: number; views: number; seconds: number; now?: number }
/** A ranking. On a phone the less important columns go. */
export function Ranking({ what, rows, numbered = "rank" }: { what: string; rows: Row[]; numbered?: "rank" | "none" }) {
  const most = Math.max(1, ...rows.map((r) => r.visitors));
  const live = rows.some((r) => r.now !== undefined);
  const side = "px-2 py-3 text-right tabular-nums";
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full text-[0.95rem]">
        <thead className="text-sm text-soft"><tr className="border-b">
          {numbered === "rank" && <th scope="col" className="w-8 px-2 py-2 text-left font-normal">#</th>}
          <th scope="col" className="px-2 py-2 text-left font-normal">{what}</th>
          <th scope="col" className="px-2 py-2 text-right font-normal">Visitors</th>
          <th scope="col" className="px-2 py-2 text-right font-normal">Visits</th>
          <th scope="col" className="hidden px-2 py-2 text-right font-normal md:table-cell">Page views</th>
          <th scope="col" className="hidden px-2 py-2 text-right font-normal md:table-cell">Time per visit</th>
          {live && <th scope="col" className="hidden px-2 py-2 text-right font-normal whitespace-nowrap sm:table-cell">Active now</th>}
        </tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.key} className={cn("border-b last:border-0", !r.visitors && "text-soft")}>
              {numbered === "rank" && <td className="px-2 py-3 align-top text-soft tabular-nums">{r.visitors ? i + 1 : ""}</td>}
              <th scope="row" className="w-1/2 px-2 py-3 text-left font-normal">
                {r.href ? <Link href={r.href} className="font-semibold underline-offset-4 hover:underline">{r.name}</Link> : <span className="font-semibold">{r.name}</span>}
                {r.under && <span className="block text-sm text-soft">{r.under}</span>}
                <span aria-hidden className="mt-1.5 block h-1.5 rounded-r-[3px] bg-(--new)" style={{ width: `${(r.visitors / most) * 100}%` }} />
              </th>
              <td className={cn(side, "font-semibold")}>{num(r.visitors)}</td><td className={side}>{num(r.visits)}</td>
              <td className={cn(side, "hidden md:table-cell")}>{num(r.views)}</td>
              <td className={cn(side, "hidden whitespace-nowrap md:table-cell")}>{r.visits ? duration(r.seconds / r.visits) : ""}</td>
              {live && <td className={cn(side, "hidden sm:table-cell")}>{r.now ? <span className="font-semibold text-good">{num(r.now)}</span> : 0}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
