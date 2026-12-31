/** The days that the dashboard shows, and how it groups them. Days are written 2026-12-31. */
export const GRAINS = ["day", "week", "month"] as const;
export type Grain = (typeof GRAINS)[number];
export const PRESETS = [["7d", "7 days", 7], ["30d", "30 days", 30], ["90d", "90 days", 90], ["12m", "12 months", 365], ["all", "All time", 0]] as const;
export interface Range { from: string; to: string; grain: Grain; /** The chosen preset, or "custom". */ preset: string; days: number }
type Query = Record<string, string | string[] | undefined>;

const DAY = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x) && !Number.isNaN(at(x)) && new Date(at(x)).toISOString().slice(0, 10) === x;
export const addDays = (day: string, n: number) => new Date(at(day) + n * DAY).toISOString().slice(0, 10);
export const daysFrom = (from: string, to: string) => Math.round((at(to) - at(from)) / DAY) + 1;
export const today = (zone: string, now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
/** The time zone if it is one, otherwise UTC. */
export function zoneOf(x: string | null): string {
  try { return new Intl.DateTimeFormat("en", { timeZone: x || "UTC" }).resolvedOptions().timeZone; } catch { return "UTC"; }
}

/** Reads the range from the address. Anything that makes no sense falls back to the last 30 days. */
export function rangeOf(q: Query, now: string, first: string): Range {
  const last = (n: number) => addDays(now, 1 - n);
  let preset: string = PRESETS.find(([id]) => id === q.range)?.[0] ?? "30d";
  let [from, to] = [preset === "all" ? first : last(PRESETS.find(([id]) => id === preset)![2]), now];
  if (isDay(q.from) && isDay(q.to)) {
    const [a, b] = [q.from, q.to].sort();
    // Nothing happened before the first visit or after today.
    [from, to, preset] = [a < first ? first : a > now ? now : a, b > now ? now : b, "custom"];
  }
  if (to < from) to = from;
  const days = daysFrom(from, to);
  const fits = { day: days <= 120, week: days <= 7 * 120, month: true };
  const wish = GRAINS.find((g) => g === q.by) ?? (days <= 31 ? "day" : days <= 182 ? "week" : "month");
  const grain = fits[wish] ? wish : fits.week ? "week" : "month";
  return { from, to, grain, preset, days };
}
/** The same number of days, right before. */
export const before = (r: Range): Pick<Range, "from" | "to"> => ({ from: addDays(r.from, -r.days), to: addDays(r.from, -1) });
/** The part of the address that keeps the range. */
export const queryOf = (r: Range, change: Partial<Record<"range" | "by", string>> = {}) => new URLSearchParams(change.range ? { range: change.range } : { ...(r.preset === "custom" ? { from: r.from, to: r.to } : { range: r.preset }), by: change.by ?? r.grain }).toString();
