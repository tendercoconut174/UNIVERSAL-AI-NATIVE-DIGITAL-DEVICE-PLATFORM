"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

const loading = () => <div className="flex h-96 items-center justify-center text-sm text-bench-soft">Setting up the bench…</div>;
/** A lab from a file of its own. The file is fetched only by the pages that show it. */
export const from = <M extends Record<string, ComponentType>>(load: () => Promise<M>, name: keyof M & string) =>
  dynamic(() => load().then((m) => {
    const Bench = m[name];
    if (!Bench) throw new Error(`There is no bench called ${name} in its file`);
    return Bench;
  }), { ssr: false, loading });
