"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Loader2, Plus, RotateCcw, ScanSearch, Search, Trash2, Upload, X } from "lucide-react";
import { ErrorNote } from "@/components/app-shell";
import { TwinPhone } from "@/components/twin-phone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import {
  COMMON_APPS, DEFAULT_GRID, WALLPAPERS, blankLook, chunk, detectHotspots, makeApp, newHotspot, platformFromOs, readImage, uploadImage,
  type GridSpec,
} from "@/lib/look";
import type { AppIcon, Appearance, HomePage, Hotspot, InstanceDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

type Tab = "screenshots" | "apps";
const APPS_PER_PAGE = 24;
const MAX_DOCK = 5;

export default function LookPage() {
  const { id } = useParams<{ id: string }>();
  const { data: inst, error } = useApi<InstanceDetail>(`/instances/${id}`);
  if (error && !inst) return <ErrorNote message={error} />;
  if (!inst) return <div className="text-sm text-muted-foreground">Loading…</div>;
  return <Editor inst={inst} />;
}

function splitLook(look: Appearance) {
  return {
    shots: look.pages.filter((p) => p.kind === "screenshot"),
    apps: look.pages.filter((p) => p.kind === "apps").flatMap((p) => p.apps),
  };
}

function Editor({ inst }: { inst: InstanceDetail }) {
  const router = useRouter();
  const initial = inst.appearance ?? blankLook(platformFromOs(inst.binding?.info?.os));
  const start = splitLook(initial);
  const [tab, setTab] = useState<Tab>(start.apps.length && !start.shots.length ? "apps" : "screenshots");
  const [platform, setPlatform] = useState<Appearance["platform"]>(initial.platform);
  const [aspect, setAspect] = useState(initial.aspect);
  const [lockScreen, setLockScreen] = useState(initial.lock_screen);
  const [wallpaper, setWallpaper] = useState(initial.wallpaper);
  const [shots, setShots] = useState<HomePage[]>(start.shots);
  const [apps, setApps] = useState<AppIcon[]>(start.apps);
  const [dock, setDock] = useState<AppIcon[]>(initial.dock);
  const [selPage, setSelPage] = useState(0);
  const [selHotspot, setSelHotspot] = useState<string | null>(null);
  const [grid, setGrid] = useState<GridSpec>(DEFAULT_GRID[initial.platform]);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const canvases = useRef(new Map<string, HTMLCanvasElement>());
  const nameInputs = useRef(new Map<string, HTMLInputElement>());

  const look: Appearance = useMemo(() => {
    const docked = new Set(dock.map((d) => d.name));
    const appPages: HomePage[] = chunk(apps.filter((a) => !docked.has(a.name)), APPS_PER_PAGE).map((a) => ({ kind: "apps", apps: a, hotspots: [] }));
    const pages = [...shots, ...appPages];
    return {
      kind: "phone", platform, aspect, lock_screen: lockScreen, wallpaper, dock,
      pages: pages.length ? pages : [{ kind: "apps", apps: [], hotspots: [] }],
      source: shots.length && (apps.length || dock.length) ? "mixed" : shots.length ? "screenshots" : "app_list",
    };
  }, [shots, apps, dock, platform, aspect, lockScreen, wallpaper]);

  const page = shots[selPage];
  const previewPage = tab === "screenshots" && page ? selPage : tab === "apps" ? Math.min(shots.length, look.pages.length - 1) : 0;

  const updateHotspots = (pageIdx: number, fn: (h: Hotspot[]) => Hotspot[]) =>
    setShots((s) => s.map((p, i) => (i === pageIdx ? { ...p, hotspots: fn(p.hotspots) } : p)));

  async function addScreenshots(files: FileList | null) {
    if (!files?.length) return;
    setErr(null);
    const list = [...files].slice(0, 10 - shots.length);
    try {
      const added: HomePage[] = [];
      for (const [i, f] of list.entries()) {
        setBusy(`Uploading screenshot ${i + 1} of ${list.length}…`);
        const up = await uploadImage(f);
        canvases.current.set(up.id, up.img);
        if (shots.length === 0 && i === 0) setAspect(Math.max(1.3, Math.min(2.6, Math.round(up.aspect * 1000) / 1000)));
        added.push({ kind: "screenshot", image: up.id, apps: [], hotspots: detectHotspots(up.img, grid) });
      }
      setShots((s) => [...s, ...added]);
      setSelPage(shots.length);
      setSelHotspot(null);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function redetect() {
    if (!page?.image) return;
    let c = canvases.current.get(page.image) ?? null;
    if (!c) {
      // screenshot from an earlier session: fetch it again to analyse it
      try {
        const res = await fetch((document.querySelector(`[data-testid="twin-page-${selPage}"] img`) as HTMLImageElement | null)?.src ?? "");
        const img = await readImage(new File([await res.blob()], "s"));
        c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext("2d")!.drawImage(img, 0, 0);
        canvases.current.set(page.image, c);
      } catch {
        c = null;
      }
    }
    updateHotspots(selPage, (old) => detectHotspots(c, grid, old));
    setSelHotspot(null);
  }

  async function uploadWallpaper(files: FileList | null) {
    if (!files?.[0]) return;
    setErr(null);
    setBusy("Uploading wallpaper…");
    try {
      const up = await uploadImage(files[0], 900);
      setWallpaper({ type: "image", value: up.id });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function toggleApp(name: string) {
    const has = apps.find((a) => a.name === name);
    setApps((s) => (has ? s.filter((a) => a.name !== name) : [...s, makeApp(name)]));
    if (has) setDock((d) => d.filter((a) => a.name !== name));
  }

  async function save() {
    setBusy("Saving…");
    setErr(null);
    try {
      await api(`/instances/${inst.id}/appearance`, { method: "PUT", json: { appearance: look } });
      router.push(`/devices/${inst.id}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(null);
    }
  }

  async function removeLook() {
    setBusy("Removing…");
    try {
      await api(`/instances/${inst.id}/appearance`, { method: "DELETE" });
      router.push(`/devices/${inst.id}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <>
      <div className="mb-4">
        <Link href={`/devices/${inst.id}`} className="text-xs text-muted-foreground hover:underline">{inst.name}</Link>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Copy the phone&apos;s look</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Make the twin look like the real phone: its home screens, apps and wallpaper. Works with any phone. Apps never run in the twin: tapping one explains that it stays on the real phone.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
        <div className="min-w-0 space-y-4">
          <div className="inline-flex rounded-lg bg-muted p-1 text-sm">
            {([["screenshots", "From screenshots"], ["apps", "Apps and wallpaper"]] as const).map(([t, label]) => (
              <button key={t} onClick={() => setTab(t)} className={cn("rounded-md px-3 py-1.5 font-medium text-muted-foreground", tab === t && "bg-card text-foreground shadow-xs")}>{label}</button>
            ))}
          </div>

          {tab === "screenshots" && (
            <Card>
              <CardHeader>
                <CardTitle>Home-screen screenshots</CardTitle>
                <CardDescription>
                  On the phone, screenshot each home-screen page (most phones: power + volume down; iPhone with Face ID: side + volume up). Upload them in order. Each becomes a page of the twin, and app icons become tap areas.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <label className={cn("flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed p-5 text-sm text-muted-foreground hover:bg-muted/50", (busy || shots.length >= 10) && "pointer-events-none opacity-60")}>
                  <Upload className="size-4" /> {shots.length ? "Add more screenshots" : "Upload screenshots"}
                  <input type="file" accept="image/*" multiple className="sr-only" data-testid="shot-input" onChange={(e) => { void addScreenshots(e.target.files); e.target.value = ""; }} />
                </label>

                {shots.length > 0 && (
                  <>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {shots.map((p, i) => (
                        <button key={p.image} onClick={() => { setSelPage(i); setSelHotspot(null); }} className={cn("shrink-0 rounded-md border px-3 py-1.5 text-xs", i === selPage && "border-primary bg-primary/10 font-medium")}>
                          Page {i + 1} · {p.hotspots.length} apps
                        </button>
                      ))}
                    </div>

                    {page && (
                      <div className="space-y-4 rounded-lg border p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium">Page {selPage + 1}</span>
                          <Button size="sm" variant="ghost" disabled={selPage === 0} aria-label="Move page left" onClick={() => { setShots((s) => { const n = [...s]; [n[selPage - 1], n[selPage]] = [n[selPage], n[selPage - 1]]; return n; }); setSelPage(selPage - 1); }}><ArrowLeft /></Button>
                          <Button size="sm" variant="ghost" disabled={selPage === shots.length - 1} aria-label="Move page right" onClick={() => { setShots((s) => { const n = [...s]; [n[selPage + 1], n[selPage]] = [n[selPage], n[selPage + 1]]; return n; }); setSelPage(selPage + 1); }}><ArrowRight /></Button>
                          <Button size="sm" variant="ghost" className="ml-auto text-destructive" onClick={() => { setShots((s) => s.filter((_, i) => i !== selPage)); setSelPage(Math.max(0, selPage - 1)); }}><Trash2 /> Remove page</Button>
                        </div>

                        <div>
                          <div className="mb-2 text-xs text-muted-foreground">Tap areas follow the phone&apos;s app grid. Empty spots are skipped. If they don&apos;t line up, change the grid and detect again.</div>
                          <div className="flex flex-wrap items-end gap-2">
                            <NumField label="Columns" value={grid.cols} min={3} max={6} onChange={(v) => setGrid({ ...grid, cols: v })} />
                            <NumField label="Rows" value={grid.rows} min={3} max={8} onChange={(v) => setGrid({ ...grid, rows: v })} />
                            <NumField label="Grid top %" value={grid.top} min={0} max={40} onChange={(v) => setGrid({ ...grid, top: v })} />
                            <NumField label="Grid end %" value={grid.bottom} min={50} max={92} onChange={(v) => setGrid({ ...grid, bottom: v })} />
                            <NumField label="Dock apps" value={grid.dock} min={0} max={6} onChange={(v) => setGrid({ ...grid, dock: v })} />
                            <Button size="sm" variant="secondary" onClick={() => void redetect()}><ScanSearch /> Detect again</Button>
                          </div>
                        </div>

                        <div>
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-sm font-medium">Apps on this page</span>
                            <Button size="sm" variant="outline" onClick={() => { const h = newHotspot(); updateHotspots(selPage, (s) => [...s, h]); setSelHotspot(h.id); }}><Plus /> Add tap area</Button>
                          </div>
                          <p className="mb-2 text-xs text-muted-foreground">Name each app so the twin can say which one was tapped. Tap an area on the preview to find it here.</p>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {page.hotspots.map((h) => (
                              <div key={h.id} className={cn("flex items-center gap-1 rounded-md border p-1", selHotspot === h.id && "border-sky-500 ring-2 ring-sky-500/30")}>
                                <Input
                                  ref={(el) => { if (el) nameInputs.current.set(h.id, el); else nameInputs.current.delete(h.id); }}
                                  value={h.name}
                                  maxLength={40}
                                  aria-label="App name"
                                  className="h-8"
                                  onFocus={() => setSelHotspot(h.id)}
                                  onChange={(e) => updateHotspots(selPage, (s) => s.map((x) => (x.id === h.id ? { ...x, name: e.target.value } : x)))}
                                />
                                <Button size="icon" variant="ghost" aria-label={`Remove ${h.name}`} onClick={() => updateHotspots(selPage, (s) => s.filter((x) => x.id !== h.id))}><X /></Button>
                              </div>
                            ))}
                          </div>
                          {selHotspot && page.hotspots.find((h) => h.id === selHotspot) && (
                            <HotspotPosition h={page.hotspots.find((h) => h.id === selHotspot)!} onChange={(nh) => updateHotspots(selPage, (s) => s.map((x) => (x.id === nh.id ? nh : x)))} />
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {tab === "apps" && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Wallpaper</CardTitle>
                  <CardDescription>Shown behind app pages and on the lock screen.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center gap-2">
                  {Object.entries(WALLPAPERS).map(([k, bg]) => (
                    <button key={k} title={k} aria-label={`Wallpaper ${k}`} onClick={() => setWallpaper({ type: "gradient", value: k })} className={cn("h-14 w-8 rounded-md border-2", wallpaper.type === "gradient" && wallpaper.value === k ? "border-primary" : "border-transparent")} style={{ background: bg }} />
                  ))}
                  <label className={cn("flex h-14 cursor-pointer items-center gap-1 rounded-md border-2 border-dashed px-3 text-xs text-muted-foreground hover:bg-muted/50", wallpaper.type === "image" && "border-primary text-foreground")}>
                    <ImagePlus className="size-4" /> {wallpaper.type === "image" ? "Change photo" : "Use a photo"}
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void uploadWallpaper(e.target.files); e.target.value = ""; }} />
                  </label>
                </CardContent>
              </Card>
              <AppPicker apps={apps} dock={dock} onToggle={toggleApp} onAdd={(n) => setApps((s) => [...s, makeApp(n)])} onRemove={(a) => { setApps((s) => s.filter((x) => x.id !== a.id)); setDock((d) => d.filter((x) => x.name !== a.name)); }}
                onDock={(a) => setDock((d) => (d.some((x) => x.name === a.name) ? d.filter((x) => x.name !== a.name) : d.length >= MAX_DOCK ? d : [...d, { ...a, id: `${a.id}-dock` }]))} />
            </>
          )}

          <Card>
            <CardHeader><CardTitle>Phone</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap items-end gap-4">
              <div className="space-y-1">
                <Label>Type</Label>
                <Select value={platform} onChange={(e) => setPlatform(e.target.value as Appearance["platform"])}>
                  <option value="android">Android</option>
                  <option value="ios">iPhone</option>
                  <option value="other">Other</option>
                </Select>
              </div>
              <NumField label="Screen shape (height ÷ width)" value={aspect} min={1.3} max={2.6} step={0.01} onChange={setAspect} />
              <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={lockScreen} onChange={(e) => setLockScreen(e.target.checked)} className="size-4" /> Lock screen</label>
              {inst.binding?.info?.model ? <Badge variant="success">Discovered: {String(inst.binding.info.model)} · {String(inst.binding.info.os ?? "")}</Badge> : null}
            </CardContent>
          </Card>

          <ErrorNote message={err} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={save} disabled={!!busy}>{busy === "Saving…" ? <Loader2 className="animate-spin" /> : <Check />} Save look</Button>
            <Button variant="outline" asChild><Link href={`/devices/${inst.id}`}>Cancel</Link></Button>
            {inst.appearance_source === "instance" && <Button variant="ghost" className="text-destructive" disabled={!!busy} onClick={removeLook}><RotateCcw /> Remove this twin&apos;s look</Button>}
            {busy && busy !== "Saving…" && <span className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> {busy}</span>}
          </div>
        </div>

        <div className="order-first flex justify-center lg:order-none lg:sticky lg:top-4 lg:self-start">
          <div className="flex flex-col items-center gap-2">
            <TwinPhone
              key={`${look.pages.length}-${lockScreen}`}
              look={{ ...look, lock_screen: false }}
              state={{ battery_level: 80, online: true }}
              width={250}
              editing={tab === "screenshots"}
              page={previewPage}
              selectedHotspot={selHotspot}
              onHotspotClick={(p, hid) => { setSelPage(p); setSelHotspot(hid); setTimeout(() => nameInputs.current.get(hid)?.focus(), 0); }}
            />
            <span className="text-xs text-muted-foreground">Preview</span>
          </div>
        </div>
      </div>
    </>
  );
}

function NumField({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <div className="w-24 space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input type="number" value={value} min={min} max={max} step={step} className="h-8" onChange={(e) => { const v = Number(e.target.value); if (!Number.isNaN(v)) onChange(Math.max(min, Math.min(max, v))); }} />
    </div>
  );
}

function HotspotPosition({ h, onChange }: { h: Hotspot; onChange: (h: Hotspot) => void }) {
  const set = (k: "x" | "y" | "w" | "h", v: number) => onChange({ ...h, [k]: v });
  return (
    <div className="mt-3 rounded-md bg-muted/60 p-2">
      <div className="mb-1 text-xs font-medium">Position of &ldquo;{h.name}&rdquo; (percent of the screen)</div>
      <div className="flex flex-wrap gap-2">
        <NumField label="Left" value={h.x} min={0} max={99} onChange={(v) => set("x", v)} />
        <NumField label="Top" value={h.y} min={0} max={99} onChange={(v) => set("y", v)} />
        <NumField label="Width" value={h.w} min={1} max={100} onChange={(v) => set("w", v)} />
        <NumField label="Height" value={h.h} min={1} max={100} onChange={(v) => set("h", v)} />
      </div>
    </div>
  );
}

function AppPicker({ apps, dock, onToggle, onAdd, onRemove, onDock }: {
  apps: AppIcon[]; dock: AppIcon[]; onToggle: (name: string) => void; onAdd: (name: string) => void; onRemove: (a: AppIcon) => void; onDock: (a: AppIcon) => void;
}) {
  const [q, setQ] = useState("");
  const names = new Set(apps.map((a) => a.name));
  const shown = COMMON_APPS.filter((a) => a.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Apps</CardTitle>
        <CardDescription>Pick the apps on the phone, in home-screen order. Add any app by name. Use &ldquo;Dock&rdquo; for the row at the bottom (up to {MAX_DOCK}).</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const n = q.trim(); if (n && !names.has(n)) { onAdd(n); setQ(""); } }}>
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search or type an app name" className="pl-8" maxLength={40} />
          </div>
          <Button type="submit" variant="secondary" disabled={!q.trim() || names.has(q.trim())}><Plus /> Add</Button>
        </form>
        <div className="flex flex-wrap gap-1.5">
          {shown.map((a) => (
            <button key={a.name} onClick={() => onToggle(a.name)} className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs", names.has(a.name) && "border-primary bg-primary/10 font-medium")}>
              <span className="size-2.5 rounded-full" style={{ background: a.color }} /> {a.name} {names.has(a.name) && <Check className="size-3" />}
            </button>
          ))}
        </div>
        {apps.length > 0 && (
          <div>
            <div className="mb-1 text-xs font-medium text-muted-foreground">On the phone ({apps.length})</div>
            <ul className="divide-y rounded-md border">
              {apps.map((a) => {
                const docked = dock.some((d) => d.name === a.name);
                return (
                  <li key={a.id} className="flex items-center gap-2 px-2 py-1.5 text-sm">
                    <span className="flex size-6 items-center justify-center rounded-md text-xs font-semibold text-white" style={{ background: a.color ?? "#64748b" }}>{a.glyph}</span>
                    <span className="min-w-0 flex-1 truncate">{a.name}</span>
                    <Button size="sm" variant={docked ? "secondary" : "ghost"} className="h-7" onClick={() => onDock(a)} disabled={!docked && dock.length >= MAX_DOCK}>{docked ? "In dock" : "Dock"}</Button>
                    <Button size="icon" variant="ghost" className="size-7" aria-label={`Remove ${a.name}`} onClick={() => onRemove(a)}><X /></Button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
