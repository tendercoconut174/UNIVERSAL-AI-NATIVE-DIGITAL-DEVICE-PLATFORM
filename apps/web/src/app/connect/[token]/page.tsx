"use client";

/**
 * The device side of a phone twin. Opened on the real phone (usually by
 * scanning the QR code), it streams the phone's sensors to its digital twin
 * and carries out commands the twin sends. No login is needed: the link's
 * token is the device credential.
 */

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Battery, Compass, Loader2, MapPin, Move3d, Smartphone, Wifi, WifiOff } from "lucide-react";
import { API_URL } from "@/lib/api";
import { phoneColor } from "@/lib/phone";

type Phase = "intro" | "starting" | "live" | "invalid";
interface Cmd { id: number; command: string; params: Record<string, unknown> }
interface Ack { id: number; status: "done" | "failed" | "unsupported"; result?: Record<string, unknown> }

const SYNC_MS = 1000;

function round(v: number | null | undefined, d = 1) {
  return typeof v === "number" && Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : null;
}

async function deviceInfo(): Promise<Record<string, unknown>> {
  const nav = navigator as Navigator & {
    userAgentData?: { platform?: string; mobile?: boolean; getHighEntropyValues?: (h: string[]) => Promise<Record<string, string>> };
  };
  const ua = navigator.userAgent;
  let model: string | null = null;
  let os: string | null = null;
  try {
    const hi = await nav.userAgentData?.getHighEntropyValues?.(["model", "platform", "platformVersion"]);
    if (hi?.model) model = hi.model;
    if (hi?.platform) os = `${hi.platform} ${hi.platformVersion ?? ""}`.trim();
  } catch {
    /* not available */
  }
  if (!os) {
    const ios = ua.match(/OS (\d+[_\d]*) like Mac OS X/);
    const android = ua.match(/Android (\d+(\.\d+)?)/);
    os = ios ? `iOS ${ios[1].replace(/_/g, ".")}` : android ? `Android ${android[1]}` : nav.userAgentData?.platform || navigator.platform || null;
  }
  if (!model) model = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android phone" : "Browser device";
  const browser = /CriOS|Chrome\//.test(ua) ? "Chrome" : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const caps = [
    "vibrate" in navigator && "vibration",
    "getBattery" in navigator && "battery",
    "DeviceMotionEvent" in window && "motion",
    "DeviceOrientationEvent" in window && "orientation",
    "geolocation" in navigator && "geolocation",
    "wakeLock" in navigator && "wake_lock",
  ].filter(Boolean);
  return {
    model,
    os,
    browser,
    screen: `${screen.width}x${screen.height}`,
    pixel_ratio: window.devicePixelRatio,
    language: navigator.language,
    touch_points: navigator.maxTouchPoints,
    capabilities: caps,
  };
}

