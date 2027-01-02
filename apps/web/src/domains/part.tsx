"use client";

import { PartBoundary } from "@/components/part-boundary";
import { useLab } from "@/labs/kit/params";
import { CLIENT } from "./client";

/** The bench of a lesson or lab. Inside a LabProvider, so that the text around it can change its settings. If the bench cannot load, the lesson around it carries on. */
export function Lab({ domain, name }: { domain: string; name: string }) {
  const { fresh } = useLab();
  const Bench = CLIENT[domain].Lab;
  return <PartBoundary><Bench key={fresh} name={name} /></PartBoundary>;
}
export function Hero({ domain }: { domain: string }) {
  const Bench = CLIENT[domain].Hero;
  return <PartBoundary><Bench /></PartBoundary>;
}
export function Exercises({ domain, name, slug }: { domain: string; name: string; slug: string }) {
  const Tasks = CLIENT[domain].Exercises;
  return <PartBoundary><Tasks name={name} slug={slug} /></PartBoundary>;
}
export function Probe({ domain, name, set = 2, onEnd }: { domain: string; name: string; set?: number; onEnd: (misses: number) => void }) {
  const Task = CLIENT[domain].Probe;
  return <PartBoundary><Task name={name} set={set} onEnd={onEnd} /></PartBoundary>;
}
