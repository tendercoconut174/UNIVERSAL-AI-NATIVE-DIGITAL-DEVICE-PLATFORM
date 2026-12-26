"use client";

import { useSyncExternalStore } from "react";

/** Which lessons are done. Kept in this browser only; there are no accounts. */
const KEY = "nudge:done";
const EMPTY: ReadonlySet<string> = new Set();
let raw: string | null = null;
let done: ReadonlySet<string> = EMPTY;
const listeners = new Set<() => void>();

function read(): ReadonlySet<string> {
  let now: string | null = null;
  try {
    now = localStorage.getItem(KEY);
    if (now !== raw) done = new Set(JSON.parse(now ?? "[]"));
  } catch {
    // Storage is blocked or damaged: carry on with what is in memory.
  }
  raw = now;
  return done;
}

export function setDone(slug: string, yes: boolean) {
  const next = new Set(read());
  if (yes) next.add(slug);
  else next.delete(slug);
  done = next;
  try {
    raw = JSON.stringify([...next]);
    localStorage.setItem(KEY, raw);
  } catch {
    raw = null;
  }
  listeners.forEach((l) => l());
}

export function useDone(): ReadonlySet<string> {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      window.addEventListener("storage", cb);
      return () => {
        listeners.delete(cb);
        window.removeEventListener("storage", cb);
      };
    },
    read,
    () => EMPTY,
  );
}
