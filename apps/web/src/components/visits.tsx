"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { mayCount } from "@/lib/counting";

/** One page that is or was open. */
interface Open { path: string; /** The server's name for this view, once it has answered. */ view?: string; asked: boolean; /** When the time that has not been reported yet began. */ since: number }

const BEAT = 60_000;
const IDLE = 10 * 60_000;
const send = (body: object) => fetch("/api/visit", { method: "POST", body: JSON.stringify(body), keepalive: true }).catch(() => null);

let page: Open | null = null;
let touched = 0;
// One after the other, so that the second page already knows the cookie of the first.
let line: Promise<unknown> = Promise.resolve();

function open(p: Open) {
  if (p.asked || document.visibilityState !== "visible" || !mayCount()) return;
  p.asked = true;
  p.since = Date.now();
  line = line.then(async () => {
    const r = await send({ path: p.path });
    if (r?.status === 200) p.view = (await r.json().catch(() => ({}))).view;
  });
}
/** Reports how long the page was looked at since the last report. */
async function report(p: Open, looked = true) {
  if (!p.view || !mayCount()) return;
  const now = Date.now();
  const seconds = looked ? Math.max(0, Math.round((Math.min(now, touched + IDLE) - p.since) / 1000)) : 0;
  p.since = now;
  const body = { view: p.view, seconds: Math.min(seconds, 3600) };
  // A page that is being closed can no longer wait for an answer.
  if (document.visibilityState === "hidden") return void navigator.sendBeacon("/api/visit", JSON.stringify(body));
  const r = await send(body);
  // The visit was over, for example because the computer slept. Looking at the page again is a new one.
  if (r?.status === 410 && page === p) { p.asked = false; p.view = undefined; open(p); }
}

/** Tells the server which page is open and, once a minute, that it still is. Shows nothing and never holds up the page. */
export function Visits() {
  const path = usePathname();
  useEffect(() => {
    const mine: Open = { path, asked: false, since: Date.now() };
    page = mine;
    touched = Date.now();
    open(mine);
    const seen = () => {
      if (document.visibilityState === "hidden") return void report(mine);
      touched = Date.now();
      if (mine.asked) void report(mine, false); else open(mine);
    };
    const touch = () => { touched = Date.now(); };
    const beat = setInterval(() => { if (document.visibilityState === "visible" && Date.now() - touched < IDLE) void report(mine); }, BEAT);
    const signs = ["pointerdown", "pointermove", "keydown", "scroll"] as const;
    signs.forEach((s) => window.addEventListener(s, touch, { passive: true, capture: true }));
    document.addEventListener("visibilitychange", seen);
    return () => {
      clearInterval(beat);
      signs.forEach((s) => window.removeEventListener(s, touch, { capture: true }));
      document.removeEventListener("visibilitychange", seen);
      if (page === mine) page = null;
      if (document.visibilityState === "visible") void report(mine);
    };
  }, [path]);
  return null;
}
