import { API_URL } from "./api";
import type { RehearsalDevice, RehearsalStatus } from "./types";

/** The one line to run on the device. */
export function runCommand(code: string): string {
  return `curl -fsSL ${window.location.origin}/rehearse.py -o rehearse.py && sudo python3 rehearse.py --server ${API_URL} ${code}`;
}

// The server keeps only a hash of the code, so this tab remembers it until the rehearsal is done.
const key = (id: string) => `rehearsal-code:${id}`;
export const codeStore = {
  get: (id: string) => (typeof window === "undefined" ? null : window.sessionStorage.getItem(key(id))),
  set: (id: string, code: string) => window.sessionStorage.setItem(key(id), code),
};

export const STATUS: Record<RehearsalStatus, { label: string; badge: "secondary" | "default" | "success" | "warning" | "destructive" }> = {
  waiting: { label: "Not started", badge: "secondary" },
  running: { label: "Running", badge: "default" },
  stopped: { label: "Did not finish", badge: "secondary" },
  passed: { label: "Works", badge: "success" },
  caution: { label: "Works, read first", badge: "warning" },
  failed: { label: "Would break", badge: "destructive" },
};

export function deviceLine(d: RehearsalDevice): string {
  return [d.name, d.model, d.os].filter(Boolean).join(" · ");
}
