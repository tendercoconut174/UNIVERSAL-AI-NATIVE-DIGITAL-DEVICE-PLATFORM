"use client";

import Link from "next/link";
import { useState } from "react";
import { Flame, Snowflake, Power, Fan, Droplets, Zap, Minus, Plus, Pause, Archive, GitFork, Loader2 } from "lucide-react";
import type { CommandSpec, DeviceState, Instance, Manifest, ParamSpec, Provenance } from "@/lib/types";
import { cn, fmt } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input, Label, Select } from "./ui/input";

export function num(v: unknown, digits = 1): string {
  return typeof v === "number" ? v.toFixed(digits) : "—";
}

export function HvacBadge({ action }: { action: unknown }) {
  switch (action) {
    case "heating":
      return <Badge variant="heat"><Flame /> Heating</Badge>;
    case "cooling":
      return <Badge variant="cool"><Snowflake /> Cooling</Badge>;
    case "idle":
      return <Badge variant="success"><Pause /> Idle</Badge>;
    default:
      return <Badge variant="secondary"><Power /> Off</Badge>;
  }
}

const SOURCE_LABEL: Record<string, string> = {
  discovered: "Discovered",
  manufacturer: "Manufacturer",
  user: "User provided",
  ai_inferred: "AI inferred",
  unknown: "Unknown",
};

export function ProvenanceBadge({ p }: { p: Provenance }) {
  const variant = p.source === "unknown" ? "destructive" : p.source === "ai_inferred" ? "warning" : p.source === "discovered" ? "success" : "secondary";
  return (
    <Badge variant={variant} title={p.note ?? undefined}>
      {SOURCE_LABEL[p.source] ?? p.source}
      {p.source !== "unknown" && p.confidence < 1 && ` · ${Math.round(p.confidence * 100)}%`}
    </Badge>
  );
}

export function isThermostat(m: Manifest) {
  return m.behaviour_model.engine === "builtin:thermostat";
}

