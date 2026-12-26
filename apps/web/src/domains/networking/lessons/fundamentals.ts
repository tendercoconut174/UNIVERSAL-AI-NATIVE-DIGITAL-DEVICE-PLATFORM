import type { Lesson } from "../../types.ts";

export const fundamentals: Lesson[] = [
  {
    slug: "packets", title: "Packets and layers", minutes: 9, also: ["ethernet frame", "ip header", "encapsulation", "osi model", "tcp/ip", "ttl", "checksum", "packet analysis"],
    summary: "Take a real packet apart, byte by byte, and see why it is wrapped three times.",
    intuition: [
      "You put a letter into an envelope and write the address of a person on it. The post office puts the envelope into a sack for the next city. At the sorting centre the sack is opened, and the envelope goes into another sack. The envelope stays closed all the way.",
      "Networks do the same. Your data is cut into **packets**. Each packet gets an envelope for the program that should read it, one for the computer at the far end, and one for the next stop on the way. Every stop opens only the outermost one.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Data", s: "what the program says" }, { t: "TCP or UDP", s: "which program", tone: "goal" }, { t: "IP", s: "which computer", tone: "pos" }, { t: "Ethernet or Wi-Fi", s: "the next stop", tone: "neg" }] }, say: "On the way out, each layer adds its own envelope around the one before. At the other end they come off in the opposite order." },
    ],
    maths: [
      { say: "Every envelope costs bytes. The useful share of a packet with $n$ bytes of data is:", tex: "\\frac{n}{n + 20_{\\,TCP} + 20_{\\,IP} + 14_{\\,Ethernet}}" },
      { say: "The IP header protects itself with a sum. All its 16-bit words are added, a carry is added back in at the bottom, and all bits are turned round:", tex: "c = \\overline{w_1 + w_2 + \\dots + w_9}" },
      { say: "The receiver adds everything up again, the check sum included. If nothing was damaged, the result is zero:", tex: "\\overline{w_1 + \\dots + w_9 + c} = 0" },
    ],
    bench: "A complete packet as a network card would send it. Tap the bytes, type another text, or damage one bit.",
    experiments: [
      { try: "Send a single letter.", set: { say: "a", proto: "tcp", hurt: -1 }, see: "One byte of data travels in 54 bytes of wrapping. This is why programs collect what they have to say before they send it." },
      { try: "Damage a bit in the IP header.", set: { say: "GET /", proto: "tcp", hurt: 22 }, see: "The sum over the header no longer gives zero. The next router notices and throws the packet away without a message to anyone." },
      { try: "Damage a bit in the data instead.", set: { say: "GET /", proto: "tcp", hurt: 56 }, see: "Routers do not look there, so the packet goes all the way. The computer at the end checks the second sum, which covers the data, and drops it." },
      { try: "Send the same text with UDP.", set: { say: "GET /", proto: "udp", hurt: -1 }, see: "The header shrinks from 20 bytes to 8. What is missing is what TCP needs to put things in order and to repeat what was lost." },
    ],
    hood: [
      "The **time to live** is a counter. Each router takes one away and must then correct the check sum. At zero the packet is destroyed. Without it, a mistake in the routing would keep packets going round for ever.",
      "The bench leaves out the last 4 bytes of an Ethernet frame. They hold a stronger check over the whole frame, and the network card usually removes them before any program can look.",
    ],
    practice: ["Wireshark and tcpdump show you exactly this view of your own traffic: the bytes, and the fields that they stand for. If a program and a server disagree, the packets show which one is right."],
    quiz: [
      { q: "Your computer asks a web server on another continent. Whose MAC address is in the Ethernet header?", options: ["The web server's", "Your router's", "Your provider's"], answer: 1, why: "The outer envelope only names the next stop. The IP header names the far end." },
      { q: "Which header does a router have to change?", options: ["The IP header, because the time to live goes down", "The TCP header, because the port changes", "None"], answer: 0, why: "It takes one from the counter and corrects the sum. A plain router leaves TCP alone. A home router that shares one address also rewrites ports." },
    ],
    deeper: ["The sum over the header is simple enough to be done for every packet, and weak: two swapped words give the same result. IPv6 dropped it, because Ethernet, Wi-Fi and TCP check anyway. The largest packet on Ethernet normally holds 1,500 bytes, which leaves 1,460 for data after IP and TCP. You will meet this number again."],
  },
  {
    slug: "ip-addresses", title: "IP addresses and subnets", minutes: 10, also: ["subnetting", "subnet mask", "cidr", "prefix", "ipv4", "subnet calculator", "broadcast address"],
    summary: "Switch the 32 bits of an address and see which computers are neighbours.",
    intuition: [
      "A telephone number has a part for the city and a part for the phone. If the first part is the same as yours, the call stays in the city. If not, it goes to the exchange.",
      "An **IP address** works like this, with one difference: the border between the two parts can be anywhere. A number after a slash says where it is. In `192.168.10.77/26` the first 26 bits name the network, and the remaining 6 name the device in it.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "address", items: [{ t: "192", tone: "pos" }, { t: "168", tone: "pos" }, { t: "10", tone: "pos" }, { t: "77", tone: "neg" }] }, { name: "last number", items: [{ t: "01", tone: "pos" }, { t: "001101", tone: "neg" }] }] }, say: "With /26, the border runs through the middle of the last number. Orange names the network, blue the device." },
    ],
    maths: [
      { say: "The **mask** has a one for each bit of the network part. Keeping only those bits gives the network:", tex: "\\text{network} = \\text{address} \\;\\&\\; \\text{mask}" },
      { say: "Two devices are neighbours if this gives the same for both:", tex: "a \\;\\&\\; m = b \\;\\&\\; m" },
      { say: "With a prefix of $p$, there are $32-p$ bits left for devices. The first address names the network itself, the last one means “everybody”:", tex: "\\text{devices} = 2^{\\,32-p} - 2" },
    ],
    bench: "Tap a bit of the address to switch it, and move the border.",
    experiments: [
      { try: "Compare .77 with .130 at /26.", set: { ip: "192.168.10.77", prefix: 26, other: 130 }, see: "They look like neighbours, but the 25th bit differs. A /26 cuts the last number into four blocks of 64, and these two sit in different blocks." },
      { try: "Move the border back to /24.", set: { ip: "192.168.10.77", prefix: 24, other: 130 }, see: "Now the whole last number belongs to the devices, and both share a network with 254 places. Nothing about the addresses has changed, only the mask." },
      { try: "Make the network as small as possible.", set: { ip: "192.168.10.77", prefix: 30, other: 78 }, see: "Two addresses remain. This is a common choice for a cable between two routers." },
    ],
    hood: [
      "Before a computer sends anything, it does this calculation once. If the other address is a neighbour, it asks around for the neighbour's MAC address and sends straight to it. If not, it sends to the router, whose address it was given in advance.",
      "Therefore a wrong mask causes strange trouble: some addresses work and others do not. The computer looks for a device next door that really lives behind the router, and gets no answer.",
    ],
    practice: ["In a company, printers, guests and cash registers get networks of their own. A guest then cannot reach a register directly, because the packet has to pass a router, and the router can refuse."],
    quiz: [
      { q: "How many devices fit into a /24?", options: ["256", "254", "24"], answer: 1, why: "8 bits give 256 addresses. The first and the last are reserved." },
      { q: "You make the prefix one longer. What happens to the network?", options: ["It splits into two halves", "It becomes twice as large"], answer: 0, why: "One more bit names the network, so one fewer is left for devices." },
    ],
    deeper: ["The addresses beginning with 10, 172.16 to 172.31 and 192.168 are private: anybody may use them, and no router on the internet passes them on. Your home router replaces them with its own public address on the way out. With 32 bits there are only 4.3 billion addresses, which is why IPv6 has 128. There, nearly every home network is a /64, and nobody counts devices any more."],
  },
  {
    slug: "switching", title: "Switches and MAC addresses", minutes: 8, also: ["ethernet switch", "mac table", "hub", "arp", "lan", "broadcast", "flooding"],
    summary: "Watch a switch learn where everybody is, without being told by anybody.",
    intuition: [
      "A new receptionist does not know who sits where. When a parcel comes for Mira, they call through every room. But when Mira brings a parcel down, the receptionist remembers which door she came from. After a day, the calling stops.",
      "A **switch** does exactly this. It reads the sender of each frame and notes the port. If it knows the receiver, the frame leaves through one port. If not, it leaves through all the others.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "A frame arrives" }, { t: "Note the sender", s: "at this port", tone: "goal" }, { t: "Look up the receiver", tone: "neg" }, { t: "One port, or all", tone: "pos" }] }, say: "It learns from senders and uses what it learned for receivers." },
    ],
    maths: [
      { say: "With $n$ devices, a frame to an unknown receiver makes needless copies:", tex: "n - 2" },
      { say: "Each device has to speak once until its place is known. After that, a frame costs exactly one copy, however large the network:", tex: "\\text{copies per frame}: \\; n-1 \\;\\to\\; 1" },
    ],
    bench: "Six devices on a switch. Send one frame after another and watch its table fill.",
    experiments: [
      { try: "Send the first frame.", set: { n: 1, seed: 3, hub: false }, see: "The table is empty, so everybody gets a copy. But the switch has now learned where the sender is." },
      { try: "Send the reply.", set: { n: 2, seed: 3, hub: false }, see: "The receiver answers, and this frame goes straight to its goal. No one else hears it." },
      { try: "Go on to 12 frames.", set: { n: 12, seed: 3, hub: false }, see: "Every device that spoke is in the table. There were 12 needless copies in all, every one of them made at the beginning." },
      { try: "Replace the switch by a hub.", set: { n: 12, seed: 3, hub: true }, see: "A hub copies each frame to all ports for ever: 48 needless copies instead of 12. It also means that anybody can read along." },
    ],
    hood: [
      "The table knows only MAC addresses. To find the MAC address that belongs to an IP address, a computer first calls to everybody: “Who has 192.168.1.1?” The owner answers. This is called **ARP**, and the calls are why a very large network without routers gets noisy.",
      "Entries are forgotten after some minutes, often five. Otherwise a laptop that moved to another desk would not be found until it speaks.",
    ],
    practice: ["If two switches are joined by two cables, a call to everybody goes round and round between them and fills the network within a second. Switches therefore talk to each other (spanning tree) and close one of the paths until it is needed."],
    quiz: [
      { q: "From which part of a frame does a switch learn?", options: ["From the sender's address", "From the receiver's address", "From the IP address"], answer: 0, why: "A frame that comes in through a port proves that its sender lives there. The receiver could be anywhere." },
      { q: "A device only listens and never sends. What does the switch do with frames for it?", options: ["It drops them", "It sends them to all ports", "It asks the router"], answer: 1, why: "Its place is unknown, so the frame goes everywhere. It still arrives." },
    ],
    deeper: ["The table has a limited size. If an attacker sends frames with thousands of invented senders, it overflows, and some switches then behave like a hub, so that everybody can listen. Better switches limit how many addresses one port may have. With **VLANs**, one switch behaves like several separate ones."],
  },
  {
    slug: "routing", title: "Routing", minutes: 10, also: ["router", "routing table", "ospf", "dijkstra", "default gateway", "routing loop", "topology", "traceroute"],
    summary: "Cut links in a network of seven routers and watch the packets find another way, or run in circles.",
    intuition: [
      "Nobody at a crossroads knows your whole journey. A sign only says: this way to Delhi. You follow it to the next sign. If all signs are right, you arrive, although no sign knew the way.",
      "A **router** is such a crossroads. For every destination, its table holds only the next step. The interesting question is how the signs get there, and what happens when a road is closed and only some signs have been changed.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Links and costs", s: "told to all routers", tone: "neg" }, { t: "Cheapest way to each place", tone: "goal" }, { t: "Only the next step", s: "goes into the table", tone: "pos" }], back: "again after every change" }, say: "Each router works out the whole map, and then keeps only the first step of each way." },
    ],
    maths: [
      { say: "The cost of a way is the sum of its links. The cheapest one to a place $d$ goes through some neighbour $n$:", tex: "D(d) = \\min_n\\big(c(n) + D_n(d)\\big)" },
      { say: "Dijkstra's method finds all of them at once: again and again, settle the closest place that is not settled yet. If several entries in a table fit an address, the most exact one wins:", tex: "\\text{/24 before /16 before /0}" },
    ],
    bench: "Seven routers. Numbers are costs. Tap a link to cut it, then choose who has heard about it.",
    experiments: [
      { try: "Look at the way from A to G.", set: { cut: "", told: "all", to: "G" }, see: "It costs 9 and goes through B, D and F. There are shorter-looking ways, but the links on them cost more." },
      { try: "Cut the link from D to F.", set: { cut: "D-F", told: "all", to: "G" }, see: "Everybody has heard of it, and the packet goes through E. The cost rises from 9 to 10, and nobody had to plan this in advance." },
      { try: "Cut the link from F to G, and let only its two ends know.", set: { cut: "F-G", told: "ends", to: "G" }, see: "F knows that its link is gone and sends the packet back to D, which has another way. But D has not heard the news. For D, the best way still goes through F. The packet runs to and fro between the two: a **routing loop**." },
      { try: "Tell nobody.", set: { cut: "D-F", told: "none", to: "G" }, see: "The packet runs to the broken link and is lost. The table was right a moment ago, which does not help." },
    ],
    hood: [
      "The bench runs Dijkstra's method for each router, with the links that this router believes in. Then the packet walks through the tables, one step at a time.",
      "In a real network, the news of a broken link travels from router to router within milliseconds to seconds. During this time some tables are old and some new, and loops can appear. The time to live from the first lesson keeps them from doing much harm.",
    ],
    practice: ["`traceroute` makes the way visible. It sends packets with a time to live of 1, 2, 3 and so on. Each time another router destroys the packet and sends back a message, and so gives away its address."],
    quiz: [
      { q: "What does a router know about a destination?", options: ["The complete way", "Only the next step", "Its MAC address"], answer: 1, why: "Every router on the way decides again." },
      { q: "A table has entries for 10.0.0.0/8 and 10.1.2.0/24. Which one is used for 10.1.2.9?", options: ["10.0.0.0/8, because it is larger", "10.1.2.0/24, because it is more exact", "Both in turn"], answer: 1, why: "The longest matching prefix wins. The /0 entry, the default route, is used if nothing else fits." },
    ],
    deeper: ["Within one company, routers tell each other all links (OSPF, IS-IS) and calculate as on the bench. Between companies this does not work: nobody wants to publish their network, and the cheapest way is a matter of contracts. There, **BGP** passes on whole ways, and everybody chooses by their own rules. A single wrong announcement has taken large services off the internet more than once."],
  },
  {
    slug: "tcp", title: "TCP: reliable and fast", minutes: 11, also: ["transmission control protocol", "congestion control", "window", "retransmission", "bandwidth delay product", "slow start", "latency", "throughput"],
    summary: "Find out why a fast line can be slow: distance, losses and a small window.",
    intuition: [
      "You send a friend a book by post, one page per letter, over a road that sometimes loses letters. You number the pages, and your friend writes back what has arrived. If you wait for each answer before you send the next page, it takes for ever. So you keep many pages on their way at once.",
      "How many? This number is the **window**, and TCP has to guess it. It starts small, sends more each time, and treats a lost packet as a sign of a jam. Then it halves the window and starts to climb again.",
    ],
    picture: [
      { d: { kind: "curve", x: [0, 12], y: [0, 10], xName: "round trips", yName: "window", lines: [{ f: (x) => (x < 3 ? 2 ** x : x < 5 ? 8 - 4 * (x >= 4 ? 1 : 0) + (x >= 4 ? x - 4 : x - 3) : 4 + ((x - 5) % 4)), name: "segments on the way", tone: "goal" }] }, say: "Doubling at first, then one more per round trip, and half as many after each loss. The line looks like the teeth of a saw." },
    ],
    maths: [
      { say: "One window is sent per round trip, so the speed cannot be higher than:", tex: "\\text{speed} \\le \\frac{\\text{window}}{\\text{round trip}}" },
      { say: "To fill a line, as much must be on its way as the line holds:", tex: "\\text{window} = \\text{line speed}\\times\\text{round trip}" },
      { say: "With random losses at a rate of $p$, halving and climbing balance at about this speed:", tex: "\\text{speed} \\approx \\frac{\\text{segment}}{\\text{round trip}}\\cdot\\frac{1.22}{\\sqrt p}" },
    ],
    bench: "A sender that never runs out of data. Press Send and watch its window.",
    experiments: [
      { try: "Send over a clean line of 100 Mbit/s.", set: { rtt: 40, band: 100, loss: 0, room: 1000, queue: 50, playing: true }, see: "The window doubles until the queue overflows, then draws its saw teeth. It uses about 80% of the line, and it found this out by itself." },
      { try: "Lose one packet in a hundred.", set: { rtt: 40, band: 100, loss: 1, room: 1000, queue: 50, playing: true }, see: "The speed falls to about 4 Mbit/s, on the same line. A loss of 1% does not cost 1%. It costs nearly everything, because the sender believes in a jam each time." },
      { try: "Give the receiver room for only 44 segments, which is 64 kilobytes.", set: { rtt: 40, band: 100, loss: 0, room: 44, queue: 50, playing: true }, see: "The line holds 342 segments, but only 44 may be on their way. The speed stays at 13 Mbit/s, and a faster line would not change it." },
      { try: "Move the same receiver five times as far away.", set: { rtt: 200, band: 100, loss: 0, room: 44, queue: 50, playing: true }, see: "2.5 Mbit/s: a fifth. The window is the same, but each trip takes five times as long." },
    ],
    hood: [
      "The bench simulates one round trip after another. Each segment may be lost by chance, and those that do not fit into the line and the queue are lost for sure. The window then follows the classic rules called Reno.",
      "A connection begins with three small messages: SYN, SYN-ACK and ACK. They agree on the first numbers and cost one round trip before any data flows. An encrypted connection needs at least one more.",
    ],
    practice: ["A download from far away is slow although the line is fast? Compare speed × round trip with the window. Bad Wi-Fi is slow for the other reason, losses. This is also why videos are stored near you: a short round trip makes everything else easier."],
    quiz: [
      { q: "The round trip doubles, and the window is limited by the receiver. What happens to the speed?", options: ["It halves", "It stays the same", "It doubles"], answer: 0, why: "One window per round trip." },
      { q: "Why does TCP slow down after a loss?", options: ["Because the packet has to be sent again", "Because it takes the loss for a jam", "Because the receiver asks for it"], answer: 1, why: "In cables, losses nearly always mean that a queue overflowed. Over radio this guess is often wrong." },
    ],
    deeper: ["Today's systems mostly use CUBIC, which climbs faster on long lines, or BBR, which measures speed and round trip instead of waiting for losses. Wi-Fi repeats lost frames by itself, so that TCP hardly ever sees them, at the price of a changing delay. Calls and games prefer UDP: a late packet is worth nothing to them. QUIC, which carries HTTP/3, builds the ideas of TCP again on top of UDP."],
  },
  {
    slug: "dhcp", title: "DHCP: getting an address", minutes: 8, also: ["dynamic host configuration", "lease", "discover offer request", "169.254", "ip address assignment", "dora"],
    summary: "Run a café for a day and see why guests are sent away although the tables are empty.",
    intuition: [
      "At a swimming pool you get a key for a locker. You did not have to know which one was free, and at the end of the day you give it back. If people take their keys home, the pool soon has no lockers left, although nobody is swimming.",
      "**DHCP** hands out IP addresses like this. A new device calls into the network, and the router lends it an address for a certain time, the **lease**. Most guests leave without giving it back.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Discover", s: "is there a server?", tone: "pos" }, { t: "Offer", s: "you could have this", tone: "goal" }, { t: "Request", s: "I take it", tone: "pos" }, { t: "Acknowledge", s: "yours until…", tone: "goal" }] }, say: "Four messages. The first goes to everybody, because the device does not know anybody yet." },
    ],
    maths: [
      { say: "If $g$ guests come per hour and each blocks an address for $L$ hours, this many are taken at the same time:", tex: "\\text{addresses in use} = g \\cdot L" },
      { say: "So the longest lease that works with $N$ addresses is:", tex: "L \\le \\frac{N}{g}" },
    ],
    bench: "One day in a café with 50 addresses. Guests come all day and stay for half an hour.",
    experiments: [
      { try: "Lend each address for 24 hours.", set: { pool: 50, perHour: 20, lease: 24, stay: 0.5 }, see: "The list is full before 11 o'clock, and 190 of 240 guests get nothing. At any moment only about ten are in the café." },
      { try: "Lend it for 1 hour.", set: { pool: 50, perHour: 20, lease: 1, stay: 0.5 }, see: "At most 30 addresses are taken, and nobody is sent away. The number of addresses did not change." },
      { try: "Keep 24 hours, but give the router 200 addresses.", set: { pool: 200, perHour: 20, lease: 24, stay: 0.5 }, see: "It helps for longer, but 40 guests still come away empty. A longer list only moves the problem to the evening." },
      { try: "Go back to 1 hour, and let 60 guests come per hour.", set: { pool: 50, perHour: 60, lease: 1, stay: 0.5 }, see: "Now even the short lease is not enough. Guests × hours is more than 50." },
    ],
    hood: [
      "Along with the address come the things a device needs to use it: the prefix, the address of the router and that of the name server. If you set an address by hand and forget one of these, the device is only half connected.",
      "After half of the lease, a device that is still there quietly asks for more time. A short lease therefore costs a few extra messages, and nothing else.",
    ],
    practice: ["If a computer shows an address that begins with `169.254`, it called and nobody answered. It then invented an address for itself. The Wi-Fi works, the DHCP server does not. This one number saves you half an hour of searching."],
    quiz: [
      { q: "Why is the first message sent to everybody?", options: ["So that others learn the new address", "Because the device does not know the server yet", "Because it is safer"], answer: 1, why: "It has no address of its own and knows no other." },
      { q: "A company has 200 desks with fixed computers and 250 addresses. Which lease fits?", options: ["Some days", "A few minutes"], answer: 0, why: "The devices hardly change, so a long lease saves messages and survives a short failure of the server." },
    ],
    deeper: ["Any computer in the network can answer the call, a wrong one too. A router brought from home and plugged in the wrong way round hands out useless addresses to the whole office. Good switches only let answers through from the port of the real server (DHCP snooping)."],
  },
  {
    slug: "dns", title: "DNS: from names to addresses", minutes: 9, also: ["domain name system", "resolver", "nameserver", "ttl", "cache", "nslookup", "dig", "propagation"],
    summary: "Follow a question through three name servers, and see what a memory saves and what it costs.",
    intuition: [
      "You need the number of a colleague in another company. The information desk does not know it, but knows who runs that company. Its reception does not know it either, but knows the department. The department tells you. Next time you look at your own note.",
      "**DNS** finds addresses for names in this way. A **resolver** asks the root, then the servers for `.org`, then those of `example.org`. Then it keeps the answer for as long as the owner allows.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "read from the right", items: [{ t: "www", tone: "pos" }, { t: "example", tone: "goal" }, { t: "org", tone: "neg" }, { t: "(root)" }] }] }, say: "Each part of a name is looked after by somebody else. That is why nobody needs a list of all names." },
    ],
    maths: [
      { say: "If a share $h$ of the questions can be answered from memory, the average wait is:", tex: "t = h\\cdot t_{near} + (1-h)\\cdot t_{far}" },
      { say: "One question fills the memory, and the following ones use it until the time $T$ has run out. With a question every $g$ seconds:", tex: "h \\approx 1 - \\frac{g}{T}" },
      { say: "The price: after a change, the old answer can still be given for up to $T$ seconds." , tex: "\\text{wrong for} \\le T" },
    ],
    bench: "An hour of questions to one resolver. Choose how long it may keep an answer.",
    experiments: [
      { try: "Keep answers for 5 minutes, with a question every 30 seconds.", set: { ttl: 300, gap: 30, moves: 1000, now: 0 }, see: "Nine out of ten come from memory, and the average wait falls from 71 to about 11 ms." },
      { try: "Keep them for a whole hour.", set: { ttl: 3600, gap: 30, moves: 1000, now: 40 }, see: "Now 99% come from memory. But when the site moves, the resolver hands out the old address until the hour is over." },
      { try: "Keep them for only 30 seconds.", set: { ttl: 30, gap: 30, moves: 1000, now: 40 }, see: "Every question goes all the way. A move is noticed at once, and everybody pays for it with waiting time." },
      { try: "Let somebody ask only every 10 minutes.", set: { ttl: 300, gap: 600, moves: 1000, now: 0 }, see: "The memory is always empty again before the next question. It only helps for names that many people ask for." },
    ],
    hood: [
      "Your computer asks only one server, which it learned from DHCP. This one does the walking. In practice it nearly always remembers the servers for `.org`, so that a new name costs one or two steps instead of three.",
      "Besides addresses (`A` for IPv4, `AAAA` for IPv6), DNS tells where mail should go (`MX`), and carries small texts that prove who owns a name (`TXT`).",
    ],
    practice: ["If you move a website, lower the time to live to a few minutes a day before. The old value must run out first. After the move, raise it again. People who say that DNS “needs 24 hours to spread” are really waiting for old notes to expire."],
    quiz: [
      { q: "Pages do not open, but `ping 1.1.1.1` works. What is a likely reason?", options: ["The Wi-Fi is down", "The name server does not answer", "The router is down"], answer: 1, why: "Packets reach the internet. Only the step from name to address fails." },
      { q: "Who decides how long an answer may be kept?", options: ["The owner of the name", "Your browser", "The root server"], answer: 0, why: "The time to live is part of the answer." },
    ],
    deeper: ["Classic DNS is neither signed nor encrypted. Anybody on the way can read which names you ask for, and a forged answer that arrives first is believed. **DNSSEC** adds signatures to the answers. **DNS over HTTPS** and **DNS over TLS** hide the question from the network that you are in, though not from the resolver."],
  },
];
