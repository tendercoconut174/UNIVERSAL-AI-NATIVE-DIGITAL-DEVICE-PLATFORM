"use client";

import type { ComponentType } from "react";
import { from } from "@/labs/kit/from";

const basics = () => import("./basics");
const wireless = () => import("./wireless");
const secure = () => import("./secure");
const modern = () => import("./modern");
const air = () => import("./air");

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

  "radio-signal": from(wireless, "Radio"),
  "wifi-channels": from(wireless, "Channels"),
  "wifi-generations": from(air, "Generations"),
  "sharing-the-air": from(wireless, "SharedAir"),
  "wifi-frames": from(wireless, "Frames"),
  roaming: from(air, "Roaming"),

  "wpa2-handshake": from(secure, "Handshake"),
  "wpa3-sae": from(secure, "Sae"),
  "enterprise-wifi": from(air, "Enterprise"),

  hostapd: from(secure, "Hostapd"),
  "reading-logs": from(secure, "Logs"),
  diagnostics: from(secure, "Diagnostics"),

  "lab-troubleshooter": from(secure, "Troubleshooter"),
};
