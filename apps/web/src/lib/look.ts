"use client";

import { useEffect, useState } from "react";
import { API_URL, api, tokenStore } from "./api";
import type { AppIcon, Appearance, AssetOut, HomePage, Hotspot } from "./types";

/* ------------------------------------------------------------------ images */

const urlCache = new Map<string, Promise<string>>();

/** Uploaded images need the login token, so fetch them once and show them as blob URLs. */
function loadAsset(id: string): Promise<string> {
  let p = urlCache.get(id);
  if (!p) {
    p = fetch(`${API_URL}/api/assets/${id}`, { headers: { Authorization: `Bearer ${tokenStore.get() ?? ""}` } }).then(async (r) => {
      if (!r.ok) throw new Error(`image ${r.status}`);
      return URL.createObjectURL(await r.blob());
    });
    p.catch(() => urlCache.delete(id));
    urlCache.set(id, p);
  }
  return p;
}

export function useAssetUrl(id: string | null | undefined): string | null {
  const [loaded, setLoaded] = useState<{ id: string; url: string } | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (id) loadAsset(id).then((url) => !cancelled && setLoaded({ id, url })).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id]);
  return id && loaded?.id === id ? loaded.url : null;
}

export async function readImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/** Shrink an image to a sensible size and upload it. Returns the asset id and the image's height/width ratio. */
export async function uploadImage(file: File, maxWidth = 720): Promise<{ id: string; aspect: number; img: HTMLCanvasElement }> {
  const img = await readImage(file);
  const scale = Math.min(1, maxWidth / img.naturalWidth);
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * scale);
  c.height = Math.round(img.naturalHeight * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  const dataUrl = c.toDataURL("image/jpeg", 0.85);
  const a = await api<AssetOut>("/assets", { method: "POST", json: { data_url: dataUrl } });
  urlCache.set(a.id, Promise.resolve(dataUrl));
  return { id: a.id, aspect: c.height / c.width, img: c };
}

/* --------------------------------------------------------------- tap areas */

export interface GridSpec { cols: number; rows: number; top: number; bottom: number; dock: number }

export const DEFAULT_GRID: Record<Appearance["platform"], GridSpec> = {
  ios: { cols: 4, rows: 6, top: 7, bottom: 80, dock: 4 },
  android: { cols: 4, rows: 6, top: 9, bottom: 82, dock: 4 },
  other: { cols: 4, rows: 6, top: 8, bottom: 81, dock: 4 },
};

const uid = () => Math.random().toString(36).slice(2, 10);

/**
 * How "busy" a region is: colour spread plus edges. App icons (shapes, letters,
 * solid tiles on a wallpaper) score high; plain or gently graded wallpaper scores low.
 */
function busyness(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): number {
  const W = Math.round(w);
  const H = Math.round(h);
  if (W < 3 || H < 3) return 0;
  const { data } = ctx.getImageData(Math.round(x), Math.round(y), W, H);
  let n = 0;
  const mean = [0, 0, 0];
  for (let i = 0; i < data.length; i += 8) {
    mean[0] += data[i]; mean[1] += data[i + 1]; mean[2] += data[i + 2];
    n++;
  }
  mean[0] /= n; mean[1] /= n; mean[2] /= n;
  let spread = 0;
  let edges = 0;
  for (let i = 0; i + 4 < data.length; i += 8) {
    spread += Math.abs(data[i] - mean[0]) + Math.abs(data[i + 1] - mean[1]) + Math.abs(data[i + 2] - mean[2]);
    edges += Math.abs(data[i] - data[i + 4]) + Math.abs(data[i + 1] - data[i + 5]) + Math.abs(data[i + 2] - data[i + 6]);
  }
  return (spread + edges) / n;
}

/**
 * Lay tap areas on the standard home-screen grid (plus a dock row), and skip
 * cells that look empty in the screenshot. Everything stays editable.
 */
