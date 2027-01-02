"use client";

import { Compass, FlaskConical, RotateCcw } from "lucide-react";
import { useLab } from "@/labs/kit/params";

/**
 * One frame for every bench: what to do, the workspace, reset, guided mode.
 * Controls and live results stay inside the bench itself, where they belong.
 */
export function LabFrame({ instruction, guidedHref, children, tall }: { instruction: React.ReactNode; guidedHref?: string; children: React.ReactNode; tall?: boolean }) {
  const { reset } = useLab();
  return (
    <section id="bench" aria-label="Interactive lab" className={`bench -mx-4 scroll-mt-20 bg-bench p-4 text-bench-ink sm:mx-0 sm:rounded-2xl sm:p-6 ${tall ? "min-h-[40rem]" : "min-h-[30rem] lg:max-h-[calc(100vh-10.5rem)] lg:overflow-y-auto"}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <p className="flex max-w-2xl items-start gap-2 text-[0.95rem]"><FlaskConical className="mt-0.5 size-4 shrink-0 text-goal" aria-hidden /><span>{instruction}</span></p>
        <div className="flex shrink-0 gap-2">
          {guidedHref && <a href={guidedHref} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-bench-line px-3 text-sm font-semibold hover:bg-bench-raise"><Compass className="size-4" /> Guided</a>}
          <button type="button" onClick={reset} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-bench-line px-3 text-sm font-semibold hover:bg-bench-raise"><RotateCcw className="size-4" /> Reset</button>
        </div>
      </div>
      {children}
    </section>
  );
}
