"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Archive, ArchiveRestore, Check, Copy, GitFork, History, Pencil, RotateCcw, Save, Trash2, X } from "lucide-react";
import { ErrorNote } from "@/components/app-shell";
import { CommandForm } from "@/components/device";
import { getDeviceUI } from "@/components/device-ui";
import { PairingPanel } from "@/components/pairing-panel";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { BlueprintDetail, CommandResult, DeviceEventRow, Instance, InstanceDetail, InstanceVersion } from "@/lib/types";
import { cn, fmt, timeAgo } from "@/lib/utils";

type Tab = "controls" | "config" | "history" | "events" | "manifest";

export default function DeviceWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const detail = useApi<InstanceDetail>(`/instances/${id}`);
  // Twins of real devices refresh every second so sensor changes feel live.
  const isBridge = detail.data?.supports_binding ?? false;
  const live = useApi<{ state: InstanceDetail["state"]; version: number; status: string }>(`/instances/${id}/state`, isBridge ? 1000 : 2000);
  const [tab, setTab] = useState<Tab>("controls");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const inst = detail.data;
  const reloadDetail = detail.reload;
  const liveVersion = live.data?.version;

  // keep detail (version, config...) in sync when another tab or client changes this instance
  useEffect(() => {
    if (inst && liveVersion && liveVersion !== inst.version) void reloadDetail();
  }, [liveVersion, inst, reloadDetail]);

  // the phone's link status (online, last seen) changes without a new version
  useEffect(() => {
    if (!isBridge) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void reloadDetail();
    }, 3000);
    return () => clearInterval(t);
  }, [isBridge, reloadDetail]);

  if (detail.error && !inst) return <ErrorNote message={detail.error} />;
  if (!inst) return <div className="text-sm text-muted-foreground">Loading device…</div>;

  const state = live.data?.state ?? inst.state;
  const DeviceFace = getDeviceUI(inst.manifest)?.Full;
  const archived = inst.status === "archived";

  async function act<T>(fn: () => Promise<T>, msg?: string): Promise<T | undefined> {
    setError(null);
    try {
      const r = await fn();
      if (msg) setNotice(msg);
      await Promise.all([detail.reload(), live.reload()]);
      return r;
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function run(command: string, params: Record<string, unknown>) {
    setError(null);
    try {
      const r = await api<CommandResult>(`/instances/${id}/commands`, { method: "POST", json: { command, params } });
      live.setData((d) => (d ? { ...d, state: r.state, version: r.instance_version } : d));
      setNotice(
        r.delivery === "queued"
          ? `${command} sent to the phone`
          : r.delivery === "waiting_for_device"
            ? `${command} saved. The phone is offline, so it will run when the phone reconnects (within 5 minutes).`
            : r.delivery === "twin_only"
              ? `${command} applied to the twin only (no phone linked)`
              : `${command} applied`,
      );
      await detail.reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <Header inst={inst} onRename={(name) => act(() => api(`/instances/${id}`, { method: "PATCH", json: { name } }), "Renamed")} />

      <div className="mb-4 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={async () => {
          const r = await act(() => api<InstanceDetail>(`/instances/${id}/duplicate`, { method: "POST", json: {} }));
          if (r) router.push(`/devices/${r.id}`);
        }}><Copy /> Duplicate</Button>
        <Button variant="outline" size="sm" onClick={async () => {
          const r = await act(() => api<InstanceDetail>(`/instances/${id}/fork`, { method: "POST", json: {} }));
          if (r) router.push(`/devices/${r.id}`);
        }}><GitFork /> Fork</Button>
        <Button variant="outline" size="sm" onClick={() => act(() => api(`/instances/${id}/reset`, { method: "POST" }), "Reset to initial state")}><RotateCcw /> Reset</Button>
        {archived ? (
          <Button variant="outline" size="sm" onClick={() => act(() => api(`/instances/${id}/unarchive`, { method: "POST" }), "Unarchived")}><ArchiveRestore /> Unarchive</Button>
        ) : (
          <Button variant="outline" size="sm" onClick={() => act(() => api(`/instances/${id}/archive`, { method: "POST" }), "Archived")}><Archive /> Archive</Button>
        )}
        {inst.supports_binding && <Button variant="outline" size="sm" onClick={() => setSaving(true)}><Save /> Save as device</Button>}
        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setConfirmDelete(true)}><Trash2 /> Delete</Button>
      </div>
      <SaveAsDevice open={saving} onClose={() => setSaving(false)} inst={inst} onDone={(msg, to) => { setSaving(false); setNotice(msg); router.push(to); }} />
      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={`Delete "${inst.name}"?`}
        footer={<>
          <Button variant="outline" onClick={() => setConfirmDelete(false)}>Cancel</Button>
          <Button variant="destructive" onClick={async () => {
            setConfirmDelete(false);
            await act(() => api(`/instances/${id}`, { method: "DELETE" }));
            router.push("/devices");
          }}><Trash2 /> Delete device</Button>
        </>}
      >
        This deletes the device, its version history and its event log. Other devices and the blueprint are not affected. This cannot be undone.
      </Dialog>

      <div className="mb-4 space-y-2">
        <ErrorNote message={error} />
        {notice && !error && <div className="text-xs text-muted-foreground">✓ {notice}</div>}
        {archived && <div className="rounded-md bg-muted px-3 py-2 text-sm">This instance is archived: its simulation is paused and it does not accept commands.</div>}
      </div>

      <div className="mb-4 flex gap-1 overflow-x-auto border-b">
        {(["controls", "config", "history", "events", "manifest"] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("-mb-px border-b-2 border-transparent px-3 py-2 text-sm font-medium capitalize text-muted-foreground hover:text-foreground", tab === t && "border-primary text-foreground")}>
            {t === "config" ? "Configuration" : t}
          </button>
        ))}
      </div>

      {tab === "controls" && (
        <div className="space-y-4">
          {DeviceFace && <DeviceFace state={state} manifest={inst.manifest} disabled={archived} run={run} appearance={inst.appearance} instanceId={inst.id} />}
          {inst.supports_binding && <PairingPanel instanceId={inst.id} binding={inst.binding} onChange={reloadDetail} />}
          <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
            <Card>
              <CardHeader>
                <CardTitle>{DeviceFace ? "Raw commands" : "Commands"}</CardTitle>
                <CardDescription>Generated from the blueprint manifest. Every device type gets these controls automatically.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {inst.manifest.commands.map((c) => <CommandForm key={c.name} spec={c} disabled={archived} run={run} />)}
              </CardContent>
            </Card>
            <div className="space-y-4">
              <StateCard state={state} inst={inst} />
              <Card>
                <CardHeader><CardTitle>Runtime health</CardTitle></CardHeader>
                <CardContent>
                  <dl className="grid grid-cols-2 gap-y-1 text-sm">
                    {Object.entries(inst.health).filter(([k]) => k !== "uptime_seconds" && k !== "commands_executed").map(([k, v]) => (
                      <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{fmt(v)}</dd></div>
                    ))}
                  </dl>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
      {tab === "config" && <ConfigTab inst={inst} save={(config) => act(() => api(`/instances/${id}`, { method: "PATCH", json: { config } }), "Configuration saved")} />}
      {tab === "history" && <HistoryTab id={id} current={inst.version} restore={(v) => act(() => api(`/instances/${id}/restore`, { method: "POST", json: { version: v } }), `Restored version ${v}`)} />}
      {tab === "events" && <EventsTab id={id} />}
      {tab === "manifest" && (
        <Card>
          <CardHeader>
            <CardTitle>Manifest</CardTitle>
            <CardDescription>
              Pinned to <Link className="text-primary hover:underline" href={`/blueprints/${inst.blueprint_id}`}>{inst.blueprint_name} v{inst.blueprint_version}</Link>. Instance changes never modify the blueprint.
            </CardDescription>
          </CardHeader>
          <CardContent><pre className="max-h-[32rem] overflow-auto rounded-md bg-muted p-3 text-xs">{JSON.stringify(inst.manifest, null, 2)}</pre></CardContent>
        </Card>
      )}
    </>
  );
}

