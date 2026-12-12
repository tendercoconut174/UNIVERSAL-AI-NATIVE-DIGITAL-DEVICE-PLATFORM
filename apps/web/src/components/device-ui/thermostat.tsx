"use client";

import { useId, useRef, useState } from "react";
import { Droplets, Fan, Flame, Minus, Pause, Plus, Power, Snowflake, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DeviceMiniProps, DeviceUIProps } from "./types";

const MIN = 5;
const MAX = 35;
const START = 135; // degrees, 0 = +x axis, clockwise (SVG)
const SWEEP = 270;
const TICKS = 90;
const MODES = ["off", "heat", "cool", "auto"] as const;

function angleOf(t: number) {
  return START + ((Math.min(MAX, Math.max(MIN, t)) - MIN) / (MAX - MIN)) * SWEEP;
}
function polar(cx: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cx + r * Math.sin(a)] as const;
}
function n(v: unknown, d = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : d;
}

function palette(action: unknown, on: boolean) {
  if (!on || action === "off") return { from: "#1c1f26", to: "#0b0d11", accent: "#52525b", label: "OFF" };
  if (action === "heating") return { from: "#fb923c", to: "#c2410c", accent: "#ffffff", label: "HEATING TO" };
  if (action === "cooling") return { from: "#60a5fa", to: "#1d4ed8", accent: "#ffffff", label: "COOLING TO" };
  return { from: "#262a33", to: "#0e1116", accent: "#f4f4f5", label: "HOLDING AT" };
}

/** The round display: dial ticks, target knob and readouts. Shared by the full device and the mini card. */
function Display({
  state,
  target,
  size,
  interactive,
  onDrag,
  onCommit,
  onStep,
}: {
  state: Record<string, unknown>;
  target: number;
  size: number;
  interactive?: boolean;
  onDrag?: (t: number) => void;
  onCommit?: (t: number) => void;
  onStep?: (delta: number) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const on = state.power === true;
  const action = state.hvac_action;
  const current = n(state.current_temperature, target);
  const p = palette(action, on);
  const C = 150;
  const id = `th${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  const lo = Math.min(current, target);
  const hi = Math.max(current, target);
  const activeBand = on && (action === "heating" || action === "cooling");

  function tempFromEvent(e: React.PointerEvent) {
    const rect = svgRef.current!.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 300 - C;
    const y = ((e.clientY - rect.top) / rect.height) * 300 - C;
    let rel = ((Math.atan2(y, x) * 180) / Math.PI - START + 720) % 360;
    if (rel > SWEEP) rel = rel > SWEEP + (360 - SWEEP) / 2 ? 0 : SWEEP;
    return Math.round((MIN + (rel / SWEEP) * (MAX - MIN)) * 2) / 2;
  }

  const [kx, ky] = polar(C, 124, angleOf(target));
  const [cx2, cy2] = polar(C, 100, angleOf(current));

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 300 300"
      width={size}
      height={size}
      className={cn("select-none", interactive && on && "cursor-grab touch-none active:cursor-grabbing")}
      role={interactive ? "slider" : "img"}
      aria-label={interactive ? "Target temperature" : `Thermostat ${current.toFixed(1)} degrees`}
      aria-valuemin={interactive ? MIN : undefined}
      aria-valuemax={interactive ? MAX : undefined}
      aria-valuenow={interactive ? target : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={(e) => {
        if (!interactive || !on) return;
        if (e.key === "ArrowUp" || e.key === "ArrowRight") { e.preventDefault(); onStep?.(0.5); }
        if (e.key === "ArrowDown" || e.key === "ArrowLeft") { e.preventDefault(); onStep?.(-0.5); }
      }}
      onPointerDown={(e) => {
        if (!interactive || !on) return;
        dragging.current = true;
        (e.target as Element).setPointerCapture?.(e.pointerId);
        onDrag?.(tempFromEvent(e));
      }}
      onPointerMove={(e) => dragging.current && onDrag?.(tempFromEvent(e))}
      onPointerUp={(e) => {
        if (!dragging.current) return;
        dragging.current = false;
        onCommit?.(tempFromEvent(e));
      }}
    >
      <defs>
        <radialGradient id={`${id}-face`} cx="50%" cy="38%" r="70%">
          <stop offset="0%" stopColor={p.from} />
          <stop offset="100%" stopColor={p.to} />
        </radialGradient>
        <linearGradient id={`${id}-bezel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f4f4f5" />
          <stop offset="45%" stopColor="#a1a1aa" />
          <stop offset="55%" stopColor="#71717a" />
          <stop offset="100%" stopColor="#e4e4e7" />
        </linearGradient>
      </defs>
      <circle cx={C} cy={C} r={148} fill={`url(#${id}-bezel)`} />
      <circle cx={C} cy={C} r={140} fill={`url(#${id}-face)`} style={{ transition: "fill 600ms" }} />
      <circle cx={C} cy={C} r={140} fill="none" stroke="rgba(0,0,0,.35)" strokeWidth={2} />

      {Array.from({ length: TICKS + 1 }, (_, i) => {
        const t = MIN + (i / TICKS) * (MAX - MIN);
        const inBand = activeBand && t >= lo && t <= hi;
        const a = START + (i / TICKS) * SWEEP;
        const [x1, y1] = polar(C, inBand ? 108 : 116, a);
        const [x2, y2] = polar(C, 132, a);
        return (
          <line
            key={i}
            x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={inBand ? "#fff" : on ? "rgba(255,255,255,.28)" : "rgba(255,255,255,.12)"}
            strokeWidth={inBand ? 2.6 : 1.6}
            strokeLinecap="round"
          />
        );
      })}

      {on && (
        <>
          <circle cx={cx2} cy={cy2} r={3.5} fill="rgba(255,255,255,.85)" />
          <text x={polar(C, 86, angleOf(current))[0]} y={polar(C, 86, angleOf(current))[1] + 4} textAnchor="middle" fontSize="11" fill="rgba(255,255,255,.8)" fontWeight={600}>
            {current.toFixed(0)}
          </text>
          <circle cx={kx} cy={ky} r={9} fill="#fff" stroke="rgba(0,0,0,.25)" strokeWidth={2} />
        </>
      )}

      <text x={C} y={104} textAnchor="middle" fontSize="12" letterSpacing="2.5" fill="rgba(255,255,255,.75)" fontWeight={600}>
        {p.label}
      </text>
      {on ? (
        <text x={C} y={178} textAnchor="middle" fontSize="72" fill="#fff" fontWeight={300} style={{ fontVariantNumeric: "tabular-nums" }}>
          {Math.floor(target)}
          {target % 1 ? <tspan fontSize="34">.5</tspan> : null}
          <tspan fontSize="30" dy="-30">°</tspan>
        </text>
      ) : (
        <text x={C} y={168} textAnchor="middle" fontSize="40" fill="rgba(255,255,255,.35)" fontWeight={300}>
          —
        </text>
      )}
      <text x={C} y={210} textAnchor="middle" fontSize="13" fill="rgba(255,255,255,.75)">
        INSIDE {current.toFixed(1)}°
      </text>
      {state.fan === "on" && on && (
        <text x={C} y={232} textAnchor="middle" fontSize="11" letterSpacing="1.5" fill="rgba(255,255,255,.6)">FAN ON</text>
      )}
    </svg>
  );
}

