import { range } from "../../../lib/num.ts";
import { bytesOf, hmac } from "./crypto.ts";
import { pathLoss } from "./radio.ts";

/* Small models behind the newer lessons on Wi-Fi security. Each is worked out from its settings, with nothing recorded. */

/* ------------------------------------------------------ guessing passwords */
export type Kind = "digits" | "lower" | "all" | "words";
/** How many different signs, or words of a usual list, there are to choose from. */
export const SIGNS: Record<Kind, number> = { digits: 10, lower: 26, all: 94, words: 7776 };
/** Guesses per second: a million for each graphics card at home, or ten at the door of the access point. */
export const guesses = (home: boolean, cards: number): number => (home ? cards * 1e6 : 10);
export function guessing(s: { kind: Kind; long: number; home: boolean; cards: number }): { bits: number; count: number; seconds: number } {
  const count = SIGNS[s.kind] ** s.long;
  return { bits: s.long * Math.log2(SIGNS[s.kind]), count, seconds: count / guesses(s.home, s.cards) };
}

/* ------------------------------------------------------------- key streams */
const KEY = bytesOf("key of this visit");
/** A stream of bytes that looks random. The same key and counter always give the same stream. */
export function stream(counter: number, size: number): number[] {
  const out: number[] = [];
  for (let i = 0; out.length < size; i++) out.push(...hmac(KEY)(bytesOf(`${counter}/${i}`)));
  return out.slice(0, size);
}
export const mix = (a: number[], b: number[]): number[] => range(Math.min(a.length, b.length)).map((i) => a[i] ^ b[i]);
/** Two messages, and what somebody works out who knows the first one and recorded both. */
export function twoMessages(one: string, two: string, same: boolean): { sent: [number[], number[]]; read: number[]; right: number } {
  const a = bytesOf(one), b = bytesOf(two), sent: [number[], number[]] = [mix(a, stream(1, a.length)), mix(b, stream(same ? 1 : 2, b.length))];
  // Mixing twice with the same stream takes it away again.
  const read = mix(mix(sent[0], sent[1]), a);
  return { sent, read, right: read.filter((x, i) => x === b[i]).length };
}

/* --------------------------------------------------------- transition mode */
export type Offer = "wpa2" | "both" | "wpa3";
export interface Fallback { accepts: string[]; uses: "WPA2" | "WPA3" | "none"; fooled: boolean; inside: boolean; exposed: boolean }
/** Which login a phone uses. A false copy offers only WPA2, and the phone takes it if its saved settings allow that. */
export function fallback(s: { offer: Offer; fresh: boolean; copy: boolean; lock: boolean }): Fallback {
  const offered = s.offer === "both" ? ["WPA2", "WPA3"] : [s.offer.toUpperCase()];
  const accepts = !s.fresh ? ["WPA2"] : s.offer === "both" && s.lock ? ["WPA3"] : offered;
  const fits = offered.filter((x) => accepts.includes(x)), best = (fits.at(-1) ?? "none") as Fallback["uses"];
  const fooled = s.copy && accepts.includes("WPA2");
  const uses = fooled ? "WPA2" : best;
  return { accepts, uses, fooled, inside: !fooled && best !== "none", exposed: uses === "WPA2" };
}

/* -------------------------------------------------------- forged goodbyes */
export type Shield = "off" | "can" | "must";
export const CALL = 60;
/** Seconds that a device needs to join again. */
export const REJOIN = 3;
/** One minute of a call, second by second. A forged goodbye comes every `every` seconds. */
export function goodbyes(s: { shield: Shield; able: boolean; every: number; noise: boolean }): { inside: boolean; safe: boolean; line: ("on" | "off")[]; forged: number[]; believed: number; on: number } {
  const inside = s.able || s.shield !== "must", safe = s.able && s.shield !== "off";
  const forged = s.every ? range(Math.floor((CALL - 1) / s.every)).map((i) => (i + 1) * s.every) : [];
  let away = 0, believed = 0;
  const line = range(CALL).map((t): "on" | "off" => {
    if (!inside || s.noise) return "off";
    if (away > 0) { away--; return "off"; }
    if (!safe && forged.includes(t)) { believed++; away = REJOIN - 1; return "off"; }
    return "on";
  });
  return { inside, safe, line, forged, believed, on: line.filter((x) => x === "on").length };
}

/* ---------------------------------------------------- who can read what */
export type Net = "open" | "owe" | "shared";
export const THINGS = ["That your device is there", "The names of the websites", "Pages without a lock", "Passwords on pages with a lock"] as const;
/** What a listener in the café, or somebody with a false access point, can read of each thing. */
export function readable(s: { net: Net; twin: boolean; vpn: boolean }): boolean[] {
  // A false access point sits at the other end of the encryption, so encryption on the air does not help.
  // With a password that all guests know, a recorded handshake gives away the keys of the others.
  const air = s.twin || s.net !== "owe";
  return [true, air && !s.vpn, air && !s.vpn, false];
}

/* --------------------------------------------------------------- evil twin */
export type Proof = "open" | "password" | "cert" | "blind";
/** Two access points with the same name. A phone takes the stronger one of those that pass its check. */
export function pick(s: { proof: Proof; known: boolean; near: number; far: number }): { fake: number; real: number; passes: boolean; joins: "false" | "real" } {
  const level = (m: number) => 20 - pathLoss("5", m, 0), fake = level(s.near), real = level(s.far);
  const passes = s.proof === "open" || s.proof === "blind" || (s.proof === "password" && s.known);
  return { fake, real, passes, joins: passes && fake > real ? "false" : "real" };
}
