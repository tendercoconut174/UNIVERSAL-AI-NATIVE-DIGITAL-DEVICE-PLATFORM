"use client";

import { setStep, useSteps } from "@/lib/progress";
import { cn } from "@/lib/utils";

export function ProjectSteps({ id, steps }: { id: string; steps: string[] }) {
  const done = useSteps()[id] ?? [];
  return (
    <ol className="space-y-1">
      {steps.map((s, i) => (
        <li key={i}><label className="flex min-h-11 cursor-pointer gap-3 rounded-md py-2 hover:bg-wash"><input type="checkbox" checked={done.includes(i)} onChange={(e) => setStep(id, i, e.target.checked)} className="mt-1 size-5 shrink-0 accent-(--good)" /><span className={cn("text-lg", done.includes(i) && "text-soft")}>{s}</span></label></li>
      ))}
    </ol>
  );
}
