"use client";

import { useSyncExternalStore } from "react";

/** Where a value is kept. The browser's local storage, unless a test hands in its own. */
export interface Keeping {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

/* Whether keeping progress in this browser is failing: storage blocked, full,
   or damaged. One failure anywhere means progress may not survive a reload,
   so the learner is told once, plainly, instead of losing it in silence. */
const failing = new Set<string>();
const watchers = new Set<() => void>();
const mark = (key: string, now: boolean) => {
  const was = failing.size > 0;
  if (now) failing.add(key); else failing.delete(key);
  if (was !== failing.size > 0) watchers.forEach((l) => l());
};
const broken = () => failing.size > 0;
/** True while writes (or reads) are failing. */
export const storageBroken = broken;
/** For the notice that tells the learner. */
export const useStorageBroken = () =>
  useSyncExternalStore(
    (cb) => { watchers.add(cb); return () => { watchers.delete(cb); }; },
    storageBroken,
    () => false,
  );

/** A value kept in this browser under one key, shared by every component and tab that reads it. */
export function stored<T>(key: string, empty: T, keeping?: Keeping) {
  const backend = (): Keeping => keeping ?? localStorage;
  let raw: string | null = null;
  let value = empty;
  /** The newest value could not be written, so what is in storage is older than what is in memory. */
  let unsaved = false;
  const listeners = new Set<() => void>();
  const get = (): T => {
    let now: string | null = null;
    try {
      now = backend().getItem(key);
      if (!unsaved && now !== raw) value = now === null ? empty : (JSON.parse(now) as T);
    } catch {
      // Storage is blocked or damaged: carry on with what is in memory, but say so.
      // get() runs while rendering, so tell the watchers just after, not during.
      if (!failing.has(key)) { failing.add(key); queueMicrotask(() => watchers.forEach((l) => l())); }
      return value;
    }
    if (!unsaved && failing.delete(key)) queueMicrotask(() => watchers.forEach((l) => l()));
    if (!unsaved) raw = now;
    return value;
  };
  const set = (next: T) => {
    value = next;
    try {
      raw = JSON.stringify(next);
      backend().setItem(key, raw);
      unsaved = false;
      mark(key, false);
    } catch {
      unsaved = true;
      mark(key, true);
    }
    listeners.forEach((l) => l());
  };
  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    window.addEventListener("storage", cb);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", cb);
    };
  };
  return { key, get, set, use: () => useSyncExternalStore(subscribe, get, () => empty) };
}