function Header({ inst, onRename }: { inst: InstanceDetail; onRename: (name: string) => Promise<unknown> }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(inst.name);
  return (
    <div className="mb-4">
      <Link href="/devices" className="text-xs text-muted-foreground hover:underline">My Devices</Link>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        {editing ? (
          <form className="flex items-center gap-1" onSubmit={async (e) => { e.preventDefault(); await onRename(name); setEditing(false); }}>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="h-9 w-64 text-lg" autoFocus />
            <Button size="icon" type="submit" aria-label="Save name"><Check /></Button>
            <Button size="icon" variant="ghost" type="button" aria-label="Cancel" onClick={() => { setName(inst.name); setEditing(false); }}><X /></Button>
          </form>
        ) : (
          <>
            <h1 className="text-2xl font-semibold tracking-tight">{inst.name}</h1>
            <Button size="icon" variant="ghost" aria-label="Rename" onClick={() => { setName(inst.name); setEditing(true); }}><Pencil /></Button>
          </>
        )}
        <Badge variant={inst.status === "active" ? "success" : "secondary"}>{inst.status}</Badge>
        <Badge variant="outline">{inst.execution_mode}</Badge>
        <Badge variant="outline"><History /> v{inst.version}</Badge>
      </div>
      <div className="mt-1 text-sm text-muted-foreground">
        From <Link href={`/blueprints/${inst.blueprint_id}`} className="hover:underline">{inst.blueprint_name} v{inst.blueprint_version}</Link>
        {inst.forked_from_id && <> · forked from <Link href={`/devices/${inst.forked_from_id}`} className="hover:underline">an instance at v{inst.forked_from_version}</Link></>}
        <span className="ml-1 font-mono text-xs">· {inst.id.slice(0, 8)}</span>
      </div>
    </div>
  );
}

