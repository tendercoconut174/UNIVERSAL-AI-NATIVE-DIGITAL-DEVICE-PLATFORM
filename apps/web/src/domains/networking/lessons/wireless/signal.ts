import type { Lesson } from "../../../types.ts";

const chapter = "The signal";

export const SIGNAL: Lesson[] = [
  {
    slug: "decibels", title: "Decibels and dBm", chapter, minutes: 10, also: ["decibel", "db", "dbm", "milliwatt", "link budget", "logarithm", "rssi"],
    summary: "The unit in which all radio people count, and how to calculate with it in your head.",
    idea: {
      what: "A decibel is a way to write a factor as a small number that you can add and subtract. 10 dB means ten times as much, and −10 dB means a tenth.",
      problem: "An access point sends with 100 milliwatts. What arrives at your laptop is 0.00001 milliwatts. On the way it was divided by huge numbers several times. Nobody wants to calculate with so many zeros.",
      example: {
        say: "An access point sends 20 dBm. Follow the signal and only add and subtract:",
        table: { head: ["", "Decibels", "As a factor"], rows: [["sent", "20 dBm", "100 mW"], ["cable", "− 2", "÷ 1.6"], ["antenna", "+ 5", "× 3.2"], ["way and walls", "− 73", "÷ 20,000,000"], ["arrives", "− 50 dBm", "0.00001 mW"]] },
        then: "20 − 2 + 5 − 73 = −50. The left column took five seconds. The right one says the same.",
      },
      words: [
        { term: "dB", means: "a factor between two powers: 3 dB is about 2 times, 10 dB is 10 times, 20 dB is 100 times." },
        { term: "dBm", means: "a real power, compared with one milliwatt. 0 dBm is 1 mW, 20 dBm is 100 mW." },
        { term: "Minus", means: "in dB: it got weaker. In dBm: less than one milliwatt, not less than nothing." },
      ],
    },
    intuition: [
      "Think of floors in a very odd building. Each floor you go down, the rooms are ten times smaller. “I am on floor −5” is easy to say. The size of the room there, 0.00001 of the ground floor, is not.",
      "A **decibel** is a tenth of such a floor. Going up and down means adding and subtracting floors, although the rooms are multiplied and divided. Your ears work in a similar way: ten times the power does not sound ten times as loud.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "−30 dBm", v: 65, tone: "goal", note: "next to the box" }, { t: "−50 dBm", v: 45, tone: "goal", note: "same room" }, { t: "−67 dBm", v: 28, tone: "pos", note: "enough for calls" }, { t: "−80 dBm", v: 15, tone: "neg", note: "barely" }] }, say: "What a laptop hears in a home. Between the first and the last bar lies a factor of 100,000." },
    ],
    bench: "The way of a signal, calculated twice. On the left you multiply and divide, on the right you only add.",
    experiments: [
      { try: "Send 100 mW over a usual way.", set: { mw: "100", cable: 0, gain: 0, way: 70 }, see: "20 − 70 = −50 dBm. In watts that is 10 nanowatts, and still it is a strong signal for a laptop." },
      { try: "Double the power of the sender.", set: { mw: "200", cable: 0, gain: 0, way: 70 }, see: "Only 3 dB more. Twice the power sounds like a lot, but here it is hardly worth it." },
      { try: "Put a brick wall in the way (10 dB).", set: { mw: "100", cable: 0, gain: 0, way: 80 }, see: "−60 dBm, so ten times weaker. One wall eats more than doubling the power gives." },
      { try: "Use a long cable and a better antenna.", set: { mw: "100", cable: 6, gain: 6, way: 70 }, see: "Minus 6 and plus 6: nothing gained. A thin, long cable can cost more than a good antenna brings." },
    ],
    hood: [
      "**1. Compare two powers**: divide the new one by the old one.",
      "**2. Ask: how many times do I have to multiply by 10** to get there? That is the logarithm. For 1,000 it is 3.",
      "**3. Times 10**, and you have decibels: 30 dB.",
      "**4. For dBm, always compare with 1 milliwatt.**",
      "**5. Along the way, add all gains and subtract all losses.**",
      "Two numbers are enough to do it in your head: 10 dB is ten times, 3 dB is twice. So 13 dB is 10 × 2 = 20 times, and 7 dB is 10 ÷ 2 = 5 times.",
      "**About the bench.** Both columns are calculated separately, and they always meet at the end.",
    ],
    maths: [
      { say: "From a factor to decibels:", tex: "\\text{dB} = 10\\cdot\\log_{10}\\frac{P_2}{P_1}", where: [["P_1, P_2", "the power before and after"], ["\\log_{10}", "how many times 10 has to be multiplied: 1,000 gives 3"]] },
      { say: "And back:", tex: "\\frac{P_2}{P_1} = 10^{\\,\\text{dB}/10}", where: [["10^{\\,\\text{dB}/10}", "for 20 dB: 10² = 100"]] },
      { say: "Multiplying becomes adding, because of a rule for logarithms:", tex: "\\log(a\\cdot b) = \\log a + \\log b", where: [["a, b", "two factors on the way"]] },
    ],
    code: `import math
to_dbm = lambda mw: 10 * math.log10(mw)
to_mw = lambda dbm: 10 ** (dbm / 10)
print(to_dbm(100), round(to_dbm(200), 1))      # 20.0 23.0
print(20 - 2 + 5 - 73, to_mw(-50))             # -50 1e-05
# What does your own laptop hear?   iw dev wlan0 link | grep signal`,
    detail: {
      use: ["For everything about radio: power, antennas, cables, walls.", "To judge in your head whether a link can work.", "To read a Wi-Fi app or a log. They all speak in dBm."],
      avoid: ["Adding two dBm values. Two powers of 20 dBm together are 23 dBm, not 40.", "“Bars”. Every maker counts them differently."],
      mistakes: [
        { see: "“−80 is better than −60, because 80 is more.”", fix: "The minus counts. −60 is a hundred times stronger than −80." },
        { see: "You doubled the power and nothing changed.", fix: "That is 3 dB. Moving the box past one wall brings about 10." },
        { see: "Two apps show different numbers for the same place.", fix: "Receivers are not exact, and the signal swings by some dB. Compare only with the same device." },
      ],
      compare: { head: ["dB", "Factor"], rows: [["+ 3", "2 times"], ["+ 10", "10 times"], ["+ 20", "100 times"], ["− 3", "a half"], ["− 30", "a thousandth"]] },
    },
    practice: ["Three numbers are worth remembering for Wi-Fi at the laptop: −50 dBm is excellent, −67 dBm is the usual limit for calls, and below −80 dBm the link breaks again and again."],
    quiz: [
      { q: "How much is 13 dB as a factor?", options: ["13 times", "20 times", "130 times"], answer: 1, why: "13 = 10 + 3, so 10 times and then 2 times." },
      { q: "The signal goes from −50 to −70 dBm. What happened to the power?", options: ["It is a hundredth of what it was", "It fell by 40%", "It is a twentieth of what it was"], answer: 0, why: "20 dB less is 10 times 10 times less." },
    ],
    deeper: ["The name honours Alexander Graham Bell. A whole bel was too coarse, so people used tenths. For sound, decibels compare with the quietest tone that a person can hear. For antennas you meet dBi, which compares with an antenna that sends equally in all directions. The letter after dB always says what is compared."],
  },
  {
    slug: "radio-signal", title: "Wi-Fi signal, noise and distance", chapter, minutes: 13, also: ["snr", "path loss", "modulation", "wifi range", "noise floor", "fading", "multipath", "shannon"],
    summary: "Why Wi-Fi gets slower when you move away from the access point.",
    idea: {
      what: "The Wi-Fi signal is the radio power that reaches your device. How fast the link can be depends on how far this signal stands above the noise.",
      problem: "Next to the router a film loads at once. In the bedroom it stops all the time. The router is the same, the phone is the same. What is lost on the way, and why does that make the link slower and not only weaker?",
      example: {
        say: "The same phone at three places. Noise is always there, at about −88 dBm:",
        table: { head: ["Place", "Signal", "Above the noise", "Speed"], rows: [["same room, 5 m", "−48 dBm", "40 dB", "600 Mbit/s"], ["one wall, 8 m", "−64 dBm", "24 dB", "324 Mbit/s"], ["two walls, 12 m", "−80 dBm", "8 dB", "72 Mbit/s"]] },
        then: "The third column decides. With a small distance to the noise, the device has to speak slowly and clearly.",
      },
      words: [
        { term: "Noise", means: "random radio power that is always there, from heat and from other devices." },
        { term: "SNR", means: "signal-to-noise ratio: signal minus noise, in dB." },
        { term: "Symbol", means: "one short piece of the signal. The better the SNR, the more bits it can carry." },
        { term: "Path loss", means: "what is lost on the way, even without walls." },
      ],
    },
    intuition: [
      "Somebody reads you a story across a room. In a quiet library you understand every word from far away. At a party you have to stand close, or they have to speak slowly. What matters is not how loud the voice is, but how far it stands out from the noise.",
      "Wi-Fi is the same. The signal fades with distance and with every wall. The device measures how far it is above the noise and chooses how finely to speak. Close by, it packs 10 bits into each symbol. Far away, it uses 1, repeated for safety.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "sent: 100 mW", v: 20, tone: "goal", note: "20 dBm" }, { t: "minus the way", v: 47, tone: "neg", note: "at 1 metre, 5 GHz" }, { t: "minus one wall", v: 10, tone: "pos", note: "brick" }] }, say: "In decibels, losses are simply added up. That is why radio people use them." },
    ],
    bench: "The green line is the signal, the blue line the noise. The orange gap decides the speed.",
    experiments: [
      { try: "Stand 5 metres away on 5 GHz with no wall.", set: { band: "5", metres: 5, walls: 0, power: 20, mhz: 80 }, see: "The gap is 40 dB, and the finest way of speaking works: 600 Mbit/s with one antenna." },
      { try: "Walk to 12 metres, behind two walls.", set: { band: "5", metres: 12, walls: 2, power: 20, mhz: 80 }, see: "The gap shrinks to about 8 dB, and the speed to 72 Mbit/s. The signal is a thousand times weaker, and an eighth of the speed is left." },
      { try: "Stay there, but switch to 2.4 GHz with 20 MHz.", set: { band: "2.4", metres: 12, walls: 2, power: 20, mhz: 20 }, see: "Lower frequencies lose less, on the way and in the walls. The channel is only a quarter as wide, and still it is now faster: 103 Mbit/s." },
      { try: "On 5 GHz, try the narrow channel in the same place.", set: { band: "5", metres: 12, walls: 2, power: 20, mhz: 20 }, see: "A quarter of the width lets in a quarter of the noise. The gap grows by 6 dB, but there is less room to speak in. At the very edge, a narrow channel still works when a wide one has given up." },
    ],
    hood: [
      "**1. The access point sends**, usually with about 20 dBm.",
      "**2. The signal spreads out** and gets thinner with every metre.",
      "**3. Each wall takes its part**: a brick wall about 6 dB at 2.4 GHz and 10 dB at 5 GHz, concrete much more.",
      "**4. The receiver compares** what is left with the noise.",
      "**5. Sender and receiver choose the fastest way of speaking** that still works at this SNR. They change it many times a second.",
      "Echoes from the walls add up or cancel out. Therefore moving by a few centimetres can change the signal by 10 dB.",
      "**About the bench.** It uses a common model for indoor radio, typical values for brick walls, and the speeds of Wi-Fi 6 with one antenna. The SNR that each step needs varies by a few dB between devices. A download shows about half to two thirds of the link speed.",
    ],
    maths: [
      { say: "Indoors, a signal loses about 30 dB each time the distance grows by a factor of 10, and something for each wall:", tex: "S = P - L_1 - 30\\log_{10} d - \\textstyle\\sum \\text{walls}", where: [["P", "the power of the sender in dBm"], ["L_1", "the loss on the first metre, about 47 dB at 5 GHz"], ["d", "the distance in metres"]] },
      { say: "Heat makes noise everywhere. A wider channel lets more of it in:", tex: "N = -174 + 10\\log_{10} B + 7", where: [["B", "the width of the channel in hertz"], ["7", "what a usual receiver adds itself, in dB"]] },
      { say: "What counts is the gap between the two:", tex: "\\text{SNR} = S - N", where: [["S, N", "signal and noise in dBm"]] },
    ],
    code: `$ iw dev wlan0 link
	signal: -61 dBm
	rx bitrate: 432.4 MBit/s 80MHz HE-MCS 4 HE-NSS 2
$ iw dev wlan0 survey dump | grep -A1 'in use'    # the noise, if your card reports it
	noise: -95 dBm
$ watch -n 1 'iw dev wlan0 link | grep signal'       # walk around with the laptop`,
    detail: {
      use: ["To find a good place for the access point.", "To decide between a wider channel and more range.", "To tell a weak signal from a full channel. They need different cures."],
      avoid: ["More power as the first idea. The phone cannot shout back any louder.", "The signal alone. −60 dBm next to a loud neighbour can be worse than −70 in silence."],
      mistakes: [
        { see: "The signal is strong, and the link is slow.", fix: "Then it is not the distance. Look at the channel: who else is there?" },
        { see: "One room has no Wi-Fi at all, although it is near.", fix: "Something with metal is in the way: underfloor heating, a mirror, a fridge, reinforced concrete." },
        { see: "The router stands in a cupboard behind the television.", fix: "Put it in the open, high up, in the middle of the home." },
      ],
      compare: { head: ["Material", "2.4 GHz", "5 GHz"], rows: [["Wood, plasterboard", "3 dB", "4 dB"], ["Brick", "6 dB", "10 dB"], ["Concrete", "15 dB", "25 dB"], ["Metal", "nearly all", "nearly all"]] },
    },
    practice: ["A phone shows bars, but tools show dBm. Around −50 is excellent, −67 is enough for calls, and below −80 things get unreliable. If a room is bad, moving the access point past one wall helps more than any setting."],
    quiz: [
      { q: "The signal falls from −50 to −60 dBm. How much weaker is it?", options: ["A fifth", "Ten times", "Twice"], answer: 1, why: "10 dB are a factor of 10 in power." },
      { q: "Why does a wide channel reach less far?", options: ["It lets in more noise", "It uses more power", "Walls stop it"], answer: 0, why: "The same power is spread over more width, and the noise grows with the width." },
    ],
    deeper: ["Shannon's law sets the limit for any radio: $C = B\\log_2(1 + \\text{SNR})$. More width counts fully, more power only through the logarithm. That is why every generation of Wi-Fi asked for wider channels and not for more power."],
  },
  {
    slug: "antennas", title: "Antennas", chapter, minutes: 11, also: ["antenna gain", "dbi", "eirp", "omnidirectional", "directional antenna", "beamwidth", "dish", "panel antenna", "radiation pattern", "wifi amplifier"],
    summary: "How an antenna gives power a direction, and why it cannot make more of it.",
    idea: {
      what: "An antenna is the part that turns electric current into radio waves, and back. Its shape decides in which directions it sends.",
      problem: "Your access point hangs on the ceiling of the ground floor. In the room next to it Wi-Fi is fine. In the bedroom directly above, only four metres away, it is bad. Why?",
      example: {
        say: "A usual rod sends in a flat ring around itself, like a tyre. Compare the directions:",
        table: { head: ["Where you are", "Gain", "Compared with equal in all directions"], rows: [["same floor", "+2 dBi", "1.5 times"], ["45° up", "−1 dBi", "0.7 times"], ["straight above", "−21 dBi", "less than a 100th"]] },
        then: "Straight above the rod there is a hole. The bedroom is near, but it sits in this hole. Tilt the antenna, or put the box somewhere else.",
      },
      words: [
        { term: "Gain", means: "how much stronger an antenna sends in its best direction than equally in all directions." },
        { term: "dBi", means: "the unit for that. The i stands for “isotropic”, the same in all directions." },
        { term: "Lobe", means: "the direction in which most power goes." },
        { term: "EIRP", means: "sender plus gain minus cable. The law limits this number." },
      ],
    },
    intuition: [
      "Take a balloon with a fixed amount of air. If you press on it from above and below, it bulges at the sides. You did not add any air. You only moved it.",
      "An **antenna** does this with power. A long rod is a balloon pressed flat: it reaches further on its own floor and hardly at all upwards. A dish is a balloon squeezed into a thin finger. The reflector of a torch does the same with light.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "Short rod", v: 2, tone: "neg", note: "2 dBi, all around" }, { t: "Long rod", v: 5, tone: "neg", note: "5 dBi, a flat ring" }, { t: "Panel", v: 9, tone: "pos", note: "9 dBi, half a room" }, { t: "Dish", v: 21, tone: "goal", note: "21 dBi, a narrow beam" }] }, say: "The higher the gain, the smaller the area that is served." },
    ],
    bench: "An antenna, seen from the side. The green shape shows how strongly it sends in each direction. Move the phone around it.",
    experiments: [
      { try: "Stand on the same floor as a short rod.", set: { kind: "rod", angle: 0 }, see: "2 dBi. The same holds behind it and to its sides, because the ring goes all the way round." },
      { try: "Go straight above it.", set: { kind: "rod", angle: 90 }, see: "−21 dBi. The phone stands in the hole of the ring." },
      { try: "Buy a longer rod and stand a little higher.", set: { kind: "tall", angle: 45 }, see: "On the box it says 5 dBi. Here it is −16 dBi, far worse than with the short rod. In a house with three floors, the “better” antenna is worse." },
      { try: "Take a dish and aim it badly, by 20 degrees.", set: { kind: "dish", angle: 20 }, see: "In its beam it has 21 dBi, and next to it only 2. A dish joins two houses. For a home it is useless." },
    ],
    hood: [
      "**1. Current swings up and down in the metal**, billions of times a second, and waves go off.",
      "**2. Along the rod itself hardly anything leaves.** Most goes off to the sides.",
      "**3. Several rods in a row, or a reflector, make the waves add up** in one direction and cancel out in others.",
      "**4. The sum over all directions stays the same.** What is gained in one is missing in another.",
      "**5. The same shape counts for receiving.** So a better antenna helps in both directions, while more power helps only one.",
      "**6. The size follows from the wave.** At 2.4 GHz a wave is 12.5 cm long, and at 5 GHz about 6 cm. So antennas for higher bands are smaller.",
      "**About the bench.** The shapes are simple formulas, scaled so that the total power is equal for all. Real antennas have more small bumps.",
    ],
    maths: [
      { say: "The gain compares the best direction with the mean over all directions:", tex: "G = 10\\log_{10}\\frac{P_{\\text{best}}}{P_{\\text{mean}}}", where: [["P_{\\text{best}}", "the power in the strongest direction"], ["P_{\\text{mean}}", "the power if it went equally everywhere"]] },
      { say: "What leaves the antenna is limited by law. In Europe it is 20 dBm at 2.4 GHz:", tex: "\\text{EIRP} = P_{\\text{sender}} + G_{\\text{antenna}} - L_{\\text{cable}}", where: [["L_{\\text{cable}}", "the loss in the cable, in dB"]] },
      { say: "The length of a wave:", tex: "\\lambda = \\frac{300}{f}\\ \\text{metres}", where: [["f", "the frequency in MHz. 300 ÷ 2,437 = 0.123 m"]] },
    ],
    code: `import numpy as np
# The gain of a rod: its best direction against the mean over the whole sphere
up = np.linspace(-np.pi / 2, np.pi / 2, 10001)
power = np.cos(up) ** 2                               # nothing leaves along the rod
mean = np.trapezoid(power * np.cos(up), up) / np.trapezoid(np.cos(up), up)
print(round(10 * np.log10(power.max() / mean), 2))    # 1.76 dBi`,
    detail: {
      use: ["A short rod for a home on one floor.", "A panel at the end of a long hall or on the wall of a yard.", "A dish or a narrow panel to join two buildings."],
      avoid: ["A strong antenna with the old high power. Together they may break the law, so lower the power.", "Amplifiers. They lift the noise as well, and the phone's way back stays as weak as before."],
      mistakes: [
        { see: "All rods point straight up, and upstairs is bad.", fix: "Tilt one of them to the side. Its ring then stands upright." },
        { see: "An access point for the ceiling lies on a shelf.", fix: "It sends downwards like a lamp. On a shelf it lights up the floor below." },
        { see: "A new antenna with a long cable is worse than the old one.", fix: "Thin cable loses about 1 dB per metre at 5 GHz. Move the whole box, not only the antenna." },
      ],
      compare: { head: ["Antenna", "Serves", "Typical gain"], rows: [["Rod", "all around, one floor", "2 to 5 dBi"], ["Built-in, ceiling", "the room below", "3 to 5 dBi"], ["Panel", "one side", "8 to 14 dBi"], ["Dish", "one point", "20 to 30 dBi"]] },
    },
    practice: ["Modern access points hide several small antennas inside. They can also shift the timing of each, so that the waves add up exactly at your phone (**beamforming**). It works like a panel that turns to you by itself, and it brings about 3 dB."],
    quiz: [
      { q: "An antenna has 6 dBi. Does it send more power than one with 2 dBi?", options: ["Yes, 4 dB more power leaves the antenna in total", "No, it sends the same power in fewer directions", "Yes, the antenna adds power from its own supply"], answer: 1, why: "An antenna has no power supply of its own. It can only give a direction." },
      { q: "Why does a better antenna at the access point help the phone's weak signal as well?", options: ["It also hears better in that direction", "It makes the phone send louder", "It repeats the phone's signal"], answer: 0, why: "The shape is the same for sending and receiving." },
    ],
    deeper: ["Waves also have a direction in which they swing, up and down or from side to side (**polarisation**). If the antennas at both ends do not agree, up to 20 dB can be lost. In a room the echoes mix everything, so you hardly notice. Between two houses it matters. This can also be put to use: two streams that swing in different directions do not disturb each other."],
  },
];
