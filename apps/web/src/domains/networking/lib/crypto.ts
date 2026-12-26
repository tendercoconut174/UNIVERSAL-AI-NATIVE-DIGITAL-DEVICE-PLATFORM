/** The arithmetic behind Wi-Fi passwords, written out. For learning: real programs use tested libraries. */
type Bytes = number[];
const turn = (x: number, n: number) => (x << n) | (x >>> (32 - n));
const START = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];

/** Stirs 64 bytes into the state of SHA-1. */
function stir(h: number[], b: ArrayLike<number>, at: number): number[] {
  const w = new Int32Array(80);
  for (let i = 0; i < 16; i++) w[i] = (b[at + 4 * i] << 24) | (b[at + 4 * i + 1] << 16) | (b[at + 4 * i + 2] << 8) | b[at + 4 * i + 3];
  for (let i = 16; i < 80; i++) w[i] = turn(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
  let [a, c, d, e, f] = h;
  for (let i = 0; i < 80; i++) {
    const [g, k] = i < 20 ? [(c & d) | (~c & e), 0x5a827999] : i < 40 ? [c ^ d ^ e, 0x6ed9eba1] : i < 60 ? [(c & d) | (c & e) | (d & e), 0x8f1bbcdc] : [c ^ d ^ e, 0xca62c1d6];
    const t = (turn(a, 5) + g + f + k + w[i]) | 0;
    f = e; e = d; d = turn(c, 30); c = a; a = t;
  }
  return [(h[0] + a) | 0, (h[1] + c) | 0, (h[2] + d) | 0, (h[3] + e) | 0, (h[4] + f) | 0];
}
const out = (h: number[]): Bytes => h.flatMap((x) => [24, 16, 8, 0].map((s) => (x >>> s) & 255));
/** Finishes a hash whose first `done` bytes are already in the state. */
function finish(h: number[], rest: Bytes, done: number): Bytes {
  const bits = (done + rest.length) * 8;
  const pad = [...rest, 0x80];
  while (pad.length % 64 !== 56) pad.push(0);
  pad.push(0, 0, 0, 0, (bits >>> 24) & 255, (bits >>> 16) & 255, (bits >>> 8) & 255, bits & 255);
  for (let i = 0; i < pad.length; i += 64) h = stir(h, pad, i);
  return out(h);
}
export const sha1 = (m: Bytes): Bytes => finish(START, m, 0);
/** A keyed hash. The two halves of the key are stirred in once, so that using the key again is cheap. */
export function hmac(key: Bytes): (m: Bytes) => Bytes {
  const k = [...(key.length > 64 ? sha1(key) : key)];
  while (k.length < 64) k.push(0);
  const [inner, outer] = [0x36, 0x5c].map((x) => stir(START, k.map((b) => b ^ x), 0));
  return (m) => finish(outer, finish(inner, m, 64), 64);
}
/** Slow on purpose: the same step again and again, so that every guess costs as much as `rounds` hashes. */
export function pbkdf2(password: Bytes, salt: Bytes, rounds: number, size: number): Bytes {
  const h = hmac(password);
  const all: Bytes = [];
  for (let i = 1; all.length < size; i++) {
    let u = h([...salt, 0, 0, 0, i]);
    const t = [...u];
    for (let r = 1; r < rounds; r++) { u = h(u); for (let j = 0; j < 20; j++) t[j] ^= u[j]; }
    all.push(...t);
  }
  return all.slice(0, size);
}
export const bytesOf = (s: string): Bytes => [...new TextEncoder().encode(s)];
export const hex = (b: Bytes): string => b.map((x) => x.toString(16).padStart(2, "0")).join("");

/* ------------------------------------------------------------------ wpa2 */
/** The master key: from the password and the name of the network. */
export const masterKey = (password: string, ssid: string): Bytes => pbkdf2(bytesOf(password), bytesOf(ssid), 4096, 32);
const less = (a: Bytes, b: Bytes) => { const i = a.findIndex((x, j) => x !== b[j]); return i >= 0 && a[i] < b[i]; };
/** The keys of one connection: from the master key, both addresses and both random numbers. Order does not matter, so both sides get the same. */
export function sessionKey(master: Bytes, macA: Bytes, macB: Bytes, nonceA: Bytes, nonceB: Bytes): Bytes {
  const sort = (a: Bytes, b: Bytes) => (less(a, b) ? [...a, ...b] : [...b, ...a]);
  const seed = [...bytesOf("Pairwise key expansion"), 0, ...sort(macA, macB), ...sort(nonceA, nonceB)];
  const h = hmac(master);
  return [0, 1, 2].flatMap((i) => h([...seed, i])).slice(0, 48);
}
/** The proof in messages 2, 3 and 4. Only somebody with the session key can make it. */
export const proof = (session: Bytes, message: Bytes): Bytes => hmac(session.slice(0, 16))(message).slice(0, 16);

/* ------------------------------------------------------------- wpa3 (SAE) */
/** A group small enough to look at. Real WPA3 uses one with about 2²⁵⁶ elements. */
export const P = 2579, Q = 1289;
export function power(b: number, e: number, m = P): number {
  let r = 1;
  for (b %= m; e > 0; e = Math.floor(e / 2)) { if (e % 2) r = (r * b) % m; b = (b * b) % m; }
  return r;
}
/** Password and addresses pick a starting element. Squaring keeps it inside the group. */
export function element(password: string, macs: string): number {
  for (let i = 1; ; i++) { const h = sha1(bytesOf(`${i}|${macs}|${password}`)); const x = ((h[0] << 8) | h[1]) % P; if (x > 1 && x < P - 1) return power(x, 2); }
}
export interface Commit { scalar: number; element: number }
/** What a side sends: the sum of two secrets, and the starting element raised to minus the second. */
export const commit = (start: number, secret: number, mask: number): Commit => ({ scalar: (secret + mask) % Q, element: power(start, Q - (mask % Q)) });
export const sharedKey = (start: number, secret: number, other: Commit): number => power((power(start, other.scalar) * other.element) % P, secret);
/** The mask that would explain a commit if the password were another one. In this group there always is one. */
export function explains(start: number, seen: Commit): number | null {
  let x = 1;
  for (let mask = 0; mask < Q; mask++) { if ((x * seen.element) % P === 1) return mask; x = (x * start) % P; }
  return null;
}