export function detectHotspots(canvas: HTMLCanvasElement | null, g: GridSpec, keep: Hotspot[] = []): Hotspot[] {
  const cells: Omit<Hotspot, "id" | "name">[] = [];
  const cw = 100 / g.cols;
  const ch = (g.bottom - g.top) / g.rows;
  for (let r = 0; r < g.rows; r++)
    for (let c = 0; c < g.cols; c++) cells.push({ x: c * cw + cw * 0.12, y: g.top + r * ch + ch * 0.05, w: cw * 0.76, h: ch * 0.9 });
  if (g.dock > 0) {
    const dw = 100 / g.dock;
    for (let c = 0; c < g.dock; c++) cells.push({ x: c * dw + dw * 0.12, y: g.bottom + 4, w: dw * 0.76, h: Math.min(12, 96 - g.bottom - 4) });
  }
  let kept = cells;
  const ctx = canvas?.getContext("2d", { willReadFrequently: true });
  if (canvas && ctx) {
    const energies = cells.map((b) => busyness(ctx, (b.x / 100) * canvas.width, (b.y / 100) * canvas.height, (b.w / 100) * canvas.width, (b.h / 100) * canvas.height * 0.75));
    const max = Math.max(...energies);
    const sorted = [...energies].sort((a, b) => a - b);
    const low = sorted[Math.floor(sorted.length * 0.15)];
    // Only skip cells if the screenshot clearly has both busy (icons) and calm (empty) cells.
    if (max > 6 && max > low * 2.2) {
      const threshold = low + (max - low) * 0.25;
      kept = cells.filter((_, i) => energies[i] >= threshold);
    }
  }
  return kept.map((b, i) => ({ ...b, id: uid(), name: keep[i]?.name ?? `App ${i + 1}` })).map(round);
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const round = (h: Hotspot): Hotspot => ({ ...h, x: r1(h.x), y: r1(h.y), w: Math.max(0.5, r1(h.w)), h: Math.max(0.5, r1(h.h)) });

export function newHotspot(): Hotspot {
  return { id: uid(), name: "New app", x: 40, y: 40, w: 20, h: 10 };
}

/* -------------------------------------------------------------- app library */

export const COMMON_APPS: { name: string; color: string }[] = [
  { name: "Phone", color: "#22c55e" }, { name: "Messages", color: "#16a34a" }, { name: "Camera", color: "#52525b" },
  { name: "Photos", color: "#f59e0b" }, { name: "Settings", color: "#71717a" }, { name: "Clock", color: "#18181b" },
  { name: "Calendar", color: "#ef4444" }, { name: "Maps", color: "#10b981" }, { name: "Mail", color: "#3b82f6" },
  { name: "Notes", color: "#eab308" }, { name: "Calculator", color: "#f97316" }, { name: "Weather", color: "#0ea5e9" },
  { name: "Music", color: "#ec4899" }, { name: "Files", color: "#2563eb" }, { name: "Contacts", color: "#64748b" },
  { name: "Browser", color: "#0284c7" }, { name: "App Store", color: "#1d4ed8" }, { name: "Play Store", color: "#059669" },
  { name: "WhatsApp", color: "#25d366" }, { name: "Instagram", color: "#d62976" }, { name: "Facebook", color: "#1877f2" },
  { name: "YouTube", color: "#ff0000" }, { name: "Gmail", color: "#ea4335" }, { name: "Chrome", color: "#4285f4" },
  { name: "Spotify", color: "#1db954" }, { name: "Netflix", color: "#e50914" }, { name: "X", color: "#000000" },
  { name: "Telegram", color: "#229ed9" }, { name: "Snapchat", color: "#f5d90a" }, { name: "LinkedIn", color: "#0a66c2" },
  { name: "Amazon", color: "#ff9900" }, { name: "Uber", color: "#111111" }, { name: "Zoom", color: "#2d8cff" },
  { name: "Teams", color: "#5b5fc7" }, { name: "Slack", color: "#4a154b" }, { name: "PhonePe", color: "#5f259f" },
  { name: "Paytm", color: "#00baf2" }, { name: "Google Pay", color: "#3c8bd9" }, { name: "Swiggy", color: "#fc8019" },
  { name: "Zomato", color: "#e23744" }, { name: "Flipkart", color: "#2874f0" }, { name: "Truecaller", color: "#0087ff" },
];

const PALETTE = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#3b82f6", "#6366f1", "#a855f7", "#ec4899", "#64748b"];

export function makeApp(name: string, color?: string): AppIcon {
  const known = COMMON_APPS.find((a) => a.name.toLowerCase() === name.toLowerCase());
  const hash = [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return { id: uid(), name: name.slice(0, 40), color: color ?? known?.color ?? PALETTE[hash % PALETTE.length], glyph: name.trim().charAt(0).toUpperCase() || "?" };
}

/* --------------------------------------------------------------- wallpapers */

export const WALLPAPERS: Record<string, string> = {
  sunset: "linear-gradient(160deg,#ff7e5f 0%,#feb47b 45%,#6a3093 100%)",
  ocean: "linear-gradient(160deg,#2193b0 0%,#6dd5ed 50%,#0f2027 100%)",
  aurora: "linear-gradient(160deg,#00c6ff 0%,#7f00ff 55%,#0b0b2b 100%)",
  forest: "linear-gradient(160deg,#134e5e 0%,#71b280 100%)",
  midnight: "linear-gradient(160deg,#232526 0%,#414345 50%,#000000 100%)",
  blush: "linear-gradient(160deg,#ee9ca7 0%,#ffdde1 100%)",
};

export function blankLook(platform: Appearance["platform"] = "other"): Appearance {
  return { kind: "phone", aspect: platform === "ios" ? 2.16 : 2.22, platform, wallpaper: { type: "gradient", value: "aurora" }, pages: [{ kind: "apps", apps: [], hotspots: [] }], dock: [], lock_screen: true, source: "app_list" };
}

export function platformFromOs(os: unknown): Appearance["platform"] {
  const s = String(os ?? "").toLowerCase();
  if (/ios|iphone|ipad/.test(s)) return "ios";
  if (/android/.test(s)) return "android";
  return "other";
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export type { HomePage };
