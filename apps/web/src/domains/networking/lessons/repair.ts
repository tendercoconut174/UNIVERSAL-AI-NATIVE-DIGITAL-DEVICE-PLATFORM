import type { Lesson } from "../../types.ts";

export const repair: Lesson[] = [
  {
    slug: "hostapd", title: "hostapd and wpa_supplicant", minutes: 12, also: ["access point on linux", "raspberry pi access point", "wpa_supplicant.conf", "hostapd.conf", "ieee80211w", "key_mgmt", "sae", "soft ap", "bridge", "nat hotspot", "country code", "regulatory domain", "iw", "networkmanager"],
    summary: "The two Linux programs that run an access point and a Wi-Fi client.",
    intuition: [
      "Two people can only agree if they have something in common. One offers tea or coffee, the other drinks only juice, and the meeting is over before it began. They never even got to what they wanted to talk about.",
      "On Linux, **hostapd** plays the access point and **wpa_supplicant** the client. Each has a small text file with what it offers and accepts. A connection goes through four gates in a fixed order, and most trouble is one line that closes one of them.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Find", s: "name, band, channel" }, { t: "Agree", s: "WPA2 or WPA3, frame protection", tone: "neg" }, { t: "Prove", s: "password", tone: "pos" }, { t: "Connected", s: "then DHCP", tone: "goal" }] }, say: "Whichever gate stops you tells you which lines to look at." },
    ],
    maths: [
      { say: "Both sides must share at least one method:", tex: "K_{AP} \\cap K_{client} \\ne \\varnothing" },
      { say: "`ieee80211w` is 0 for off, 1 for “if possible” and 2 for required. It fails if one side demands what the other has switched off:", tex: "\\{w_{AP},\\,w_{client}\\} = \\{0, 2\\}\\ \\Rightarrow\\ \\text{no connection}" },
      { say: "SAE needs protected frames on both sides:", tex: "\\text{SAE}\\ \\Rightarrow\\ w_{AP} \\ge 1 \\ \\text{and}\\ w_{client} \\ge 1" },
    ],
    bench: "Both files, and the log that follows from them. The controls change the lines.",
    experiments: [
      { try: "Write the name with a small letter at the client.", set: { apName: "Mango Cafe", myName: "Mango cafe", samePass: true, apKey: "WPA-PSK", myKey: "WPA-PSK", apMfp: 1, myMfp: 1, band: "g", only24: false }, see: "“No suitable network found”. The network is on the air and you can see it in a scan, but names are compared letter by letter." },
      { try: "Get the password wrong.", set: { apName: "Mango Cafe", myName: "Mango Cafe", samePass: false, apKey: "WPA-PSK", myKey: "WPA-PSK", apMfp: 1, myMfp: 1, band: "g", only24: false }, see: "The client is “associated” first and thrown out afterwards. That is the handshake from the WPA2 lesson: the proof in message 2 was wrong." },
      { try: "Offer only WPA3 to a client that only knows WPA2.", set: { apName: "Mango Cafe", myName: "Mango Cafe", samePass: true, apKey: "SAE", myKey: "WPA-PSK", apMfp: 2, myMfp: 1, band: "g", only24: false }, see: "“key mgmt mismatch”. The password was never looked at, so changing it cannot help." },
      { try: "Ask for WPA3 on both sides, but switch frame protection off at the client.", set: { apName: "Mango Cafe", myName: "Mango Cafe", samePass: true, apKey: "SAE", myKey: "SAE", apMfp: 2, myMfp: 0, band: "g", only24: false }, see: "The methods agree and it still fails, because WPA3 demands protected management frames. This is the most common mistake when people switch to WPA3." },
    ],
    hood: [
      "The bench goes through the same tests in the same order as the two programs, and writes log lines in their wording. The details of a line differ between versions.",
      "hostapd only does Wi-Fi. For a usable access point you also need a DHCP server (often `dnsmasq`), an address for the interface, and forwarding, if the clients should reach the internet.",
    ],
    practice: [
      "With a Raspberry Pi, these two files and `dnsmasq`, you can build your own access point in an evening. Start `hostapd -d /etc/hostapd/hostapd.conf` by hand first and read along. Only when it works, turn it into a service.",
      "Three lines are forgotten most often. **country_code**: without it, many channels stay locked, above all in the 5 GHz band. A second program that wants the same card: NetworkManager or another wpa_supplicant must leave it alone. And the way out: either put the card into a **bridge** with the cable, so that clients get addresses from the main router, or give it a network of its own, with DHCP, forwarding and NAT.",
    ],
    quiz: [
      { q: "The log says “associated”, and four seconds later “POSSIBLE-PSK-MISMATCH”. What do you check?", options: ["The channel", "The password", "The name of the network"], answer: 1, why: "Name, band and method were fine, or the client would not have got this far." },
      { q: "A client connects, but no page opens. Is hostapd to blame?", options: ["Probably not. Its work ends when the client is connected", "Yes, it hands out the addresses too", "Yes, it fetches the pages itself"], answer: 0, why: "Look at the DHCP server next." },
    ],
    deeper: ["An old wpa_supplicant treats `ieee80211w` as 0 if the line is missing. That is why a setup with `key_mgmt=SAE` alone can fail although nothing looks wrong. To check what both sides really offer, look at the RSN element in the beacon, which you met in the lesson on frames, or type `iw dev wlan0 scan`."],
  },
  {
    slug: "reading-logs", title: "Reading Wi-Fi logs", minutes: 10, also: ["log analysis", "grep", "journalctl", "wireless troubleshooting", "disconnects", "deauth reason", "wifi drops", "reason code", "log level"],
    summary: "What the messages of an access point tell you about a problem.",
    intuition: [
      "A doctor does not read a patient's life story line by line. They look for what repeats, and for what is different from healthy people. A single cough means nothing. The same cough every night at three means something.",
      "A log is read in the same way. Most lines are normal life: devices come, go and renew their keys. You look for the **device** that appears too often, and then for the **line** that keeps coming back.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "All lines" }, { t: "Count by device", tone: "neg" }, { t: "Only the loudest", tone: "pos" }, { t: "What repeats?", tone: "goal" }] }, say: "From hundreds of lines to one sentence, in three steps." },
    ],
    maths: [
      { say: "If a healthy device writes $m$ lines an hour, look at those far above. Counts scatter by about their root:", tex: "n > m + 3\\sqrt m" },
      { say: "The gap between two repeats is a clue of its own. Even gaps point to a timer, uneven ones to people or radio:", tex: "\\Delta t_i = t_{i+1} - t_i" },
    ],
    bench: "Eight hours from a small network, each with one story. Filter the lines and say what is wrong.",
    experiments: [
      { try: "Look for wrong passwords in hour 1.", set: { log: 1, find: "mismatch", say: "" }, see: "Six lines, all from one device, spread over the hour. A person would give up after three tries. This is a device that keeps trying an old password by itself." },
      { try: "In hour 2, look for answers that never came.", set: { log: 2, find: "acknowledge", say: "" }, see: "The access point spoke, and the device did not confirm. It returns each time and is lost again. It is at the edge of the range." },
      { try: "In hour 3, look for inactivity.", set: { log: 3, find: "inactivity", say: "" }, see: "The gaps are even. The device sleeps to save its battery, the access point misses it and removes it. Nothing is broken, but the time limit is too short for this device." },
      { try: "Look at hour 4 and count by device.", set: { log: 4, find: "", say: "" }, see: "No device stands out, and nothing repeats except the renewal of the keys, every ten minutes. To say “nothing is wrong” is a result too, and often the hardest one." },
    ],
    hood: [
      "The hours are made by a small program with the trouble built in, in the words of hostapd. The filter and the counts work on the text alone, as `grep`, `sort` and `uniq -c` do.",
      "On a Linux access point you would type: `journalctl -u hostapd --since -1h | grep MISMATCH`. The words of a log are not made for you, but a line that you have understood once will help you for years.",
      "Numbers in such lines have fixed meanings. A few reasons for being thrown out: 2 is an authentication that is no longer valid, 4 is too long without a sign of life, 8 is that the device left by itself, 15 is a timeout in the four messages, which nearly always means a wrong password. Look at who sent the frame, too. If the device left, nothing is wrong with the access point.",
    ],
    practice: ["Write down the time when somebody complains. “The Wi-Fi was bad” cannot be searched for. “At twenty past two, in the kitchen” leads you to five lines."],
    quiz: [
      { q: "A device is removed “due to inactivity” every 15 minutes, to the second. What do you suspect?", options: ["A person walking around", "A time limit", "A wrong password"], answer: 1, why: "Even gaps come from timers." },
      { q: "One device writes 46 lines, the others 10 each. What next?", options: ["Restart the access point", "Look only at the lines of this device", "Change the channel"], answer: 1, why: "The trouble belongs to one device. A change for all would only hide the trace." },
    ],
    deeper: ["With hundreds of access points, nobody reads lines. The logs go to one place, and a program counts events per device and hour and reports what is unusual. This only works if all clocks agree, so the first thing to set up in any network is time (NTP). Without it, you cannot tell what came first."],
  },
  {
    slug: "diagnostics", title: "Network troubleshooting", minutes: 11, also: ["troubleshooting", "ping", "nslookup", "curl", "no internet", "connected without internet", "network diagnostics", "layers", "iperf3", "mtr", "tcpdump", "bufferbloat", "jitter", "snmp", "netflow", "monitoring", "speed test"],
    summary: "Find out which part is broken when the internet does not work.",
    intuition: [
      "The lamp is dark. Is it the bulb, the switch, the fuse, or the power station? You do not open the wall first. You check whether other lamps work, because this one glance rules out half of the reasons.",
      "Networks are built in layers, and each needs the ones below. So there is an order: radio, address, router, internet, names, website. Go through it and stop at the first step that fails. Everything after it fails only as a consequence.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Radio" }, { t: "Address", tone: "neg" }, { t: "Router", tone: "neg" }, { t: "Internet", tone: "pos" }, { t: "Names", tone: "pos" }, { t: "Website", tone: "goal" }] }, say: "Each step needs all the steps before it." },
    ],
    maths: [
      { say: "With $n$ steps in a row, checking one after the other takes up to $n$ commands. Starting in the middle halves what is left each time:", tex: "\\lceil \\log_2 (n+1) \\rceil" },
      { say: "A good command is one whose result you cannot foresee. It tells you most if about half of the possible faults would make it fail:", tex: "H = -p\\log_2 p - (1-p)\\log_2(1-p)" },
    ],
    bench: "Choose a fault and see what each command prints. Tap a line to read its output.",
    experiments: [
      { try: "Break the name server.", set: { fault: "dns", cmd: "outside" }, see: "`ping 1.1.1.1` works, so radio, address, router and line are all fine. One command has cleared four suspects." },
      { try: "Read the web error for the same fault.", set: { fault: "dns", cmd: "web" }, see: "“Could not resolve host”. The website fails too, but the message says that the name was the problem. Read messages to the end." },
      { try: "Take the DHCP server away.", set: { fault: "lease", cmd: "addr" }, see: "The address begins with 169.254. The device invented it, because nobody answered. You do not need any further command." },
      { try: "Give the computer a wrong address by hand.", set: { fault: "clash", cmd: "addr" }, see: "There is an address, and it looks fine at first sight. But 192.168.7 is not the network of the router at 192.168.1.1. It thinks that the router is far away, and it knows no way there." },
    ],
    hood: [
      "Each fault breaks one step of the ladder, and the bench writes what the commands would print. “Faults that fit this output” counts how many of the faults would have printed exactly the same. The smaller this number, the more the command has told you.",
      "Some servers do not answer to `ping`, on purpose. An answer proves that the way works. No answer proves little by itself.",
    ],
    practice: [
      "Ask three questions before you touch anything. Is it one device or all? Is it one website or all? Has it ever worked? Each answer rules out half of the possible faults, and none of them needs a computer.",
      "“Slow” needs other tools than “broken”. **iperf3** between two of your own computers measures the network without the internet: first with a cable, then over Wi-Fi. If ping jumps from 15 to 500 ms as soon as somebody uploads, a queue in the router is too long (**bufferbloat**), and a setting such as SQM or fq_codel cures it. In a larger network, let a program ask all devices every minute how many bytes and errors each port has counted (**SNMP**, or streaming telemetry). Then you can look at how it was yesterday, when all was well.",
    ],
    quiz: [
      { q: "`ping 192.168.1.1` works and `ping 1.1.1.1` does not. Where is the fault?", options: ["Between you and the router", "Behind the router", "In the name server"], answer: 1, why: "The router answers. The line to the provider, or the provider, is next." },
      { q: "Where do you begin if you have no idea at all?", options: ["In the middle, with ping to the outside", "With a new router, to rule out the old one first", "At the website, by reloading it in another browser"], answer: 0, why: "If it works, only names and the website are left. If not, only what lies below." },
    ],
    deeper: ["The hard faults are not the ones where nothing works, but those where it works sometimes: a cable that loses 1% of the packets, two devices with the same address, a name server that is only slow. For these, measure for a long time (`mtr` shows losses for each router) and change only one thing at a time, or you will never know what helped."],
  },
];
