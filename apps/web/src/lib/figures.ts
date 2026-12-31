import type { Grain } from "./range.ts";

/** How the dashboard writes its numbers. */
export const num = (n: number) => n.toLocaleString("en");
export const short = (n: number) => (n < 10_000 ? num(n) : new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n));
export const share = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "0%");
export function duration(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min` : `${num(Math.floor(m / 60))} h${m % 60 ? ` ${m % 60} min` : ""}`;
}
/** A round top for an axis, and its marks. Never less than one step per whole number. */
export function axis(most: number): number[] {
  const rough = Math.max(1, most / 4);
  const ten = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((k) => k * ten).find((s) => s >= rough)!;
  return Array.from({ length: Math.max(1, Math.ceil(most / step)) + 1 }, (_, i) => i * step);
}
/** Up to five groups from few to many, each about as many times larger as the one before. */
export function groups(most: number): [number, number][] {
  if (most < 1) return [];
  const ends = [...new Set(most <= 5 ? Array.from({ length: most }, (_, i) => i + 1) : [1, 2, 3, 4, 5].map((i) => Math.round(most ** (i / 5))))];
  return ends.map((end, i) => [i ? ends[i - 1] + 1 : 1, end]);
}
const date = (day: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en", { timeZone: "UTC", ...o }).format(new Date(`${day}T00:00:00Z`));
export const dayName = (day: string) => date(day, { day: "numeric", month: "short", year: "numeric" });
/** For below a column, and for the full name of its period. */
export const tick = (day: string, grain: Grain) => date(day, grain === "month" ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" });
export const period = (day: string, grain: Grain) => (grain === "month" ? date(day, { month: "long", year: "numeric" }) : grain === "week" ? `Week of ${dayName(day)}` : date(day, { weekday: "short", day: "numeric", month: "short", year: "numeric" }));
