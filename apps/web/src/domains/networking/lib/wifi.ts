import { mac, text, two, writer, type Packet } from "./packet.ts";

export const AP = "3c:84:6a:10:20:30", PHONE = "a4:83:e7:01:02:03", SERVER = "00:1b:21:aa:bb:cc", ALL = "ff:ff:ff:ff:ff:ff";
export const KINDS = {
  beacon: { name: "Beacon", type: 0, sub: 8 }, probe: { name: "Probe request", type: 0, sub: 4 }, auth: { name: "Authentication", type: 0, sub: 11 }, assoc: { name: "Association request", type: 0, sub: 0 }, deauth: { name: "Deauthentication", type: 0, sub: 12 },
  ack: { name: "Acknowledgement", type: 1, sub: 13 }, up: { name: "Data, phone to network", type: 2, sub: 8 }, down: { name: "Data, network to phone", type: 2, sub: 8 },
} as const;
export type FrameKind = keyof typeof KINDS;
const TYPE = ["management", "control", "data"];
/** Reasons for sending somebody away, as numbered in IEEE 802.11. */
export const REASON: Record<number, string> = { 1: "Unspecified", 2: "Previous authentication no longer valid", 3: "The station is leaving", 4: "Inactivity", 8: "The station is leaving the network", 15: "Four-way handshake timeout" };

/** A Wi-Fi frame, byte by byte. */
export function frame(kind: FrameKind, o: { retry: boolean; ssid: string; reason: number }): Packet {
  const k = KINDS[kind];
  const { out, put } = writer();
  const [toDs, fromDs] = [kind === "up", kind === "down"];
  const locked = k.type === 2;
  put(0, "Type and subtype", [(k.sub << 4) | (k.type << 2)], `${TYPE[k.type]} frame, subtype ${k.sub}: ${k.name.toLowerCase()}`);
  put(0, "Flags", [(toDs ? 1 : 0) | (fromDs ? 2 : 0) | (o.retry ? 8 : 0) | (locked ? 0x40 : 0)], [toDs && "to the network", fromDs && "from the network", o.retry && "sent again", locked && "encrypted"].filter(Boolean).join(", ") || "none set");
  put(0, "Duration", two(kind === "ack" || kind === "beacon" ? 0 : 44).reverse(), kind === "ack" || kind === "beacon" ? "Nothing follows" : "Everybody else stays quiet for 44 µs, until the acknowledgement is through");
  const addr = (n: number, who: string, what: string) => put(1, `Address ${n}`, mac(who), what);
  if (kind === "ack") addr(1, PHONE, "Receiver: the one that just sent something");
  else {
    const every = kind === "beacon" || kind === "probe";
    const byAp = kind === "beacon" || kind === "down" || kind === "deauth";
    addr(1, every ? ALL : byAp ? PHONE : AP, every ? "Receiver: everybody" : byAp ? "Receiver: the phone" : "Receiver: the access point");
    addr(2, byAp ? AP : PHONE, byAp ? "Sender on the air: the access point" : "Sender on the air: the phone");
    addr(3, kind === "probe" ? ALL : k.type === 2 ? SERVER : AP, k.type === 2 ? (toDs ? "Final destination, behind the access point" : "Original sender, behind the access point") : kind === "probe" ? "Any network" : "The network (BSSID)");
    put(1, "Sequence", two(0x1a30).reverse(), "Number of this frame. A repeated frame keeps it, so that it can be thrown away if both copies arrive");
  }
  if (kind === "beacon") { put(2, "Time stamp", [0x12, 0x34, 0x56, 0x78, 0, 0, 0, 0], "Clock of the access point"); put(2, "Beacon interval", [100, 0], "Every 100 time units: 102.4 ms"); put(2, "Capabilities", [0x11, 4], "An access point that asks for encryption"); }
  if (kind === "assoc") { put(2, "Capabilities", [0x11, 4], "What the phone can do"); put(2, "Listen interval", [10, 0], "It may sleep for 10 beacons"); }
  if (kind === "beacon" || kind === "probe" || kind === "assoc") { const s = text(o.ssid); put(2, "Network name", [0, s.length, ...s], `Element 0, ${s.length} bytes: “${o.ssid}”`); put(2, "Rates", [1, 4, 0x8c, 0x98, 0xb0, 0x6c], "Element 1: 6, 12, 24 and 54 Mbit/s"); }
  if (kind === "beacon" || kind === "assoc") put(2, "Security (RSN)", [48, 20, 1, 0, 0, 15, 172, 4, 1, 0, 0, 15, 172, 4, 1, 0, 0, 15, 172, 2, 0, 0], "Element 48: AES-CCMP, with a pre-shared password (WPA2)");
  if (kind === "auth") { put(2, "Method", [0, 0], "0: open. The password is checked later"); put(2, "Step", [1, 0], "First of two messages"); put(2, "Status", [0, 0], "0: fine"); }
  if (kind === "deauth") put(2, "Reason", two(o.reason).reverse(), `${o.reason}: ${REASON[o.reason]}`);
  if (k.type === 2) { put(2, "Priority", [0, 0], "Best effort"); put(2, "Packet number", [1, 0, 0, 0x20, 0, 0, 0, 0], "Goes up with every frame, so that nobody can play an old one again"); put(3, "Encrypted data", [0x9f, 0x31, 0xc7, 0x5e, 0x08, 0xd4, 0x6b, 0xa2, 0x77, 0x1c, 0xe5, 0x40], "Unreadable without the session key"); }
  put(3, "Check sum (FCS)", crc32(out.bytes), "Damaged frames are dropped without a word");
  return out;
}
/** The check at the end of every Ethernet and Wi-Fi frame, lowest byte first. */
export function crc32(bytes: number[]): number[] {
  let c = 0xffffffff;
  for (const b of bytes) { c ^= b; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); }
  c = ~c >>> 0;
  return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255, (c >>> 24) & 255];
}

