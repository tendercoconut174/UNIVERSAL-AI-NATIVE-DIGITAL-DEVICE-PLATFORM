import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Short numbers for labels: 0.123, 12.3, 1,230. */
export function fmt(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return v > 0 ? "∞" : "off the chart";
  if (Math.abs(v) >= 1e6) return v.toExponential(1);
  if (Math.abs(v) >= 1000) return Math.round(v).toLocaleString("en");
  const s = v.toFixed(digits);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s;
}
