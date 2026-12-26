import { rng } from "../../../lib/num.ts";

export type Policy = "no" | "on-failure" | "always";
export type End = "active" | "inactive" | "failed" | "activating";
export interface Unit { /** Waits for the network before it starts. */ after: boolean; restart: Policy; /** Seconds before a new attempt. */ wait: number; /** Seconds that it runs on average before it stops. */ life: number; /** How it stops: with an error, or as if it had finished. */ clean: boolean }
export interface Spell { from: number; to: number; is: "runs" | "waits" | "off" }
export const DAY = 600, NETWORK = 8, BURST = 5, SPAN = 10;

/**
 * Ten minutes after a computer was switched on, as systemd would handle one service.
 * Started before the network is there, the program fails at once. After five starts within ten seconds, systemd gives up.
 */
export function live(u: Unit, seed: number): { spells: Spell[]; log: string[]; starts: number; up: number; end: End } {
  const r = rng(seed);
  const spells: Spell[] = [];
  const log: string[] = [];
  const starts: number[] = [];
  const stamp = (t: number) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${(t % 60).toFixed(1).padStart(4, "0")}`;
  const say = (t: number, s: string) => log.push(`${stamp(t)} ${s}`);
  let t = u.after ? NETWORK : 1;
  if (t > 0) spells.push({ from: 0, to: t, is: "waits" });
  if (u.after) say(NETWORK, "Reached target network-online.target");
  for (;;) {
    if (starts.filter((s) => s > t - SPAN).length >= BURST) {
      say(t, "camera.service: Start request repeated too quickly.");
      say(t, "camera.service: Failed with result 'start-limit-hit'.");
      spells.push({ from: t, to: DAY, is: "off" });
      return done("failed");
    }
    starts.push(t);
    say(t, "Started camera.service");
    const early = t < NETWORK;
    const stop = early ? t + 0.2 : t + Math.max(1, -Math.log(1 - r()) * u.life);
    if (stop >= DAY) { spells.push({ from: t, to: DAY, is: "runs" }); return done("active"); }
    spells.push({ from: t, to: stop, is: "runs" });
    const bad = early || !u.clean;
    say(stop, early ? "camera: network is unreachable" : bad ? "camera: lost connection to the sensor" : "camera: finished");
    say(stop, bad ? "camera.service: Main process exited, status=1/FAILURE" : "camera.service: Deactivated successfully.");
    if (u.restart === "no" || (u.restart === "on-failure" && !bad)) { spells.push({ from: stop, to: DAY, is: "off" }); return done(bad ? "failed" : "inactive"); }
    if (stop + u.wait >= DAY) { spells.push({ from: stop, to: DAY, is: "waits" }); return done("activating"); }
    spells.push({ from: stop, to: stop + u.wait, is: "waits" });
    t = stop + u.wait;
  }
  function done(end: End) {
    // Only time in which the program could do its work counts.
    const up = spells.reduce((s, x) => s + (x.is === "runs" && x.to > NETWORK ? x.to - x.from : 0), 0) / DAY;
    return { spells, log, starts: starts.length, up, end };
  }
}
export const unitFile = (u: Unit): string => `[Unit]
Description=Camera of the front door${u.after ? "\nWants=network-online.target\nAfter=network-online.target" : ""}

[Service]
ExecStart=/usr/local/bin/camera
Restart=${u.restart}
RestartSec=${u.wait}

[Install]
WantedBy=multi-user.target`;
