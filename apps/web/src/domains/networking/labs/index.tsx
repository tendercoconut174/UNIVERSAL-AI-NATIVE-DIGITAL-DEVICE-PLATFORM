"use client";

import type { ComponentType } from "react";
import { from } from "@/labs/kit/from";

const basics = () => import("./basics");
const wireless = () => import("./wireless");
const secure = () => import("./secure");
const modern = () => import("./modern");
const air = () => import("./air");
const paths = () => import("./paths");
const wave = () => import("./wave");
const guard = () => import("./guard");

/** On the front page of the domain. */
export const Hero = from(basics, "CutTheNet");

/** Lesson slug → its bench. */
export const LABS: Record<string, ComponentType> = {
  packets: from(basics, "Packets"),
  "ip-addresses": from(basics, "Addresses"),
  switching: from(basics, "Switching"),
  routing: from(basics, "Routes"),
  ipv6: from(modern, "Ipv6"),
  vlans: from(modern, "Vlans"),
  tcp: from(basics, "Tcp"),
  "nat-firewalls": from(modern, "Nat"),
  dhcp: from(basics, "Dhcp"),
  dns: from(basics, "Dns"),
  tls: from(modern, "TlsBench"),
  ports: from(paths, "Ports"),
  arp: from(paths, "Arp"),
  "spanning-tree": from(paths, "Tree"),
  ospf: from(paths, "Ospf"),
  bgp: from(paths, "Bgp"),
  "tcp-handshake": from(paths, "Opening"),
  "flow-control": from(paths, "Window"),
  "udp-quic": from(paths, "Udp"),
  "port-forwarding": from(paths, "Forward"),
  firewalls: from(paths, "Firewall"),
  certificates: from(paths, "Certificate"),

  "radio-signal": from(wireless, "Radio"),
  "wifi-channels": from(wireless, "Channels"),
  "wifi-generations": from(air, "Generations"),
  "sharing-the-air": from(wireless, "SharedAir"),
  "wifi-frames": from(wireless, "Frames"),
  roaming: from(air, "Roaming"),
  decibels: from(wave, "Decibels"),
  antennas: from(wave, "Antennas"),
  "wifi-bands": from(wave, "Bands"),
  qam: from(wave, "Qam"),
  mimo: from(wave, "Mimo"),
  "hidden-station": from(wave, "HiddenStation"),
  airtime: from(wave, "Airtime"),
  "frame-aggregation": from(wave, "Trains"),
  ofdma: from(wave, "Ofdma"),
  "wifi-sleep": from(wave, "Sleep"),
  "mesh-wifi": from(wave, "Mesh"),

  "wpa2-handshake": from(secure, "Handshake"),
  "wpa3-sae": from(secure, "Sae"),
  "enterprise-wifi": from(air, "Enterprise"),
  "password-guessing": from(guard, "Guessing"),
  "wifi-encryption": from(guard, "KeyStream"),
  "transition-mode": from(guard, "Transition"),
  "protected-frames": from(guard, "Goodbyes"),
  "enhanced-open": from(guard, "Cafe"),
  "evil-twin": from(guard, "Twin"),

  hostapd: from(secure, "Hostapd"),
  "reading-logs": from(secure, "Logs"),
  diagnostics: from(secure, "Diagnostics"),

  "lab-troubleshooter": from(secure, "Troubleshooter"),
};