export function InstanceCard({
  inst,
  selected,
  onSelect,
}: {
  inst: Instance;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const s = inst.state;
  const thermo = "current_temperature" in s && "target_temperature" in s;
  return (
    <Card className={cn("gap-3 py-4 transition-shadow hover:shadow-md", selected && "ring-2 ring-primary", inst.status === "archived" && "opacity-70")}>
      <CardHeader className="px-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={`/devices/${inst.id}`} className="block truncate font-semibold hover:underline">
              {inst.name}
            </Link>
            <div className="truncate text-xs text-muted-foreground">
              {inst.blueprint_name} · blueprint v{inst.blueprint_version} · instance v{inst.version}
            </div>
          </div>
          {onSelect && (
            <input type="checkbox" aria-label={`Select ${inst.name} to compare`} className="mt-1 size-4 accent-[var(--primary)]" checked={!!selected} onChange={onSelect} />
          )}
        </div>
      </CardHeader>
      <CardContent className="px-4">
        {thermo ? (
          <div className="flex items-end justify-between">
            <div>
              <div className="text-3xl font-semibold tabular-nums">{num(s.current_temperature)}°</div>
              <div className="text-xs text-muted-foreground">target {num(s.target_temperature)}° · {String(s.mode)}</div>
            </div>
            <div className="flex flex-col items-end gap-1">
              {inst.status === "archived" ? <Badge variant="secondary"><Archive /> Archived</Badge> : <HvacBadge action={s.hvac_action} />}
              {inst.forked_from_id && <Badge variant="outline"><GitFork /> fork</Badge>}
            </div>
          </div>
        ) : (
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
            {Object.entries(s).slice(0, 6).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="truncate text-muted-foreground">{k}</dt>
                <dd className="truncate font-medium">{fmt(v)}</dd>
              </div>
            ))}
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------------------------------------------------------------- thermostat */

export function ThermostatPanel({
  state,
  disabled,
  run,
}: {
  state: DeviceState;
  disabled: boolean;
  run: (command: string, params: Record<string, unknown>) => Promise<void>;
}) {
  const target = typeof state.target_temperature === "number" ? state.target_temperature : 21;
  const current = typeof state.current_temperature === "number" ? state.current_temperature : 0;
  const on = state.power === true;
  const pct = Math.min(100, Math.max(0, ((current - 5) / 30) * 100));
  const tpct = Math.min(100, Math.max(0, ((target - 5) / 30) * 100));
  const action = state.hvac_action;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Live controls</CardTitle>
          <HvacBadge action={action} />
        </div>
        <CardDescription>Commands go to this instance only. The simulation runs at 60× speed by default.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Room temperature</div>
            <div
              className={cn(
                "text-6xl font-semibold tabular-nums transition-colors",
                action === "heating" && "text-heat",
                action === "cooling" && "text-cool",
              )}
            >
              {num(current, 2)}°C
            </div>
            <div className="relative mt-4 h-2 rounded-full bg-gradient-to-r from-cool via-success to-heat opacity-80">
              <div className="absolute -top-1 size-4 -translate-x-1/2 rounded-full border-2 border-background bg-foreground transition-all" style={{ left: `${pct}%` }} title="current" />
              <div className="absolute -top-2 h-6 w-0.5 -translate-x-1/2 bg-primary" style={{ left: `${tpct}%` }} title="target" />
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-muted-foreground"><span>5°</span><span>35°</span></div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Target</div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" aria-label="Lower target" disabled={disabled || !on || target <= 5} onClick={() => run("set_target_temperature", { value: Math.max(5, target - 0.5) })}>
                <Minus />
              </Button>
              <div className="w-20 text-center text-3xl font-semibold tabular-nums">{target.toFixed(1)}°</div>
              <Button variant="outline" size="icon" aria-label="Raise target" disabled={disabled || !on || target >= 35} onClick={() => run("set_target_temperature", { value: Math.min(35, target + 0.5) })}>
                <Plus />
              </Button>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Power</Label>
            <Button variant={on ? "default" : "outline"} className="w-full" disabled={disabled} onClick={() => run("set_power", { on: !on })}>
              <Power /> {on ? "On" : "Off"}
            </Button>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Mode</Label>
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
              {["off", "heat", "cool", "auto"].map((m) => (
                <button
                  key={m}
                  disabled={disabled}
                  onClick={() => run("set_mode", { mode: m })}
                  className={cn(
                    "rounded-md px-2 py-1.5 text-sm font-medium capitalize text-muted-foreground transition-colors disabled:opacity-50",
                    state.mode === m && "bg-card text-foreground shadow-xs",
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-sm">
          <Stat icon={<Fan className="size-4" />} label="Fan">
            <button disabled={disabled} className="font-medium capitalize text-primary hover:underline disabled:opacity-50" onClick={() => run("set_fan", { fan: state.fan === "on" ? "auto" : "on" })}>
              {String(state.fan ?? "auto")}
            </button>
          </Stat>
          <Stat icon={<Droplets className="size-4" />} label="Humidity">{num(state.humidity, 1)}%</Stat>
          <Stat icon={<Zap className="size-4" />} label="Energy">{num(state.energy_kwh, 3)} kWh</Stat>
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="flex items-center gap-1 text-xs text-muted-foreground">{icon}{label}</div>
      <div className="mt-1 font-medium tabular-nums">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------- generic commands */

function ParamInput({ name, spec, value, onChange }: { name: string; spec: ParamSpec; value: unknown; onChange: (v: unknown) => void }) {
  if (spec.type === "boolean")
    return (
      <Select value={String(value ?? "")} onChange={(e) => onChange(e.target.value === "" ? undefined : e.target.value === "true")}>
        <option value="">choose…</option>
        <option value="true">true</option>
        <option value="false">false</option>
      </Select>
    );
  if (spec.type === "enum")
    return (
      <Select value={String(value ?? "")} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">choose…</option>
        {spec.enum?.map((o) => <option key={o} value={o}>{o}</option>)}
      </Select>
    );
  if (spec.type === "number" || spec.type === "integer")
    return (
      <Input
        type="number"
        step={spec.type === "integer" ? 1 : "any"}
        min={spec.minimum ?? undefined}
        max={spec.maximum ?? undefined}
        placeholder={[spec.minimum, spec.maximum].every((x) => x != null) ? `${spec.minimum}–${spec.maximum}${spec.unit ? " " + spec.unit : ""}` : name}
        value={value === undefined ? "" : String(value)}
        onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
      />
    );
  return <Input value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />;
}

export function CommandForm({ spec, disabled, run }: { spec: CommandSpec; disabled: boolean; run: (c: string, p: Record<string, unknown>) => Promise<void> }) {
  const [params, setParams] = useState<Record<string, unknown>>({});
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex flex-wrap items-end gap-2 rounded-lg border p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined));
        await run(spec.name, clean);
        setBusy(false);
      }}
    >
      <div className="min-w-40 flex-1">
        <div className="font-mono text-sm font-medium">{spec.name}</div>
        <div className="text-xs text-muted-foreground">{spec.description}</div>
      </div>
      {Object.entries(spec.params).map(([name, p]) => (
        <div key={name} className="w-36 space-y-1">
          <Label className="text-xs">{name}{p.unit ? ` (${p.unit})` : ""}</Label>
          <ParamInput name={name} spec={p} value={params[name]} onChange={(v) => setParams((s) => ({ ...s, [name]: v }))} />
        </div>
      ))}
      <Button type="submit" size="sm" variant="secondary" disabled={disabled || busy}>
        {busy && <Loader2 className="animate-spin" />} Send
      </Button>
    </form>
  );
}
