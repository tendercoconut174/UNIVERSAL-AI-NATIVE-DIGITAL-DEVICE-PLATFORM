"use client";

import { useId } from "react";
import { Pause, Play, RotateCcw, StepForward } from "lucide-react";
import { cn, fmt } from "@/lib/utils";

export function Slider({ label, value, min, max, step = 0.01, onChange, show }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; show?: (v: number) => string;
}) {
  const id = useId();
  const text = show ? show(value) : fmt(value, step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor={id} className="text-bench-soft">{label}</label>
        <output htmlFor={id} className="font-semibold tabular-nums">{text}</output>
      </div>
      <input
        id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={text}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
        className="slider"
      />
    </div>
  );
}

export function Choice<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm text-bench-soft">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, name]) => (
          <button
            key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}
            className={cn(
              "min-h-9 rounded-md px-3 text-sm transition-colors",
              v === value ? "bg-bench-ink font-semibold text-bench" : "bg-bench-raise text-bench-ink hover:bg-bench-line",
            )}
          >
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-9 items-center gap-2.5 text-left text-sm">
      <span className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", on ? "bg-goal" : "bg-bench-line")}>
        <span className={cn("absolute top-0.5 left-0.5 size-4 rounded-full bg-bench-ink transition-transform", on && "translate-x-4 bg-bench")} />
      </span>
      {label}
    </button>
  );
}

export function LabButton({ children, onClick, primary, disabled }: { children: React.ReactNode; onClick: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button" onClick={onClick} disabled={disabled}
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors disabled:opacity-40 [&_svg]:size-4",
        primary ? "bg-goal text-bench hover:bg-goal/85" : "bg-bench-raise text-bench-ink hover:bg-bench-line",
      )}
    >
      {children}
    </button>
  );
}

/** Play, step and reset: the same three buttons under every simulation that runs over time. */
export function Transport({ playing, onPlay, onStep, onReset, play = "Run", disabled }: {
  playing: boolean; onPlay: (v: boolean) => void; onStep?: () => void; onReset?: () => void; play?: string; disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <LabButton primary disabled={disabled} onClick={() => onPlay(!playing)}>{playing ? <Pause /> : <Play />}{playing ? "Pause" : play}</LabButton>
      {onStep && <LabButton disabled={disabled} onClick={() => { onPlay(false); onStep(); }}><StepForward /> One step</LabButton>}
      {onReset && <LabButton onClick={onReset}><RotateCcw /> Start over</LabButton>}
    </div>
  );
}

export type Tone = "pos" | "neg" | "goal" | "ink";
export const TONE: Record<Tone, string> = { pos: "text-pos", neg: "text-neg", goal: "text-goal", ink: "text-bench-ink" };

export function Readout({ items }: { items: { label: string; value: React.ReactNode; tone?: Tone }[] }) {
  return (
    <dl className="flex flex-wrap gap-x-7 gap-y-3">
      {items.map((s) => (
        <div key={s.label} className="min-w-20">
          <dt className="text-xs text-bench-soft">{s.label}</dt>
          <dd className={cn("text-xl font-semibold tabular-nums", TONE[s.tone ?? "ink"])}>{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The standard arrangement of a lab: what you look at, what it measures, what you can change. */
export function Bench({ stage, readout, say, children }: {
  stage: React.ReactNode; readout?: React.ComponentProps<typeof Readout>["items"]; say?: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      {stage}
      {readout && <Readout items={readout} />}
      {say && <p className="min-h-10 text-sm leading-relaxed text-bench-soft" aria-live="polite">{say}</p>}
      {children && <div className="grid items-end gap-x-6 gap-y-4 border-t border-bench-line pt-4 sm:grid-cols-2">{children}</div>}
    </div>
  );
}
export const Wide = ({ children }: { children: React.ReactNode }) => <div className="sm:col-span-2">{children}</div>;
