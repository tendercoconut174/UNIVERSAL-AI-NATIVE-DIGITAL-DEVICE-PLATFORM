"use client";

import { useMemo } from "react";
import { stored } from "./store";

/** Which lessons are done. Kept in this browser only; there are no accounts. */
const done = stored<string[]>("nudge:done", []);

export const setDone = (slug: string, yes: boolean) => done.set([...done.get().filter((s) => s !== slug), ...(yes ? [slug] : [])]);
export function useDone(): ReadonlySet<string> {
  const list = done.use();
  return useMemo(() => new Set(list), [list]);
}
