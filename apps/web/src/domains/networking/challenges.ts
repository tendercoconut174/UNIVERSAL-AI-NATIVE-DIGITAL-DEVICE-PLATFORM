import type { Challenge } from "../types.ts";

export const CHALLENGES: Challenge[] = [
  {
    id: "tight-fit", slug: "ip-addresses", kind: "reach", title: "A tight fit", task: "50 cash registers need a network of their own. Make it as small as possible, but large enough.",
    start: { ip: "192.168.10.77", prefix: 24, other: 130 }, goals: [{ what: "Room for devices", is: "at least", value: 50 }, { what: "Room for devices", is: "at most", value: 63 }],
    hint: "Each bit halves the room. How many bits do you need for 50?", solution: { prefix: 26 }, because: "6 bits give 64 addresses and 62 places. 5 bits would give only 30.",
  },
  {
    id: "endless-circle", slug: "routing", kind: "break", title: "Round and round", task: "Cut one link in such a way that the packet from A to G goes in circles.",
    start: { cut: "", told: "all", to: "G" }, goals: [{ what: "The packet", is: "exactly", value: "goes in circles" }],
    hint: "If everybody knows, or nobody does, there is no circle. Two routers have to disagree.", solution: { cut: "F-G", told: "ends", to: "G" }, because: "F knows that its link is gone and sends the packet back to D. D has not heard of it and returns the packet to F.",
  },
  {
    id: "far-away", slug: "tcp", kind: "reach", title: "Fill a long line", task: "The server is far away: a round trip takes 200 ms. Use at least 45% of the line of 100 Mbit/s.",
    start: { rtt: 200, band: 100, loss: 0.1, room: 44, queue: 50, playing: false }, goals: [{ what: "Share of the line used", is: "at least", value: 45 }], rules: [{ set: "rtt", is: "exactly", value: 200 }, { set: "band", is: "exactly", value: 100 }],
    hint: "How many segments does the line hold? The blue line in the chart shows it. And what does each loss cost?", solution: { loss: 0, room: 2024, playing: true }, because: "The line holds 1,712 segments. The receiver needs room for them, and any loss by chance halves the window long before it is full.",
  },
  {
    id: "busy-cafe", slug: "dhcp", kind: "reach", title: "Nobody goes without", task: "60 guests come per hour, and you have 100 addresses. Send nobody away.",
    start: { pool: 50, perHour: 60, lease: 24, stay: 0.5 }, goals: [{ what: "Sent away", is: "at most", value: 0 }], rules: [{ set: "perHour", is: "exactly", value: 60 }, { set: "pool", is: "at most", value: 100 }],
    hint: "Guests per hour times hours must fit into the list.", solution: { pool: 100, lease: 1 }, because: "60 × 1 hour is at most about 60 to 90 addresses. With 2 hours it would be 120.",
  },
  {
    id: "calm-the-crowd", slug: "sharing-the-air", kind: "reach", title: "Calm the crowd", task: "20 stations want to send. Lose fewer than 10% of the frames, and still use more than half of the time.",
    start: { n: 20, window: 4, hidden: false, playing: false }, goals: [{ what: "Frames lost", is: "at most", value: 10 }, { what: "Air used well", is: "at least", value: 50 }, { what: "Frames through, each", is: "at least", value: 10 }], rules: [{ set: "n", is: "exactly", value: 20 }],
    hint: "More patience at the start means fewer collisions.", solution: { window: 512, playing: true }, because: "With 512 numbers to choose from, 20 stations rarely meet. The longer countdown costs less than the lost frames did.",
  },
  {
    id: "nothing-to-find", slug: "wpa2-handshake", kind: "reach", title: "Let them guess", task: "Choose a password so that the listener goes through the whole list and finds nothing, while your phone still gets in.",
    start: { ssid: "Mango Cafe", ap: "sunshine", phone: "sunshine", visit: 1, playing: false }, goals: [{ what: "The listener", is: "exactly", value: "found nothing" }, { what: "The phone", is: "exactly", value: "gets in" }],
    hint: "Change it on both sides, then let the listener guess.", solution: { ap: "copper violin after monsoon", phone: "copper violin after monsoon", playing: true }, because: "It is on no list, and it is too long for trying everything. Four words that do not belong together are easy to remember.",
  },
  {
    id: "old-tablet", slug: "hostapd", kind: "reach", title: "The old tablet", task: "An old tablet knows only 2.4 GHz and only WPA2. Bring it into the network without taking WPA3 away from the others.",
    start: { apName: "Mango Cafe", myName: "Mango Cafe", samePass: true, apKey: "SAE", myKey: "WPA-PSK", apMfp: 2, myMfp: 0, band: "a", only24: true }, goals: [{ what: "Steps passed", is: "at least", value: 4 }], rules: [{ set: "myKey", is: "exactly", value: "WPA-PSK" }, { set: "myMfp", is: "exactly", value: 0 }, { set: "only24", is: "exactly", value: true }, { set: "apMfp", is: "at least", value: 1 }],
    hint: "Three lines in hostapd.conf stand in the way. The log names them one after the other.", solution: { apKey: "both", apMfp: 1, band: "g" }, because: "The access point must send on 2.4 GHz, offer both methods, and use frame protection “if possible”. This is the mixed mode of many routers.",
  },
  {
    id: "hour-six", slug: "reading-logs", kind: "reach", title: "The sixth hour", task: "Find the lines that prove what is wrong in hour 6. Show no more than six lines, and name the trouble.",
    start: { log: 6, find: "", say: "" }, goals: [{ what: "Lines that fit", is: "at most", value: 6 }, { what: "Lines that fit", is: "at least", value: 1 }, { what: "Diagnosis", is: "exactly", value: "right" }], rules: [{ set: "log", is: "exactly", value: 6 }],
    hint: "Count by device first. Then read what the loudest one keeps doing.", solution: { find: "mismatch", say: "password" }, because: "One device writes 24 lines. Six of them say that its key does not match: a wrong password, tried again and again.",
  },
];
