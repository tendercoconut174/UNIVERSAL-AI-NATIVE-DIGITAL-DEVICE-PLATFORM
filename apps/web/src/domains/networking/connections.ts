import type { Links } from "../types.ts";

/** What every lesson and lab builds on, and why. Lessons of other domains are named "domain:slug". */
export const CONNECTIONS: Record<string, Links> = {
  packets: { why: "Everything that a network does, it does to packets. Whoever can read one can check any claim about a network.", needs: {}, near: { "wifi-frames": "The outer envelope looks different on the air." } },
  "ip-addresses": { why: "A device decides with this calculation whether it can reach another one directly. A wrong mask is behind many strange faults.", needs: { packets: "Addresses are two fields of the IP header." } },
  switching: { why: "Nearly every wired device is connected to a switch, and every Wi-Fi access point contains one.", needs: { packets: "A switch reads the outer envelope, the Ethernet header." } },
  routing: { why: "The internet is a hundred thousand networks that find each other without a central plan. This is how.", needs: { "ip-addresses": "A table lists networks, not single devices.", switching: "Within one network, a switch does the last step." } },
  tcp: { why: "Pages, mail and downloads run over TCP. It explains why a fast line can feel slow.", needs: { packets: "Sequence numbers and the window are fields of its header.", routing: "The way through many routers makes the round trip and the losses." } },
  dhcp: { why: "It is the first thing that happens after a device joins a network, and the first suspect if the device is connected but nothing works.", needs: { "ip-addresses": "It hands out an address and a prefix.", switching: "The first call goes to everybody in the network." } },
  dns: { why: "Nearly every connection begins with a name. If this step fails, everything looks broken.", needs: { "ip-addresses": "The answer is an IP address.", packets: "Question and answer are one small UDP packet each." } },

  "radio-signal": { why: "Speed and range of every Wi-Fi link follow from one number: how far the signal stands above the noise.", needs: { packets: "The same packets travel here, only without a cable." } },
  "wifi-channels": { why: "In a block of flats, the choice of a channel matters more than the price of the access point.", needs: { "radio-signal": "Another network is noise for you, or somebody to take turns with." } },
  "sharing-the-air": { why: "It explains why Wi-Fi gets slow with many people, even with a perfect signal.", needs: { "ai:probability": "How often two draw the same number is a question of chance.", "wifi-channels": "All stations on one channel share its time." }, near: { tcp: "Both try, fail and then hold back. TCP halves, Wi-Fi doubles its wait." } },
  "wifi-frames": { why: "A recording of frames is the last word in any Wi-Fi problem.", needs: { switching: "Data frames carry the MAC addresses that a switch reads.", "sharing-the-air": "Acknowledgements, repeats and durations keep order on the air." } },

  "wpa2-handshake": { why: "It protects most Wi-Fi networks in the world, and it is only as strong as the password.", needs: { "wifi-frames": "The four messages travel in data frames, and beacons say which method is used." } },
  "wpa3-sae": { why: "It ends the guessing at home, the greatest weakness of WPA2.", needs: { "wpa2-handshake": "SAE replaces the shared master key. The four messages still follow." } },

  hostapd: { why: "These two programs run most Linux access points and clients, from home routers to cars. If you can set them up, you understand what a router hides from you.", needs: { "wifi-channels": "You choose band and channel.", "wpa3-sae": "You choose which methods to offer, and what they demand.", "linux:services": "Both programs run as services, and systemd starts them again." } },
  "reading-logs": { why: "The log was there when it happened. You were not.", needs: { hostapd: "The lines come from this program and name its steps.", "linux:pipelines": "You filter and count the lines with small programs." } },
  diagnostics: { why: "A fixed order turns a vague complaint into one named fault, and saves you from changing things at random.", needs: { dhcp: "The second rung: does it have an address?", dns: "The fifth rung: can it find names?", routing: "The third and fourth rung: do packets get out?", "radio-signal": "The first rung: is there a link?" }, near: { "reading-logs": "If the fault comes and goes, the log saw it." } },

  "lab-troubleshooter": { why: "Real faults do not say what they are. Here you practise until the order is second nature.", needs: { diagnostics: "You use the same six commands and the same seven faults." } },
};