function StateCard({ state, inst }: { state: Record<string, unknown>; inst: InstanceDetail }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>State</CardTitle>
        <CardDescription>Live, polled every 2 seconds</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="divide-y text-sm">
          {Object.entries(state).map(([k, v]) => {
            const spec = inst.manifest.state_schema[k];
            return (
              <div key={k} className="flex justify-between gap-2 py-1.5">
                <dt className="font-mono text-xs text-muted-foreground">{k}</dt>
                <dd className="font-medium tabular-nums">{fmt(v)}{spec?.unit ? ` ${spec.unit}` : ""}</dd>
              </div>
            );
          })}
        </dl>
      </CardContent>
    </Card>
  );
}

function ConfigTab({ inst, save }: { inst: InstanceDetail; save: (c: Record<string, unknown>) => Promise<unknown> }) {
  const defaults = { ...inst.manifest.simulation_profile.parameters, ...inst.manifest.behaviour_model.parameters };
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(inst.allowed_config_keys.map((k) => [k, k in inst.config ? String(inst.config[k]) : ""])),
  );
  if (inst.allowed_config_keys.length === 0)
    return <p className="text-sm text-muted-foreground">This device type has no configurable runtime parameters.</p>;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Instance configuration</CardTitle>
        <CardDescription>Overrides for this instance only. Leave a field empty to use the blueprint default.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const config: Record<string, unknown> = {};
            for (const [k, v] of Object.entries(values)) {
              if (v.trim() === "") continue;
              const d = defaults[k];
              config[k] = typeof d === "number" ? Number(v) : typeof d === "boolean" ? v === "true" : v;
            }
            void save(config);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {inst.allowed_config_keys.map((k) => (
              <div key={k} className="space-y-1">
                <Label htmlFor={k} className="font-mono text-xs">{k}</Label>
                <Input id={k} value={values[k] ?? ""} placeholder={`default: ${fmt(defaults[k])}`} onChange={(e) => setValues((s) => ({ ...s, [k]: e.target.value }))} />
              </div>
            ))}
          </div>
          <Button type="submit">Save configuration</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function HistoryTab({ id, current, restore }: { id: string; current: number; restore: (v: number) => Promise<unknown> }) {
  const { data, reload } = useApi<InstanceVersion[]>(`/instances/${id}/versions`);
  useEffect(() => { void reload(); }, [current, reload]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Version history</CardTitle>
        <CardDescription>Every command, config change, rename, reset and restore creates a new version. Restoring never deletes history.</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="divide-y">
          {data?.map((v) => (
            <li key={v.version} className="flex items-center justify-between gap-3 py-2 text-sm">
              <div className="min-w-0">
                <span className="font-medium">v{v.version}</span>
                <span className="ml-2">{v.reason}</span>
                <div className="truncate text-xs text-muted-foreground">
                  {timeAgo(v.created_at)} · target {fmt(v.state.target_temperature)} · mode {fmt(v.state.mode)}
                </div>
              </div>
              {v.version === current ? <Badge variant="secondary">current</Badge> : <Button size="sm" variant="outline" onClick={() => restore(v.version)}>Restore</Button>}
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

function EventsTab({ id }: { id: string }) {
  const { data } = useApi<DeviceEventRow[]>(`/instances/${id}/events?limit=100`, 3000);
  return (
    <Card>
      <CardHeader><CardTitle>Event log</CardTitle><CardDescription>Commands, rejections and runtime events for this instance</CardDescription></CardHeader>
      <CardContent>
        <ul className="divide-y">
          {data?.map((e) => (
            <li key={e.id} className="flex justify-between gap-3 py-2 text-sm">
              <div className="min-w-0">
                <span className={cn("font-mono text-xs", e.type === "command_rejected" && "text-destructive")}>{e.type}</span>
                <div className="truncate text-xs text-muted-foreground">{JSON.stringify(e.payload)}</div>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(e.created_at)}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function SaveAsDevice({ open, onClose, inst, onDone }: { open: boolean; onClose: () => void; inst: InstanceDetail; onDone: (msg: string, to: string) => void }) {
  const [name, setName] = useState(`${inst.name} (saved)`);
  const [count, setCount] = useState("2");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Save as a device"
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button
          disabled={busy || !name.trim()}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              const bp = await api<BlueprintDetail>(`/instances/${inst.id}/save-as-device`, { method: "POST", json: { name: name.trim() } });
              const n = Math.max(0, Math.min(20, Number(count) || 0));
              if (n > 0) await api<Instance[]>(`/blueprints/${bp.id}/instances`, { method: "POST", json: { count: n } });
              onDone(`Saved "${bp.name}"${n ? ` and created ${n} instance${n > 1 ? "s" : ""}` : ""}`, n ? "/devices" : `/blueprints/${bp.id}`);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        ><Save /> Save</Button>
      </>}
    >
      <div className="space-y-3">
        <p>Saves this twin&apos;s look and what was discovered about the real phone as a reusable device in Blueprints. You can open it any time and create as many independent instances as you like. This twin stays as it is.</p>
        <div className="space-y-1">
          <Label htmlFor="save-name">Name</Label>
          <Input id="save-name" value={name} maxLength={200} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="save-count">Create instances now</Label>
          <Input id="save-count" type="number" min={0} max={20} value={count} onChange={(e) => setCount(e.target.value)} className="w-24" />
          <p className="text-xs text-muted-foreground">0 to only save it. You can add more later from Blueprints.</p>
        </div>
        {inst.appearance == null && <p className="text-xs text-amber-700">This twin has no look yet, so its copies will show a plain phone. Use &ldquo;Copy the phone&apos;s look&rdquo; first for a full copy.</p>}
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </Dialog>
  );
}
