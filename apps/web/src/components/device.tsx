"use client";

import { useState } from "react";
import { Flame, Snowflake, Power, Pause, Archive, GitFork, Copy, Loader2 } from "lucide-react";
import type { CommandSpec, Instance, ParamSpec, Provenance } from "@/lib/types";
import { getDeviceUI } from "./device-ui";
import { cn, fmt } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { SelectableCard } from "./selectable-card";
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

export function InstanceCard({
  inst,
  selectMode = false,
  selected = false,
  onToggle,
  onStartSelect,
}: {
  inst: Instance;
  selectMode?: boolean;
  selected?: boolean;
  onToggle?: () => void;
  onStartSelect?: () => void;
}) {
  const s = inst.state;
  const ui = getDeviceUI(inst.engine);
  return (
    <SelectableCard
      href={`/devices/${inst.id}`}
      label={inst.name}
      selectMode={selectMode}
      selected={selected}
      onToggle={onToggle ?? (() => {})}
      onStartSelect={onStartSelect ?? (() => {})}
      className={cn(inst.status === "archived" && "opacity-70")}
    >
      <div className="flex items-center gap-4 p-4">
        {ui ? <div className="pointer-events-none shrink-0"><ui.Mini state={s} /></div> : null}
        <div className="min-w-0 flex-1 pr-8">
          <div className="truncate font-semibold">{inst.name}</div>
          <div className="truncate text-xs text-muted-foreground">
            {inst.blueprint_name} · v{inst.blueprint_version}
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {inst.status === "archived" ? <Badge variant="secondary"><Archive /> Archived</Badge> : "hvac_action" in s ? <HvacBadge action={s.hvac_action} /> : null}
            {inst.online === true && <Badge variant="success">● live</Badge>}
            {inst.online === false && <Badge variant="secondary">offline</Badge>}
            {inst.forked_from_id && <Badge variant="outline"><GitFork /> fork</Badge>}
            {inst.copied_from_id && <Badge variant="outline"><Copy /> copy</Badge>}
          </div>
          {!ui && (
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              {Object.entries(s).slice(0, 4).map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="truncate text-muted-foreground">{k}</dt>
                  <dd className="truncate font-medium">{fmt(v)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </SelectableCard>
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