/* --------------------------------------------- hostapd and wpa_supplicant */
export interface Setup { apName: string; myName: string; samePass: boolean; apKey: "WPA-PSK" | "SAE" | "both"; myKey: "WPA-PSK" | "SAE" | "both"; apMfp: 0 | 1 | 2; myMfp: 0 | 1 | 2; band: "g" | "a"; only24: boolean }
export const keys = (k: Setup["apKey"]) => (k === "both" ? "WPA-PSK SAE" : k);
export const apConf = (s: Setup) => `interface=wlan0
driver=nl80211
ssid=${s.apName}
hw_mode=${s.band}
channel=${s.band === "g" ? 6 : 36}
country_code=IN
wpa=2
wpa_key_mgmt=${keys(s.apKey)}
rsn_pairwise=CCMP
wpa_passphrase=correct horse
ieee80211w=${s.apMfp}`;
export const myConf = (s: Setup) => `network={
    ssid="${s.myName}"
    key_mgmt=${keys(s.myKey)}
    psk="${s.samePass ? "correct horse" : "correct hose"}"
    ieee80211w=${s.myMfp}
}`;
export interface Outcome { stage: number; log: string[]; why: string }
export const STAGES = ["Finds the network", "Agrees on a method", "Proves the password", "Is connected"];
/** Goes through the steps that both programs go through, and stops at the first one that fails. */
export function join(s: Setup): Outcome {
  const log = [`hostapd: wlan0: interface state COUNTRY_UPDATE->ENABLED`, `hostapd: wlan0: AP-ENABLED`, `wpa_supplicant: wlan0: CTRL-EVENT-SCAN-RESULTS`];
  const none = "wpa_supplicant: wlan0: No suitable network found";
  if (s.band === "a" && s.only24) return { stage: 0, log: [...log, none], why: "The access point sends on 5 GHz, but this client can only hear 2.4 GHz." };
  if (s.apName !== s.myName) return { stage: 0, log: [...log, none], why: `Names are compared letter by letter, and “${s.apName}” is not “${s.myName}”.` };
  const has = (k: Setup["apKey"]) => keys(k).split(" ");
  const common = has(s.apKey).filter((k) => has(s.myKey).includes(k));
  // SAE is only allowed together with protected management frames.
  const usable = common.filter((k) => k !== "SAE" || (s.apMfp > 0 && s.myMfp > 0));
  const mfpClash = (s.apMfp === 2 && s.myMfp === 0) || (s.myMfp === 2 && s.apMfp === 0);
  if (!common.length) return { stage: 1, log: [...log, "wpa_supplicant: wlan0:    skip RSN IE - key mgmt mismatch", none], why: `The access point offers ${keys(s.apKey)}, the client accepts ${keys(s.myKey)}. They have nothing in common.` };
  if (mfpClash || !usable.length) return { stage: 1, log: [...log, "wpa_supplicant: wlan0:    skip RSN IE - no mgmt frame protection", none], why: mfpClash ? "One side demands protected management frames, the other has them switched off." : "SAE needs protected management frames, so ieee80211w must be at least 1 on both sides." };
  const how = usable.includes("SAE") ? "SAE" : "WPA-PSK";
  const met = [...log, `wpa_supplicant: wlan0: ${how === "SAE" ? "SME: Trying to authenticate" : "Trying to associate"} with ${AP} (SSID='${s.myName}' freq=${s.band === "g" ? 2437 : 5180} MHz)`];
  if (!s.samePass) return how === "SAE"
    ? { stage: 2, log: [...met, `wpa_supplicant: wlan0: CTRL-EVENT-SSID-TEMP-DISABLED id=0 ssid="${s.myName}" auth_failures=1 duration=10 reason=CONN_FAILED`], why: "With SAE the wrong password already fails in the authentication frames, before the client is let in at all." }
    : { stage: 2, log: [...met, `hostapd: wlan0: STA ${PHONE} IEEE 802.11: associated (aid 1)`, `hostapd: wlan0: AP-STA-POSSIBLE-PSK-MISMATCH ${PHONE}`, `wpa_supplicant: wlan0: WPA: 4-Way Handshake failed - pre-shared key may be incorrect`, `wpa_supplicant: wlan0: CTRL-EVENT-SSID-TEMP-DISABLED id=0 ssid="${s.myName}" auth_failures=1 duration=10 reason=WRONG_KEY`], why: "The client was let in, but its proof in message 2 of the handshake was wrong. That is how a mistyped password looks." };
  return { stage: 3, log: [...met, `hostapd: wlan0: STA ${PHONE} IEEE 802.11: associated (aid 1)`, `hostapd: wlan0: STA ${PHONE} WPA: pairwise key handshake completed (RSN)`, `hostapd: wlan0: AP-STA-CONNECTED ${PHONE}`, `wpa_supplicant: wlan0: CTRL-EVENT-CONNECTED - Connection to ${AP} completed`], why: `Connected with ${how}. The next thing the client does is ask for an address by DHCP.` };
}