export function ThermostatDevice({ state, disabled, run }: DeviceUIProps) {
  const committed = n(state.target_temperature, 21);
  const [drag, setDrag] = useState<number | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  // Show the value being dragged, then the value just sent, until the server reports it back.
  const target = drag ?? (pending !== null && pending !== committed ? pending : committed);
  const on = state.power === true;
  const mode = String(state.mode ?? "off");
  const action = state.hvac_action;
  const canAdjust = !disabled && on;

  async function setTarget(t: number) {
    const v = Math.min(MAX, Math.max(MIN, Math.round(t * 2) / 2));
    setDrag(null);
    if (v === committed) return;
    setPending(v);
    await run("set_target_temperature", { value: v });
    setPending(null);
  }

  return (
    <div className="grid items-center gap-8 rounded-2xl border bg-gradient-to-br from-muted/60 to-card p-6 md:grid-cols-[auto_1fr]">
      {/* the physical unit */}
      <div className="mx-auto flex w-[300px] flex-col items-center rounded-[3rem] bg-gradient-to-b from-zinc-100 to-zinc-300 p-5 pb-4 shadow-[0_20px_40px_-12px_rgba(0,0,0,.45),inset_0_1px_0_rgba(255,255,255,.9)] dark:from-zinc-600 dark:to-zinc-800">
        <Display
          state={state}
          target={target}
          size={260}
          interactive={!disabled}
          onDrag={setDrag}
          onCommit={setTarget}
          onStep={(d) => setTarget(target + d)}
        />
        <div className="mt-3 flex w-full items-center justify-between px-2">
          <span className="text-[10px] font-semibold tracking-[0.2em] text-zinc-500 dark:text-zinc-300">UDP · TH-100</span>
          <span
            className={cn("size-2 rounded-full", on ? (action === "heating" ? "bg-orange-500" : action === "cooling" ? "bg-blue-500" : "bg-emerald-500") : "bg-zinc-400")}
            style={on ? { boxShadow: "0 0 8px currentColor" } : undefined}
            title={on ? "Powered" : "Off"}
          />
        </div>
        <div className="mt-3 flex items-center gap-3">
          <HardwareButton label="Lower target" disabled={!canAdjust || target <= MIN} onClick={() => setTarget(target - 0.5)}><Minus className="size-4" /></HardwareButton>
          <HardwareButton
            label="Change mode"
            wide
            disabled={disabled || !on}
            onClick={() => run("set_mode", { mode: MODES[(MODES.indexOf(mode as (typeof MODES)[number]) + 1) % MODES.length] })}
          >
            <span className="text-[11px] font-bold tracking-wider uppercase">{mode}</span>
          </HardwareButton>
          <HardwareButton label="Raise target" disabled={!canAdjust || target >= MAX} onClick={() => setTarget(target + 0.5)}><Plus className="size-4" /></HardwareButton>
        </div>
        <HardwareButton label={on ? "Turn off" : "Turn on"} className="mt-3" disabled={disabled} onClick={() => run("set_power", { on: !on })}>
          <Power className={cn("size-4", on ? "text-emerald-600" : "text-zinc-500")} />
        </HardwareButton>
      </div>

      {/* companion app panel */}
      <div className="space-y-5">
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Status</div>
          <div className="mt-1 flex items-center gap-2 text-2xl font-semibold">
            {!on ? <><Power className="size-5 text-muted-foreground" /> Off</> :
              action === "heating" ? <><Flame className="size-5 text-heat" /> Heating</> :
              action === "cooling" ? <><Snowflake className="size-5 text-cool" /> Cooling</> :
              <><Pause className="size-5 text-success" /> Holding</>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Drag the ring, use the arrow keys, or press the buttons. Changes go to this device only.</p>
        </div>

        <div>
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Mode</div>
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
            {MODES.map((m) => (
              <button
                key={m}
                disabled={disabled || !on}
                onClick={() => run("set_mode", { mode: m })}
                className={cn("rounded-md px-2 py-1.5 text-sm font-medium capitalize text-muted-foreground transition-colors disabled:opacity-50", mode === m && "bg-card text-foreground shadow-xs")}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tile icon={<Droplets className="size-4" />} label="Humidity" value={`${n(state.humidity).toFixed(0)}%`} />
          <Tile icon={<Zap className="size-4" />} label="Energy" value={`${n(state.energy_kwh).toFixed(2)} kWh`} />
          <Tile icon={<Flame className="size-4" />} label="Inside" value={`${n(state.current_temperature).toFixed(1)}°C`} />
          <button
            disabled={disabled || !on}
            onClick={() => run("set_fan", { fan: state.fan === "on" ? "auto" : "on" })}
            className={cn("rounded-xl border p-3 text-left transition-colors hover:bg-accent disabled:opacity-50", state.fan === "on" && "border-primary bg-accent")}
          >
            <div className="flex items-center gap-1 text-xs text-muted-foreground"><Fan className={cn("size-4", state.fan === "on" && on && "animate-spin [animation-duration:1.6s]")} /> Fan</div>
            <div className="mt-1 font-semibold capitalize">{String(state.fan ?? "auto")}</div>
          </button>
        </div>
      </div>
    </div>
  );
}

function HardwareButton({ children, label, onClick, disabled, wide, className }: {
  children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; wide?: boolean; className?: string;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-10 items-center justify-center rounded-full bg-gradient-to-b from-white to-zinc-200 text-zinc-700 shadow-[0_2px_4px_rgba(0,0,0,.25),inset_0_1px_0_#fff] transition active:translate-y-px active:shadow-[0_1px_1px_rgba(0,0,0,.3)] disabled:opacity-40 dark:from-zinc-500 dark:to-zinc-700 dark:text-zinc-100 dark:shadow-[0_2px_4px_rgba(0,0,0,.5)]",
        wide ? "w-20" : "w-10",
        className,
      )}
    >
      {children}
    </button>
  );
}

function Tile({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border p-3">
      <div className="flex items-center gap-1 text-xs text-muted-foreground">{icon}{label}</div>
      <div className="mt-1 font-semibold tabular-nums">{value}</div>
    </div>
  );
}

export function ThermostatMini({ state }: DeviceMiniProps) {
  return <Display state={state} target={n(state.target_temperature, 21)} size={104} />;
}
