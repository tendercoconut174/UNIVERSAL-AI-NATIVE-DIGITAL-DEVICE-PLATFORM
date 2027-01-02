import type { Lesson } from "../../../types.ts";

const chapter = "Where the speed comes from";

export const SPEED: Lesson[] = [
  {
    slug: "qam", title: "QAM: many bits in one signal", chapter, minutes: 11, also: ["quadrature amplitude modulation", "constellation", "1024-qam", "4096-qam", "ofdm", "mcs", "symbol", "coding rate", "bpsk", "qpsk", "subcarrier"],
    summary: "How a radio puts ten bits into one wave, and why that works only close by.",
    idea: {
      what: "QAM is a way to put several bits into one short piece of a radio wave. The sender picks one of many agreed points, and the receiver finds out which one it was.",
      problem: "A radio wave can be on or off. That is one bit at a time, and much too slow. But making the pieces shorter takes more width, and width is scarce. How can one piece carry more than a yes or a no?",
      example: {
        say: "Sender and receiver agree on a pattern of points. Each point stands for some bits:",
        table: { head: ["Pattern", "Points", "Bits in one piece"], rows: [["QPSK", "4", "2"], ["16-QAM", "16", "4"], ["256-QAM", "256", "8"], ["1024-QAM", "1,024", "10"]] },
        then: "With 1,024 points, one piece carries ten times as much as on and off. But the points lie so close together that a little noise is enough to mistake one for its neighbour.",
      },
      words: [
        { term: "Symbol", means: "one short piece of the wave. In Wi-Fi 6 it lasts 13.6 millionths of a second." },
        { term: "Strength and phase", means: "how high the wave goes, and where in its swing it begins. Together they give a point on a map." },
        { term: "Noise", means: "random power that pushes the point away from where it was sent." },
        { term: "MCS", means: "a number in Wi-Fi tools for the pattern and the protection used. 0 is the slowest." },
      ],
    },
    intuition: [
      "You throw a ball at a wall with fields painted on it, and your friend reads which field you hit. With four large fields you never miss, but each throw says little. With 1,024 tiny fields each throw says a lot, if your hand is steady.",
      "Noise is the shaking of your hand. Near the access point it hardly shakes, and **QAM** can use tiny fields. Far away it shakes a lot, and only large fields work. The devices choose the size of the fields again and again.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "10 bits", s: "1011001110", tone: "neg" }, { t: "Pick a point", s: "one of 1,024", tone: "goal" }, { t: "Through the air", s: "noise moves it", tone: "pos" }, { t: "Nearest point", s: "gives back 10 bits", tone: "goal" }] }, say: "If the noise moves the point past the border of its field, the bits are wrong." },
    ],
    bench: "1,500 symbols, as the receiver sees them. Every field belongs to one point. Red dots landed in the wrong field.",
    experiments: [
      { try: "Send 16 points with a good signal.", set: { bits: "4", snr: 25, seed: 1 }, see: "16 clean clouds, and nothing is read wrongly. There is much empty space, so a finer pattern would fit." },
      { try: "Take 256 points at the same signal.", set: { bits: "8", snr: 25, seed: 1 }, see: "Twice the bits, but about 9% land in the wrong field. A radio would now use 64 points, or add protection." },
      { try: "Go near the access point, with 40 dB.", set: { bits: "8", snr: 40, seed: 1 }, see: "All clean. The pattern did not change, only the noise got smaller." },
      { try: "Try 1,024 points far away.", set: { bits: "10", snr: 15, seed: 1 }, see: "More than nine out of ten are wrong. The finest pattern is worth nothing here, and four points would arrive without a mistake." },
    ],
    hood: [
      "**1. The channel is cut into many narrow tones**: 980 for data in 80 MHz. Each carries its own symbol at the same time. This is called **OFDM**.",
      "**2. For each tone, the sender takes the next bits**, for example 10 of them.",
      "**3. It looks up the point** that stands for these bits, and sends the wave with this strength and phase.",
      "**4. The receiver measures strength and phase**, and takes the nearest point.",
      "**5. Extra bits repair small mistakes.** With a rate of 5/6, one bit in six is only there for protection.",
      "**6. If too much goes wrong, both change to a coarser pattern.** They try out finer ones from time to time.",
      "**About the bench.** It shows one tone without the extra bits. The noise is random and has the strength that you set.",
    ],
    maths: [
      { say: "With $M$ points, one symbol carries:", tex: "b = \\log_2 M", where: [["M", "the number of points"], ["b", "bits: 256 points give 8, because 2⁸ = 256"]] },
      { say: "At the same total power, the distance between neighbours shrinks with the number of points per side:", tex: "d = \\sqrt{\\frac{6}{M-1}}", where: [["d", "the distance between two points, if the mean power is 1"]] },
      { say: "Two bits more need four times as many points, and so about four times the signal:", tex: "+2\\ \\text{bits} \\;\\Leftrightarrow\\; +6\\ \\text{dB}", where: [["6\\ \\text{dB}", "a factor of 4"]] },
    ],
    code: `import numpy as np
rng = np.random.default_rng(1)
def wrong(points, snr_db, n=20000):
    side = int(points ** 0.5); gap = (6 / (points - 1)) ** 0.5
    sent = rng.integers(0, side, (n, 2))
    noise = (10 ** (-snr_db / 10) / 2) ** 0.5
    got = (sent - (side - 1) / 2) * gap + rng.normal(0, noise, (n, 2))
    read = np.clip(np.round(got / gap + (side - 1) / 2), 0, side - 1)
    return (read != sent).any(1).mean()
for points in [16, 64, 256, 1024]: print(points, round(wrong(points, 25), 3))`,
    detail: {
      use: ["To read the numbers in a Wi-Fi tool: MCS 11 is 1024-QAM, MCS 0 is the most careful.", "To see why a new device brings nothing behind two walls.", "The same method is in DSL, cable internet, mobile networks and digital television."],
      avoid: ["Fixing the pattern by hand. The devices choose it better, many times a second.", "Paying for 4096-QAM if your devices are not in the same room as the access point."],
      mistakes: [
        { see: "The link speed jumps up and down all the time.", fix: "That is normal. The device tries which pattern works right now." },
        { see: "The signal is good, but the MCS stays low.", fix: "Look for noise or interference. The distance to the noise counts, not the signal." },
        { see: "One device is always slower than others in the same place.", fix: "Compare the antennas and streams. A cheap device has one, a laptop has two." },
      ],
      compare: { head: ["Pattern", "Bits", "Needs about"], rows: [["QPSK", "2", "8 dB"], ["16-QAM", "4", "14 dB"], ["64-QAM", "6", "21 dB"], ["256-QAM", "8", "29 dB"], ["1024-QAM", "10", "35 dB"], ["4096-QAM", "12", "40 dB"]] },
    },
    practice: ["From 1024-QAM to 4096-QAM, the step that Wi-Fi 7 advertises, is 12 bits instead of 10. That is 20% more, and only within a few metres. From one wall away, all generations use the same patterns."],
    quiz: [
      { q: "You go from 64 to 256 points. How many more bits per symbol is that?", options: ["2 more bits", "4 times as many bits", "192 more bits"], answer: 0, why: "64 points carry 6 bits, 256 carry 8." },
      { q: "Why does a phone far away use only 4 points?", options: ["To save battery when the signal is weak anyway", "Its fields must be larger than the noise", "To leave more room for nearer phones to send"], answer: 1, why: "With large fields a pushed point still lands in the right one." },
    ],
    deeper: ["Why so many narrow tones and not one wide one? Echoes. A signal that bounces off a wall arrives a little later. If symbols are very short, the echo of one falls into the next. With a thousand tones side by side, each symbol may last a thousand times longer, and the echo only touches its first moment. Between symbols there is a small pause for exactly that (**guard interval**)."],
  },
  {
    slug: "mimo", title: "MIMO: several antennas at once", chapter, minutes: 12, also: ["mimo", "mu-mimo", "spatial streams", "2x2", "4x4", "beamforming", "spatial multiplexing", "diversity", "channel matrix", "zero forcing"],
    summary: "How two signals can use the same channel at the same time, and how they are pulled apart.",
    idea: {
      what: "MIMO is a way to send several streams of data at the same time and on the same channel, with several antennas on both sides.",
      problem: "Two people who talk at once cannot be understood. In the same way, two signals on one channel are only noise for each other. So how can a phone with two antennas be twice as fast as one with a single antenna?",
      example: {
        say: "The access point sends two numbers at once, x and y. Each antenna of the phone hears a different mixture:",
        table: { head: ["Antenna", "Hears", "Measures"], rows: [["1", "x + 0.3·y", "0.7"], ["2", "0.5·x + y", "−0.5"]] },
        then: "Two equations with two unknowns. The solution is x = 1 and y = −1. Both numbers were sent at the same moment, and both arrived.",
      },
      words: [
        { term: "Stream", means: "one of several rows of data that travel at the same time." },
        { term: "2 × 2", means: "two antennas that send and two that receive." },
        { term: "Channel", means: "here: how strongly each sending antenna reaches each receiving one." },
        { term: "Echo", means: "a signal that arrives by way of a wall. Here it helps." },
      ],
    },
    intuition: [
      "You close your eyes at a party, and two people speak at once. You can still follow one of them, because you have two ears. The voice from the left reaches the left ear first and louder. Your brain uses this difference to pull the voices apart.",
      "**MIMO** calculates what your brain does. It works only if the two ways to the ears are different. If both people stand side by side far away in a field, your ears hear the same mixture twice, and one equation is missing.",
    ],
    picture: [
      { d: { kind: "net", layers: [{ n: 2, name: "sends" }, { n: 2, name: "receives" }, { n: 2, name: "solved" }] }, say: "Every antenna hears every other one. The mixture is solved like a small system of equations." },
    ],
    bench: "Each arrow shows how one stream arrives at the two antennas of the phone. The more the arrows differ, the easier it is to pull the streams apart.",
    experiments: [
      { try: "Two streams in a room with many echoes.", set: { streams: "2", angle: 90, snr: 40 }, see: "1,202 Mbit/s, twice as much as with one stream. Same channel, same total power." },
      { try: "Take the phone out into an open field.", set: { streams: "2", angle: 5, snr: 40 }, see: "Both arrows point nearly the same way. Pulling them apart lifts the noise so much that two streams are worse than one." },
      { try: "Use one stream there.", set: { streams: "1", angle: 5, snr: 40 }, see: "601 Mbit/s. Both antennas now work on the same data, and that makes the signal 3 dB stronger. Your phone changes over by itself." },
      { try: "Stay in the room, but move far away.", set: { streams: "2", angle: 90, snr: 10 }, see: "With a weak signal, two streams are slower than one. Each has only half of the power, and there was little to begin with." },
    ],
    hood: [
      "**1. The access point sends known signals first**, from each antenna in turn.",
      "**2. The phone measures** how strongly each one reaches each of its antennas. These four numbers are the channel.",
      "**3. Then both streams are sent at once.**",
      "**4. Each antenna of the phone hears a mixture.**",
      "**5. The phone solves the equations** and gets back both streams, for every tone and every symbol.",
      "**6. If the channel is too bad for two streams**, both sides go back to one and use the second antenna to make it stronger.",
      "**About the bench.** It has two antennas on each side and describes the channel by one angle. Real channels have more numbers, but the angle shows what matters: how different the two ways are.",
    ],
    maths: [
      { say: "What the antennas hear, written as a matrix:", tex: "\\begin{pmatrix} r_1 \\\\ r_2 \\end{pmatrix} = \\begin{pmatrix} h_{11} & h_{12} \\\\ h_{21} & h_{22} \\end{pmatrix} \\begin{pmatrix} x \\\\ y \\end{pmatrix}", where: [["r_1, r_2", "what antennas 1 and 2 hear"], ["h_{12}", "how strongly stream 2 reaches antenna 1"], ["x, y", "what was sent"]] },
      { say: "The phone turns the matrix around:", tex: "\\begin{pmatrix} x \\\\ y \\end{pmatrix} = H^{-1}\\begin{pmatrix} r_1 \\\\ r_2 \\end{pmatrix}", where: [["H^{-1}", "the inverse of the matrix. It exists only if the ways differ"]] },
      { say: "If the ways differ by an angle $\\alpha$, the noise grows by:", tex: "\\frac{1}{\\sin^2\\alpha}", where: [["\\alpha", "90° costs nothing, 20° costs a factor of 8.5, or 9 dB"]] },
    ],
    code: `import numpy as np
H = np.array([[1.0, 0.3],            # how each stream reaches each antenna
              [0.5, 1.0]])
sent = np.array([1.0, -1.0])
heard = H @ sent
print(heard)                         # [ 0.7 -0.5]
print(np.linalg.solve(H, heard))     # [ 1. -1.]`,
    detail: {
      use: ["Automatically, in every device with two or more antennas.", "To choose hardware: a laptop with 2 × 2 is about twice as fast as a gadget with 1 × 1."],
      avoid: ["An access point with eight antennas for a few phones with two. Each phone still gets at most two streams.", "Judging by the number of rods on the box. Some are only decoration."],
      mistakes: [
        { see: "A router “4 × 4” is no faster for your phone.", fix: "The phone has two antennas, and the smaller number counts." },
        { see: "Between two houses, the link uses only one stream.", fix: "There are no echoes on the way. Use antennas whose waves swing in different directions." },
        { see: "A phone falls to one stream when you hold it.", fix: "Your hand covers one of its antennas." },
      ],
      compare: { head: ["Antennas used for", "Helps", "Best where"], rows: [["More streams", "speed", "near, with echoes"], ["The same stream twice", "reach", "far away"], ["Aiming (beamforming)", "reach", "in the middle"]] },
    },
    practice: ["With several antennas an access point can also serve several phones at the same moment, each with its own stream (**MU-MIMO**). It shapes the signals so that each phone hears its own and hardly the others. In a home this happens rarely, because the phones must be in different directions and want data at the same time."],
    quiz: [
      { q: "Why do echoes help MIMO?", options: ["They make the ways of the streams different", "They make the signal louder at both of the antennas", "They remove the noise that the walls would add"], answer: 0, why: "Different ways give different equations, and only then can they be solved." },
      { q: "The access point has 4 antennas, the phone 2. How many streams can the phone get?", options: ["4", "2", "8"], answer: 1, why: "Two antennas give two equations, enough for two unknowns." },
    ],
    deeper: ["Before MIMO, echoes were the enemy of radio engineers. In 1996 Gerard Foschini showed that a room full of echoes can carry more than an empty field, and that it grows with the number of antennas. All modern Wi-Fi and mobile networks are built on that. The calculation has to be repeated all the time: when you walk through the room, the four numbers change within a hundredth of a second."],
  },
  {
    slug: "wifi-generations", title: "Wi-Fi 4 to Wi-Fi 7: what makes it fast", chapter, minutes: 11, also: ["802.11n", "802.11ac", "802.11ax", "802.11be", "802.11bn", "wifi 6", "wifi 7", "wifi 8", "multi-link operation", "mlo", "link speed"],
    summary: "What the generations of Wi-Fi mean, and where their speed comes from.",
    idea: {
      what: "Wi-Fi 4 to Wi-Fi 7 are generations of the same standard. Each new one is faster because it turns the same four knobs a little further.",
      problem: "The box in the shop says 9,600 Mbit/s. At home your phone shows 1,200, and a download runs at 700. Is the box broken, or is somebody lying?",
      example: {
        say: "The number on the box is a product. Here is the one of your phone, with Wi-Fi 6:",
        table: { head: ["Knob", "Your phone", "On the box"], rows: [["Tones (width)", "980 (80 MHz)", "1,960 (160 MHz)"], ["Bits per tone", "10", "10"], ["Streams", "2", "8"], ["Result", "1,201 Mbit/s", "9,608 Mbit/s"]] },
        then: "The box assumes twice the width and four times as many antennas. No phone has them. And from 1,201 about a third to a half goes into waiting and confirming.",
      },
      words: [
        { term: "Wi-Fi 6", means: "a simple name for the standard 802.11ax. Wi-Fi 7 is 802.11be." },
        { term: "Tone", means: "one of the many narrow parts of a channel that are used at the same time." },
        { term: "Link speed", means: "the speed on the air, before pauses and repeats are taken off." },
        { term: "Multi-link", means: "Wi-Fi 7 uses two bands at the same time." },
      ],
    },
    intuition: [
      "A parcel service wants to deliver more. It can build a wider road, pack each van tighter, let more vans drive side by side, or cut the pauses between them. More has never been invented.",
      "Every generation of Wi-Fi turns the same four knobs: **wider** channels, **more bits** in each signal, **more streams** through more antennas, and less time wasted. The number on the box assumes that all four are at their maximum, at one metre distance, with nobody else there.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Tones", s: "width of the channel", tone: "goal" }, { t: "× bits per tone", s: "needs a clean signal", tone: "pos" }, { t: "× streams", s: "antennas", tone: "neg" }, { t: "÷ time", s: "of one symbol" }] }, say: "A channel is cut into many narrow tones that are sent at the same time. This is called OFDM." },
    ],
    bench: "The same four factors for all generations, at your settings.",
    experiments: [
      { try: "Stand close to a good access point.", set: { gen: "6", mhz: 80, streams: 2, snr: 38 }, see: "1.2 Gb/s, as printed on many phones. Wi-Fi 7 is no faster here, because 4096-QAM needs an even cleaner signal." },
      { try: "Go into the next room.", set: { gen: "6", mhz: 80, streams: 2, snr: 22 }, see: "The speed halves, and all generations from 5 on lie close together. Behind a wall, a new device brings less than a better place for the access point." },
      { try: "Give Wi-Fi 7 everything.", set: { gen: "7", mhz: 320, streams: 16, snr: 50 }, see: "46 Gb/s, the number from the advertisements. No device with 16 antennas can be bought. A phone has two." },
      { try: "Use what a phone can do, with 320 MHz.", set: { gen: "7", mhz: 320, streams: 2, snr: 38 }, see: "4.8 Gb/s. The width makes the difference. There is room for it only in the 6 GHz band, and where that band is closed or partly closed by law, much of the gain is lost." },
    ],
    hood: [
      "**1. Take the width.** It gives the number of tones that carry data.",
      "**2. Take the pattern** that the signal allows. It gives the bits per tone.",
      "**3. Take off the share for protection**, for example one bit in six.",
      "**4. Multiply by the number of streams** that both sides can use.",
      "**5. Divide by the time of one symbol.** That is the link speed.",
      "**6. A download shows less**: pauses, announcements and confirmations take their share, and all devices on the channel divide the rest.",
      "**About the bench.** It uses the real numbers of the standards. The signal that each pattern needs is a typical value.",
    ],
    maths: [
      { say: "The link speed, with $N$ tones for data, $b$ bits per tone, a share $r$ that is data and not protection, $s$ streams and the time $T$ of a symbol:", tex: "R = \\frac{N\\cdot b\\cdot r\\cdot s}{T}", where: [["N", "tones for data"], ["b", "bits per tone"], ["r", "the share that is data, such as 5/6"], ["s", "streams"], ["T", "the time of one symbol: 3.6 or 13.6 µs"]] },
      { say: "Wi-Fi 6 with 80 MHz, 1024-QAM and two streams:", tex: "\\frac{980\\cdot 10\\cdot \\frac56\\cdot 2}{13.6\\,\\mu\\text{s}} = 1201\\ \\text{Mb/s}", where: [["\\mu\\text{s}", "a millionth of a second. Bits per µs are the same as Mbit/s"]] },
    ],
    code: `tones = {20: 234, 40: 468, 80: 980, 160: 1960, 320: 3920}     # Wi-Fi 6 and 7
speed = lambda mhz, bits, streams: tones[mhz] * bits * 5 / 6 * streams / 13.6
print(round(speed(80, 10, 2)))       # 1201   a phone with Wi-Fi 6
print(round(speed(160, 10, 8)))      # 9608   the number on the box
print(round(speed(320, 12, 2)))      # 5765   a phone with Wi-Fi 7, one metre away`,
    detail: {
      use: ["To compare devices by width and streams, and not by the number on the box.", "Wi-Fi 6 or newer where many devices are active at the same time."],
      avoid: ["A new router as the cure for a bad place. Behind two walls all generations are about equal.", "Buying Wi-Fi 7 for the 6 GHz band before you know what your country allows."],
      mistakes: [
        { see: "The new router is no faster than the old one.", fix: "Your devices are still the old ones, or the line of your provider is the narrowest part." },
        { see: "A test shows 940 Mbit/s and never more.", fix: "The cable port of the router has 1 Gbit/s. Look for one with 2.5." },
        { see: "An old printer makes everything slow.", fix: "Move it to the 2.4 GHz band, and keep 5 GHz for new devices." },
      ],
      compare: { head: ["Name", "Year", "New"], rows: [["Wi-Fi 4", "2009", "several streams, 40 MHz"], ["Wi-Fi 5", "2013", "80 and 160 MHz, 256-QAM"], ["Wi-Fi 6", "2021", "1024-QAM, OFDMA"], ["Wi-Fi 7", "2024", "320 MHz, two bands at once"]] },
    },
    practice: ["Wi-Fi 6E is Wi-Fi 6 in the 6 GHz band, where there are no old devices. The main novelty of Wi-Fi 7 is **multi-link**: a device uses two bands at the same time, or changes over at once if one is busy. This makes calls steadier. Wi-Fi 8 is expected around 2028 and does not aim at higher speed at all, but at links that hold: fewer gaps, less delay, access points that arrange things among themselves."],
    quiz: [
      { q: "Which change helps a phone two rooms away the most?", options: ["An access point with 4096-QAM", "An access point nearer to the phone", "A wider channel on it"], answer: 1, why: "The finest patterns need 40 dB above the noise. Two rooms away, there is not half of that." },
      { q: "Why does Wi-Fi 7 need the 6 GHz band for its highest speed?", options: ["Only there is room for channels of 320 MHz", "The signal goes further there", "It sends with much more power there"], answer: 0, why: "It reaches rather less far. But the 5 GHz band has no place for such a wide channel." },
    ],
    deeper: ["The years in the table are those of the finished standards. Devices often came a year or two earlier. Every access point still understands the older generations, back to devices from 1999 in the 2.4 GHz band. That is a great strength and a burden: each message has to begin with a part that old devices can read, so that they know when to be quiet."],
  },
];
