"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

const loading = () => <div className="flex h-96 items-center justify-center text-sm text-bench-soft">Setting up the bench…</div>;
/** Each family of labs is its own download, fetched only by the lessons that use it. */
const from = <M extends Record<string, ComponentType>>(load: () => Promise<M>, name: keyof M & string) =>
  dynamic(() => load().then((m) => m[name]), { ssr: false, loading });

const algebra = () => import("./algebra");
const chance = () => import("./chance");

/** Lesson slug → its lab. */
export const LABS: Record<string, ComponentType> = {
  vectors: from(algebra, "Vectors"),
  matrices: from(algebra, "Matrices"),
  derivatives: from(algebra, "Derivatives"),
  gradients: from(algebra, "Gradients"),
  "chain-rule": from(algebra, "ChainRule"),
  probability: from(chance, "Bayes"),
  distributions: from(chance, "Distributions"),
  optimization: from(algebra, "Optimization"),
};

export function Lab({ slug }: { slug: string }) {
  const Bench = LABS[slug];
  return Bench ? <Bench /> : null;
}
