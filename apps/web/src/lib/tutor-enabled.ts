"use client";

/** One shared "is the AI tutor configured?" probe per page load, instead of
 *  every surface (tutor, plan, practice, goal) asking separately. All four
 *  routes report the same server configuration. */
let probe: Promise<boolean> | null = null;

export function tutorEnabled(route: string): Promise<boolean> {
  if (!probe) {
    probe = fetch(route)
      .then((r) => r.json())
      .then((d) => d?.enabled === true)
      .catch(() => false);
  }
  return probe;
}
