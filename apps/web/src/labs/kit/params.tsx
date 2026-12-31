"use client";

import { createContext, useCallback, useContext, useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { setSeen } from "@/lib/progress";

export type ParamValue = number | string | boolean;
export type Params = Record<string, ParamValue>;

/** Where a bench stands. `slug` names it in saved progress, and `trail` where the visit counts. */
export interface Spot { slug: string; trail: string; domain: string; name: string; code: boolean }
const NOWHERE: Spot = { slug: "", trail: "", domain: "", name: "", code: false };

interface Shared { spot: Spot; slug: string; params: Params; set: (p: Params) => void; run: number; setUp: (p: Params) => void; reset: () => void; fresh: number; code: boolean; showCode: (on: boolean) => void }
const Ctx = createContext<Shared>({ spot: NOWHERE, slug: "", params: {}, set: () => {}, run: 0, setUp: () => {}, reset: () => {}, fresh: 0, code: false, showCode: () => {} });

/** Holds a lab's settings, so that buttons in the lesson text can change them too. */
export function LabProvider({ spot = NOWHERE, children }: { spot?: Spot; children: React.ReactNode }) {
  const [params, setParams] = useState<Params>({});
  // Changing a bench is trying it: a lab counts as begun from the first change, not only from its experiments.
  const set = useCallback((p: Params) => { if (spot.trail) setSeen(spot.trail); setParams((old) => ({ ...old, ...p })); }, [spot.trail]);
  const [run, setRun] = useState(0);
  /** Apply an experiment: change settings and start any simulation from the beginning. */
  const setUp = useCallback((p: Params) => { set(p); setRun((n) => n + 1); }, [set]);
  /** Put everything back as it was when the lesson opened. `fresh` is the lab's React key, so drawings and votes go too. */
  const [fresh, setFresh] = useState(0);
  const reset = useCallback(() => { setParams({}); setFresh((n) => n + 1); }, []);
  const [code, showCode] = useState(false);
  return <Ctx.Provider value={useMemo(() => ({ spot, slug: spot.slug, params, set, run, setUp, reset, fresh, code, showCode }), [spot, params, set, run, setUp, reset, fresh, code])}>{children}</Ctx.Provider>;
}

export const useLab = () => useContext(Ctx);

/** `false` as a starting value means "a boolean", not "always false". */
type Loose<T> = { [K in keyof T]: T[K] extends boolean ? boolean : T[K] };

/** A lab's settings: its own starting values, overridden by whatever was changed since. */
export function useParams<T extends Params>(defaults: T): [Loose<T>, (p: Partial<Loose<T>>) => void] {
  const { params, set } = useContext(Ctx);
  return [{ ...defaults, ...params } as Loose<T>, set as (p: Partial<Loose<T>>) => void];
}

/** Calls `fn` up to `fps` times a second while `on`. Stops by itself when the tab is hidden. */
export function useTicker(on: boolean, fn: () => void, fps = 30) {
  const tick = useEffectEvent(fn);
  useEffect(() => {
    if (!on) return;
    let last = 0;
    let id = requestAnimationFrame(function loop(now) {
      if (now - last >= 1000 / fps - 2) {
        last = now;
        tick();
      }
      id = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(id);
  }, [on, fps]);
}

/**
 * State for a simulation that starts again whenever `name` changes, or an experiment is set up.
 * `step` may change the value in place; returning it (or nothing) redraws.
 */
export function useSim<T>(name: string, init: () => T): [T, (step: (s: T) => T | void) => void, () => void] {
  const key = `${useContext(Ctx).run}|${name}`;
  const begin = () => ({ key, start: {}, value: init() });
  const [box, setBox] = useState(begin);
  let current = box;
  if (box.key !== key) {
    current = begin();
    setBox(current);
  }
  // A slow device may ask for a second step before the first is on screen. It then has to continue from the first.
  const newest = useRef(box);
  const put = (b: typeof box) => { newest.current = b; setBox(b); };
  const step = (fn: (s: T) => T | void) => {
    const from = newest.current.start === current.start ? newest.current : current;
    put({ ...from, value: fn(from.value) ?? from.value });
  };
  const restart = () => put(begin());
  return [current.value, step, restart];
}

const query = "(prefers-reduced-motion: reduce)";
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => true,
  );
}
