import { rng } from "../../../lib/num.ts";
import { AP } from "./wifi.ts";

/* ------------------------------------------------------------------ logs */
const DEVICES = ["a4:83:e7:01:02:03", "f0:18:98:3c:11:7d", "dc:a6:32:55:0e:91", "48:e1:e9:2a:77:c4", "b8:27:eb:9d:41:06"];
export const STORIES = { password: "Wrong password", range: "Edge of the range", sleep: "Sleeping sensor", fine: "Nothing wrong" } as const;
export type Story = keyof typeof STORIES;
/** An hour of a small network, in the words of hostapd. One device has the trouble of the story. */
export function writeLog(story: Story, seed: number): { lines: string[]; who: string } {
  const r = rng(seed);
  const who = DEVICES[Math.floor(r() * DEVICES.length)];
  const all: [number, string][] = [];
  const say = (t: number, s: string) => all.push([t, s]);
  const joins = (t: number, m: string) => { say(t, `STA ${m} IEEE 802.11: authenticated`); say(t + 0.02, `STA ${m} IEEE 802.11: associated (aid ${DEVICES.indexOf(m) + 1})`); };
  const enters = (t: number, m: string) => { joins(t, m); say(t + 0.1, `AP-STA-CONNECTED ${m}`); say(t + 0.11, `STA ${m} WPA: pairwise key handshake completed (RSN)`); };
  for (const m of DEVICES) if (m !== who || story !== "password") enters(r() * 300, m);
  for (const m of DEVICES) if (m !== who) { const t = 600 + r() * 2000; say(t, `STA ${m} IEEE 802.11: disassociated`); say(t + 0.01, `AP-STA-DISCONNECTED ${m}`); enters(t + 60 + r() * 600, m); }
  for (let i = 1; i <= 6; i++) say(i * 600 - 1, "WPA: group key handshake completed (RSN)");
  if (story === "password") for (let i = 0; i < 6; i++) { const t = 200 + i * 520 + r() * 60; joins(t, who); say(t + 4, `AP-STA-POSSIBLE-PSK-MISMATCH ${who}`); say(t + 4.1, `STA ${who} IEEE 802.11: deauthenticated due to local deauth request`); }
  if (story === "range") for (let i = 0; i < 7; i++) { const t = 420 + i * 430 + r() * 120; say(t, `STA ${who} IEEE 802.11: did not acknowledge authentication response`); say(t + 0.5, `AP-STA-DISCONNECTED ${who}`); enters(t + 15 + r() * 25, who); }
  if (story === "sleep") for (let i = 0; i < 3; i++) { const t = 700 + i * 950; say(t, `STA ${who} IEEE 802.11: disassociated due to inactivity`); say(t + 1, `STA ${who} IEEE 802.11: deauthenticated due to inactivity (timer DEAUTH/REMOVE)`); say(t + 1.1, `AP-STA-DISCONNECTED ${who}`); enters(t + 600, who); }
  const clock = (t: number) => { const s = Math.floor(t); return `14:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  return { who, lines: all.filter(([t]) => t < 3600).sort((a, b) => a[0] - b[0]).map(([t, s]) => `${clock(t)} hostapd: wlan0: ${s}`) };
}
/** Lines that contain every word. A word with a minus in front must not be there. */
export const grep = (lines: string[], words: string): string[] => { const w = words.toLowerCase().split(/\s+/).filter(Boolean); return lines.filter((l) => { const t = l.toLowerCase(); return w.every((x) => (x.length > 1 && x.startsWith("-") ? !t.includes(x.slice(1)) : t.includes(x))); }); };
export const devicesIn = (lines: string[]): [string, number][] => { const n = new Map<string, number>(); for (const l of lines) for (const m of l.match(/(?:[0-9a-f]{2}:){5}[0-9a-f]{2}/g) ?? []) n.set(m, (n.get(m) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1]); };

/* ---------------------------------------------------------------- faults */
export const FAULTS = {
  none: "Everything works", radio: "Not connected to the Wi-Fi", lease: "No address from DHCP", clash: "Wrong subnet, set by hand", gateway: "Router is down", uplink: "Line to the provider is down", dns: "Name server does not answer", server: "The website itself is down",
} as const;
export type Fault = keyof typeof FAULTS;
export const COMMANDS = {
  link: "ip link show wlan0", addr: "ip addr show wlan0", gateway: "ping -c 2 192.168.1.1", outside: "ping -c 2 1.1.1.1", name: "nslookup www.example.org", web: "curl -I https://www.example.org",
} as const;
export type Command = keyof typeof COMMANDS;
/** How far a request gets: the first rung that does not hold. */
const RUNG: Record<Fault, number> = { radio: 0, lease: 1, clash: 2, gateway: 2, uplink: 3, dns: 4, server: 5, none: 6 };
const ping = (to: string, ok: boolean, unreachable: boolean) => ok
  ? `PING ${to}: 56 data bytes\n64 bytes from ${to}: icmp_seq=1 time=${to === "1.1.1.1" ? "11.8" : "2.1"} ms\n64 bytes from ${to}: icmp_seq=2 time=${to === "1.1.1.1" ? "12.3" : "1.9"} ms\n2 packets transmitted, 2 received, 0% packet loss`
  : unreachable ? "ping: connect: Network is unreachable" : `PING ${to}: 56 data bytes\n2 packets transmitted, 0 received, 100% packet loss`;
/** What the command would print on a computer with this fault. */
export function run(fault: Fault, cmd: Command): { out: string; ok: boolean } {
  const far = RUNG[fault];
  const noNet = far <= 1;
  switch (cmd) {
    case "link": return { ok: far > 0, out: `3: wlan0: <${far > 0 ? "BROADCAST,MULTICAST,UP,LOWER_UP" : "NO-CARRIER,BROADCAST,MULTICAST,UP"}> mtu 1500 state ${far > 0 ? "UP" : "DOWN"}\n    link/ether a4:83:e7:01:02:03` };
    case "addr": return { ok: far > 1 && fault !== "clash", out: far <= 0 ? "3: wlan0: state DOWN\n    (no inet line)" : fault === "lease" ? "3: wlan0: state UP\n    inet 169.254.87.12/16 scope link wlan0" : fault === "clash" ? "3: wlan0: state UP\n    inet 192.168.7.20/24 scope global wlan0" : "3: wlan0: state UP\n    inet 192.168.1.23/24 brd 192.168.1.255 scope global dynamic wlan0" };
    case "gateway": return { ok: far > 2, out: ping("192.168.1.1", far > 2, noNet || fault === "clash") };
    case "outside": return { ok: far > 3, out: ping("1.1.1.1", far > 3, noNet || fault === "clash") };
    case "name": return { ok: far > 4, out: far > 4 ? "Server:   192.168.1.1\nName:     www.example.org\nAddress:  203.0.113.80" : ";; connection timed out; no servers could be reached" };
    case "web": return { ok: far > 5, out: far > 5 ? "HTTP/2 200\ncontent-type: text/html" : far <= 4 ? "curl: (6) Could not resolve host: www.example.org" : "curl: (7) Failed to connect to www.example.org port 443: Connection refused" };
  }
}
/** Faults that would have printed exactly the same so far. */
export const stillPossible = (fault: Fault, used: Command[]): Fault[] => (Object.keys(FAULTS) as Fault[]).filter((f) => used.every((c) => run(f, c).out === run(fault, c).out));
export const patientOf = (n: number): Fault => { const all = (Object.keys(FAULTS) as Fault[]).filter((f) => f !== "none"); const r = rng(n * 7919 + 13); return all[Math.floor(r() * all.length)]; };
export const accessPoint = AP;
