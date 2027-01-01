/** Every lesson is walked through in these steps. The last one is there for those who want more, and never in the way. */
export const STEPS = [["idea", "The idea"], ["try", "Try it"], ["how", "How it works"], ["finish", "Finish"]] as const;
export type Step = (typeof STEPS)[number][0] | "more";

const INSIDE: Record<string, Step> = { bench: "try", "in-experiments": "try", "in-check": "finish", "in-challenge": "more", "in-generated-practice": "finish" };
/** The step that a link into a lesson leads to: the step itself, or the one that holds the named part. */
export function stepOf(hash: string): Step {
  const id = hash.replace(/^#/, "");
  if (id === "more" || STEPS.some(([s]) => s === id)) return id as Step;
  return INSIDE[id] ?? (id.startsWith("do-") ? "more" : "idea");
}
