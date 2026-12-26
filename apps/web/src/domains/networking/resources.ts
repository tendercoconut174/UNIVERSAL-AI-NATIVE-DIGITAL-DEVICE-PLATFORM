import type { Notation, Reading, Term } from "../types.ts";

export const GLOSSARY: Term[] = [
  { term: "Access point", means: "The device that connects radios to the cable. In most homes it sits inside the router.", slug: "wifi-frames" },
  { term: "ARP", means: "Asking everybody in the network who has a certain IP address, to learn the MAC address.", slug: "switching" },
  { term: "Association", means: "The request of a device to be let into a Wi-Fi network, and the answer.", slug: "wifi-frames" },
  { term: "Beacon", means: "A frame with which an access point announces its network about ten times a second.", slug: "wifi-frames" },
  { term: "Broadcast", means: "A frame for everybody in the same network.", slug: "switching" },
  { term: "BSSID", means: "The MAC address of one access point's radio. Several of them can share one network name.", slug: "wifi-frames" },
  { term: "Channel", means: "A slice of a radio band that one network uses.", slug: "wifi-channels" },
  { term: "Collision", means: "Two senders at the same time, so that neither can be understood.", slug: "sharing-the-air" },
  { term: "Contention window", means: "The range from which a station draws its countdown. It doubles after each failure.", slug: "sharing-the-air" },
  { term: "dBm", means: "Power compared with one milliwatt, counted in factors of ten. −30 is strong, −80 is weak.", slug: "radio-signal" },
  { term: "Default route", means: "The entry in a routing table that is used if no other fits.", slug: "routing" },
  { term: "DHCP", means: "The way in which a device gets an address and all it needs to use it.", slug: "dhcp" },
  { term: "DNS", means: "The way from a name to an address, through several servers.", slug: "dns" },
  { term: "Forward secrecy", means: "Old recordings stay unreadable, even if the password becomes known later.", slug: "wpa3-sae" },
  { term: "Frame", means: "What travels over one cable or one radio link: a packet in its outermost envelope.", slug: "packets" },
  { term: "Four-way handshake", means: "Four messages by which both sides prove the password and make a fresh key.", slug: "wpa2-handshake" },
  { term: "Hidden station", means: "One that reaches the access point but not you, so that you cannot wait for it.", slug: "sharing-the-air" },
  { term: "Lease", means: "The time for which an address is lent.", slug: "dhcp" },
  { term: "MAC address", means: "The 48-bit address of a network card, valid only up to the next router.", slug: "switching" },
  { term: "Nonce", means: "A random number that is used only once, so that no login is like another.", slug: "wpa2-handshake" },
  { term: "Prefix", means: "How many bits of an address name the network. Written after a slash.", slug: "ip-addresses" },
  { term: "Protected management frames", means: "A proof in frames such as “please leave”, so that nobody can forge them.", slug: "hostapd" },
  { term: "Resolver", means: "The name server that asks the others for you and remembers the answers.", slug: "dns" },
  { term: "Router", means: "A device that passes packets from one network to another.", slug: "routing" },
  { term: "SAE", means: "The login of WPA3. A recording of it gives no way to test passwords.", slug: "wpa3-sae" },
  { term: "Signal-to-noise ratio", means: "How far the signal stands above the noise. It decides the speed.", slug: "radio-signal" },
  { term: "Time to live", means: "In a packet, how many more routers may pass it on. In DNS, how long an answer may be kept.", slug: "packets" },
  { term: "Window", means: "How much may be on its way before an answer has come.", slug: "tcp" },
];

export const NOTATION: Notation[] = [
  { tex: "a \\,\\&\\, m", means: "Keep only the bits of $a$ where $m$ has a one" },
  { tex: "2^{32-p}", means: "The number of addresses in a network with prefix $p$" },
  { tex: "\\overline{x}", means: "All bits of $x$ turned round" },
  { tex: "10\\log_{10} x", means: "The factor $x$ in decibels" },
  { tex: "g^{a} \\bmod p", means: "The remainder of $g$ to the power of $a$ after dividing by $p$" },
  { tex: "\\text{HMAC}(k, m)", means: "A check sum of $m$ that only somebody with the key $k$ can make" },
];

export const READING: Reading[] = [
  { kind: "tool", title: "Wireshark", by: "Wireshark Foundation", url: "https://www.wireshark.org", why: "Shows every packet of your own network, field by field." },
  { kind: "tool", title: "hostapd and wpa_supplicant", by: "Jouni Malinen and others", url: "https://w1.fi/hostapd/", why: "The home of both programs. The example file explains every setting." },
  { kind: "book", title: "Computer Networks: A Systems Approach", by: "Peterson, Davie", url: "https://book.systemsapproach.org", why: "A complete course book. Free to read online." },
  { kind: "book", title: "Beej's Guide to Network Programming", by: "Brian Hall", url: "https://beej.us/guide/bgnet/", why: "Write your own programs that talk over TCP and UDP. Free and funny." },
  { kind: "paper", title: "RFC 9293: TCP", by: "IETF, 2022", url: "https://www.rfc-editor.org/rfc/rfc9293", why: "The standard itself. Easier to read than you may expect." },
  { kind: "paper", title: "Key Reinstallation Attacks", by: "Vanhoef, Piessens, 2017", url: "https://www.krackattacks.com", why: "How a correct proof and a wrong order of steps broke WPA2." },
  { kind: "paper", title: "Dragonblood", by: "Vanhoef, Ronen, 2019", url: "https://wpa3.mathyvanhoef.com", why: "What a stopwatch revealed about WPA3, and how it was mended." },
];