export default function ConnectPage() {
  const { token } = useParams<{ token: string }>();
  const [phase, setPhase] = useState<Phase>("intro");
  const [shareLocation, setShareLocation] = useState(false);
  const [twinName, setTwinName] = useState<string>("");
  const [online, setOnline] = useState(true);
  const [screenColor, setScreenColor] = useState("black");
  const [message, setMessage] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const [readout, setReadout] = useState<Record<string, number | string | boolean | null>>({});
  const [error, setError] = useState<string | null>(null);

  const sensors = useRef<Record<string, number | string | boolean | null>>({});
  const events = useRef<{ type: string; payload?: Record<string, unknown> }[]>([]);
  const acks = useRef<Ack[]>([]);
  const peak = useRef(0);
  const lastShake = useRef(0);
  const faceDown = useRef(false);
  const audio = useRef<AudioContext | null>(null);
  const stopped = useRef(false);

  const headers = { "Content-Type": "application/json", Authorization: `Device ${token}` };

  // ---------------------------------------------------------------- commands
  function tone(kind: string) {
    const ctx = audio.current;
    if (!ctx) return false;
    void ctx.resume();
    const notes: [number, number, number][] =
      kind === "chime" ? [[660, 0, 0.18], [990, 0.2, 0.3]] :
      kind === "alarm" ? [[880, 0, 0.15], [660, 0.18, 0.15], [880, 0.36, 0.15], [660, 0.54, 0.15], [880, 0.72, 0.15]] :
      [[880, 0, 0.2]];
    for (const [freq, at, dur] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === "alarm" ? "square" : "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + dur + 0.05);
    }
    return true;
  }

  async function runCommand(c: Cmd): Promise<Ack> {
    try {
      switch (c.command) {
        case "vibrate": {
          if (!("vibrate" in navigator)) return { id: c.id, status: "unsupported", result: { reason: "This browser cannot vibrate (iPhone browsers can't)" } };
          const ok = navigator.vibrate(Number(c.params.duration_ms) || 300);
          return { id: c.id, status: ok ? "done" : "failed", result: ok ? {} : { reason: "Tap the screen once, then try again" } };
        }
        case "flash_screen": {
          const times = Number(c.params.times) || 3;
          const color = phoneColor(c.params.color).bg;
          for (let i = 0; i < times; i++) {
            setFlash(color);
            await new Promise((r) => setTimeout(r, 220));
            setFlash(null);
            await new Promise((r) => setTimeout(r, 180));
          }
          return { id: c.id, status: "done" };
        }
        case "play_sound":
          return tone(String(c.params.tone)) ? { id: c.id, status: "done" } : { id: c.id, status: "failed", result: { reason: "Audio not started" } };
        case "set_screen_color":
          setScreenColor(String(c.params.color));
          return { id: c.id, status: "done" };
        case "show_message":
          setMessage(String(c.params.text ?? ""));
          return { id: c.id, status: "done" };
        default:
          return { id: c.id, status: "unsupported", result: { reason: "Unknown command" } };
      }
    } catch (e) {
      return { id: c.id, status: "failed", result: { reason: String(e) } };
    }
  }

  // ----------------------------------------------------------------- sensors
  function startSensors() {
    window.addEventListener("deviceorientation", (e) => {
      sensors.current.tilt_front_back = round(e.beta);
      sensors.current.tilt_left_right = round(e.gamma);
      const heading = (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading ?? (e.alpha != null ? (360 - e.alpha) % 360 : null);
      sensors.current.heading = round(heading);
      const down = typeof e.beta === "number" && Math.abs(e.beta) > 150;
      if (down !== faceDown.current) {
        faceDown.current = down;
        events.current.push({ type: down ? "face_down" : "face_up" });
      }
    });
    window.addEventListener("devicemotion", (e) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null || a.z == null) return;
      const intensity = Math.abs(Math.hypot(a.x, a.y, a.z) - 9.81);
      peak.current = Math.max(peak.current, intensity);
      if (intensity > 15 && Date.now() - lastShake.current > 2000) {
        lastShake.current = Date.now();
        events.current.push({ type: "shake_detected", payload: { intensity: round(intensity) } });
        navigator.vibrate?.(60);
      }
    });
    const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean; addEventListener: (t: string, f: () => void) => void }> };
    nav.getBattery?.().then((b) => {
      const read = () => {
        sensors.current.battery_level = Math.round(b.level * 100);
        sensors.current.charging = b.charging;
      };
      read();
      b.addEventListener("levelchange", read);
      b.addEventListener("chargingchange", read);
    }).catch(() => {});
    document.addEventListener("visibilitychange", () => {
      events.current.push({ type: document.visibilityState === "visible" ? "page_visible" : "page_hidden" });
    });
  }

  function startLocation() {
    navigator.geolocation?.watchPosition(
      (p) => {
        sensors.current.latitude = round(p.coords.latitude, 6);
        sensors.current.longitude = round(p.coords.longitude, 6);
        sensors.current.location_accuracy = round(p.coords.accuracy, 0);
      },
      () => events.current.push({ type: "permission_denied", payload: { sensor: "location" } }),
      { enableHighAccuracy: true, maximumAge: 5000 },
    );
  }

  // --------------------------------------------------------------- lifecycle
  async function start() {
    setPhase("starting");
    setError(null);
    try {
      // iPhone asks for motion permission and needs a tap to allow sound.
      const DM = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
      const DO = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
      if (DM?.requestPermission) {
        const r = await DM.requestPermission().catch(() => "denied");
        if (r !== "granted") events.current.push({ type: "permission_denied", payload: { sensor: "motion" } });
      }
      if (DO?.requestPermission) await DO.requestPermission().catch(() => "denied");
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) audio.current = new AC();
      try {
        await (navigator as Navigator & { wakeLock?: { request: (t: string) => Promise<unknown> } }).wakeLock?.request("screen");
      } catch {
        /* keep going without it */
      }
      startSensors();
      if (shareLocation) startLocation();

      const res = await fetch(`${API_URL}/api/device-link/hello`, { method: "POST", headers, body: JSON.stringify({ info: await deviceInfo() }) });
      if (res.status === 401) return setPhase("invalid");
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.detail ?? res.statusText);
      const h = await res.json();
      setTwinName(h.name);
      setScreenColor(h.screen_color ?? "black");
      setMessage(h.message ?? "");
      stopped.current = false;
      setPhase("live");
    } catch (e) {
      setError(`Could not connect: ${(e as Error).message}`);
      setPhase("intro");
    }
  }

  useEffect(() => {
    if (phase !== "live") return;
    let timer: ReturnType<typeof setTimeout>;
    let failures = 0;
    const loop = async () => {
      if (stopped.current) return;
      const p = peak.current;
      peak.current = 0;
      const state = {
        ...sensors.current,
        motion_intensity: round(p),
        motion: p < 0.8 ? "still" : p < 12 ? "moving" : "shaking",
        page_visible: document.visibilityState === "visible",
      };
      const sentEvents = events.current.splice(0);
      const sentAcks = acks.current.splice(0);
      try {
        const res = await fetch(`${API_URL}/api/device-link/sync`, { method: "POST", headers, body: JSON.stringify({ state, events: sentEvents, acks: sentAcks }) });
        if (res.status === 401) {
          setPhase("invalid");
          return;
        }
        if (!res.ok) throw new Error(res.statusText);
        const out = await res.json();
        failures = 0;
        setOnline(true);
        setTwinName(out.name);
        if (out.screen_color) setScreenColor(out.screen_color);
        if (typeof out.message === "string") setMessage(out.message);
        for (const c of out.commands as Cmd[]) acks.current.push(await runCommand(c));
        setReadout({ ...state });
      } catch {
        failures++;
        setOnline(false);
        // put unsent data back so nothing is lost
        events.current.unshift(...sentEvents);
        acks.current.unshift(...sentAcks);
      }
      timer = setTimeout(loop, failures ? Math.min(10000, SYNC_MS * 2 ** failures) : SYNC_MS);
    };
    loop();
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const colors = phoneColor(screenColor);

  if (phase === "invalid") {
    return (
      <Shell bg="#0b0b0f" fg="#f4f4f5">
        <WifiOff className="size-10 opacity-70" />
        <h1 className="mt-4 text-xl font-semibold">This link no longer works</h1>
        <p className="mt-2 max-w-xs text-sm opacity-75">The twin was unlinked or a new link was made. Open the twin on the platform and scan its new QR code.</p>
      </Shell>
    );
  }

  if (phase !== "live") {
    return (
      <Shell bg="#0b0b0f" fg="#f4f4f5">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-white/10"><Smartphone className="size-8" /></div>
        <h1 className="mt-5 text-2xl font-semibold">Clone this phone</h1>
        <p className="mt-2 max-w-xs text-sm opacity-75">
          This phone becomes a live digital twin. While this page is open, it shares motion, tilt and battery, and lets the twin vibrate it, flash the screen, play sounds and show messages.
        </p>
        <label className="mt-6 flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-left text-sm">
          <input type="checkbox" className="size-5" checked={shareLocation} onChange={(e) => setShareLocation(e.target.checked)} />
          <span>Also share my location <span className="block text-xs opacity-60">Optional. Only while this page is open.</span></span>
        </label>
        {error && <p className="mt-4 max-w-xs text-sm text-red-300">{error}</p>}
        <button
          onClick={start}
          disabled={phase === "starting"}
          className="mt-6 flex h-14 w-64 items-center justify-center gap-2 rounded-full bg-white text-lg font-semibold text-black active:scale-95 disabled:opacity-60"
        >
          {phase === "starting" && <Loader2 className="size-5 animate-spin" />} Start
        </button>
        <p className="mt-4 max-w-xs text-xs opacity-50">Keep this page open and the screen on. Close it any time to stop sharing.</p>
      </Shell>
    );
  }

  return (
    <Shell bg={flash ?? colors.bg} fg={flash ? "#000" : colors.fg}>
      <div className="absolute top-4 left-0 flex w-full items-center justify-between px-5 text-xs opacity-80">
        <span className="flex items-center gap-1">{online ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />} {online ? "Live" : "Reconnecting…"}</span>
        <span className="truncate px-2 font-medium">Twin: {twinName}</span>
        <span className="flex items-center gap-1"><Battery className="size-3.5" /> {readout.battery_level != null ? `${readout.battery_level}%` : "—"}</span>
      </div>

      {message ? (
        <p className="max-w-[90vw] text-4xl leading-tight font-semibold break-words">{message}</p>
      ) : (
        <>
          <Smartphone className="size-12 opacity-60" />
          <p className="mt-4 text-lg font-medium">Connected to its twin</p>
          <p className="mt-1 text-sm opacity-60">Try shaking or tilting the phone</p>
        </>
      )}

      <div className="absolute bottom-6 left-0 w-full px-5">
        <div className="grid grid-cols-3 gap-2 text-xs">
          <Stat icon={<Move3d className="size-3.5" />} label="Motion" value={String(readout.motion ?? "—")} />
          <Stat icon={<Compass className="size-3.5" />} label="Tilt" value={readout.tilt_front_back != null ? `${readout.tilt_front_back}° / ${readout.tilt_left_right}°` : "—"} />
          <Stat icon={<MapPin className="size-3.5" />} label="Location" value={readout.latitude != null ? "shared" : "off"} />
        </div>
        <button
          onClick={() => {
            stopped.current = true;
            window.location.reload();
          }}
          className="mt-3 w-full rounded-full border border-current/30 py-2 text-sm opacity-70"
        >
          Stop sharing
        </button>
      </div>
    </Shell>
  );
}

function Shell({ bg, fg, children }: { bg: string; fg: string; children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center p-6 text-center transition-colors duration-150 select-none" style={{ background: bg, color: fg }}>
      {children}
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-black/15 px-2 py-2 backdrop-blur-sm">
      <div className="flex items-center justify-center gap-1 opacity-70">{icon}{label}</div>
      <div className="mt-0.5 truncate font-medium capitalize">{value}</div>
    </div>
  );
}
