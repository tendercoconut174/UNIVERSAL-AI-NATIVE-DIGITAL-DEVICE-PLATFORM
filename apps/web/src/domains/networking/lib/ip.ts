/** Addresses as the 32-bit numbers that they are. */
export const toNumber = (ip: string): number => ip.split(".").reduce((n, part) => n * 256 + Number(part), 0);
export const toText = (n: number): string => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");
export const validIp = (ip: string): boolean => /^\d{1,3}(\.\d{1,3}){3}$/.test(ip) && ip.split(".").every((x) => Number(x) < 256);
/** A prefix of 24 means: 24 ones, then zeros. */
export const maskOf = (prefix: number): number => (prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0);
export const networkOf = (ip: number, prefix: number): number => (ip & maskOf(prefix)) >>> 0;
export const broadcastOf = (ip: number, prefix: number): number => (networkOf(ip, prefix) | ~maskOf(prefix)) >>> 0;
/** The first address names the network and the last one means "everybody", so neither belongs to a device. */
export const hostsIn = (prefix: number): number => (prefix >= 31 ? 2 ** (32 - prefix) : 2 ** (32 - prefix) - 2);
export const sameNetwork = (a: number, b: number, prefix: number): boolean => networkOf(a, prefix) === networkOf(b, prefix);

export interface Route { net: string; prefix: number; via: string }
/** Of all routes that fit, the one with the longest prefix wins, because it says the most about the address. */
export function pickRoute(table: Route[], ip: string): Route | null {
  const fits = table.filter((r) => networkOf(toNumber(ip), r.prefix) === toNumber(r.net));
  return fits.sort((a, b) => b.prefix - a.prefix)[0] ?? null;
}
