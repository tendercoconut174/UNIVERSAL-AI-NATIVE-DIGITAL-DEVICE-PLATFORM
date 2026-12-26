"use client";

import type { ComponentType } from "react";
import { from } from "@/labs/kit/from";

const basics = () => import("./basics");
const wireless = () => import("./wireless");
const secure = () => import("./secure");

/** On the front page of the domain. */
export const Hero = from(basics, "CutTheNet");

/** Lesson slug → its bench. */
export const LABS: Record<string, ComponentType> = {
  packets: from(basics, "Packets"),
  "ip-addresses": from(basics, "Addresses"),
  switching: from(basics, "Switching"),
  routing: from(basics, "Routes"),
  tcp: from(basics, "Tcp"),
  dhcp: from(basics, "Dhcp"),
  dns: from(basics, "Dns"),

  "radio-signal": from(wireless, "Radio"),
  "wifi-channels": from(wireless, "Channels"),
  "sharing-the-air": from(wireless, "SharedAir"),
  "wifi-frames": from(wireless, "Frames"),

  "wpa2-handshake": from(secure, "Handshake"),
  "wpa3-sae": from(secure, "Sae"),

  hostapd: from(secure, "Hostapd"),
  "reading-logs": from(secure, "Logs"),
  diagnostics: from(secure, "Diagnostics"),

  "lab-troubleshooter": from(secure, "Troubleshooter"),
};
