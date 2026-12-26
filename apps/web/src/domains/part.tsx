"use client";

import { useLab } from "@/labs/kit/params";
import { CLIENT } from "./client";

/** The bench of a lesson or lab. Inside a LabProvider, so that the text around it can change its settings. */
export function Lab({ domain, name }: { domain: string; name: string }) {
  const { fresh } = useLab();
  const Bench = CLIENT[domain].Lab;
  return <Bench key={fresh} name={name} />;
}
export function Hero({ domain }: { domain: string }) {
  const Bench = CLIENT[domain].Hero;
  return <Bench />;
}
export function Exercises({ domain, name, slug }: { domain: string; name: string; slug: string }) {
  const Tasks = CLIENT[domain].Exercises;
  return <Tasks name={name} slug={slug} />;
}
export function Probe({ domain, name, onEnd }: { domain: string; name: string; onEnd: (misses: number) => void }) {
  const Task = CLIENT[domain].Probe;
  return <Task name={name} onEnd={onEnd} />;
}
