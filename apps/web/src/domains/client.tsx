"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { Code } from "@/labs/kit/program";
import type { Calculation, CodeTask, Prediction } from "./types";
import { PartFallback } from "@/components/part-boundary";

export interface Labs { /** By lesson, or by the name of a lab in connections.ts. */ LABS: Record<string, ComponentType>; Hero: ComponentType }
export interface Tasks { CALCULATIONS: Record<string, Calculation>; PREDICTIONS: Record<string, Prediction>; CODE_TASKS: Record<string, CodeTask> }
/** The programs behind the benches, and a worker that knows the functions they use. */
export interface Programs { CODE: Record<string, Code>; worker?: () => Worker }

/** What a domain runs in the browser. Each part is its own download, fetched only by the pages of that domain. */
const part = (labs: () => Promise<Labs>, tasks: () => Promise<Tasks>, programs?: () => Promise<Programs>) => ({
  Lab: dynamic(() => labs().then((m) => function DomainLab({ name }: { name: string }) { const Bench = m.LABS[name]; return Bench ? <Bench /> : <PartFallback retry={() => window.location.reload()} />; })),
  Hero: dynamic(() => labs().then((m) => m.Hero)),
  Exercises: dynamic(() => Promise.all([tasks(), import("@/components/exercises")]).then(([t, { Exercises }]) => function DomainExercises({ name, slug }: { name: string; slug: string }) {
    return <Exercises slug={slug} calculation={t.CALCULATIONS[name]} prediction={t.PREDICTIONS[name]} code={t.CODE_TASKS[name]} />;
  })),
  Probe: dynamic(() => Promise.all([tasks(), import("@/components/exercises")]).then(([t, { Calculation }]) => function DomainProbe({ name, set = 2, onEnd }: { name: string; set?: number; onEnd: (misses: number) => void }) {
    return <Calculation task={t.CALCULATIONS[name]} set={set} once onEnd={onEnd} />;
  })),
  programs,
});

/** One line per domain in index.ts. */
export const CLIENT: Record<string, ReturnType<typeof part>> = {
  ai: part(() => import("./ai/labs"), () => import("./ai/exercises"), () => import("./ai/labs/code")),
  networking: part(() => import("./networking/labs"), () => import("./networking/exercises")),
  linux: part(() => import("./linux/labs"), () => import("./linux/exercises")),
};
