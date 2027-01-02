import type { Lesson } from "../../../types.ts";

const chapter = "Joining and moving";

export const MOVING: Lesson[] = [
  {
    slug: "wifi-frames", title: "Wi-Fi frames", chapter, minutes: 12, also: ["802.11", "beacon", "probe", "association", "deauthentication", "bssid", "management frame", "wifi frame analysis", "authentication frame", "probe request", "monitor mode"],
    summary: "What a Wi-Fi message contains, and which parts anyone can read.",
    idea: {
      what: "A Wi-Fi frame is one single message on the air. Some frames carry your data, and many others only keep the network going.",
      problem: "Your phone says “connecting…” and gives up. The password is right, the signal is good. Somewhere between “I see the network” and “I am in”, something goes wrong. Where?",
      example: {
        say: "Joining a network always follows the same order. Look for the last line that worked:",
        table: { head: ["", "Frame", "From", "Says"], rows: [["1", "Beacon", "access point", "I am Mango Cafe"], ["2", "Authentication", "both", "hello, hello"], ["3", "Association", "phone, then answer", "let me in. Yes"], ["4", "Four key messages", "both", "we both know the password"]] },
        then: "If line 3 fails, the access point is full or does not support your phone. If line 4 fails, the password is wrong. The frames tell you.",
      },
      words: [
        { term: "SSID", means: "the name of the network, such as Mango Cafe." },
        { term: "BSSID", means: "the MAC address of one access point's radio. Several can share one name." },
        { term: "Management frame", means: "a frame without data: announcing, joining, leaving." },
        { term: "Acknowledgement", means: "a tiny frame after each other one: got it." },
      ],
    },
    intuition: [
      "A shop does more than sell. It hangs out a sign, opens the door, says goodbye. On the air it is the same: only some frames carry data. The rest is **management**: “here I am”, “may I come in?”, “please leave”. And after each frame comes a tiny “got it”.",
      "Everybody in the street can see the sign. In the same way, any radio nearby can read who talks to whom, even if the contents are encrypted.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Beacon", s: "I am here", tone: "neg" }, { t: "Authentication", s: "a formality in WPA2" }, { t: "Association", s: "let me in", tone: "pos" }, { t: "Data", s: "encrypted", tone: "goal" }] }, say: "The way into a network. The password is checked after the association, with four more messages." },
    ],
    bench: "Choose a kind of frame and tap its bytes.",
    experiments: [
      { try: "Read a beacon.", set: { kind: "beacon", ssid: "Mango Cafe", retry: false }, see: "It names the network, the speeds and the kind of encryption. It goes to everybody, about ten times a second, all day long." },
      { try: "Read a data frame from the phone.", set: { kind: "up", retry: false }, see: "It has three addresses. An Ethernet frame needs two, but here the access point stands in between: the phone, the access point, and the device behind it." },
      { try: "Read a goodbye with reason 4.", set: { kind: "deauth", reason: 4, retry: false }, see: "“Inactivity”, in 30 bytes. Nothing is encrypted. In old networks anybody could forge this frame and throw others out. Protected management frames, which WPA3 demands, add a proof." },
      { try: "Read an acknowledgement.", set: { kind: "ack", retry: false }, see: "14 bytes with one address and no sender. It comes 16 microseconds after the frame, so there is no doubt what it refers to. If it is missing, the frame is sent again." },
    ],
    hood: [
      "**1. The first two bytes** say what kind of frame it is, and contain some marks. One of them means “sent a second time”.",
      "**2. The duration** is a promise: the air is mine for so long. Everybody who hears it keeps quiet.",
      "**3. Three addresses follow**: the receiver on the air, the sender on the air, and the device behind the access point.",
      "**4. A number** shows if a frame has come twice.",
      "**5. The contents**, encrypted if the network has a password.",
      "**6. A check sum** at the end. If it does not fit, the frame is dropped, no acknowledgement comes, and the sender repeats it.",
      "The step called authentication checks nothing in WPA2 and dates from older times. With WPA3 the real check of the password takes place there.",
      "**About the bench.** It builds real frames, byte by byte, with a correct check sum.",
    ],
    maths: [
      { say: "The first byte says what kind of frame it is. Its bits, from high to low, are 4 for the subtype, 2 for the type and 2 for the version:", tex: "\\texttt{80} = \\underbrace{1000}_{\\text{beacon}}\\ \\underbrace{00}_{\\text{management}}\\ \\underbrace{00}_{\\text{version 0}}", where: [["\\texttt{80}", "the byte in hex. In bits it is 1000 0000"]] },
      { say: "A beacon is sent every 100 units of 1,024 microseconds:", tex: "100 \\times 1024\\,\\mu s = 102.4\\,\\text{ms}", where: [["1024\\,\\mu s", "the time unit of Wi-Fi, a little more than a millisecond"]] },
    ],
    code: `# Listen on channel 6 with a card that supports monitor mode. Only in your own network.
$ sudo iw phy phy0 interface add mon0 type monitor
$ sudo ip link set mon0 up && sudo iw dev mon0 set channel 6
$ sudo tcpdump -i mon0 -e -n 'type mgt and not subtype beacon'
# Useful filters in Wireshark:
#   wlan.fc.retry == 1                 sent a second time
#   wlan.fc.type_subtype == 0x0c       a goodbye (deauthentication)`,
    detail: {
      use: ["If a device cannot join and its messages do not say why.", "To measure the share of repeats, the best sign of a bad link.", "To see who takes up the air."],
      avoid: ["In networks of others. It is against the law in many countries.", "As the first step. The log of the access point often says it more quickly."],
      mistakes: [
        { see: "You record on your laptop and see only your own data.", fix: "The card is not in monitor mode, or it does not support it." },
        { see: "You see beacons but no data frames of a fast device.", fix: "Your card is older or has fewer antennas than the device. It can only read what it could receive itself." },
        { see: "A filter for MAC addresses lets somebody in anyway.", fix: "Addresses can be read from the air and copied. Use a good password and WPA3." },
      ],
      compare: { head: ["Kind", "Examples", "Encrypted"], rows: [["Management", "beacon, association, goodbye", "no, with WPA3 partly protected"], ["Control", "acknowledgement, RTS, CTS", "no"], ["Data", "your traffic", "contents yes, addresses no"]] },
    },
    practice: ["To record such frames, a network card has to be in **monitor mode**, which Linux supports for many cards. Only record networks that are yours or for which you have permission. In many countries, anything else is against the law."],
    quiz: [
      { q: "A network is “hidden”, its beacons carry no name. Is it safe from strangers?", options: ["Yes, nobody can find it at all", "No, the name appears when a device connects", "Yes, if the password is long"], answer: 1, why: "The phone has to say the name in its association request, in the clear. Its owner's phone even calls for it on the road." },
      { q: "What can a stranger see of an encrypted data frame?", options: ["Nothing, encryption hides the whole frame from strangers", "Who sends to whom, and how much", "The contents, but not who sent them or to whom"], answer: 1, why: "The addresses and the length are in the clear. Only the contents are encrypted." },
    ],
    deeper: ["Since addresses are visible, a phone could be followed through a city. Modern phones therefore invent a new MAC address for each network. This breaks everything that recognises devices by their address, such as filters or fixed DHCP addresses. A filter for MAC addresses was never a protection anyway: a valid address can be read from the air and copied."],
  },
  {
    slug: "roaming", title: "Roaming between access points", chapter, minutes: 11, also: ["wifi roaming", "802.11r", "802.11k", "802.11v", "fast transition", "sticky client", "ess", "bss transition", "site survey", "voice over wifi"],
    summary: "How a phone changes from one access point to the next.",
    idea: {
      what: "Roaming is the change from one access point to another of the same network, while you walk and go on talking.",
      problem: "You walk through the office in a call. Halfway along the corridor your voice breaks up, then there is silence, and then it is fine again. There are enough access points. Why did the phone not simply take the nearest one all the time?",
      example: {
        say: "The phone uses access point A and looks around only below −70 dBm. B must be at least 8 dB better:",
        table: { head: ["Metres", "A", "B", "The phone"], rows: [["10", "−60", "−81", "stays, −60 is fine"], ["30", "−74", "−74", "looks around, stays: B is not better"], ["38", "−78", "−70", "changes to B"]] },
        then: "The middle was at 30 metres, and the phone changed at 38. For these 8 metres it used the worse one. That is on purpose, so that it does not jump back and forth.",
      },
      words: [
        { term: "BSSID", means: "the address of one access point. The name stays the same, this changes." },
        { term: "Threshold", means: "the signal below which the phone begins to look for others." },
        { term: "Margin", means: "how much better the other one has to be." },
        { term: "Sticky", means: "a device that stays too long with a bad access point." },
      ],
    },
    intuition: [
      "You walk through a long building with a torch and look for the lamp that lights your book. When do you go over to the next lamp? If you wait until you can hardly read, you strain your eyes for a long time. If you change at every flicker, you run back and forth.",
      "This is **roaming**. Several access points share one name, and the phone passes from one to the next. What surprises most people: **the phone decides**, not the network. The network can only advise.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Signal gets weak", tone: "neg" }, { t: "Look around", s: "who else is there?" }, { t: "Clearly better?", s: "by a margin" }, { t: "Change", s: "and get in again", tone: "goal" }] }, say: "Each of these steps can go wrong: too late, too long, too often, too slow." },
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
      "**1. The phone measures** the signal of its access point all the time.",
      "**2. Below its threshold, it looks for others.** For this it leaves its channel for short moments. With **802.11k** it gets a list of neighbours and need not try all channels.",
      "**3. If another one is better by the margin, it decides to change.** With **802.11v** the network can suggest it.",
      "**4. It says hello to the new one** and asks to be let in.",
      "**5. New keys are made.** At work this can mean a full login at a server. With **802.11r** the keys for the neighbours are ready beforehand.",
      "**6. The network learns the new place**, and data flows again.",
      "Threshold and margin are set in the software of each phone, and makers rarely tell. So test with the devices that will really be used.",
      "**About the bench.** A walk at 1.2 metres per second with a signal that shakes a little. The lengths of the pauses are typical values.",
    ],
    maths: [
      { say: "The phone begins to look when its signal falls below a threshold. It changes when another is better by a margin $m$:", tex: "S_{\\text{now}} < S_{\\text{search}} \\quad\\text{and}\\quad S_{\\text{other}} > S_{\\text{now}} + m", where: [["S", "the signal in dBm"], ["m", "the margin in dB"]] },
      { say: "The signal falls with the distance $d$, indoors by about 30 dB for each factor of ten. So the margin means a detour in metres:", tex: "S(d) \\approx S(1) - 30\\log_{10} d", where: [["S(1)", "the signal at one metre"], ["d", "the distance in metres"]] },
      { say: "A call drops out for the time the change takes. A voice packet comes every 20 ms:", tex: "\\text{packets lost} \\approx \\frac{t_{\\text{pause}}}{20\\,\\text{ms}}", where: [["t_{\\text{pause}}", "how long no data flows, in milliseconds"]] },
    ],
    code: `# hostapd.conf on every access point of the same network
ssid=Office
mobility_domain=a1b2            # the same on all: they belong together
ft_over_ds=0
wpa_key_mgmt=WPA-EAP FT-EAP     # 802.11r beside the ordinary way
rrm_neighbor_report=1           # 802.11k
bss_transition=1                # 802.11v
$ journalctl -u wpa_supplicant | grep CONNECTED     # on a laptop: when did it change, and to whom?`,
    detail: {
      use: ["In every place with more than one access point.", "802.11r where people make calls while they walk."],
      avoid: ["802.11r with very old devices. Some of them do not see such a network at all.", "Throwing devices out as the usual way to make them change."],
      mistakes: [
        { see: "A laptop is stuck to an access point far away.", fix: "Lower the power of the access points, and switch off rates under 12 Mbit/s. Then the far one stops being attractive." },
        { see: "After the change, all connections are gone.", fix: "The new access point leads into another network, so the address no longer fits. Put both into the same VLAN." },
        { see: "Calls break in one certain spot.", fix: "Walk there with an app that shows the signal. Often the next access point is behind a corner and appears too late." },
      ],
      compare: { head: ["Standard", "Does", "Shortens"], rows: [["802.11k", "list of neighbours", "the search"], ["802.11v", "advice from the network", "the hesitation"], ["802.11r", "keys prepared", "the login"]] },
    },
    practice: ["The most frequent mistake when planning is access points that shout. With full power each can be heard everywhere, and phones stick to the first. Better have more of them with less power, about 15 to 20 dB apart in the middle of each room, and on different channels."],
    quiz: [
      { q: "A laptop is stuck to a far access point although a near one is free. Who has to act?", options: ["The access points, which hand the laptop over themselves", "The laptop, since it decides where it connects", "The router, which assigns each laptop to an access point"], answer: 1, why: "In Wi-Fi the client chooses. The network can only ask, or throw it out. In mobile networks it is the other way round, there the network leads the phone." },
      { q: "What does 802.11r shorten?", options: ["The search for access points", "Getting in again after the change", "Finding a quieter channel"], answer: 1, why: "The keys are ready. The search is made shorter by 802.11k." },
    ],
    deeper: ["In the log you can recognise a change by a new BSSID with the same name, often “CTRL-EVENT-CONNECTED” with another address. The address of the device itself should stay the same: both access points must lead into the same network. If they lead into different ones, the change works, but all connections break. In large halls a controller, or a tunnel to a central place, makes sure that it stays one network."],
  },
  {
    slug: "mesh-wifi", title: "Mesh Wi-Fi and repeaters", chapter, minutes: 11, also: ["mesh", "repeater", "range extender", "backhaul", "access point", "powerline", "802.11s", "easymesh", "wireless bridge", "dead zone"],
    summary: "How boxes that pass the signal on reach far rooms, and what each step costs.",
    idea: {
      what: "Mesh Wi-Fi is a network of several boxes that pass your data on through the air, from one to the next, until it reaches the router.",
      problem: "At the far end of your flat there is no Wi-Fi. The shop offers a repeater for 25 euros, a mesh set for 250, and an electrician offers a cable. What is the difference, apart from the price?",
      example: {
        say: "The laptop is 24 metres from the router, behind three walls. Boxes stand at even distances:",
        table: { head: ["What you do", "The laptop gets"], rows: [["only the router", "nothing"], ["2 boxes on the same radio", "22 Mbit/s"], ["3 boxes on the same radio", "65 Mbit/s"], ["3 boxes with a radio of their own", "195 Mbit/s"]] },
        then: "Boxes help, because each way is short. But on the same radio they have to take turns: while one passes data on, the others must be quiet.",
      },
      words: [
        { term: "Backhaul", means: "the link between the boxes, by which the data goes back to the router." },
        { term: "Repeater", means: "a single box that repeats everything on the same channel." },
        { term: "Tri-band", means: "a box with three radios, one of them often only for the backhaul." },
        { term: "Hop", means: "one step from box to box." },
      ],
    },
    intuition: [
      "People stand in a row and pass buckets of water along. The more people, the shorter each way, and the easier it is. But suppose there is only one bucket for all. Then while one person walks, all others wait. That is a **repeater** on the same channel.",
      "With a second bucket for the way between the people, two things can happen at once. And a pipe, which means a cable, needs no buckets at all.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Router", s: "at the line", tone: "neg" }, { t: "Box 2", s: "passes on", tone: "pos" }, { t: "Box 3", s: "passes on", tone: "pos" }, { t: "Laptop", tone: "goal" }] }, say: "Every arrow through the air costs time on the channel, unless it has a radio of its own." },
    ],
    bench: "A long flat with a wall every six metres. The router is on the left, the laptop at the far right.",
    experiments: [
      { try: "24 metres with the router alone.", set: { boxes: 1, metres: 24, back: "same" }, see: "Nothing. The signal does not get through three walls and this distance." },
      { try: "Three boxes on the same radio.", set: { boxes: 3, metres: 24, back: "same" }, see: "65 Mbit/s. Every link in the picture runs at 324, but the three steps share the time, and overhead comes on top." },
      { try: "Give the boxes a radio of their own.", set: { boxes: 3, metres: 24, back: "own" }, see: "195 Mbit/s, three times as much. This is what you pay for in a better mesh set." },
      { try: "Add a fourth box on the same radio.", set: { boxes: 4, metres: 24, back: "same" }, see: "54, less than with three. The ways are a little shorter, but there is one more step. More boxes are not always better." },
    ],
    hood: [
      "**1. The boxes find each other** and measure how good each link is.",
      "**2. Each chooses its way to the router**, directly or through another box. They look again when something changes.",
      "**3. A laptop connects to one of them** and sends its data.",
      "**4. The box passes it on**, over the same radio, over another one or by cable.",
      "**5. The router sends it to the internet**, and the answer comes back by the same way.",
      "**About the bench.** Boxes stand at even distances, all with 80 MHz at 5 GHz. On the same radio only one box can send at a time. About 60% of the link speed is left for data.",
    ],
    maths: [
      { say: "On the same radio the times add up:", tex: "\\frac{1}{R} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\dots + \\frac{1}{R_k}", where: [["R_1 \\dots R_k", "the speeds of the steps. Three steps with 324 give 108"], ["R", "what is left in the end"]] },
      { say: "With a radio of its own, only the slowest step counts:", tex: "R = \\min(R_1, \\dots, R_k)", where: [["\\min", "the smallest of them"]] },
    ],
    code: `def same_radio(steps): return 1 / sum(1 / r for r in steps)
print(round(same_radio([324, 324, 324])))        # 108
print(round(same_radio([600, 600, 72])))         # 58: one bad step spoils it all
# Test it: run iperf3 on a computer at the router, and measure from each room
#   iperf3 -c 192.168.1.10 -t 10`,
    detail: {
      use: ["If a far room has no Wi-Fi and you cannot lay a cable.", "In a rented flat, for the time you live there."],
      avoid: ["If there is a network socket in the far room. Connect an ordinary access point there.", "More than two steps through the air for work or games."],
      mistakes: [
        { see: "The repeater stands in the room without Wi-Fi.", fix: "It has no signal there either. Put it halfway, where Wi-Fi is still good." },
        { see: "All boxes are close together, “for more power”.", fix: "They fill the same channel. One box for every one or two rooms is enough." },
        { see: "The laptop shows full bars, and it is slow.", fix: "The bars show the way to the next box. The bad step is the one behind it. Look into the app of the mesh." },
      ],
      compare: { head: ["Way", "Speed", "Effort"], rows: [["Repeater", "a half or less", "a plug"], ["Mesh with its own radio", "good", "a set of boxes"], ["Through the power line", "very uneven", "two plugs"], ["Cable and access point", "full", "a day of work"]] },
    },
    practice: ["A cable that is already there is worth looking for: old telephone wires often have four pairs, and a television cable can carry a network with an adapter (MoCA). Even one single box on a cable makes the whole mesh better, because all steps behind it get shorter."],
    quiz: [
      { q: "Two steps on the same radio, each with 400 Mbit/s. What is left at most?", options: ["400", "200", "800"], answer: 1, why: "Each piece of data has to go through the air twice, on the same channel." },
      { q: "Where should a repeater stand?", options: ["In the room without Wi-Fi, where the signal is weakest", "Halfway, where the signal is still good", "Next to the router, where the signal is strongest"], answer: 1, why: "It can only pass on what it receives well itself." },
    ],
    deeper: ["The word mesh is used for two things. In a real mesh every box can talk to every other and picks its way freely, which there is a standard for (802.11s). Most sets for the home build a simple tree towards the router. Wi-Fi 7 helps both: a box can use two bands at the same time for the link to the next one, so the border between “same radio” and “radio of its own” gets blurred."],
  },
];
