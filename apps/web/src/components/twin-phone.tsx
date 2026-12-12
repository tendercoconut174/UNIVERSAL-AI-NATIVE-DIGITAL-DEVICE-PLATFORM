"use client";

import { useEffect, useRef, useState } from "react";
import { BatteryFull, BatteryCharging, ChevronLeft, Circle, Lock, ShieldAlert, Signal, Square, Wifi } from "lucide-react";
import { WALLPAPERS, useAssetUrl } from "@/lib/look";
import type { AppIcon, Appearance, HomePage, Hotspot } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface TwinPhoneProps {
  look: Appearance;
  state?: Record<string, unknown>;
  width?: number;
  /** Editor mode: always show tap areas and report clicks instead of opening the security sheet. */
  editing?: boolean;
  selectedHotspot?: string | null;
  onHotspotClick?: (page: number, id: string) => void;
  /** Page to show (editor). */
  page?: number;
  startLocked?: boolean;
}

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function wallpaperStyle(look: Appearance, imageUrl: string | null): React.CSSProperties {
  const w = look.wallpaper;
  if (w.type === "image") return imageUrl ? { backgroundImage: `url(${imageUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : { background: "#111" };
  if (w.type === "color") return { background: w.value };
  return { background: WALLPAPERS[w.value] ?? WALLPAPERS.aurora };
}

function AppTile({ app, onTap, size = 48 }: { app: AppIcon; onTap: () => void; size?: number }) {
  return (
    <button type="button" onClick={onTap} className="flex min-w-0 flex-col items-center gap-1 active:scale-90 transition-transform" aria-label={`Open ${app.name}`}>
      <span className="flex items-center justify-center rounded-[22%] font-semibold text-white shadow-md" style={{ width: size, height: size, background: app.color ?? "#64748b", fontSize: size * 0.42 }}>
        {app.glyph || app.name.charAt(0).toUpperCase()}
      </span>
      <span className="w-full truncate text-center text-[10px] leading-tight text-white [text-shadow:0_1px_2px_rgba(0,0,0,.6)]">{app.name}</span>
    </button>
  );
}

function ScreenshotPage({ page, editing, selected, onHotspot }: { page: HomePage; editing: boolean; selected?: string | null; onHotspot: (h: Hotspot) => void }) {
  const url = useAssetUrl(page.image);
  return (
    <div className="absolute inset-0">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      ) : (
        <div className="absolute inset-0 animate-pulse bg-zinc-800" />
      )}
      {page.hotspots.map((h) => (
        <button
          key={h.id}
          type="button"
          aria-label={`Open ${h.name}`}
          title={h.name}
          onClick={(e) => {
            e.stopPropagation();
            onHotspot(h);
          }}
          className={cn(
            "absolute rounded-xl transition",
            editing ? "border-2 border-dashed border-white/80 bg-white/10" : "active:bg-white/25 hover:bg-white/10",
            editing && selected === h.id && "border-solid border-sky-400 bg-sky-400/30",
          )}
          style={{ left: `${h.x}%`, top: `${h.y}%`, width: `${h.w}%`, height: `${h.h}%` }}
        >
          {editing && <span className="absolute inset-x-0 -bottom-0.5 truncate rounded bg-black/60 px-0.5 text-[8px] leading-tight text-white">{h.name}</span>}
        </button>
      ))}
    </div>
  );
}

/** A working, look-alike copy of a phone: lock screen, home screens, dock and live status bar. Apps never open. */
export function TwinPhone({ look, state = {}, width = 280, editing = false, selectedHotspot, onHotspotClick, page, startLocked }: TwinPhoneProps) {
  const now = useClock();
  const [locked, setLocked] = useState(startLocked ?? (look.lock_screen && !editing));
  const [blocked, setBlocked] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const wallUrl = useAssetUrl(look.wallpaper.type === "image" ? look.wallpaper.value : null);
  const firstShot = look.pages.find((p) => p.kind === "screenshot");
  const firstShotUrl = useAssetUrl(firstShot?.image);

  const height = Math.round(width * look.aspect);
  const battery = typeof state.battery_level === "number" ? Math.round(state.battery_level) : null;
  const message = typeof state.message === "string" ? state.message : "";
  const online = state.online === true;
  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  const date = now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
  const pageIdx = Math.min(page ?? current, look.pages.length - 1);
  const onShot = look.pages[pageIdx]?.kind === "screenshot";
  const ios = look.platform === "ios";

  // jump to the page the editor asks for
  useEffect(() => {
    if (page == null || !scroller.current) return;
    scroller.current.scrollTo({ left: page * scroller.current.clientWidth, behavior: "smooth" });
  }, [page]);

  const tapApp = (name: string) => setBlocked(name);
  const goHome = () => {
    setBlocked(null);
    setLocked(false);
    scroller.current?.scrollTo({ left: 0, behavior: "smooth" });
  };

  // a plain look with no wallpaper image but screenshots: use the first screenshot, blurred, behind the lock screen
  const lockBg: React.CSSProperties =
    look.wallpaper.type !== "image" && firstShotUrl && !look.pages.some((p) => p.kind === "apps" && p.apps.length)
      ? { backgroundImage: `url(${firstShotUrl})`, backgroundSize: "cover", filter: "blur(14px) brightness(.8)", transform: "scale(1.15)" }
      : wallpaperStyle(look, wallUrl);

  return (
    <div className="relative shrink-0 select-none" style={{ width: width + 20 }} data-testid="twin-phone">
      {/* side button: lock */}
      <button type="button" aria-label="Side button (lock)" onClick={() => setLocked(true)} className="absolute -right-0.5 top-28 z-10 h-14 w-1.5 rounded-r bg-zinc-700 hover:bg-zinc-500" />
      <div className={cn("relative overflow-hidden border-[10px] border-zinc-900 bg-black shadow-xl", ios ? "rounded-[3rem]" : "rounded-[2.2rem]")} style={{ width: width + 20, height: height + 20 }}>
        <div className="absolute inset-0" style={wallpaperStyle(look, wallUrl)} />

        {/* status bar */}
        <div className={cn("absolute inset-x-0 top-0 z-[45] flex h-7 items-center justify-between px-5 text-[11px] font-semibold text-white [text-shadow:0_1px_2px_rgba(0,0,0,.5)]", onShot && !locked && "bg-gradient-to-b from-black/50 to-transparent")}>
          <span className="tabular-nums">{time}</span>
          <span className="flex items-center gap-1">
            {!online && <span className="mr-1 text-[9px] font-normal opacity-80" title="The real phone isn't connected">offline</span>}
            <Signal className="size-3" />
            <Wifi className="size-3" />
            {state.charging ? <BatteryCharging className="size-3.5" /> : <BatteryFull className="size-3.5" />}
            {battery != null && <span className="tabular-nums">{battery}%</span>}
          </span>
        </div>
        {ios ? (
          <div className="absolute left-1/2 top-1.5 z-40 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
        ) : (
          <div className="absolute left-1/2 top-2 z-40 size-3 -translate-x-1/2 rounded-full bg-black ring-2 ring-zinc-800" />
        )}

        {/* home screens */}
        <div
          ref={scroller}
          onScroll={(e) => {
            const el = e.currentTarget;
            setCurrent(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
          className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {look.pages.map((p, i) => (
            <div key={i} className="relative h-full w-full shrink-0 snap-center" data-testid={`twin-page-${i}`}>
              {p.kind === "screenshot" ? (
                <ScreenshotPage page={p} editing={editing} selected={selectedHotspot} onHotspot={(h) => (editing && onHotspotClick ? onHotspotClick(i, h.id) : tapApp(h.name))} />
              ) : (
                <div className="grid grid-cols-4 content-start gap-x-2 gap-y-4 px-4 pt-12">
                  {p.apps.map((a) => <AppTile key={a.id} app={a} onTap={() => tapApp(a.name)} size={Math.round(width * 0.17)} />)}
                  {p.apps.length === 0 && i === 0 && <div className="col-span-4 mt-16 text-center text-xs text-white/70">No apps yet</div>}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* page dots + dock (apps pages only: screenshots already include their dock) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 pb-6">
          {look.pages.length > 1 && (
            <div className="flex gap-1.5">
              {look.pages.map((_, i) => <span key={i} className={cn("size-1.5 rounded-full", i === pageIdx ? "bg-white" : "bg-white/40")} />)}
            </div>
          )}
          {!onShot && look.dock.length > 0 && (
            <div className="pointer-events-auto mx-3 flex w-[calc(100%-1.5rem)] justify-around rounded-[1.6rem] bg-white/20 px-2 py-2 backdrop-blur-md">
              {look.dock.map((a) => <AppTile key={a.id} app={{ ...a, name: "" }} onTap={() => tapApp(a.name)} size={Math.round(width * 0.16)} />)}
            </div>
          )}
        </div>

        {/* navigation */}
        {ios ? (
          <button type="button" aria-label="Home" onClick={goHome} className="absolute bottom-1.5 left-1/2 z-40 h-1.5 w-28 -translate-x-1/2 rounded-full bg-white/80" />
        ) : (
          <div className="absolute inset-x-0 bottom-0 z-40 flex h-6 items-center justify-center gap-12 bg-black/30 text-white/90">
            <button type="button" aria-label="Back" onClick={() => setBlocked(null)}><ChevronLeft className="size-4" /></button>
            <button type="button" aria-label="Home" onClick={goHome}><Circle className="size-3.5" /></button>
            <button type="button" aria-label="Recent apps" onClick={() => setBlocked(null)}><Square className="size-3" /></button>
          </div>
        )}

        {/* notification from the twin */}
        {message && !locked && (
          <div className="absolute inset-x-3 top-8 z-30 rounded-2xl bg-white/90 px-3 py-2 text-xs text-zinc-900 shadow-lg backdrop-blur" data-testid="twin-notification">
            <div className="text-[10px] font-semibold uppercase text-zinc-500">Twin message</div>
            <div className="truncate">{message}</div>
          </div>
        )}

        {/* lock screen */}
        {locked && (
          <button type="button" onClick={() => setLocked(false)} className="absolute inset-0 z-[35] flex flex-col items-center overflow-hidden text-white" aria-label="Unlock" data-testid="twin-lock">
            <div className="absolute inset-0" style={lockBg} />
            <div className="absolute inset-0 bg-black/15" />
            <Lock className="relative mt-10 size-4 opacity-90" />
            <div className="relative mt-1 text-xs font-medium opacity-90">{date}</div>
            <div className="relative text-6xl font-semibold tabular-nums tracking-tight">{time}</div>
            {message && (
              <div className="relative mx-3 mt-5 w-[calc(100%-1.5rem)] rounded-2xl bg-white/25 px-3 py-2 text-left text-xs backdrop-blur-md">
                <div className="text-[10px] font-semibold uppercase opacity-80">Twin message</div>
                <div className="truncate">{message}</div>
              </div>
            )}
            <div className="relative mt-auto mb-9 text-xs opacity-90">Tap or swipe up to unlock</div>
          </button>
        )}

        {/* an app was tapped: twins never run apps */}
        {blocked && (
          <div className="absolute inset-0 z-50 flex items-end bg-black/50 p-3" onClick={() => setBlocked(null)} data-testid="twin-blocked">
            <div className="w-full rounded-3xl bg-white p-4 text-center text-zinc-900 shadow-xl" onClick={(e) => e.stopPropagation()}>
              <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-amber-100 text-amber-700"><ShieldAlert className="size-5" /></div>
              <div className="mt-2 text-sm font-semibold">&ldquo;{blocked}&rdquo; can&apos;t open in the digital twin</div>
              <p className="mt-1 text-xs text-zinc-600">For security, apps and their data stay on the real phone. The twin copies how the phone looks, its sensors and its controls.</p>
              <button type="button" onClick={() => setBlocked(null)} className="mt-3 h-9 w-full rounded-full bg-zinc-900 text-sm font-medium text-white">OK</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
