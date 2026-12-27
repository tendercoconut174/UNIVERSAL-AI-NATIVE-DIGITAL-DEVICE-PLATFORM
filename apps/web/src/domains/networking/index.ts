import type { Domain } from "../types.ts";
import { CHALLENGES } from "./challenges.ts";
import { CONNECTIONS } from "./connections.ts";
import { CALCULATIONS, CODE_TASKS, PREDICTIONS } from "./exercises.ts";
import { fundamentals } from "./lessons/fundamentals.ts";
import { repair } from "./lessons/repair.ts";
import { security } from "./lessons/security.ts";
import { wireless } from "./lessons/wireless.ts";
import { PROJECTS } from "./projects.ts";
import { GLOSSARY, NOTATION, READING } from "./resources.ts";
import { WORKSHOPS } from "./workshops.ts";

export const networking: Domain = {
  id: "networking", title: "Wi-Fi and networking", short: "Networks",
  promise: "From a single packet to WPA3 and real faults, with a working network in every lesson.",
  intro: "You need no experience. You start with the bytes of one packet and end with finding faults in a real network.",
  headline: "Learn how networks work by breaking them.",
  examples: "On a real computer",
  goals: ["Read a packet and a Wi-Fi frame byte by byte", "Set up a safe access point and explain every line", "Find out why “the internet does not work”"],
  icon: "M2.5 9a14 14 0 0 1 19 0M5.8 12.6a9 9 0 0 1 12.4 0M9 16.1a4.4 4.4 0 0 1 6 0M12 19.5v.01",
  accent: { light: "#0b5fa8", dark: "#6cb8ff" },
  courses: [
    { id: "fundamentals", title: "Networking fundamentals", promise: "How a message finds its way through cables, switches and routers.", goals: ["Take a packet apart", "Follow a packet from your room to the other side of the world", "Say why a connection is slow, refused or silent", "Set up a firewall and explain every rule"], lessons: fundamentals },
    { id: "wireless", title: "Wireless and IEEE 802.11", promise: "What changes when the cable is air, and everybody shares it.", goals: ["Estimate range and speed", "Choose a band and a channel for a reason", "Say why Wi-Fi is slow although the signal is good", "Read a recording of Wi-Fi frames"], lessons: wireless },
    { id: "security", title: "Wi-Fi security", promise: "How a password is proven without being said.", goals: ["Follow a WPA2 handshake with real numbers", "Say how long a password must be", "Say what WPA3 does better, and what it does not", "Tell what strangers can see in a café"], lessons: security },
    { id: "repair", title: "Running and repairing", promise: "Set it up, read its logs, and find the fault when it stops.", goals: ["Configure both ends of a Wi-Fi link", "Name a fault from its first sign"], lessons: repair },
  ],
  connections: CONNECTIONS,
  paths: [
    { id: "better-wifi", title: "Better Wi-Fi at home", who: "Your Wi-Fi is slow in some rooms or at some hours, and you want to know why.", goals: ["wifi-bands", "wifi-generations", "airtime", "hidden-station", "mesh-wifi"] },
    { id: "wifi-security", title: "How Wi-Fi stays private", who: "You want to know what a stranger with an antenna can and cannot do.", goals: ["password-guessing", "transition-mode", "enhanced-open", "evil-twin", "enterprise-wifi"] },
    { id: "how-the-internet-works", title: "What happens when you open a page", who: "You use the internet every day and want to see it from the inside.", goals: ["dhcp", "dns", "bgp", "tcp", "certificates"] },
    { id: "network-engineer", title: "Run it and repair it", who: "You look after a network, or want to.", goals: ["vlans", "spanning-tree", "ospf", "firewalls", "port-forwarding", "reading-logs", "diagnostics"] },
  ],
  labs: WORKSHOPS,
  projects: PROJECTS,
  exercises: { calculations: CALCULATIONS, predictions: PREDICTIONS, code: CODE_TASKS },
  challenges: CHALLENGES,
  resources: { glossary: GLOSSARY, notation: NOTATION, reading: READING },
  hero: "This packet has to get from A to G. Tap a link to cut it, and see whether it still finds a way.",
  tastes: [
    { lesson: "packets", line: "Damage one bit of a packet and see who notices" },
    { lesson: "wpa2-handshake", line: "Prove a password without ever saying it" },
    { lesson: "sharing-the-air", line: "Let twenty phones fight for one channel" },
    { lesson: "wifi-channels", line: "Find out why channel 3 is a bad idea" },
    { lesson: "dns", line: "Move a website and see who still goes to the old one" },
    { lab: "troubleshooter", line: "Find the fault in thirty broken computers" },
  ],
};
