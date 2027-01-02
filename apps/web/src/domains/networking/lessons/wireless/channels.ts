import type { Lesson } from "../../../types.ts";

const chapter = "Channels and bands";

export const CHANNELS: Lesson[] = [
  {
    slug: "wifi-channels", title: "Wi-Fi channels and interference", chapter, minutes: 11, also: ["1 6 11", "co-channel interference", "adjacent channel", "channel width", "wifi analyzer", "channel bonding"],
    summary: "How networks nearby share the radio space, and which channel to choose.",
    idea: {
      what: "A Wi-Fi channel is a slice of the radio space in which one network sends and listens.",
      problem: "In your block of flats, an app shows 14 networks. Yours is on channel 3, where nobody else is. And still it is slow every evening. How can an empty channel be a bad choice?",
      example: {
        say: "The numbers are 5 MHz apart, but each network needs 20. Your network and two neighbours:",
        table: { head: ["Network", "Channel", "Takes up"], rows: [["neighbour A", "1", "2,402 to 2,422 MHz"], ["you", "3", "2,412 to 2,432 MHz"], ["neighbour B", "6", "2,427 to 2,447 MHz"]] },
        then: "You share 10 MHz with A and 5 MHz with B. You disturb both, and both disturb you. On channel 11, from 2,452 to 2,472 MHz, you would be alone.",
      },
      words: [
        { term: "MHz", means: "a million swings per second. Here also the width of a slice." },
        { term: "Interference", means: "another signal in your slice that your device cannot understand." },
        { term: "Taking turns", means: "networks on the same channel hear each other and wait politely." },
        { term: "Channel width", means: "20, 40, 80, 160 or 320 MHz. Twice as wide is about twice as fast, and needs twice the space." },
      ],
    },
    intuition: [
      "Three groups sit in one room. If two of them share a table, they can hear each other and take turns. If they sit at tables that are half pushed together, each hears the other only as mumbling, does not wait, and is disturbed all the time.",
      "The 2.4 GHz band has 13 **channels**, but they are only 5 MHz apart, and a network needs 20. Neighbouring numbers overlap. Only three fit side by side: 1, 6 and 11.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "side by side", items: [{ t: "1", tone: "neg" }, { t: "6", tone: "goal" }, { t: "11", tone: "pos" }] }, { name: "in each other's way", items: [{ t: "1", tone: "neg" }, { t: "3", tone: "goal" }, { t: "6", tone: "pos" }] }] }, say: "The numbers are close together, but the channels are four numbers wide." },
    ],
    bench: "Your network and two neighbours, all of them busy. Move your channel.",
    experiments: [
      { try: "Sit in the middle, on channel 3, between 1 and 6.", set: { mine: 3, a: 1, b: 6, mhz: 20 }, see: "You overlap with both, and all three suffer. You are left with about a third, and you also took half from your neighbours." },
      { try: "Join neighbour A on channel 1.", set: { mine: 1, a: 1, b: 6, mhz: 20 }, see: "You have 50%, which is more than before. You hear each other and take turns. Neighbour B is not disturbed at all." },
      { try: "Go to channel 11.", set: { mine: 11, a: 1, b: 6, mhz: 20 }, see: "All three have their own channel. The band now carries three full channels instead of less than one and a half." },
      { try: "Make all channels 40 MHz wide.", set: { mine: 11, a: 1, b: 6, mhz: 40 }, see: "In this band there is no room for wide channels side by side. Everybody overlaps, and the double width does not make up for it." },
    ],
    hood: [
      "**1. Each network sends in its slice**, 20 MHz or more around the middle.",
      "**2. A device that wants to send listens first.** If it recognises other Wi-Fi in its slice, it waits.",
      "**3. On the same channel this works well.** Both understand each other and take turns.",
      "**4. With a partial overlap, it does not.** The other one is only noise. Often nobody waits, and both messages are damaged.",
      "**5. Without overlap**, both can send at the same time.",
      "**About the bench.** It counts a full overlap as taking turns. For a partial one it assumes a loss that is somewhat larger than the shared part. The exact loss depends on how loud the neighbour is. That a partial overlap is worse than sharing is well measured.",
    ],
    maths: [
      { say: "The middle of channel $c$, in MHz:", tex: "f = 2407 + 5c", where: [["c", "the number of the channel, 1 to 13"]] },
      { say: "The share of the width $B$ that two channels have in common:", tex: "o = \\max\\Big(0,\\ 1 - \\frac{5\\,|c_1 - c_2|}{B}\\Big)", where: [["B", "the width, for example 20 MHz"], ["|c_1 - c_2|", "how many numbers they are apart"]] },
      { say: "Networks on the same channel take turns, so with $k$ of them each gets:", tex: "\\frac{1}{k}", where: [["k", "networks on this channel, yours included"]] },
    ],
    code: `$ nmcli -f SSID,CHAN,SIGNAL,FREQ dev wifi list     # who is there?
SSID        CHAN  SIGNAL  FREQ
Home        3     78      2422 MHz
Sharma_2G   1     64      2412 MHz
FlatB       6     71      2437 MHz
# In hostapd.conf:  channel=11`,
    detail: {
      use: ["To find a quiet channel in a block of flats.", "To give neighbouring access points of your own different channels."],
      avoid: ["Channels between 1, 6 and 11 with a width of 20 MHz.", "40 MHz in the 2.4 GHz band, unless nobody lives near you."],
      mistakes: [
        { see: "You picked the channel with the fewest names.", fix: "Count the strong networks and look at how busy they are. Ten sleeping ones are better than one that streams all evening." },
        { see: "The router is set to “auto” and stays on a bad channel for months.", fix: "Many look only at the start. Restart it in the evening, when all neighbours are on." },
        { see: "All your access points use the same channel, “so that roaming works”.", fix: "Roaming needs the same name, not the same channel. Give neighbours different ones." },
      ],
      compare: { head: ["Neighbour is", "What happens", "You get"], rows: [["far enough away", "nothing", "all"], ["on the same channel", "you take turns", "about a half"], ["on half of it", "you disturb each other", "less than a half"]] },
    },
    practice: ["Look at what is there before you choose. A Wi-Fi analyser app shows all networks with channel and strength. Then take 1, 6 or 11, whichever has the fewest strong neighbours."],
    quiz: [
      { q: "Your neighbours are on 1 and 6. Which channel do you take?", options: ["3", "8", "11"], answer: 2, why: "It is the only one that overlaps with neither." },
      { q: "Everybody around uses 1, 6 and 11. Is channel 4 a clever choice?", options: ["No, it is disturbed by two of them and disturbs both", "Yes, nobody is there, so the channel is completely free", "Yes, if the router lowers its power on that channel"], answer: 0, why: "Nobody has that number, but the air there is taken." },
    ],
    deeper: ["In Europe and India, channel 13 is allowed as well, and some use 1, 5, 9 and 13. This gives four channels with a very small overlap. It works only if all neighbours do the same, and some devices from the USA cannot see channel 13 at all. Other things live in this band too: Bluetooth, which jumps around busy channels, wireless cameras, and microwave ovens around channel 9."],
  },
  {
    slug: "wifi-bands", title: "Wi-Fi bands: 2.4, 5 and 6 GHz", chapter, minutes: 11, also: ["2.4 ghz", "5 ghz", "6 ghz", "wifi 6e", "dfs", "radar", "band steering", "dual band", "tri-band", "afc", "spectrum"],
    summary: "Which of the three bands reaches far, which has room, and which one to use when.",
    idea: {
      what: "A Wi-Fi band is a range of frequencies that Wi-Fi may use. There are three: a low one that reaches far, and two higher ones with much more room.",
      problem: "Your router shows two names, Home and Home_5G. Which one should the phone in the garden use, and which one the television next to the router? “5 is more than 2.4” is not the answer.",
      example: {
        say: "Two things count: how much signal is lost, and how many channels there are:",
        table: { head: ["Band", "Lost in a brick wall", "Channels side by side"], rows: [["2.4 GHz", "6 dB", "3"], ["5 GHz", "10 dB", "about 25"], ["6 GHz", "11 dB", "up to 59"]] },
        then: "The phone in the garden takes 2.4 GHz, because it gets through the walls. The television takes 5 or 6 GHz, because there it need not share.",
      },
      words: [
        { term: "GHz", means: "a billion swings per second. The higher, the more is lost on the way." },
        { term: "DFS", means: "a rule for 5 GHz channels that belong to radar: listen first, and leave when a radar appears." },
        { term: "Wi-Fi 6E", means: "Wi-Fi 6 in the 6 GHz band." },
        { term: "Band steering", means: "the access point tries to lead devices to the better band." },
      ],
    },
    intuition: [
      "The 2.4 GHz band is an old country road: it goes everywhere, even into the last village, but it has three lanes, and everybody uses it. 5 GHz is a motorway with many lanes and fewer exits. 6 GHz is a new motorway that only new cars may use.",
      "On an empty night, the motorway wins if you live near it. In the last village, you are glad about the country road.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "2.4 GHz", v: 3, tone: "neg", note: "3 channels" }, { t: "5 GHz", v: 25, tone: "pos", note: "about 25, some with radar" }, { t: "6 GHz", v: 59, tone: "goal", note: "up to 59, only new devices" }] }, say: "Room for channels of 20 MHz side by side. This, and not a higher speed, is the main reason to go up." },
    ],
    bench: "The same place in all three bands. Every bar shows what is left for you.",
    experiments: [
      { try: "A flat with 12 networks around, one wall away.", set: { metres: 8, walls: 1, networks: 12, mhz: "20", radar: true }, see: "At 2.4 GHz the link is the fastest of all, 143, but four networks share it. 5 GHz wins because you are alone there." },
      { try: "Go to the far end of the garden.", set: { metres: 16, walls: 2, networks: 12, mhz: "20", radar: true }, see: "Now 2.4 GHz wins, although you share it. The other two hardly get through the walls." },
      { try: "A large block with 30 networks, and wide channels.", set: { metres: 5, walls: 0, networks: 30, mhz: "80", radar: true }, see: "With 80 MHz there is no room at 2.4 GHz at all, and at 5 GHz five networks share each channel. 6 GHz is more than twice as good." },
      { try: "Leave out the channels with radar.", set: { metres: 5, walls: 0, networks: 30, mhz: "80", radar: false }, see: "Only two wide channels are left at 5 GHz, and 15 networks share each. Many routers avoid the radar channels, which is why these are often quiet." },
    ],
    hood: [
      "**1. A higher frequency means a smaller antenna**, and it catches less of the wave. That costs 7 dB between 2.4 and 5 GHz, even in an open field.",
      "**2. Walls take more** from higher frequencies.",
      "**3. The higher bands are wider**, so there is room for many channels, and for wide ones.",
      "**4. In 5 GHz, some channels belong to weather and other radar.** The access point listens for a minute before it starts there (sometimes ten). When it hears a radar, it has to leave within seconds.",
      "**5. In 6 GHz only devices with Wi-Fi 6E or newer may talk**, and only with WPA3. No old device slows things down.",
      "**About the bench.** The networks spread evenly over the channels, and all of them are busy. The numbers of channels are those of the USA. In Europe 6 GHz has 24 channels of 20 MHz, and other countries differ.",
    ],
    maths: [
      { say: "What a higher frequency loses, compared with a lower one, over the same way:", tex: "20\\log_{10}\\frac{f_2}{f_1} = 20\\log_{10}\\frac{5500}{2437} \\approx 7\\ \\text{dB}", where: [["f_1, f_2", "the two frequencies in MHz"]] },
      { say: "Your share, if $n$ busy networks spread over $k$ channels:", tex: "\\text{left} = \\frac{\\text{link speed}}{\\max(1,\\ n/k)}", where: [["n", "networks that can hear each other"], ["k", "channels that fit side by side"]] },
    ],
    code: `$ iw list | grep -A60 Frequencies | head -12         # what your card may use
	* 2412.0 MHz [1] (20.0 dBm)
	* 5260.0 MHz [52] (20.0 dBm) (radar detection)
	* 5955.0 MHz [1] (disabled)
$ iw reg get                                          # the rules of your country
$ journalctl -u hostapd | grep DFS                    # did a radar chase it away?`,
    detail: {
      use: ["2.4 GHz for far rooms, the garden, and small devices such as sensors.", "5 GHz as the usual band for everything else.", "6 GHz for new devices in the same room or the next one."],
      avoid: ["2.4 GHz for television and work, if 5 GHz gets there.", "160 MHz in a block of flats at 5 GHz. There are only two such channels."],
      mistakes: [
        { see: "A new gadget cannot find your network.", fix: "Most cheap ones know only 2.4 GHz. Switch this band on, and use WPA2 there." },
        { see: "The network disappears for a minute now and then.", fix: "It sits on a radar channel and has to move. Choose 36 to 48, or live with it." },
        { see: "The phone clings to 2.4 GHz in the same room.", fix: "Its signal is stronger, and the phone looks only at that. Lower the power of 2.4 GHz, so that it is about 6 dB weaker." },
      ],
      compare: { head: ["Band", "Reach", "Room", "Devices"], rows: [["2.4 GHz", "far", "little", "all"], ["5 GHz", "middle", "a lot", "nearly all"], ["6 GHz", "short", "most", "only new ones"]] },
    },
    practice: ["Give all bands the same name and let the devices choose. For the few that choose badly, make a second name that exists only at 2.4 GHz and call it something like Home-Things. Sensors, lamps and printers go there, and everything that needs speed stays out."],
    quiz: [
      { q: "Why is 5 GHz usually better in a block of flats?", options: ["It goes through walls more easily", "It has room for many networks side by side", "It uses more power"], answer: 1, why: "It even gets through walls less well. That helps too: the neighbours are quieter." },
      { q: "What must an access point do on a radar channel?", options: ["Listen first, and leave when it hears a radar", "Send with half the power until the radar has passed", "Ask the weather service which channel it may use"], answer: 0, why: "The radar was there first. This rule is called DFS." },
    ],
    deeper: ["For 6 GHz many countries allow only weak access points inside buildings, because radio links and satellites use the band as well. A stronger sender has to ask a database on the internet which channels are free at its place (**AFC**). How much of the band is open differs from country to country, and some have given the upper half to mobile networks. Look up the rules for yours before you pay extra for 6 GHz."],
  },
];
