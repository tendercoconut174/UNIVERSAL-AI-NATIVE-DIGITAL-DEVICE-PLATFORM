import { toNumber } from "./ip.ts";

/** A run of bytes with a meaning. */
export interface Field { name: string; at: number; size: number; layer: number; says: string }
export interface Packet { bytes: number[]; fields: Field[] }

/** The sum that every IP header carries: 16-bit words added up, overflow added back in, then all bits turned round. */
export function checksum(bytes: number[]): number {
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 2) sum += bytes[i] * 256 + (bytes[i + 1] ?? 0);
  while (sum > 0xffff) sum = (sum & 0xffff) + (sum >>> 16);
  return ~sum & 0xffff;
}
export const two = (n: number) => [(n >> 8) & 255, n & 255];
export const four = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255);
export const mac = (text: string) => text.split(":").map((x) => parseInt(x, 16));
export const text = (s: string) => [...new TextEncoder().encode(s)];

/** Collects bytes and remembers what they mean. */
export function writer() {
  const out: Packet = { bytes: [], fields: [] };
  return { out, put: (layer: number, name: string, bytes: number[], says: string) => { out.fields.push({ name, at: out.bytes.length, size: bytes.length, layer, says }); out.bytes.push(...bytes); } };
}

export interface Order { say: string; proto: "tcp" | "udp"; port: number; ttl: number; from: string; to: string }
/** A complete Ethernet frame, byte by byte as it would leave a computer. */
export function build(o: Order): Packet {
  const { out, put } = writer();
  const data = text(o.say);
  const head = o.proto === "tcp" ? 20 : 8;
  put(0, "To (MAC)", mac("3c:84:6a:10:20:30"), "The router in the same building. Not the web server");
  put(0, "From (MAC)", mac("a4:83:e7:01:02:03"), "This computer's network card");
  put(0, "Type", [8, 0], "0x0800: an IPv4 packet is inside");
  const ip = [0x45, 0, ...two(20 + head + data.length), 0x1c, 0x46, 0x40, 0, o.ttl, o.proto === "tcp" ? 6 : 17, 0, 0, ...four(toNumber(o.from)), ...four(toNumber(o.to))];
  const sum = checksum(ip);
  put(1, "Version, header length", ip.slice(0, 1), "4: IPv4. 5 words of 4 bytes: 20 bytes");
  put(1, "Service", ip.slice(1, 2), "Priority. Usually 0");
  put(1, "Total length", ip.slice(2, 4), `${20 + head + data.length} bytes from here on`);
  put(1, "Identification, fragments", ip.slice(4, 8), "For cutting packets into pieces. Here: do not cut");
  put(1, "Time to live", ip.slice(8, 9), `${o.ttl} more routers may pass it on`);
  put(1, "Protocol", ip.slice(9, 10), o.proto === "tcp" ? "6: TCP is inside" : "17: UDP is inside");
  put(1, "Header checksum", two(sum), "Shows damage to this header");
  put(1, "From (IP)", ip.slice(12, 16), o.from);
  put(1, "To (IP)", ip.slice(16, 20), `${o.to}. The final destination`);
  put(2, "From port", two(52344), "52344: the program that asked");
  put(2, "To port", two(o.port), `${o.port}: the service that is meant`);
  if (o.proto === "tcp") {
    put(2, "Sequence number", four(1000), "This data begins at byte 1000 of the conversation");
    put(2, "Acknowledgement", four(5000), "Everything before byte 5000 has arrived");
    put(2, "Flags", [0x50, 0x18], "Header of 20 bytes. PSH and ACK are set");
    put(2, "Window", two(64240), "Room for 64,240 more bytes");
  } else put(2, "Length", two(8 + data.length), `${8 + data.length} bytes`);
  const pseudo = [...four(toNumber(o.from)), ...four(toNumber(o.to)), 0, o.proto === "tcp" ? 6 : 17, ...two(head + data.length)];
  put(2, "Checksum", two(checksum([...pseudo, ...out.bytes.slice(34), ...(o.proto === "tcp" ? [0, 0, 0, 0] : [0, 0]), ...data])), "Covers the data too");
  if (o.proto === "tcp") put(2, "Urgent pointer", [0, 0], "Hardly ever used");
  put(3, "Data", data, "What the program wanted to say");
  return out;
}
/** What a receiver checks: a header with its own checksum in it must give zero. */
export const headerFine = (bytes: number[]): boolean => checksum(bytes.slice(14, 34)) === 0;
/** The same for the transport part, together with the addresses from the IP header. */
export function dataFine(bytes: number[]): boolean {
  const part = bytes.slice(34);
  return checksum([...bytes.slice(26, 34), 0, bytes[23], ...two(part.length), ...part]) === 0;
}
