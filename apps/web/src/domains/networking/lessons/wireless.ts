import type { Lesson } from "../../types.ts";

export const wireless: Lesson[] = [
  {
    slug: "radio-signal", title: "Signal, noise and distance", minutes: 11, also: ["dbm", "decibel", "snr", "rssi", "2.4 ghz", "5 ghz", "6 ghz", "path loss", "modulation", "wifi range", "eirp", "antenna gain", "dbi", "fading", "multipath"],
    summary: "Move away from an access point, put walls in between, and see when the speed drops.",
    intuition: [
      "Somebody reads you a story across a room. In a quiet library you understand every word from far away. At a party you have to stand close, or they have to speak slowly. What matters is not how loud the voice is, but how far it stands out from the noise.",
      "Wi-Fi is the same. The signal fades with distance and with every wall. The device measures how far it is above the noise and chooses how finely to speak. Close by, it packs 10 bits into each symbol. Far away, it uses 1, repeated for safety.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "sent: 100 mW", v: 20, tone: "goal", note: "20 dBm" }, { t: "minus the way", v: 47, tone: "neg", note: "at 1 metre, 5 GHz" }, { t: "minus one wall", v: 10, tone: "pos", note: "brick" }] }, say: "In decibels, losses are simply added up. That is why radio people use them." },
    ],
    maths: [
      { say: "A **decibel** counts factors: 10 dB are a factor of 10, and 3 dB a factor of about 2. Power in dBm is compared with one milliwatt:", tex: "P_{dBm} = 10\\log_{10}\\frac{P}{1\\,\\text{mW}}" },
      { say: "Indoors, a signal loses about 30 dB each time the distance grows by a factor of 10, and something for each wall:", tex: "S = P - L_1 - 30\\log_{10} d - \\textstyle\\sum \\text{walls}" },
      { say: "Heat makes noise everywhere. A wider channel lets more of it in:", tex: "N = -174 + 10\\log_{10} B + 7" },
      { say: "What counts is the gap between the two:", tex: "\\text{SNR} = S - N" },
      { say: "What leaves the antenna is limited by law. The **EIRP** adds the gain of the antenna and takes away the loss of the cable:", tex: "\\text{EIRP} = P_{\\text{sender}} + G_{\\text{antenna}} - L_{\\text{cable}}" },
    ],
    bench: "The green line is the signal, the blue line the noise. The orange gap decides the speed.",
    experiments: [
      { try: "Stand 5 metres away on 5 GHz with no wall.", set: { band: "5", metres: 5, walls: 0, power: 20, mhz: 80 }, see: "The gap is 40 dB, and the finest way of speaking works: 600 Mbit/s with one antenna." },
      { try: "Walk to 12 metres, behind two walls.", set: { band: "5", metres: 12, walls: 2, power: 20, mhz: 80 }, see: "The gap shrinks to about 8 dB, and the speed to 72 Mbit/s. The signal is a thousand times weaker, and an eighth of the speed is left." },
      { try: "Stay there, but switch to 2.4 GHz with 20 MHz.", set: { band: "2.4", metres: 12, walls: 2, power: 20, mhz: 20 }, see: "Lower frequencies lose less, on the way and in the walls. The channel is only a quarter as wide, and still it is now faster: 103 Mbit/s." },
      { try: "On 5 GHz, try the narrow channel in the same place.", set: { band: "5", metres: 12, walls: 2, power: 20, mhz: 20 }, see: "A quarter of the width lets in a quarter of the noise. The gap grows by 6 dB, but there is less room to speak in. At the very edge, a narrow channel still works when a wide one has given up." },
    ],
    hood: [
      "The bench uses a common model for indoor radio, typical values for brick walls, and the speeds of Wi-Fi 6 with one antenna. The gap that each step needs varies by a few dB between devices.",
      "The link speed is not what a download shows. Waiting, acknowledgements and repeats take their share, and usually a half to two thirds are left.",
      "An antenna adds no energy. A gain of 6 dBi means that it bundles the power into one direction and lacks it in the others. The usual rod sends in a flat ring around itself: well on the same floor, badly above and below. A better antenna helps in both directions, sending **and** receiving. More power at the access point helps only one, since the phone cannot shout back any louder. And because echoes add up or cancel out, moving by a few centimetres can change the signal by 10 dB.",
    ],
    practice: ["A phone shows bars, but tools show dBm. Around −50 is excellent, −67 is enough for calls, and below −80 things get unreliable. If a room is bad, moving the access point past one wall helps more than any setting."],
    quiz: [
      { q: "The signal falls from −50 to −60 dBm. How much weaker is it?", options: ["A fifth", "Ten times", "Twice"], answer: 1, why: "10 dB are a factor of 10 in power." },
      { q: "Why does a wide channel reach less far?", options: ["It lets in more noise", "It uses more power", "Walls stop it"], answer: 0, why: "The same power is spread over more width, and the noise grows with the width." },
    ],
    deeper: ["Shannon's law sets the limit for any radio: $C = B\\log_2(1 + \\text{SNR})$. More width counts fully, more power only through the logarithm. Several antennas can send different data at the same time and in the same channel, because the echoes in a room are different for each of them (MIMO). This multiplies the speed without more width or power."],
  },
  {
    slug: "wifi-channels", title: "Channels and neighbours", minutes: 8, also: ["1 6 11", "co-channel interference", "adjacent channel", "channel width", "site survey", "wifi analyzer", "dfs"],
    summary: "Choose a channel between two neighbours, and find out why half-way in between is the worst place.",
    intuition: [
      "Three groups sit in one room. If two of them share a table, they can hear each other and take turns. If they sit at tables that are half pushed together, each hears the other only as mumbling, does not wait, and is disturbed all the time.",
      "The 2.4 GHz band has 13 **channels**, but they are only 5 MHz apart, and a network needs 20. Neighbouring numbers overlap. Only three fit side by side: 1, 6 and 11.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "side by side", items: [{ t: "1", tone: "neg" }, { t: "6", tone: "goal" }, { t: "11", tone: "pos" }] }, { name: "in each other's way", items: [{ t: "1", tone: "neg" }, { t: "3", tone: "goal" }, { t: "6", tone: "pos" }] }] }, say: "The numbers are close together, but the channels are four numbers wide." },
    ],
    maths: [
      { say: "The middle of channel $c$, in MHz:", tex: "f = 2407 + 5c" },
      { say: "The share of the width $B$ that two channels have in common:", tex: "o = \\max\\Big(0,\\ 1 - \\frac{5\\,|c_1 - c_2|}{B}\\Big)" },
      { say: "Networks on the same channel take turns, so with $k$ of them each gets:", tex: "\\frac{1}{k}" },
    ],
    bench: "Your network and two neighbours, all of them busy. Move your channel.",
    experiments: [
      { try: "Sit in the middle, on channel 3, between 1 and 6.", set: { mine: 3, a: 1, b: 6, mhz: 20 }, see: "You overlap with both, and all three suffer. You are left with about a third, and you also took half from your neighbours." },
      { try: "Join neighbour A on channel 1.", set: { mine: 1, a: 1, b: 6, mhz: 20 }, see: "You have 50%, which is more than before. You hear each other and take turns. Neighbour B is not disturbed at all." },
      { try: "Go to channel 11.", set: { mine: 11, a: 1, b: 6, mhz: 20 }, see: "All three have their own channel. The band now carries three full channels instead of less than one and a half." },
      { try: "Make all channels 40 MHz wide.", set: { mine: 11, a: 1, b: 6, mhz: 40 }, see: "In this band there is no room for wide channels side by side. Everybody overlaps, and the double width does not make up for it." },
    ],
    hood: [
      "The bench counts a full overlap as taking turns. For a partial overlap it assumes a loss that is somewhat larger than the shared part. The exact loss depends on how loud the neighbour is. That a partial overlap is worse than sharing is well measured.",
      "The 5 GHz band has about 25 channels of 20 MHz that do not overlap, and 6 GHz has up to 59. This, and not the higher speed, is the main reason to use them in a block of flats.",
    ],
    practice: ["Look at what is there before you choose. A Wi-Fi analyser app shows all networks with channel and strength. Then take 1, 6 or 11, whichever has the fewest strong neighbours."],
    quiz: [
      { q: "Your neighbours are on 1 and 6. Which channel do you take?", options: ["3", "8", "11"], answer: 2, why: "It is the only one that overlaps with neither." },
      { q: "Everybody around uses 1, 6 and 11. Is channel 4 a clever choice?", options: ["No, it is disturbed by two of them and disturbs both", "Yes, nobody is there"], answer: 0, why: "Nobody has that number, but the air there is taken." },
    ],
    deeper: ["Some 5 GHz channels are shared with weather radar. An access point there has to listen for a minute before it starts, and must leave at once when it hears a radar. This is called DFS, and it explains why a network sometimes changes its channel for no visible reason. Many people avoid these channels, so they are often the quietest ones."],
  },
  {
    slug: "wifi-generations", title: "From Wi-Fi 4 to Wi-Fi 7", minutes: 9, also: ["802.11n", "802.11ac", "802.11ax", "802.11be", "802.11bn", "wifi 6", "wifi 6e", "wifi 7", "wifi 8", "mimo", "mu-mimo", "ofdm", "ofdma", "qam", "beamforming", "multi-link operation", "mlo", "spatial streams"],
    summary: "Take the number on the box apart into four factors, and see which of them your home really uses.",
    intuition: [
      "A parcel service wants to deliver more. It can build a wider road, pack each van tighter, let more vans drive side by side, or cut the pauses between them. More has never been invented.",
      "Every generation of Wi-Fi turns the same four knobs: **wider** channels, **more bits** in each signal, **more streams** through more antennas, and less time wasted. The number on the box assumes that all four are at their maximum, at one metre distance, with nobody else there.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Tones", s: "width of the channel", tone: "goal" }, { t: "× bits per tone", s: "needs a clean signal", tone: "pos" }, { t: "× streams", s: "antennas", tone: "neg" }, { t: "÷ time", s: "of one symbol" }] }, say: "A channel is cut into many narrow tones that are sent at the same time. This is called OFDM." },
    ],
    maths: [
      { say: "The link speed, with $N$ tones for data, $b$ bits per tone, a share $r$ that is data and not protection, $s$ streams and the time $T$ of a symbol:", tex: "R = \\frac{N\\cdot b\\cdot r\\cdot s}{T}" },
      { say: "Wi-Fi 6 with 80 MHz, 1024-QAM and two streams:", tex: "\\frac{980\\cdot 10\\cdot \\frac56\\cdot 2}{13.6\\,\\mu\\text{s}} = 1201\\ \\text{Mb/s}" },
      { say: "With $M$ points in the pattern, a tone carries $\\log_2 M$ bits. Four times as many points give only two bits more, but need about 6 dB more signal:", tex: "b = \\log_2 M: \\quad 256\\to 8,\\quad 1024\\to 10,\\quad 4096\\to 12" },
    ],
    bench: "The same four factors for all generations, at your settings.",
    experiments: [
      { try: "Stand close to a good access point.", set: { gen: "6", mhz: 80, streams: 2, snr: 38 }, see: "1.2 Gb/s, as printed on many phones. Wi-Fi 7 is no faster here, because 4096-QAM needs an even cleaner signal." },
      { try: "Go into the next room.", set: { gen: "6", mhz: 80, streams: 2, snr: 22 }, see: "The speed halves, and all generations from 5 on lie close together. Behind a wall, a new device brings less than a better place for the access point." },
      { try: "Give Wi-Fi 7 everything.", set: { gen: "7", mhz: 320, streams: 16, snr: 50 }, see: "46 Gb/s, the number from the advertisements. No device with 16 antennas can be bought. A phone has two." },
      { try: "Use what a phone can do, with 320 MHz.", set: { gen: "7", mhz: 320, streams: 2, snr: 38 }, see: "4.8 Gb/s. The width makes the difference. There is room for it only in the 6 GHz band, and where that band is closed or partly closed by law, much of the gain is lost." },
    ],
    hood: [
      "Up to Wi-Fi 5, a channel belonged to one device at a time, even for a tiny message. Since Wi-Fi 6 the access point can divide the tones among several devices in one go (**OFDMA**). This does not raise the highest speed, but it helps a lot with many small packets. With several antennas it can also send different data to several devices at once (**MU-MIMO**), and aim the signal at them (beamforming).",
      "The number is the speed on the air. Pauses, announcements and acknowledgements take their share, so a download reaches perhaps half to two thirds of it, and all devices on the channel divide that.",
    ],
    practice: ["Wi-Fi 6E is Wi-Fi 6 in the 6 GHz band, where there are no old devices. The main novelty of Wi-Fi 7 is **multi-link**: a device uses two bands at the same time, or changes over at once if one is busy. This makes calls steadier. Wi-Fi 8 is expected around 2028 and does not aim at higher speed at all, but at links that hold: fewer gaps, less delay, access points that arrange things among themselves."],
    quiz: [
      { q: "Which change helps a phone two rooms away the most?", options: ["An access point with 4096-QAM", "An access point nearer to the phone"], answer: 1, why: "The finest patterns need 40 dB above the noise. Two rooms away, there is not half of that." },
      { q: "Why does Wi-Fi 7 need the 6 GHz band for its highest speed?", options: ["Only there is room for channels of 320 MHz", "The signal goes further there"], answer: 0, why: "It reaches rather less far. But the 5 GHz band has no place for such a wide channel." },
    ],
    deeper: ["How can two streams travel at the same time on the same tones? Each antenna hears a different mixture of both, because the signals bounce off walls on different ways. If the mixture is a matrix, the receiver solves a system of equations. This works only if the ways are different enough, and that is why streams are lost out in the open. The narrower tones since Wi-Fi 6 allow longer symbols, which suffer less from echoes. The price is that sender and receiver have to be tuned more exactly."],
  },
  {
    slug: "sharing-the-air", title: "Sharing the air", minutes: 11, also: ["csma/ca", "collision", "backoff", "contention window", "hidden node", "rts cts", "airtime", "wifi congestion", "wmm", "edca", "target wake time", "twt", "power save", "aggregation", "a-mpdu"],
    summary: "Let 20 stations fight for one channel, and discover how rolling dice keeps order.",
    intuition: [
      "People around a table all want to speak, and nobody leads the talk. When it is quiet, two begin at once, and nobody understands anything. So they agree: when it gets quiet, each silently counts down from a number they made up. Whoever reaches zero first may speak.",
      "Wi-Fi works like this, because a radio cannot listen while it sends. It cannot notice a **collision**, so it tries to avoid one. If it goes wrong anyway, the next number is drawn from a range twice as large.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Wait for silence" }, { t: "Draw a number", tone: "neg" }, { t: "Count down", s: "stop while others send" }, { t: "Send", tone: "goal" }], back: "no acknowledgement: draw from twice the range" }, say: "Nobody hands out turns. Order comes from chance alone." },
    ],
    maths: [
      { say: "With $n-1$ others who each draw from $W$ numbers, somebody draws the same as you with a chance of:", tex: "1 - \\Big(1 - \\frac1W\\Big)^{n-1}" },
      { say: "After each collision, the range doubles up to a limit:", tex: "W \\leftarrow \\min(2W,\\ 1024)" },
      { say: "A large range avoids collisions but wastes time with waiting. The best range grows with the number of stations." , tex: "W_{best} \\propto n" },
    ],
    bench: "Each square is a moment of 9 microseconds. Every station always has something to send.",
    experiments: [
      { try: "Let 5 stations share the air.", set: { n: 5, window: 16, hidden: false, playing: true }, see: "About a quarter of the frames are lost, but nearly 80% of the time is still used well, because each loser draws again at once." },
      { try: "Let 20 stations share it.", set: { n: 20, window: 16, hidden: false, playing: true }, see: "Now nearly every second frame is lost. And each station gets less than a quarter of what it had with 5: the air is shared, however fast the link." },
      { try: "Give the 20 a range of 128.", set: { n: 20, window: 128, hidden: false, playing: true }, see: "The losses fall to about a fifth, and more time is used well. With so many stations, it pays to be patient." },
      { try: "Take 4 stations in two groups that cannot hear each other.", set: { n: 4, window: 16, hidden: true, playing: true }, see: "Everybody listens carefully, and still more than half of the frames are lost. Listening only helps if you can hear the others. This is the **hidden station**." },
    ],
    hood: [
      "The bench plays every moment for every station: it draws, counts, stops while others send, and gives up a frame after seven tries, as the standard does. A frame lasts 24 moments here. Pauses between frames and acknowledgements are left out.",
      "Against hidden stations, a sender can first ask with a short frame (RTS), and the access point answers so that everybody hears it (CTS). Then the others stay quiet for the time that was announced.",
      "Winning the air costs almost the same time for a small packet as for a large one. So since Wi-Fi 4, many packets are sent in one go and acknowledged together (**aggregation**). Without it, the highest speeds would shrink to a small part.",
      "A phone sleeps most of the time. The access point keeps its packets and says in each beacon for whom something is waiting. With **target wake time** (Wi-Fi 6), both agree on fixed moments, so that a sensor may sleep for hours. This is also why the first ping to a sleeping phone often takes 100 ms or more.",
    ],
    practice: ["One slow device far away takes the air for longer than all the others, because its frames last longer. Taking old or distant devices off the network, or giving them another band, often helps more than a faster access point."],
    quiz: [
      { q: "Why does Wi-Fi not simply stop when it notices a collision, as old Ethernet did?", options: ["It cannot hear others while it sends", "It would cost too much power"], answer: 0, why: "Its own signal at the antenna is about a billion times louder than anybody else's." },
      { q: "Twice as many stations want to send. What happens to the share of each?", options: ["It stays the same", "It is about half", "It falls by more than half"], answer: 2, why: "The air is divided among twice as many, and more of it is lost to collisions." },
    ],
    deeper: ["Wi-Fi 6 adds a second way: the access point divides a channel into small parts and tells several stations to send at the same time, each in its own part (OFDMA). This saves the countdown and helps most with many small packets. Calls and video draw from smaller ranges than downloads and so win more often, which is all that priority means on Wi-Fi."],
  },
  {
    slug: "wifi-frames", title: "Inside a Wi-Fi frame", minutes: 10, also: ["802.11", "beacon", "probe", "association", "deauthentication", "bssid", "management frame", "wifi frame analysis", "authentication frame", "probe request", "ampdu"],
    summary: "Read beacons, data frames and goodbyes byte by byte, and see what every stranger can read.",
    intuition: [
      "A shop does more than sell. It hangs out a sign, opens the door, says goodbye. On the air it is the same: only some frames carry data. The rest is **management**: “here I am”, “may I come in?”, “please leave”. And after each frame comes a tiny “got it”.",
      "Everybody in the street can see the sign. In the same way, any radio nearby can read who talks to whom, even if the contents are encrypted.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Beacon", s: "I am here", tone: "neg" }, { t: "Authentication", s: "a formality in WPA2" }, { t: "Association", s: "let me in", tone: "pos" }, { t: "Data", s: "encrypted", tone: "goal" }] }, say: "The way into a network. The password is checked after the association, with four more messages." },
    ],
    maths: [
      { say: "The first byte says what kind of frame it is. Its bits, from high to low, are 4 for the subtype, 2 for the type and 2 for the version:", tex: "\\texttt{80} = \\underbrace{1000}_{\\text{beacon}}\\ \\underbrace{00}_{\\text{management}}\\ \\underbrace{00}_{\\text{version 0}}" },
      { say: "A beacon is sent every 100 units of 1,024 microseconds:", tex: "100 \\times 1024\\,\\mu s = 102.4\\,\\text{ms}" },
    ],
    bench: "Choose a kind of frame and tap its bytes.",
    experiments: [
      { try: "Read a beacon.", set: { kind: "beacon", ssid: "Mango Cafe", retry: false }, see: "It names the network, the speeds and the kind of encryption. It goes to everybody, about ten times a second, all day long." },
      { try: "Read a data frame from the phone.", set: { kind: "up", retry: false }, see: "It has three addresses. An Ethernet frame needs two, but here the access point stands in between: the phone, the access point, and the device behind it." },
      { try: "Read a goodbye with reason 4.", set: { kind: "deauth", reason: 4, retry: false }, see: "“Inactivity”, in 30 bytes. Nothing is encrypted. In old networks anybody could forge this frame and throw others out. Protected management frames, which WPA3 demands, add a proof." },
      { try: "Read an acknowledgement.", set: { kind: "ack", retry: false }, see: "14 bytes with one address and no sender. It comes 16 microseconds after the frame, so there is no doubt what it refers to. If it is missing, the frame is sent again." },
    ],
    hood: [
      "Look at the second byte while you switch on “Sent a second time”. A single bit changes. In a real recording, the share of frames with this bit is the best sign of a bad radio link: above a tenth, it is worth a look.",
      "The third field, the duration, is a promise: “the air is mine for so long”. Every station that hears it stays quiet, even if it cannot hear the answer.",
      "Getting in follows a fixed order: listen for beacons or ask with a **probe**, then authentication, then association, and then the keys. The step called authentication checks nothing in WPA2 and dates from older times. With WPA3 the real check (SAE) takes place there. Knowing the order helps with every fault: the last frame that went well tells you where to look.",
    ],
    practice: ["To record such frames, a network card has to be in **monitor mode**, which Linux supports for many cards. Only record networks that are yours or for which you have permission. In many countries, anything else is against the law."],
    quiz: [
      { q: "A network is “hidden”, its beacons carry no name. Is it safe from strangers?", options: ["Yes, nobody can find it", "No, the name appears when a device connects"], answer: 1, why: "The phone has to say the name in its association request, in the clear. Its owner's phone even calls for it on the road." },
      { q: "What can a stranger see of an encrypted data frame?", options: ["Nothing", "Who sends to whom, and how much", "The contents"], answer: 1, why: "The addresses and the length are in the clear. Only the contents are encrypted." },
    ],
    deeper: ["Since addresses are visible, a phone could be followed through a city. Modern phones therefore invent a new MAC address for each network. This breaks everything that recognises devices by their address, such as filters or fixed DHCP addresses. A filter for MAC addresses was never a protection anyway: a valid address can be read from the air and copied."],
  },
  {
    slug: "roaming", title: "Walking through the building", minutes: 8, also: ["roaming", "802.11r", "802.11k", "802.11v", "fast transition", "sticky client", "mesh", "ess", "bss transition", "site survey", "voice over wifi"],
    summary: "Walk from one access point to the next with a phone call running, and hear how long the silence is.",
    intuition: [
      "You walk through a long building with a torch and look for the lamp that lights your book. When do you go over to the next lamp? If you wait until you can hardly read, you strain your eyes for a long time. If you change at every flicker, you run back and forth.",
      "This is **roaming**. Several access points share one name, and the phone passes from one to the next. What surprises most people: **the phone decides**, not the network. The network can only advise.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Signal gets weak", tone: "neg" }, { t: "Look around", s: "who else is there?" }, { t: "Clearly better?", s: "by a margin" }, { t: "Change", s: "and get in again", tone: "goal" }] }, say: "Each of these steps can go wrong: too late, too long, too often, too slow." },
    ],
    maths: [
      { say: "The phone begins to look when its signal falls below a threshold. It changes when another is better by a margin $m$:", tex: "S_{\\text{now}} < S_{\\text{search}} \\quad\\text{and}\\quad S_{\\text{other}} > S_{\\text{now}} + m" },
      { say: "The signal falls with the distance $d$, indoors by about 30 dB for each factor of ten. So the margin means a detour in metres:", tex: "S(d) \\approx S(1) - 30\\log_{10} d" },
      { say: "A call drops out for the time the change takes. A voice packet comes every 20 ms:", tex: "\\text{packets lost} \\approx \\frac{t_{\\text{pause}}}{20\\,\\text{ms}}" },
    ],
    bench: "A walk between two access points, on 5 GHz. Orange and blue are the signals of both, green is what the phone uses.",
    experiments: [
      { try: "Walk with usual settings.", set: { search: -70, margin: 8, entry: "eap", apart: 60, power: 17, seed: 2 }, see: "One change, well behind the middle. For a quarter of a minute the signal is poor. And the full login at the end costs about half a second of silence." },
      { try: "Take a phone that hardly looks around.", set: { search: -88, margin: 8, entry: "eap", apart: 60, power: 17, seed: 2 }, see: "It never changes. At the end it stands next to the second access point and still talks to the first, slowly, and it holds up all others on that channel." },
      { try: "Take one that jumps at every gain.", set: { search: -50, margin: 0, entry: "eap", apart: 60, power: 17, seed: 3 }, see: "Around the middle it goes back and forth, and every change is a gap in the call. The margin is there to prevent that." },
      { try: "Prepare the change with 802.11r.", set: { search: -70, margin: 8, entry: "ft", apart: 60, power: 17, seed: 2 }, see: "The next access point already has the key. Of half a second, some 40 ms are left, and nobody hears that." },
      { try: "Put the access points closer together.", set: { search: -70, margin: 8, entry: "ft", apart: 35, power: 17, seed: 2 }, see: "The stretch with a poor signal nearly disappears. But keep an eye on the channels: neighbours need different ones." },
    ],
    hood: [
      "The lengths of the pauses on the bench are typical values. A full login at work sends many messages to a server. With 802.11r (**fast transition**) the keys for the neighbours are derived beforehand. 802.11k gives the phone a list of neighbours, so that it need not search all channels. With 802.11v the network can ask it to change.",
      "Threshold and margin are set in the software of each phone, and makers rarely tell. Two phones on the same walk may therefore behave quite differently. So test with the devices that will really be used.",
    ],
    practice: ["The most frequent mistake when planning is access points that shout. With full power each can be heard everywhere, and phones stick to the first. Better have more of them with less power, about 15 to 20 dB apart in the middle of each room, different channels, and slow old rates switched off. In a home with **mesh** boxes, the way between the boxes counts too: if it runs over the same radio, it halves the speed. A cable is always better."],
    quiz: [
      { q: "A laptop is stuck to a far access point although a near one is free. Who has to act?", options: ["The access points", "The laptop, since it decides. The network can only ask or throw it out"], answer: 1, why: "In Wi-Fi the client chooses. In mobile networks it is the other way round, there the network leads the phone." },
      { q: "What does 802.11r shorten?", options: ["The search for access points", "Getting in again after the change"], answer: 1, why: "The keys are ready. The search is made shorter by 802.11k." },
    ],
    deeper: ["In the log you can recognise a change by a new BSSID with the same name, often “CTRL-EVENT-CONNECTED” with another address. The address of the device itself should stay the same: both access points must lead into the same network. If they lead into different ones, the change works, but all connections break. In large halls a controller, or a tunnel to a central place, makes sure that it stays one network."],
  },
];
