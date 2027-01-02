import type { Lesson } from "../../../types.ts";

const chapter = "Finding the way";

export const ROUTES: Lesson[] = [
  {
    slug: "routing", title: "Routing tables", chapter, minutes: 13, also: ["router", "routing", "routing table", "default gateway", "default route", "longest prefix match", "routing loop", "static route", "traceroute", "next hop", "ecmp"],
    summary: "How packets find their way from network to network, one step at a time.",
    idea: {
      what: "A routing table is a list in every router that says for each network: send it to this neighbour next.",
      problem: "A packet from your home has to reach a server in Brazil. There are about twenty routers on the way, and none of them knows the whole way. How does it arrive anyway?",
      example: {
        say: "A router has three lines in its table. A packet is for 10.1.2.9. Which lines fit?",
        table: { head: ["Network", "Send to", "Fits?"], rows: [["0.0.0.0/0", "provider", "yes, fits everything"], ["10.0.0.0/8", "router A", "yes, 8 bits"], ["10.1.2.0/24", "router B", "yes, 24 bits"]] },
        then: "All three fit. The most exact one wins, so the packet goes to router B. Router B looks into its own table and decides again.",
      },
      words: [
        { term: "Next hop", means: "the neighbour that gets the packet next." },
        { term: "Default route", means: "0.0.0.0/0, the line for everything that no other line fits." },
        { term: "Longest prefix", means: "the line with the most fixed bits. It says the most about the address, so it wins." },
        { term: "Cost", means: "a number for how bad a link is. A small one is good." },
      ],
    },
    intuition: [
      "Nobody at a crossroads knows your whole journey. A sign only says: this way to Delhi. You follow it to the next sign. If all signs are right, you arrive, although no sign knew the way.",
      "A **router** is such a crossroads, and its table is the sign. The interesting question is what happens when a road is closed and only some signs have been changed.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Packet", s: "to 10.1.2.9" }, { t: "Which lines fit?", tone: "neg" }, { t: "The most exact one", tone: "pos" }, { t: "Next neighbour", s: "which decides again", tone: "goal" }], back: "at every router" }, say: "Each router does the same small thing. Together they bring the packet across the world." },
    ],
    bench: "Seven routers. Numbers are costs. Tap a link to cut it, then choose who has heard about it.",
    experiments: [
      { try: "Look at the way from A to G.", set: { cut: "", told: "all", to: "G" }, see: "It costs 9 and goes through B, D and F. There are shorter-looking ways, but the links on them cost more." },
      { try: "Cut the link from D to F.", set: { cut: "D-F", told: "all", to: "G" }, see: "Everybody has heard of it, and the packet goes through E. The cost rises from 9 to 10, and nobody had to plan this in advance." },
      { try: "Cut the link from F to G, and let only its two ends know.", set: { cut: "F-G", told: "ends", to: "G" }, see: "F knows that its link is gone and sends the packet back to D, which has another way. But D has not heard the news. For D, the best way still goes through F. The packet runs to and fro between the two: a **routing loop**." },
      { try: "Tell nobody.", set: { cut: "D-F", told: "none", to: "G" }, see: "The packet runs to the broken link and is lost. The table was right a moment ago, which does not help." },
    ],
    hood: [
      "**1. A packet comes in.** The router takes off the outer header and reads the IP address of the destination.",
      "**2. It takes 1 away from the time to live.** At 0 it throws the packet away and tells the sender.",
      "**3. It finds all lines that fit** and takes the one with the longest prefix.",
      "**4. It sends the packet to that neighbour**, with a new outer header.",
      "**5. If no line fits**, the packet is dropped, and the sender hears “network unreachable”.",
      "Lines come from three places: the networks that the router is connected to itself, lines typed in by hand (**static routes**), and lines learned from other routers. The next two lessons are about learning them.",
      "**About the bench.** Each router works out its table from the links that it believes in. Then the packet walks through the tables, step by step.",
    ],
    maths: [
      { say: "A line with prefix $p$ fits an address if the first $p$ bits are the same:", tex: "\\text{address} \\;\\&\\; \\text{mask}_p = \\text{network}", where: [["\\text{mask}_p", "p ones, then zeros"], ["\\&", "keep a bit only if both are 1"]] },
      { say: "Of all lines that fit, the longest prefix is used:", tex: "\\text{/24 before /16 before /0}", where: [["\\text{/0}", "the default route. It fits always and wins only if nothing else fits"]] },
    ],
    code: `$ ip route
default via 192.168.1.1 dev wlan0             # everything else
192.168.1.0/24 dev wlan0 scope link           # my own network: send directly
10.8.0.0/16 via 192.168.1.50 dev wlan0        # typed in by hand
$ ip route get 8.8.8.8                        # which line would be used?
8.8.8.8 via 192.168.1.1 dev wlan0 src 192.168.1.23
$ traceroute 8.8.8.8                          # every router on the way`,
    detail: {
      use: ["To see where a computer sends a packet: `ip route get`.", "To reach a network behind a second router: add a line by hand.", "To find the router where a way ends: `traceroute`."],
      avoid: ["Lines typed in by hand in a network with many routers. When a link breaks, nobody changes them.", "Two default routes with the same cost, unless you really want to use both."],
      mistakes: [
        { see: "Packets arrive, but no answer comes back.", fix: "The other side has no line for your network. Every way needs a way back." },
        { see: "`traceroute` shows the same two routers again and again.", fix: "A routing loop: each thinks that the other one is closer. Compare their tables." },
        { see: "Everything goes through the VPN, or nothing does.", fix: "Look at the lines that the VPN added. A /0 takes everything, a /24 only one network." },
      ],
      compare: { head: ["Line comes from", "Good for", "When a link breaks"], rows: [["Own cable", "neighbours", "disappears by itself"], ["Typed in", "small networks", "stays, and packets are lost"], ["OSPF, BGP", "many routers", "is worked out again"]] },
    },
    practice: ["`traceroute` makes the way visible. It sends packets with a time to live of 1, 2, 3 and so on. Each time another router destroys the packet and sends back a message, and so gives away its address. A line with stars only means that this router does not answer. If the lines after it are fine, nothing is wrong there."],
    quiz: [
      { q: "What does a router know about a destination?", options: ["The complete way", "Only the next step", "Its MAC address"], answer: 1, why: "Every router on the way decides again." },
      { q: "A table has entries for 10.0.0.0/8 and 10.1.2.0/24. Which one is used for 10.1.2.9?", options: ["10.0.0.0/8, because it is larger", "10.1.2.0/24, because it is more exact", "Both in turn"], answer: 1, why: "The longest matching prefix wins. The /0 entry, the default route, is used if nothing else fits." },
    ],
    deeper: ["If two ways cost the same, a router uses both, and keeps the packets of one connection on the same way, so that they do not overtake each other (**ECMP**). Large routers hold about a million lines and still have only a few nanoseconds per packet. They use special memory that compares an address with all lines at once."],
  },
  {
    slug: "ospf", title: "OSPF: routers that share a map", chapter, minutes: 12, also: ["ospf", "dijkstra", "link state", "distance vector", "rip", "is-is", "convergence", "bfd", "topology", "shortest path first", "count to infinity", "failover"],
    summary: "How the routers of one company find new ways by themselves when a link breaks.",
    idea: {
      what: "OSPF is a language in which the routers of one organisation tell each other about all links. Each router then has the same map and works out the cheapest ways by itself.",
      problem: "A company has 40 routers. At three in the morning a digger cuts a cable. Must somebody get up and change 40 tables by hand?",
      example: {
        say: "Router A wants the cheapest way to D. It knows all links and their costs:",
        table: { head: ["Way", "Costs", "Total"], rows: [["A – B – D", "2 + 3", "5"], ["A – C – D", "4 + 2", "6"], ["A – B – D, link B–D cut", "–", "no way"]] },
        then: "A writes “D: go to B” into its table. When B–D breaks, the news reaches A, A calculates again and writes “D: go to C”. Nobody had to get up.",
      },
      words: [
        { term: "Link state", means: "a short message: I am router B, and these are my links and their costs." },
        { term: "Dijkstra's method", means: "a way to find the cheapest ways from one place to all others." },
        { term: "Hello", means: "a small message every 10 seconds that says: I am still here." },
        { term: "Convergence", means: "the time until all routers have the same, new map." },
      ],
    },
    intuition: [
      "All taxi drivers of a town have the same map. When a bridge is closed, the first driver who sees it tells the others by radio, and they pass it on. Each driver marks it on their own map and thinks again about the best way.",
      "For a moment, some have heard it and some have not. If a driver who knows sends you back to one who does not, you go in circles between them. This lasts only until the news has reached both.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Notice", s: "the link is dead", tone: "pos" }, { t: "Tell everybody", s: "from router to router", tone: "neg" }, { t: "Calculate", s: "each one for itself" }, { t: "New table", tone: "goal" }] }, say: "Noticing usually takes longest. The rest is a matter of milliseconds." },
    ],
    bench: "The seven routers from the lesson before, with one broken link. Move the time and watch the news travel.",
    experiments: [
      { try: "Look 70 ms after the break of F–G.", set: { cut: "F-G", notice: "cable", at: 3 }, see: "F has a new table and sends the packet back to D. D has not heard yet and sends it to F again. It goes in circles." },
      { try: "Go on to 80 ms.", set: { cut: "F-G", notice: "cable", at: 4 }, see: "D knows it too, and packets arrive through E. Router A still has its old map, but its next step was right all along." },
      { try: "Let the neighbours notice only by missing hellos.", set: { cut: "F-G", notice: "hello", at: 13 }, see: "A second has passed, and nobody has noticed. Packets are lost for 40.1 seconds. This happens when a box in between keeps the cable alive." },
      { try: "Use fast test packets instead.", set: { cut: "F-G", notice: "bfd", at: 10 }, see: "The break is noticed after 150 ms, and packets arrive again after 220 ms. In a phone call you would hear one short gap." },
    ],
    hood: [
      "**1. Neighbours greet each other** with hello messages. If a neighbour is silent for 40 seconds, the link counts as dead. If the cable goes dark, they know at once.",
      "**2. Each router writes a list** of its own links and costs.",
      "**3. It sends the list to all neighbours**, and they pass it on unchanged, until everybody has it. This is called flooding.",
      "**4. Now everybody has the same map.**",
      "**5. Each router runs Dijkstra's method** with itself as the start: settle the nearest place, look at its links, settle the next nearest, and so on.",
      "**6. Only the first step** of each way goes into the routing table.",
      "**About the bench.** The news takes 20 ms per link, and each router needs 50 ms to calculate. Real networks are often faster. The order of events is the same.",
    ],
    maths: [
      { say: "The cost of a way is the sum of its links. The cheapest one to a place $d$ goes through some neighbour $n$:", tex: "D(d) = \\min_n\\big(c(n) + D_n(d)\\big)", where: [["c(n)", "the cost of the link to the neighbour n"], ["D_n(d)", "the cheapest way from there to d"]] },
      { say: "The cost of a link usually follows from its speed. Fast links are cheap:", tex: "c = \\frac{\\text{reference speed}}{\\text{speed of the link}}", where: [["\\text{reference speed}", "a number you choose for the whole network, for example 100 Gbit/s"]] },
      { say: "Packets are lost until the news has arrived where it is needed:", tex: "t = t_{\\text{notice}} + h\\cdot t_{\\text{pass on}} + t_{\\text{calculate}}", where: [["h", "links between the break and the router that has to change its mind"]] },
    ],
    code: `# FRRouting, free software for routers on Linux
router ospf
  network 10.0.0.0/8 area 0
  auto-cost reference-bandwidth 100000     # in Mbit/s: 100 Gbit/s costs 1
interface eth1
  ip ospf cost 10
  ip ospf bfd                              # notice a break within a moment
# show ip ospf neighbor                    # who is there?`,
    detail: {
      use: ["Inside one company, as soon as there is more than one way.", "In data centres and at providers, for their own routers."],
      avoid: ["At home or in a small office with one router. There is only one way.", "Towards other companies. You would show them your map and believe theirs. Use BGP."],
      mistakes: [
        { see: "Two routers see each other but never become neighbours.", fix: "Compare the area, the hello times, the masks and the packet size on both sides. All must be equal." },
        { see: "A 10 Gbit/s link and a 100 Gbit/s link have the same cost.", fix: "The reference speed is too low, by default 100 Mbit/s. Raise it on all routers." },
        { see: "After a break it takes 40 seconds until everything works.", fix: "The break is noticed only by missing hellos. Switch on BFD." },
      ],
      compare: { head: ["Method", "Each router knows", "Bad news"], rows: [["Link state (OSPF, IS-IS)", "the whole map", "travels fast"], ["Distance vector (RIP)", "only distances from neighbours", "travels slowly"]] },
    },
    practice: ["Planned work is easier than a break: raise the cost of a link first. All routers move their traffic away while the link still works, and nobody loses a packet. Then pull the cable. Large networks do this many times a day."],
    quiz: [
      { q: "Who works out the ways in OSPF?", options: ["One central computer for all of them", "Every router for itself, with the same map", "The provider sends finished tables"], answer: 1, why: "So there is no central part that could fail. The price is that maps can differ for a moment." },
      { q: "A link breaks. Which part of the waiting can last longest?", options: ["Calculating", "Passing on the news", "Noticing the break"], answer: 2, why: "Calculating and passing on take milliseconds. Without a signal from the cable, noticing takes up to 40 seconds." },
    ],
    deeper: ["In the older method, RIP, each router hears from its neighbours only how far everything is. When a place disappears, two routers can each believe that the other still has a way, and count up slowly: 3, 4, 5 and so on (**counting to infinity**). RIP stops at 16. OSPF avoids this, because everybody sees the map. For very large networks the map is cut into **areas**, and routers know the details only of their own."],
  },
  {
    slug: "bgp", title: "BGP: how networks find each other", chapter, minutes: 13, also: ["border gateway protocol", "autonomous system", "peering", "transit", "route hijack", "route leak", "rpki", "anycast", "internet exchange", "as path"],
    summary: "How the internet's 75,000 networks agree on ways, and what happens when one of them lies.",
    idea: {
      what: "BGP is the language in which whole networks, such as providers and large companies, tell each other which addresses they can reach.",
      problem: "The internet has no centre and no common map. A provider in India and a shop in Brazil have never heard of each other. How does the one find a way to the other, over companies that do not trust each other?",
      example: {
        say: "The shop announces its addresses to its provider. Each network passes the message on and puts its own name in front:",
        table: { head: ["Who hears it", "Way that it hears"], rows: [["P3", "Shop"], ["T2", "P3, Shop"], ["T1", "T2, P3, Shop"], ["P1 (your provider)", "T1, T2, P3, Shop"]] },
        then: "Your provider now knows a way with four stations. If it hears two ways, it chooses by price first and by length second.",
      },
      words: [
        { term: "Autonomous system", means: "one network with one owner, such as a provider. Each has a number." },
        { term: "To announce", means: "to say: packets for these addresses can be sent to me." },
        { term: "Peering", means: "two networks exchange their traffic without paying each other." },
        { term: "Hijack", means: "somebody announces addresses that belong to somebody else." },
      ],
    },
    intuition: [
      "You want to send a parcel to a small village abroad. You ask your local parcel service. It does not know the village, but a partner says: “I have a partner there.” So it goes from partner to partner. Each one knows only its own partners and what they promised.",
      "If a partner says “I deliver there too” and it is not true, your parcel goes to the wrong place. **BGP** believed such promises for thirty years. Today more and more networks check them.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Shop", s: "these are my addresses", tone: "goal" }, { t: "Its provider", s: "passes it on" }, { t: "Large networks", s: "T2, then T1", tone: "neg" }, { t: "Your provider", tone: "pos" }] }, say: "The news travels from the shop to you. The packets later take the same way in the other direction." },
    ],
    bench: "Nine networks. You want to reach the shop, and one network may announce something false.",
    experiments: [
      { try: "Look at the normal way.", set: { lie: "none", check: "nobody" }, see: "Your packets pass through five networks: your provider P1, then T1, T2, P3 and the shop. No network planned the whole way." },
      { try: "Let the liar announce the shop's addresses.", set: { lie: "same", check: "nobody" }, see: "Four of seven networks are fooled, and you are one of them. T1 prefers the way through P2, because P2 is a customer who pays. P3, P4 and T2 still find the shop." },
      { try: "Let it announce a smaller, more exact range.", set: { lie: "exact", check: "nobody" }, see: "Now all seven are fooled, even the shop's own provider. The more exact line always wins, as in any routing table." },
      { try: "Let only the two large networks check.", set: { lie: "exact", check: "big" }, see: "The false message stops at T1. Only P2, the liar's own provider, still believes it. A few large networks that check protect nearly everybody." },
    ],
    hood: [
      "**1. Two routers of different networks open a connection** to each other. An administrator has entered this by hand, it follows a contract.",
      "**2. Each announces the addresses** that can be reached through it, with the list of networks on the way.",
      "**3. The receiver throws away** ways that already contain its own number. So no circles appear.",
      "**4. Of several ways it picks one**: customers first, because they pay, then partners, then its own provider, who must be paid. Only among equals does the shorter list win.",
      "**5. It passes on its choice, but not to everybody.** What it learned from customers goes to all. What it learned from partners and providers goes only to its customers. Nobody carries strangers' traffic for nothing.",
      "**About the bench.** Each of the nine networks follows these rules. The checking stands for **RPKI**: owners sign which network may announce their addresses, and routers compare.",
    ],
    maths: [
      { say: "Each network compares the ways it has heard in this order:", tex: "\\text{customer} > \\text{partner} > \\text{provider}, \\quad\\text{then}\\ \\min |\\text{way}|", where: [["|\\text{way}|", "the number of networks on the list"]] },
      { say: "The most exact range is used, whoever announced it. A false /24 beats the true /16:", tex: "\\text{/24} \\subset \\text{/16} \\;\\Rightarrow\\; \\text{/24 is used}", where: [["\\subset", "is a part of"]] },
    ],
    code: `# FRRouting: my network 64500 and my provider 64510
router bgp 64500
  neighbor 198.51.100.1 remote-as 64510
  address-family ipv4 unicast
    network 203.0.113.0/24                       # this is mine
    neighbor 198.51.100.1 route-map OWN out      # announce only what is mine
rpki
  rpki cache 192.0.2.10 3323 preference 1        # who may announce what?`,
    detail: {
      use: ["If your company has addresses of its own and two providers.", "Between providers, clouds and large data centres."],
      avoid: ["With one provider only. A default route is enough.", "Without filters. You could announce half of the internet by mistake."],
      mistakes: [
        { see: "Your site cannot be reached from some countries only.", fix: "Somebody else may announce your addresses. Look at public views of BGP, such as RIPEstat." },
        { see: "Your line is suddenly full of strangers' traffic.", fix: "You passed on ways from one provider to the other (a route leak). Announce only your own addresses." },
        { see: "Your new addresses are not accepted by some networks.", fix: "The signed entry for them is missing or wrong. Correct it at your address registry." },
      ],
      compare: { head: ["", "OSPF", "BGP"], rows: [["Between", "routers of one owner", "different owners"], ["Shares", "the whole map", "only ways"], ["Chooses by", "cost", "contracts, then length"], ["Speed", "under a second", "seconds to minutes"]] },
    },
    practice: ["In February 2008 a provider in Pakistan wanted to block YouTube at home. Its more exact announcement escaped to the world, and YouTube was gone for about two hours. It was the third experiment above, by accident. In October 2021 Facebook withdrew its own announcements by mistake, and disappeared for about six hours. Even its name servers could not be reached."],
    quiz: [
      { q: "A network hears of two ways to the same range: a short one through its provider and a long one through a customer. Which does it take?", options: ["The short one", "The one through the customer", "Both, half the traffic each"], answer: 1, why: "The customer pays for the traffic, the provider wants to be paid. Money comes before length." },
      { q: "Why did a false /24 win against the true /22?", options: ["It was announced earlier", "It is more exact", "It was nearer"], answer: 1, why: "Routers always use the longest prefix that fits, wherever it came from." },
    ],
    deeper: [
      "The same address can be announced from a hundred places at once. BGP then leads each user to a place that is near in its sense (**anycast**). This is how 1.1.1.1 and 8.8.8.8 answer quickly nearly everywhere.",
      "RPKI checks only who stands at the end of a way. A liar can put the right name at the end and themselves in front of it. A newer method, ASPA, lets networks sign who their providers are, so that impossible ways are noticed as well.",
    ],
  },
];
