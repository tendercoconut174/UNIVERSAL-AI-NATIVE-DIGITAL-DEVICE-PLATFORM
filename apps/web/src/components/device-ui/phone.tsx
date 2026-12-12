"use client";

import { useState } from "react";
import Link from "next/link";
import { Battery, BatteryCharging, Bell, Compass, MapPin, Move3d, Palette, Send, Vibrate, X, Zap } from "lucide-react";
import { TwinPhone } from "@/components/twin-phone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PHONE_COLORS, phoneColor } from "@/lib/phone";
import { cn } from "@/lib/utils";
import type { DeviceMiniProps, DeviceUIProps } from "./types";

const n = (v: unknown) => (typeof v === "number" ? v : null);

function PhoneBody({ state, size }: { state: Record<string, unknown>; size: "lg" | "sm" }) {
  const online = state.online === true;
  const c = phoneColor(state.screen_color);
  const beta = n(state.tilt_front_back) ?? 0;
  const gamma = n(state.tilt_left_right) ?? 0;
  const battery = n(state.battery_level);
  const message = typeof state.message === "string" ? state.message : "";
  const lg = size === "lg";
  // Mirror the real phone's tilt, damped so the mockup stays readable.
  const clamp = (x: number) => Math.max(-35, Math.min(35, x));
  const transform = lg && online ? `perspective(700px) rotateX(${clamp(beta - 30) * 0.8}deg) rotateY(${clamp(gamma) * 0.8}deg)` : undefined;
  return (
    <div
      className={cn("relative shrink-0 rounded-[1.6rem] border-[6px] border-zinc-800 bg-zinc-800 shadow-lg transition-transform duration-300", lg ? "h-72 w-36" : "h-16 w-9 rounded-lg border-2")}
      style={{ transform }}
      data-testid={lg ? "phone-mockup" : undefined}
    >
      <div className={cn("relative flex h-full w-full flex-col items-center justify-center overflow-hidden", lg ? "rounded-[1.2rem]" : "rounded-md")} style={{ background: c.bg, color: c.fg }}>
        {lg && <div className="absolute top-1.5 h-1.5 w-10 rounded-full bg-black/60" />}
        {lg && (
          <div className="absolute inset-x-2 top-4 flex items-center justify-between text-[10px] opacity-80">
            <span>{online ? "● live" : "offline"}</span>
            {battery != null && <span>{Math.round(battery)}%</span>}
          </div>
        )}
        {lg && message && <div className="px-3 text-center text-sm font-medium break-words" data-testid="phone-message">{message}</div>}
        {!online && <div className={cn("absolute inset-0 flex items-center justify-center bg-black/55 text-white", lg ? "text-xs" : "text-[8px]")}>{lg ? "Not connected" : ""}</div>}
      </div>
      <span className={cn("absolute rounded-full ring-2 ring-background", online ? "bg-emerald-500" : "bg-zinc-400", lg ? "-right-2 -top-2 size-3.5" : "-right-1 -top-1 size-2")} />
    </div>
  );
}

export function PhoneMini({ state }: DeviceMiniProps) {
  return <PhoneBody state={state} size="sm" />;
}

function Tile({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">{icon}{label}</div>
      <div className="mt-1 text-sm font-semibold tabular-nums">{value}</div>
    </div>
  );
}

export function PhoneDevice({ state, disabled, run, appearance, instanceId }: DeviceUIProps) {
  const [text, setText] = useState("");
  const online = state.online === true;
  const battery = n(state.battery_level);
  const lat = n(state.latitude);
  const lon = n(state.longitude);
  const heading = n(state.heading);
  const beta = n(state.tilt_front_back);
  const gamma = n(state.tilt_left_right);
  const current = String(state.screen_color ?? "black");

  return (
    <div className="grid gap-6 rounded-xl border bg-card p-4 sm:p-6 md:grid-cols-[auto_1fr]">
      <div className="flex flex-col items-center gap-3 py-2">
        {appearance ? <TwinPhone look={appearance} state={state} width={260} /> : <PhoneBody state={state} size="lg" />}
        {instanceId && (
          <Button size="sm" variant={appearance ? "outline" : "default"} asChild>
            <Link href={`/devices/${instanceId}/look`}><Palette /> {appearance ? "Edit look" : "Copy the phone's look"}</Link>
          </Button>
        )}
        {!appearance && instanceId && <p className="max-w-56 text-center text-xs text-muted-foreground">Add home-screen screenshots or apps so the twin looks like the real phone.</p>}
      </div>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={disabled} onClick={() => run("vibrate", { duration_ms: 400 })}><Vibrate /> Vibrate</Button>
          <Button size="sm" variant="outline" disabled={disabled} onClick={() => run("flash_screen", { color: "white", times: 3 })}><Zap /> Flash</Button>
          <Button size="sm" variant="outline" disabled={disabled} onClick={() => run("play_sound", { tone: "chime" })}><Bell /> Chime</Button>
          <Button size="sm" variant="outline" disabled={disabled} onClick={() => run("play_sound", { tone: "alarm" })}><Bell /> Alarm</Button>
        </div>

        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim()) return;
            await run("show_message", { text: text.trim().slice(0, 140) });
            setText("");
          }}
        >
          <Input value={text} maxLength={140} placeholder="Show a message on the phone…" onChange={(e) => setText(e.target.value)} disabled={disabled} />
          <Button type="submit" size="sm" disabled={disabled || !text.trim()} aria-label="Send message"><Send /></Button>
          {typeof state.message === "string" && state.message && (
            <Button type="button" size="sm" variant="ghost" disabled={disabled} aria-label="Clear message" onClick={() => run("show_message", { text: "" })}><X /></Button>
          )}
        </form>

        <div>
          <div className="mb-1.5 text-xs text-muted-foreground">Screen colour</div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(PHONE_COLORS).map(([name, c]) => (
              <button
                key={name}
                type="button"
                disabled={disabled}
                aria-label={`Set screen ${name}`}
                title={name}
                onClick={() => run("set_screen_color", { color: name })}
                className={cn("size-9 rounded-full border-2 transition disabled:opacity-50", current === name ? "border-primary ring-2 ring-primary/40" : "border-border")}
                style={{ background: c.bg }}
              />
            ))}
          </div>
        </div>

        {!online && <p className="text-xs text-muted-foreground">The phone isn&apos;t connected right now. Commands update the twin and wait up to 5 minutes for the phone to reconnect.</p>}

        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <Tile icon={state.charging ? <BatteryCharging className="size-3.5" /> : <Battery className="size-3.5" />} label="Battery" value={battery != null ? `${Math.round(battery)}%${state.charging ? " · charging" : ""}` : "—"} />
          <Tile icon={<Move3d className="size-3.5" />} label="Motion" value={<span className="capitalize">{String(state.motion ?? "—")}</span>} />
          <Tile icon={<Move3d className="size-3.5" />} label="Tilt" value={beta != null && gamma != null ? `${Math.round(beta)}° / ${Math.round(gamma)}°` : "—"} />
          <Tile icon={<Compass className="size-3.5" />} label="Heading" value={heading != null ? `${Math.round(heading)}°` : "—"} />
        </div>
        <div className="text-xs text-muted-foreground">
          <MapPin className="mr-1 inline size-3.5" />
          {lat != null && lon != null ? (
            <a className="text-primary hover:underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`}>
              {lat.toFixed(4)}, {lon.toFixed(4)}
            </a>
          ) : (
            "Location not shared"
          )}
        </div>
      </div>
    </div>
  );
}
