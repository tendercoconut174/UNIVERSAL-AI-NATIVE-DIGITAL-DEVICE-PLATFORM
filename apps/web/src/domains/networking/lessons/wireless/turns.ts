import type { Lesson } from "../../../types.ts";

const chapter = "Sharing the air";

export const TURNS: Lesson[] = [
  {
    slug: "sharing-the-air", title: "CSMA/CA: taking turns on the air", chapter, minutes: 13, also: ["csma/ca", "collision", "backoff", "contention window", "wifi congestion", "wmm", "edca", "carrier sense", "random access"],
    summary: "The rules that stop devices from talking over each other.",
    idea: {
      what: "CSMA/CA is the rule by which Wi-Fi devices take turns: listen first, wait a random time, and send only if it is still quiet.",
      problem: "Twenty phones share one channel. If two send at the same moment, both messages are destroyed. Nobody hands out turns, and a radio cannot hear others while it is sending. How do they avoid talking over each other?",
      example: {
        say: "Three phones want to send. The air has just become quiet, and each draws a number:",
        table: { head: ["Phone", "Draws", "What happens"], rows: [["A", "7", "counts 7, 6, 5, 4, then stops: somebody sends"], ["B", "3", "reaches 0 first and sends"], ["C", "11", "counts down to 8 and stops"]] },
        then: "When B is done, A goes on from 4 and C from 8. A is next. If A and C had drawn the same number, both would send at once, and both would have to try again.",
      },
      words: [
        { term: "Collision", means: "two devices send at the same time, and neither can be understood." },
        { term: "Backoff", means: "the random waiting time that is counted down." },
        { term: "Window", means: "the range from which the number is drawn, at first 0 to 15." },
        { term: "Acknowledgement", means: "a tiny “got it” after each message. If it is missing, the message is sent again." },
      ],
    },
    intuition: [
      "People around a table all want to speak, and nobody leads the talk. When it is quiet, two begin at once, and nobody understands anything. So they agree: when it gets quiet, each silently counts down from a number they made up. Whoever reaches zero first may speak.",
      "Wi-Fi works like this, because a radio cannot listen while it sends. It cannot notice a **collision**, so it tries to avoid one. If it goes wrong anyway, the next number is drawn from a range twice as large.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Wait for silence" }, { t: "Draw a number", tone: "neg" }, { t: "Count down", s: "stop while others send" }, { t: "Send", tone: "goal" }], back: "no acknowledgement: draw from twice the range" }, say: "Nobody hands out turns. Order comes from chance alone." },
    ],
    bench: "Each square is a moment of 9 microseconds. Every station always has something to send.",
    experiments: [
      { try: "Let 5 stations share the air.", set: { n: 5, window: 16, hidden: false, playing: true }, see: "About a quarter of the frames are lost, but nearly 80% of the time is still used well, because each loser draws again at once." },
      { try: "Let 20 stations share it.", set: { n: 20, window: 16, hidden: false, playing: true }, see: "Now nearly every second frame is lost. And each station gets less than a quarter of what it had with 5: the air is shared, however fast the link." },
      { try: "Give the 20 a range of 128.", set: { n: 20, window: 128, hidden: false, playing: true }, see: "The losses fall to about a fifth, and more time is used well. With so many stations, it pays to be patient." },
      { try: "Take 4 stations in two groups that cannot hear each other.", set: { n: 4, window: 16, hidden: true, playing: true }, see: "Everybody listens carefully, and still more than half of the frames are lost. Listening only helps if you can hear the others. This is the **hidden station**." },
    ],
    hood: [
      "**1. Listen.** If somebody is sending, wait until it is over, and a short moment longer.",
      "**2. Draw a random number** from the window.",
      "**3. Count down**, one step every 9 millionths of a second. If somebody else begins, stop and keep the number.",
      "**4. At zero, send.**",
      "**5. Wait for the acknowledgement.** It comes 16 millionths of a second later.",
      "**6. If it does not come, double the window** and draw again. After seven tries the message is given up.",
      "**7. If it comes, go back to the small window.**",
      "**About the bench.** It plays every moment for every station by these rules. A frame lasts 24 moments here. Pauses between frames and acknowledgements are left out.",
    ],
    maths: [
      { say: "With $n-1$ others who each draw from $W$ numbers, somebody draws the same as you with a chance of:", tex: "1 - \\Big(1 - \\frac1W\\Big)^{n-1}", where: [["n", "the number of stations"], ["W", "the size of the window. With 16 and 5 stations it is 23%"]] },
      { say: "After each collision, the range doubles up to a limit:", tex: "W \\leftarrow \\min(2W,\\ 1024)", where: [["\\leftarrow", "becomes"], ["1024", "the largest window"]] },
      { say: "A large range avoids collisions but wastes time with waiting. The best range grows with the number of stations." , tex: "W_{best} \\propto n", where: [["\\propto", "grows in step with"]] },
    ],
    code: `import random
def turn(stations, window):                     # who reaches zero first?
    draw = [random.randrange(window) for _ in range(stations)]
    return draw.count(min(draw)) > 1            # two with the same lowest number
random.seed(1)
for n in [2, 5, 20]:
    print(n, sum(turn(n, 16) for _ in range(10000)) / 10000)`,
    detail: {
      use: ["To understand why Wi-Fi gets slow with many people although the signal is perfect.", "To plan a hall: more access points on different channels, each with fewer people."],
      avoid: ["More access points on the same channel. They only join the queue.", "Repeaters in a full channel. They send everything twice."],
      mistakes: [
        { see: "In a lecture hall Wi-Fi stands still when the break begins.", fix: "Too many stations on one channel. Spread them over more channels and lower the power." },
        { see: "Calls stutter while somebody downloads.", fix: "Switch on WMM. Calls then draw from a smaller range and win more often." },
        { see: "An app shows a channel use of 80%, and nobody is downloading.", fix: "Beacons of many networks and old, slow rates fill the air. Fewer names and no rates under 12 Mbit/s help." },
      ],
      compare: { head: ["Way", "Who decides", "Used by"], rows: [["CSMA/CA", "chance", "Wi-Fi"], ["CSMA/CD", "chance, stops at a collision", "old Ethernet"], ["Fixed plan", "the base station", "mobile networks"]] },
    },
    practice: ["Every network name that an access point offers sends its own beacons, ten times a second, at the slowest rate. With five names on five access points in one channel, a good part of the air is gone before anybody has sent a byte. Three names are enough for nearly every place."],
    quiz: [
      { q: "Why does Wi-Fi not simply stop when it notices a collision, as old Ethernet did?", options: ["It cannot hear others while it sends", "It would cost too much power", "Collisions do not destroy packets"], answer: 0, why: "Its own signal at the antenna is about a billion times louder than anybody else's." },
      { q: "Twice as many stations want to send. What happens to the share of each?", options: ["It stays the same", "It is about half", "It falls by more than half"], answer: 2, why: "The air is divided among twice as many, and more of it is lost to collisions." },
    ],
    deeper: ["Priority on Wi-Fi is only a matter of chance. Calls draw from 0 to 3 and downloads from 0 to 15, so calls usually win. But if many calls share a channel, their small range makes them collide with each other all the time. This is why an access point can carry fewer calls than you would expect from its speed."],
  },
  {
    slug: "hidden-station", title: "Hidden stations (RTS and CTS)", chapter, minutes: 10, also: ["hidden node", "hidden terminal", "rts/cts", "rts threshold", "exposed node", "network allocation vector", "nav", "virtual carrier sense"],
    summary: "Why listening is not enough when two devices cannot hear each other, and what helps.",
    idea: {
      what: "A hidden station is a device that the access point can hear but you cannot. So you do not know when it is sending.",
      problem: "Anna sits at one end of the house, Ben at the other, and the router stands in the middle. Both have a good signal. But when both use the network, it gets terribly slow. Each of them listens before sending, as the rule demands, and hears nothing.",
      example: {
        say: "Three questions decide it:",
        table: { head: ["Who hears whom?", "Router", "Ben"], rows: [["Anna", "yes", "no, two walls"], ["Router", "–", "yes"]] },
        then: "Anna begins. Ben listens, hears nothing and begins as well. At the router both arrive at the same time, and neither can be understood. Then the same thing happens again.",
      },
      words: [
        { term: "RTS", means: "“request to send”: a very short question to the access point." },
        { term: "CTS", means: "“clear to send”: the answer. Everybody near the access point hears it." },
        { term: "Duration", means: "a field that says how long the air will be taken. Who reads it keeps quiet for that long." },
        { term: "Slot", means: "the smallest step of time, 9 millionths of a second." },
      ],
    },
    intuition: [
      "Two people stand on both sides of a hill and call down to somebody in the valley. Neither hears the other. The one in the valley hears only a muddle.",
      "So they agree: first call only “May I?”. The one in the valley answers loudly: “Anna, go ahead for two minutes!” Ben did not hear Anna's question, but he hears this answer, and waits. If two questions meet, only a second is lost, not two minutes.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "RTS", s: "Anna asks, very short", tone: "goal" }, { t: "CTS", s: "the router answers, Ben hears it", tone: "neg" }, { t: "Data", s: "Ben keeps quiet", tone: "goal" }, { t: "ACK", s: "got it" }] }, say: "The answer comes from the place that everybody can hear." },
    ],
    bench: "Anna and Ben always have something to send. Red marks show where both spoke at once.",
    experiments: [
      { try: "Let both send long messages with a wall between them.", set: { hidden: true, ask: false, frame: 120, seed: 1 }, see: "Nearly half of all messages are lost, and only 56% of the time is used well." },
      { try: "Take the wall away.", set: { hidden: false, ask: false, frame: 120, seed: 1 }, see: "Now they hear each other. 88% is used well, and the losses that remain come from equal numbers." },
      { try: "Put the wall back, and ask first.", set: { hidden: true, ask: true, frame: 120, seed: 1 }, see: "90%, although they still cannot hear each other. A quarter of the questions clash, but a question is so short that it hardly matters." },
      { try: "Ask first for very short messages.", set: { hidden: true, ask: true, frame: 10, seed: 1 }, see: "45%, and without asking it would be 51%. If the message is hardly longer than the question, asking only costs time." },
    ],
    hood: [
      "**1. A station counts down as usual**, but at zero it sends only a short RTS. It names the time that the whole exchange will take.",
      "**2. The access point answers with CTS**, with the time that is left.",
      "**3. Everybody who hears one of the two keeps quiet** for that time, even if the air sounds empty.",
      "**4. The station sends its data**, and the access point confirms.",
      "**5. If two RTS clash, no CTS comes.** Both draw again from a larger range.",
      "Devices use this only for long messages. The limit is a setting, the RTS threshold.",
      "**About the bench.** It plays 20,000 slots for two stations. An RTS takes 3 slots. The short pauses and the length of the CTS are left out.",
    ],
    maths: [
      { say: "Without asking, a message is lost if the other one begins at any time during it or shortly before. So the danger grows with its length:", tex: "\\text{time in danger} \\approx 2L", where: [["L", "the length of a message in slots"]] },
      { say: "With RTS, only the question is in danger:", tex: "2L_{\\text{RTS}} \\ll 2L", where: [["L_{\\text{RTS}}", "about 3 slots here"], ["\\ll", "much smaller than"]] },
      { say: "Asking pays off if it costs less than the losses that it avoids:", tex: "L_{\\text{RTS}} + L_{\\text{CTS}} < p\\cdot L", where: [["p", "the share of messages that would be lost otherwise"]] },
    ],
    code: `# Ask first for everything longer than 500 bytes (Linux)
$ sudo iw phy phy0 set rts 500
$ sudo iw phy phy0 set rts off
# In hostapd.conf:   rts_threshold=500
# How often do you have to repeat?  Compare before and after:
$ iw dev wlan0 station dump | grep -E 'tx (packets|retries|failed)'`,
    detail: {
      use: ["If devices at opposite ends of a building share an access point.", "For links outdoors with several stations around one mast.", "Against neighbours on the same channel who cannot hear your devices."],
      avoid: ["In one room where everybody hears everybody.", "For short messages such as calls and sensors."],
      mistakes: [
        { see: "Good signal everywhere, but many repeats as soon as two people are active.", fix: "Ask whether the two can hear each other. Test both alone and then together." },
        { see: "RTS is on, and it did not help.", fix: "Then the trouble is something else, for example a microwave oven or a network on an overlapping channel." },
        { see: "An access point stands in the middle of a very long building.", fix: "Use two with less power, at different channels. Then nobody is hidden." },
      ],
      compare: { head: ["Cure", "Cost", "Works"], rows: [["RTS and CTS", "a little time", "for long messages"], ["Another access point", "money", "very well"], ["More power", "nothing", "hardly: the phones do not get louder"]] },
    },
    practice: ["Newer devices do this without being asked. Before a long train of packets they usually send an RTS anyway, because the train would be expensive to lose. Between old and new devices, the CTS has another use: it is sent at a slow rate that old devices can read, so that they keep quiet while the new ones talk quickly."],
    quiz: [
      { q: "Why does the CTS help Ben, who cannot hear Anna?", options: ["Anna sends it louder than her data, so Ben can hear it", "It comes from the access point, which Ben can hear", "Ben asks the access point to repeat it for him"], answer: 1, why: "Only the access point can be heard by both." },
      { q: "When is it not worth asking first?", options: ["For short messages", "For long messages", "With many stations"], answer: 0, why: "Question and answer would take nearly as long as the message." },
    ],
    deeper: ["The opposite problem exists as well. You hear a neighbour's device and keep quiet, although your message would not disturb it at all (**exposed station**). Wi-Fi 6 answers with a mark: every network puts a number into its messages, its “colour”. If a device hears a foreign colour that is weak, it may send anyway. This is called **BSS colouring** or spatial reuse."],
  },
  {
    slug: "airtime", title: "Airtime: why one slow device slows all", chapter, minutes: 10, also: ["airtime fairness", "performance anomaly", "slow client", "minimum rate", "basic rate", "legacy devices"],
    summary: "The air is shared by time and not by data, and what one distant device costs the others.",
    idea: {
      what: "Airtime is the time for which a device occupies the channel. A slow device needs much more of it for the same amount of data.",
      problem: "Four laptops in one room are fast. Then somebody goes into the garden with an old tablet and watches a film. Suddenly all four laptops are slower by half. The tablet hardly gets any data. So where did the speed go?",
      example: {
        say: "Everybody sends one packet of 1,500 bytes. How long does each take, without the waiting?",
        table: { head: ["Device", "Link", "Time on the air"], rows: [["laptop", "600 Mbit/s", "0.02 ms"], ["old tablet, near", "54 Mbit/s", "0.22 ms"], ["old tablet, garden", "6 Mbit/s", "2 ms"]] },
        then: "In the time of the tablet's one packet, a laptop could send a hundred. While the tablet talks, all others wait.",
      },
      words: [
        { term: "Link speed", means: "how fast a device talks while it has the air." },
        { term: "Turn", means: "one time on the air. The usual rules give everybody about the same number of turns." },
        { term: "Airtime fairness", means: "a setting that gives everybody the same time instead." },
        { term: "Lowest rate", means: "the slowest speed that an access point accepts." },
      ],
    },
    intuition: [
      "At the till of a supermarket, everybody gets one turn. Most people have three things in the basket. One has a full trolley and pays in small coins. The rule was fair, everybody had one turn, and still all the time went to one person.",
      "Wi-Fi's rule is of this kind. Whoever wins the draw may send, however long it takes. A slow device wins as often as a fast one, and then speaks very slowly.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "Laptop, 600 Mbit/s", v: 0.02, tone: "goal", note: "0.02 ms" }, { t: "Tablet near, 54", v: 0.22, tone: "neg", note: "0.22 ms" }, { t: "Tablet far, 6", v: 2, tone: "pos", note: "2 ms" }] }, say: "Time on the air for the same packet." },
    ],
    bench: "Some fast devices and one more. The bar shows who has the air during one round.",
    experiments: [
      { try: "All five are fast.", set: { fast: 4, slow: "600", fair: false }, see: "Each gets 93 Mbit/s and a fifth of the time." },
      { try: "The last one goes into the garden, 6 Mbit/s.", set: { fast: 4, slow: "6", fair: false }, see: "It takes 56% of the air and gets 3 Mbit/s for it. Each of the others falls from 93 to 51." },
      { try: "Give everybody the same time.", set: { fast: 4, slow: "6", fair: true }, see: "The fast ones are back at 93. The slow one falls from 3 to 1. That is the price, and it is paid by the one who causes it." },
      { try: "The slow one comes nearer, 72 Mbit/s.", set: { fast: 4, slow: "72", fair: false }, see: "It gets as much as the others now, and still takes 62% of the air. It sends full trains, which last long at this speed." },
    ],
    hood: [
      "**1. All devices draw numbers**, so over time each wins about equally often.",
      "**2. The winner sends** at the speed that its signal allows.",
      "**3. A slow one needs longer** for the same data, and all others wait.",
      "**4. So the speed of every fast device sinks**, because it gets fewer turns per second.",
      "**5. With airtime fairness, the access point counts the time** that each device used, and serves first who has had least.",
      "It can do this only for what it sends itself. For what the devices send, chance still decides.",
      "**About the bench.** Up to 32 packets go in one turn, but no turn lasts longer than 5.4 ms, as in the standard. Waiting and confirming cost 190 µs each time.",
    ],
    maths: [
      { say: "The time for a turn:", tex: "t = t_0 + \\frac{\\text{bits}}{R}", where: [["t_0", "waiting and confirming, here 190 µs"], ["R", "the link speed of this device"]] },
      { say: "With the same number of turns, each device gets its bits once per round:", tex: "\\text{speed} = \\frac{\\text{bits}}{t_1 + t_2 + \\dots + t_n}", where: [["t_1 \\dots t_n", "the turns of all devices. One large one makes the sum large for everybody"]] },
      { say: "With the same time, only the number of devices counts:", tex: "\\text{speed}_i = \\frac{1}{n}\\cdot\\frac{\\text{bits}_i}{t_i}", where: [["n", "the number of devices"]] },
    ],
    code: `# hostapd.conf: do not accept anything slower than 12 Mbit/s
supported_rates=120 180 240 360 480 540        # in steps of 0.1 Mbit/s
basic_rates=120 240
# The same time for everybody (0 = off, 1 = fixed weights)
airtime_mode=1
$ iw dev wlan0 station dump | grep -E 'Station|tx bitrate|tx duration'   # who takes how long?`,
    detail: {
      use: ["If a few old or distant devices slow down everybody.", "In schools and halls, to switch off the slowest rates."],
      avoid: ["Airtime fairness if the slow device is the important one, for example a till.", "Switching off slow rates if sensors far away need them."],
      mistakes: [
        { see: "All devices get slow when one person goes outside.", fix: "Set a lowest rate. The device then changes to another access point or loses the link, instead of dragging on." },
        { see: "You bought a faster router, and nothing got better.", fix: "Look for the slowest device. It sets the pace." },
        { see: "Beacons take up a tenth of the air.", fix: "They are sent at the lowest rate. Raise it from 1 to 12 Mbit/s." },
      ],
      compare: { head: ["Rule", "Fast devices", "Slow device"], rows: [["Same number of turns", "slowed down", "gets more than it could expect"], ["Same time", "as if all were fast", "gets less"], ["Lowest rate", "protected", "has to come nearer"]] },
    },
    practice: ["This was described in 2003 as the “performance anomaly” of Wi-Fi. At that time a single slow laptop pulled everybody down to its own speed. Trains of packets have made it milder, since the length of a turn is limited."],
    quiz: [
      { q: "A slow device wins as often as a fast one. Who has the air longer?", options: ["Both the same, since they win equally often", "The slow one, for each packet it sends", "The fast one, because it sends more data in its turn"], answer: 1, why: "The number of turns is equal. The length is not." },
      { q: "What does airtime fairness take from the slow device?", options: ["Some of its data rate", "Its connection", "Its place in the queue for ever"], answer: 0, why: "It gets less time, and so less data. The link stays." },
    ],
    deeper: ["The free operating system OpenWrt and the Linux kernel solved this together with another problem: too long queues in the access point. For each device there is a queue of its own, and the scheduler hands out time in small pieces. In tests, the waiting times during a download fell from hundreds of milliseconds to a few. It is one of the best examples of better Wi-Fi without any new hardware."],
  },
  {
    slug: "frame-aggregation", title: "Frame aggregation: many packets in one go", chapter, minutes: 10, also: ["aggregation", "a-mpdu", "a-msdu", "ampdu", "block ack", "overhead", "mac efficiency", "txop"],
    summary: "Why a fast link needs long trains of packets, and how damage is kept small.",
    idea: {
      what: "Frame aggregation means sending many packets in one single turn on the air, and confirming all of them with one short answer.",
      problem: "Your link says 1,200 Mbit/s. A packet of 1,500 bytes then takes 10 millionths of a second. But before each packet, there are waiting, counting down and an announcement, and after it a confirmation. All this takes 190. What is a fast link good for if it is silent most of the time?",
      example: {
        say: "The same link, with one packet per turn and with 32:",
        table: { head: ["", "1 packet", "32 packets"], rows: [["Waiting and so on", "190 µs", "190 µs"], ["Data", "20 µs", "640 µs"], ["Share for data", "10%", "77%"], ["You get, of 600", "57 Mbit/s", "463 Mbit/s"]] },
        then: "Nothing about the radio has changed. Only the waiting is paid once and not 32 times.",
      },
      words: [
        { term: "Overhead", means: "time that is needed but carries no data." },
        { term: "Preamble", means: "the beginning of each transmission, by which the receiver tunes in." },
        { term: "Block acknowledgement", means: "one answer that says for each packet of the train whether it arrived." },
        { term: "µs", means: "a microsecond, a millionth of a second." },
      ],
    },
    intuition: [
      "A bus needs five minutes to load, turn and leave, and one minute to drive. With a single passenger it is a waste. With 40 passengers it is still six minutes, but for all of them. A faster engine would hardly change anything.",
      "The other side: if the whole bus had to turn back because one passenger has no ticket, you would not want a full bus. So every passenger is checked for themselves. In the train, each packet has its own check.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "one at a time", items: [{ t: "wait" }, { t: "1", tone: "goal" }, { t: "wait" }, { t: "2", tone: "goal" }, { t: "wait" }, { t: "3", tone: "goal" }] }, { name: "as a train", items: [{ t: "wait" }, { t: "1", tone: "goal" }, { t: "2", tone: "goal" }, { t: "3", tone: "goal" }, { t: "4", tone: "goal" }, { t: "5", tone: "goal" }] }] }, say: "The same time, and five packets instead of three. In reality the waiting is far longer than the packets." },
    ],
    bench: "One turn on the air. Blue is time without data, green are the packets.",
    experiments: [
      { try: "Send single packets at 600 Mbit/s.", set: { rate: "600", packets: 1, broken: 0, own: true }, see: "57 Mbit/s of 600. Nine tenths of the time are overhead." },
      { try: "Get a link that is four times as fast.", set: { rate: "2400", packets: 1, broken: 0, own: true }, see: "62 instead of 57. A faster link is useless as long as the overhead stays." },
      { try: "Go back to 600 and send 32 in one go.", set: { rate: "600", packets: 32, broken: 0, own: true }, see: "463 Mbit/s. Eight times as much, without any better radio." },
      { try: "Let 10% break, with only one check for the train.", set: { rate: "600", packets: 32, broken: 10, own: false }, see: "16 Mbit/s. A train of 32 nearly always contains a broken packet, and then all go again. Switch on a check for each packet, and you are at 416." },
    ],
    hood: [
      "**1. The sender collects packets** for the same receiver, for as long as it waits for its turn.",
      "**2. When it wins the air, it sends them one after another** without a pause. Up to 256 are possible in Wi-Fi 6, and no turn may last longer than about 5.4 ms.",
      "**3. Each packet has its own number and its own check.**",
      "**4. The receiver answers once**, with a list of what arrived.",
      "**5. Only the missing packets are sent again**, in the next train.",
      "**About the bench.** Waiting, countdown, preamble and answer are taken together as 190 µs. All packets have 1,500 bytes.",
    ],
    maths: [
      { say: "What you get, with $k$ packets in one turn:", tex: "\\text{speed} = \\frac{k\\cdot 12000}{t_0 + k\\cdot 12000/R}", where: [["k", "packets in one go"], ["12000", "the bits of one packet of 1,500 bytes"], ["t_0", "the overhead, 190 µs"], ["R", "the link speed in Mbit/s"]] },
      { say: "However fast the link, single packets never get above:", tex: "\\frac{12000}{190\\ \\mu\\text{s}} \\approx 63\\ \\text{Mbit/s}", where: [["190\\ \\mu\\text{s}", "the overhead for each packet"]] },
      { say: "With one check for all, the whole train must be fine:", tex: "(1-p)^k", where: [["p", "the chance that a packet breaks. For 10% and 32 packets, 3% of the trains get through"]] },
    ],
    code: `overhead, bits = 190, 1500 * 8                 # microseconds, bits
speed = lambda rate, k: k * bits / (overhead + k * bits / rate)
for rate in [54, 600, 2400]:
    print(rate, [round(speed(rate, k)) for k in (1, 8, 32, 64)])
# 54 [29, 49, 53, 53]
# 600 [57, 274, 463, 522]
# 2400 [62, 417, 1097, 1506]`,
    detail: {
      use: ["Automatically for downloads and films. Every device since Wi-Fi 4 does it.", "To explain why a test with many small packets shows a far lower speed."],
      avoid: ["Collecting for a long time in calls and games. Each packet should go at once.", "Very long trains on a bad link. More gets broken."],
      mistakes: [
        { see: "A speed test shows 500 Mbit/s, but a backup of small files crawls.", fix: "Small files mean small packets and pauses in between. Pack them into one archive first." },
        { see: "An old router reaches only half of the link speed.", fix: "Its processor is too slow to fill long trains. Look at its load." },
        { see: "Ping times jump during a download.", fix: "Your ping waits until the train of others is through. Several milliseconds are normal." },
      ],
      compare: { head: ["Method", "One check for", "If one part breaks"], rows: [["A-MSDU", "the whole package", "all is sent again"], ["A-MPDU", "each packet", "only this one"], ["Both together", "small groups", "one group"]] },
    },
    practice: ["This is the reason why the speed grew so little for a long time. Wi-Fi with 54 Mbit/s gave you 25. Without trains, Wi-Fi 4 with 600 would have given 57. When you compare access points, look for tests with many devices and small packets, not for the largest number on one laptop."],
    quiz: [
      { q: "Single packets, 190 µs of overhead each. The link gets ten times faster. What happens?", options: ["You get ten times as much", "Hardly anything changes at all", "You get half as much as before"], answer: 1, why: "Nearly all the time was overhead already, and that stays." },
      { q: "Why does each packet in the train have its own check?", options: ["So that only the broken ones are repeated", "So that nobody can read them", "So each packet can use its own channel"], answer: 0, why: "Otherwise a single error would destroy the work of the whole train." },
    ],
    deeper: ["The same thought is found everywhere. A database writes many changes to the disk at once, a program sends many questions to a server in one go, and a graphics chip answers many people in one batch. Whenever starting is expensive and going on is cheap, collecting helps. The price is always the same: the first one has to wait for the others."],
  },
  {
    slug: "ofdma", title: "OFDMA: many devices in one turn", chapter, minutes: 10, also: ["ofdma", "resource unit", "trigger frame", "uplink ofdma", "wifi 6 efficiency", "latency", "iot"],
    summary: "How Wi-Fi 6 divides one channel among several devices at the same moment.",
    idea: {
      what: "OFDMA means that the access point cuts the channel into parts and serves several devices at the same time, each on its own part.",
      problem: "Sixteen devices each want to send a tiny message, such as a temperature or a chat line. Each one waits, announces, sends for 2 millionths of a second, and is confirmed. The channel is wide enough for a film, and it carries one tiny message at a time.",
      example: {
        say: "Four devices, 300 bytes for each. One after another, and all at once:",
        table: { head: ["", "One after another", "At once"], rows: [["Waiting and so on", "4 × 190 µs", "1 × 190 µs"], ["Data", "4 × 7 µs", "28 µs"], ["Together", "0.79 ms", "0.22 ms"]] },
        then: "Each message takes four times as long on its quarter of the channel. It does not matter, because the waiting was the expensive part.",
      },
      words: [
        { term: "Tone", means: "one narrow part of the channel. 80 MHz have 980 of them for data." },
        { term: "Resource unit", means: "the group of tones that one device gets." },
        { term: "Trigger", means: "a call from the access point: you, you and you, send now, each on your part." },
        { term: "Latency", means: "the time until a message has arrived." },
      ],
    },
    intuition: [
      "A lorry drives to town for one single letter. Then it comes back and takes the next letter. The lorry is fast and strong, but nearly empty.",
      "**OFDMA** puts the letters of 16 people into one lorry. It does not get any faster. But everybody's letter is there after one journey and not after sixteen. For somebody who moves house and fills the lorry alone, nothing changes.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4]], name: "one after another: four turns" }, "→", { m: [[1], [2], [3], [4]], name: "at once: one turn" }] }, say: "Upwards the tones, to the right the turns. The numbers are the devices." },
    ],
    bench: "One channel of 80 MHz as an area. Grey is overhead, the colours are messages.",
    experiments: [
      { try: "Four devices, one after another.", set: { devices: "4", bytes: "300", together: false }, see: "0.79 ms, and nearly all of it is grey. The messages are the thin lines." },
      { try: "Serve them all at once.", set: { devices: "4", bytes: "300", together: true }, see: "0.22 ms. There is one grey block instead of four." },
      { try: "Take 16 devices with tiny messages.", set: { devices: "16", bytes: "100", together: true }, see: "0.24 ms. One after another it would be 3.1 ms, thirteen times as long." },
      { try: "Let four devices each send 12,000 bytes.", set: { devices: "4", bytes: "12000", together: true }, see: "1.31 ms against 1.83. The gain shrinks. With large packages the overhead matters less, and trains of packets do the same job." },
    ],
    hood: [
      "**1. The access point sees what waits** for whom, and how much. Devices tell it what they want to send.",
      "**2. It cuts the channel into parts**, for example four groups of 234 tones, or 16 of 48.",
      "**3. Towards the devices it sends all parts at once.** Each device reads only its own.",
      "**4. In the other direction it calls them first** (trigger), so that all begin at exactly the same moment.",
      "**5. All are confirmed together.**",
      "**6. In the next turn it cuts anew**, as it fits.",
      "**About the bench.** All devices have an equally good signal, use 64-QAM and get equal parts. The overhead is 190 µs per turn.",
    ],
    maths: [
      { say: "One after another, each of $n$ devices pays the overhead:", tex: "t = n\\,(t_0 + d)", where: [["t_0", "the overhead, 190 µs"], ["d", "the time for one message on the whole channel"]] },
      { say: "At once, it is paid one time, and the messages take longer on their parts:", tex: "t = t_0 + n\\,d", where: [["n\\,d", "a part of 1/n of the channel needs n times as long"]] },
      { say: "So this much time is saved. It is large for many devices, however small the messages are:", tex: "(n-1)\\,t_0", where: [["n - 1", "all turns except one"]] },
    ],
    code: `t0, tone = 190, 5 / 13.6                 # overhead in microseconds, Mbit/s per tone (64-QAM)
parts = {1: 980, 2: 468, 4: 234, 8: 102, 16: 48}
def turns(n, size): return n * (t0 + size * 8 / (980 * tone))
def at_once(n, size): return t0 + size * 8 / (parts[n] * tone)
for n in parts: print(n, round(turns(n, 300)), round(at_once(n, 300)))`,
    detail: {
      use: ["Many devices with small messages: sensors, tills, phones in a train.", "Calls and games beside other traffic, because the waiting is shorter."],
      avoid: ["As a reason to buy Wi-Fi 6 for one laptop. A single device gains nothing.", "Expecting it with old devices. Only Wi-Fi 6 and newer can take part."],
      mistakes: [
        { see: "“OFDMA makes Wi-Fi faster.”", fix: "It does not raise the highest speed. It shortens the waiting when many are there." },
        { see: "OFDMA is on, and nothing changes.", fix: "Look at how many devices have Wi-Fi 6. In many homes it is two or three." },
        { see: "Some old devices no longer connect.", fix: "Their drivers stumble over the new fields. Give them a separate name with Wi-Fi 6 switched off." },
      ],
      compare: { head: ["", "OFDMA", "MU-MIMO"], rows: [["Divides", "the tones", "the space"], ["Best for", "small messages", "large downloads"], ["Needs", "Wi-Fi 6 devices", "devices in different directions"]] },
    },
    practice: ["Mobile networks have worked like this since 4G. There, the base station plans every tone and every millisecond, and nobody may speak without being asked. Wi-Fi keeps its countdown, since many networks without a common boss share the band. OFDMA is an island of order inside a turn that was won by chance."],
    quiz: [
      { q: "What does OFDMA save?", options: ["Overhead, because several devices share one turn", "Energy, because less is sent in total by every device", "Width, because the channel can be made narrower"], answer: 0, why: "The data itself takes as long as before. The waiting is paid once." },
      { q: "For which device does it bring least?", options: ["A temperature sensor that sends a few bytes", "A laptop that downloads a film alone", "A phone in a call, with small packets often"], answer: 1, why: "It fills the whole channel with long trains anyway." },
    ],
    deeper: ["Do not mix up the names. **OFDM** cuts a channel into tones for one device, and has been used since 1999. The **A** stands for “access”: the tones are divided among several. In Wi-Fi 7, one device can also get several separate parts. If a part of a wide channel is disturbed by a neighbour, it is left out (**puncturing**), and the rest is used."],
  },
  {
    slug: "wifi-sleep", title: "Power saving in Wi-Fi", chapter, minutes: 10, also: ["target wake time", "twt", "power save mode", "dtim", "tim", "beacon interval", "battery life", "iot sensor", "legacy power save"],
    summary: "How a phone sleeps most of the time and still gets its messages.",
    idea: {
      what: "Power saving means that a device switches its radio off most of the time. The access point keeps its messages until it wakes up.",
      problem: "The radio of a phone needs a lot of power, even if it only listens. If it listened all day, the battery would be empty in the evening just from that. But if it is off, who takes the message that comes right now?",
      example: {
        say: "The access point sends a beacon about ten times a second. In it is a list: for these devices I have something.",
        table: { head: ["The phone listens to", "Asleep", "A message waits at most"], rows: [["everything", "0%", "0"], ["every beacon", "95%", "0.1 s"], ["every third beacon", "98%", "0.3 s"], ["once every 10 minutes", "99.999%", "10 min"]] },
        then: "A tenth of a second is hardly noticed in a chat. Ten minutes are fine for a thermometer.",
      },
      words: [
        { term: "Beacon", means: "a short message with which the access point announces itself, every 102.4 ms." },
        { term: "TIM", means: "the list in the beacon that says for whom something waits." },
        { term: "DTIM", means: "every so many beacons, messages for everybody follow. Sleeping devices should wake for these." },
        { term: "Target wake time (TWT)", means: "a fixed date for both, since Wi-Fi 6." },
      ],
    },
    intuition: [
      "You are waiting for a letter. You can stand at the letterbox all day. Or you go down once an hour and look. The postman puts the letters into the box and does not mind when you come.",
      "With a **date** it gets even better: “I come on Mondays at nine.” Then you need not think of the letterbox on any other day. But a letter that comes on Monday at ten waits for a week.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "“I am going to sleep”", s: "one bit in a frame", tone: "neg" }, { t: "The access point collects", tone: "pos" }, { t: "Beacon", s: "something for you", tone: "goal" }, { t: "Fetch it", s: "and sleep again", tone: "neg" }], back: "every beacon, or every third" }, say: "The device decides when it wakes. The access point has to be patient." },
    ],
    bench: "Orange dots are messages that reach the access point. The device gets them the next time it listens.",
    experiments: [
      { try: "Never sleep.", set: { how: "awake", beacons: 1, minutes: 10 }, see: "No waiting at all, and the battery lasts 1.4 days, only for listening." },
      { try: "Wake up for every beacon.", set: { how: "beacon", beacons: 1, minutes: 10 }, see: "95% asleep. The battery lasts 20 times as long, and a message waits a tenth of a second at most." },
      { try: "Listen to every tenth beacon only.", set: { how: "beacon", beacons: 10, minutes: 10 }, see: "243 days, but a message may wait for a whole second. A game would be unplayable, and a chat still works." },
      { try: "Agree on a date every 10 minutes.", set: { how: "date", beacons: 1, minutes: 10 }, see: "About four and a half years. Now the current during sleep decides, and more minutes bring hardly anything." },
    ],
    hood: [
      "**1. The device sets a bit** in one of its messages: from now on I am asleep.",
      "**2. The access point keeps everything for it** in a queue.",
      "**3. In each beacon it lists** for whom something is there.",
      "**4. The device wakes just before a beacon**, reads the list, and sleeps again if it is not on it.",
      "**5. If it is on the list, it says “I am awake”**, and gets its messages.",
      "**6. With TWT there is no list.** Both have agreed on a time, and the device skips all beacons in between.",
      "**About the bench.** The radio needs 60 mA awake and 0.05 mA asleep, is awake for 5 ms each time, and the battery has 2,000 mAh. Real devices need power for other things as well.",
    ],
    maths: [
      { say: "The mean current:", tex: "\\bar I = d\\cdot I_{\\text{on}} + (1-d)\\cdot I_{\\text{off}}", where: [["d", "the share of time awake: 5 ms ÷ 102.4 ms = 5%"], ["I_{\\text{on}}, I_{\\text{off}}", "the current awake and asleep, in mA"]] },
      { say: "So the battery lasts:", tex: "\\text{hours} = \\frac{\\text{capacity}}{\\bar I}", where: [["\\text{capacity}", "in mAh, for example 2,000"]] },
      { say: "A message that comes at a random moment waits on average for half of the gap:", tex: "\\bar t = \\frac{T}{2}", where: [["T", "the time between two moments of listening"]] },
    ],
    code: `$ iw dev wlan0 get power_save
Power save: on
$ sudo iw dev wlan0 set power_save off      # for a server or a machine that must answer at once
# hostapd.conf
beacon_int=100          # in units of 1.024 ms
dtim_period=3           # messages for everybody after every third beacon`,
    detail: {
      use: ["On all phones, laptops and sensors with a battery.", "Fixed dates for sensors that report every few minutes."],
      avoid: ["On a small computer that works as a server. It answers late or not at all.", "Large DTIM values if devices wait for messages to everybody, such as printers and speakers."],
      mistakes: [
        { see: "The first ping to a phone takes 100 ms or more, the next ones 5.", fix: "It was asleep. This is no fault." },
        { see: "A small computer on Wi-Fi drops connections after a quiet hour.", fix: "Its power saving is too deep. Switch it off with the command above." },
        { see: "Smart speakers or printers are not found.", fix: "The search goes to everybody and is missed by sleeping devices. Set DTIM to 1 and try again." },
      ],
      compare: { head: ["Device", "Sleeps", "Good choice"], rows: [["Phone", "between beacons", "every beacon, DTIM 1 to 3"], ["Sensor", "for minutes", "fixed dates (TWT)"], ["Server, access point", "never", "power saving off"]] },
    },
    practice: ["If something on Wi-Fi reacts slowly the first time and quickly afterwards, think of sleep. Ping the device ten times in a row and look at the first and the last answer. That tells you in ten seconds whether it is power saving or a bad link."],
    quiz: [
      { q: "Who keeps the messages while a phone sleeps?", options: ["The server on the internet", "The access point", "Nobody, they are lost"], answer: 1, why: "It knows that the phone is asleep and lists it in the next beacon." },
      { q: "A sensor reports a temperature every 15 minutes. What fits best?", options: ["Wake for every beacon", "A fixed date every 15 minutes", "Wake only when a message arrives"], answer: 1, why: "In between nobody needs it. Every beacon it skips saves power." },
    ],
    deeper: ["Dates have a second advantage: the access point can give different times to different devices. Then a hundred sensors do not all wake after the same beacon and fight for the air. For small devices with tiny batteries, there are also radios made for nothing else, such as Bluetooth Low Energy, Zigbee and Thread. They are far slower and need a tenth of the power or less."],
  },
];
