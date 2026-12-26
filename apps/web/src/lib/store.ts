"use client";

import { useSyncExternalStore } from "react";

/** A value kept in this browser under one key, shared by every component and tab that reads it. */
export function stored<T>(key: string, empty: T) {
  let raw: string | null = null;
  let value = empty;
  const listeners = new Set<() => void>();
  const get = (): T => {
    let now: string | null = null;
    try {
      now = localStorage.getItem(key);
      if (now !== raw) value = now === null ? empty : (JSON.parse(now) as T);
    } catch {
      // Storage is blocked or damaged: carry on with what is in memory.
    }
    raw = now;
    return value;
  };
  const set = (next: T) => {
    value = next;
    try {
      raw = JSON.stringify(next);
      localStorage.setItem(key, raw);
    } catch {
      raw = null;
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
