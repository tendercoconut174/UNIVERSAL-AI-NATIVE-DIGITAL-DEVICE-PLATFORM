import type { Lesson } from "../../types.ts";

export const fundamentals: Lesson[] = [
  {
    slug: "packets", title: "Packets and layers", minutes: 10, also: ["ethernet frame", "ip header", "encapsulation", "osi model", "tcp/ip", "ttl", "checksum", "packet analysis", "udp", "port", "icmp", "socket", "application layer", "seven layers"],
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
      "Books speak of **layers**. The OSI model counts seven: cable, link (Ethernet, Wi-Fi), network (IP), transport (TCP, UDP), session, presentation and application. In practice the internet uses about four or five of them, but people do say “a layer 2 problem” for a switch, and “layer 7” for the web. The colours on the bench are these layers.",
      "A **port** is a number that says which program on the device is meant. Known services have fixed ones: 443 for the web, 53 for DNS, 22 for SSH. Next to TCP and UDP there is **ICMP** for messages about the network itself: “not reachable”, “time to live is over”, or the echo behind ping.",
    ],
    practice: ["Wireshark and tcpdump show you exactly this view of your own traffic: the bytes, and the fields that they stand for. If a program and a server disagree, the packets show which one is right."],
    quiz: [
      { q: "Your computer asks a web server on another continent. Whose MAC address is in the Ethernet header?", options: ["The web server's", "Your router's", "Your provider's"], answer: 1, why: "The outer envelope only names the next stop. The IP header names the far end." },
      { q: "Which header does a router have to change?", options: ["The IP header, because the time to live goes down", "The TCP header, because the port changes", "None"], answer: 0, why: "It takes one from the counter and corrects the sum. A plain router leaves TCP alone. A home router that shares one address also rewrites ports." },
    ],
    deeper: ["The sum over the header is simple enough to be done for every packet, and weak: two swapped words give the same result. IPv6 dropped it, because Ethernet, Wi-Fi and TCP check anyway. The largest packet on Ethernet normally holds 1,500 bytes, which leaves 1,460 for data after IP and TCP. You will meet this number again."],
  },
  {
    slug: "ip-addresses", title: "IP addresses and subnets", minutes: 11, also: ["subnetting", "subnet mask", "cidr", "prefix", "ipv4", "subnet calculator", "broadcast address", "private address", "rfc 1918", "loopback"],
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
    deeper: [
      "The addresses beginning with 10, 172.16 to 172.31 and 192.168 are private: anybody may use them, and no router on the internet passes them on. Your home router replaces them with its own public address on the way out. With 32 bits there are only 4.3 billion addresses, which is why IPv6 has 128. There, nearly every home network is a /64, and nobody counts devices any more.",
      "Three ranges are private and exist in millions of homes at once: 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16. Nobody can reach them from outside. 127.0.0.1 always means the device itself. If you connect two firms or a VPN and both use 192.168.1.0/24, neither side knows where a packet belongs. So choose an unusual range when you plan a network that may ever meet another one.",
    ],
  },
  {
    slug: "switching", title: "Switches and MAC addresses", minutes: 8, also: ["ethernet switch", "mac table", "hub", "arp", "lan", "broadcast", "flooding", "port security", "arp spoofing"],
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
    deeper: [
      "The table has a limited size. If an attacker sends frames with thousands of invented senders, it overflows, and some switches then behave like a hub, so that everybody can listen. Better switches limit how many addresses one port may have. With **VLANs**, one switch behaves like several separate ones.",
      "ARP believes everybody. If an attacker answers “I am 192.168.1.1”, the traffic of the others goes through their hands (**ARP spoofing**). Good switches compare such answers with the list of addresses that DHCP gave out. Encryption is what keeps your data safe when this fails.",
    ],
  },
  {
    slug: "routing", title: "Routing", minutes: 11, also: ["router", "routing table", "ospf", "dijkstra", "default gateway", "routing loop", "topology", "traceroute", "bgp", "autonomous system", "distance vector", "rip", "link state", "ecmp", "anycast"],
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
      "There are two families of methods. With **link state** (OSPF), each router knows the whole map and calculates for itself, as here. With **distance vector** (RIP), each only hears from its neighbours how far everything is. That is simpler, but bad news travels slowly, and two routers can send a packet back and forth while both count upwards.",
    ],
    practice: ["`traceroute` makes the way visible. It sends packets with a time to live of 1, 2, 3 and so on. Each time another router destroys the packet and sends back a message, and so gives away its address."],
    quiz: [
      { q: "What does a router know about a destination?", options: ["The complete way", "Only the next step", "Its MAC address"], answer: 1, why: "Every router on the way decides again." },
      { q: "A table has entries for 10.0.0.0/8 and 10.1.2.0/24. Which one is used for 10.1.2.9?", options: ["10.0.0.0/8, because it is larger", "10.1.2.0/24, because it is more exact", "Both in turn"], answer: 1, why: "The longest matching prefix wins. The /0 entry, the default route, is used if nothing else fits." },
    ],
    deeper: [
      "Within one company, routers tell each other all links (OSPF, IS-IS) and calculate as on the bench. Between companies this does not work: nobody wants to publish their network, and the cheapest way is a matter of contracts. There, **BGP** passes on whole ways, and everybody chooses by their own rules. A single wrong announcement has taken large services off the internet more than once.",
      "If two ways cost the same, a router uses both, and keeps the packets of one connection on the same way (**ECMP**). And the same address can exist in a hundred places at once. BGP then leads you to the nearest one (**anycast**). This is how 1.1.1.1 and 8.8.8.8 answer quickly nearly everywhere.",
    ],
  },
  {
    slug: "ipv6", title: "IPv6", minutes: 9, also: ["ipv6", "128 bit", "slaac", "link-local", "neighbour discovery", "router advertisement", "dual stack", "prefix delegation", "fe80", "unique local address", "privacy extensions"],
    summary: "Read an address of 128 bits, shorten it correctly, and see what the second half gives away.",
    intuition: [
      "A town plans its phone numbers with seven digits. Then everybody has a phone, a tablet, a watch and a doorbell. The numbers run out, and families begin to share one. It works somehow, but nobody can be called directly any more.",
      "This happened to the internet. IPv4 has about four billion addresses, fewer than there are people. **IPv6** has so many that every single home network gets more than the whole of IPv4. Sharing is no longer needed. The addresses look frightening, but they follow a simpler plan.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "provider", items: [{ t: "2001:db8:0", tone: "goal" }] }, { name: "your networks", items: [{ t: "42", tone: "pos" }] }, { name: "device", items: [{ t: "0:0:0:17", tone: "neg" }] }] }, say: "The first half finds the network, the second half finds the device. The cut is nearly always in the middle, at 64." },
    ],
    maths: [
      { say: "There are this many addresses:", tex: "2^{128} \\approx 3.4\\cdot 10^{38}" },
      { say: "A home usually gets a prefix of 56 bits. The bits up to 64 are free for numbering networks:", tex: "2^{64-56} = 256\\ \\text{networks}" },
      { say: "Each of them has room for more devices than anybody could ever connect:", tex: "2^{64} \\approx 1.8\\cdot 10^{19}" },
    ],
    bench: "Eight groups of four hex digits. Type an address, or take one of the examples.",
    experiments: [
      { try: "Look at the long form and the short one.", set: { text: "2001:0db8:0000:0042:0000:0000:0000:0017", prefix: 56, half: "typed" }, see: "Leading zeros go, and one run of zero groups becomes “::”. It may be used only once, or nobody could tell how many zeros stand where." },
      { try: "Take an address that begins with fe80.", set: { text: "fe80::1", half: "typed" }, see: "Every device gives itself such an address, without asking anybody. It is only valid on this one cable or Wi-Fi. A device often has three or more IPv6 addresses at a time." },
      { try: "Let the device make its half from the MAC address.", set: { text: "2001:db8:0:42::17", half: "mac" }, see: "You can read the MAC address, with ff:fe in the middle. A website could follow this device from home to work and to the hotel." },
      { try: "Now use a random half.", set: { text: "2001:db8:0:42::17", half: "random" }, see: "Nothing can be read from it. Phones and laptops do this by default and change it regularly." },
    ],
    hood: [
      "There is no broadcast in IPv6, and no ARP. A device asks a small **group** who has an address (neighbour discovery, part of ICMPv6). The router announces the prefix by itself, and the device adds its half: this is called **SLAAC**. So a network can work without a DHCP server. DHCPv6 exists too, for firms that want to keep a list.",
      "A router no longer cuts packets that are too large. It sends back an ICMPv6 message, and the sender makes them smaller. If a firewall drops all ICMPv6, small pages load and large ones hang.",
    ],
    code: `$ ip -6 addr show wlan0
    inet6 2001:db8:0:42:5d1c:90e3:7ab4:26f8/64 scope global temporary dynamic
    inet6 fe80::a683:e7ff:fe2b:105c/64 scope link
$ ip -6 route
default via fe80::1 dev wlan0 proto ra
$ ping -6 fe80::1%wlan0        # a link address needs the name of the port`,
    practice: ["About half of those who use Google now come over IPv6, and in India it is more than two thirds. Most networks run both side by side (**dual stack**). A browser tries both and takes what answers first. This can hide faults: if IPv6 is broken, pages open after a short wait, and nobody knows why. Test the two separately with “ping -4” and “ping -6”."],
    quiz: [
      { q: "What is the short form of 2001:db8:0:0:1:0:0:1?", options: ["2001:db8::1::1", "2001:db8::1:0:0:1", "2001:db8:1:1"], answer: 1, why: "“::” may stand only once. With two runs of the same length, the first is shortened." },
      { q: "Devices have public addresses with IPv6. Who protects them?", options: ["Nobody, IPv6 is unsafe", "The firewall in the router, which still lets in only answers"], answer: 1, why: "Being reachable and being allowed in are two things. The next lessons take them apart." },
    ],
    deeper: ["How do networks with only IPv6 reach old servers? The router translates (**NAT64**), and a DNS server invents an IPv6 address for names that have none (DNS64). Many mobile networks work like this. Private addresses exist as well (fd00::/8), for things that should never be seen outside. A prefix from the provider may change, and then all addresses at home change with it. So use names, not addresses."],
  },
  {
    slug: "vlans", title: "Several networks on one cable", minutes: 9, also: ["vlan", "802.1q", "trunk", "tagged", "untagged", "access port", "spanning tree", "stp", "rstp", "broadcast storm", "network segmentation", "inter-vlan routing", "loop"],
    summary: "Keep cameras, guests and offices apart although they share switches, and see what a second cable can do.",
    intuition: [
      "An office block has one lift for three firms. Each person wears a coloured badge, and the lift stops for them only at floors of their colour. One lift, three separate firms.",
      "A **VLAN** does this with a switch. Each port gets a number, and frames only come out at ports with the same number. On the cable between two switches, a small label with the number is stuck on each frame, so that the other side knows where it belongs.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Port", s: "VLAN 10", tone: "goal" }, { t: "+ label 10" }, { t: "Trunk", s: "carries 10, 20, 30" }, { t: "− label" }, { t: "Port", s: "VLAN 10", tone: "goal" }] }, say: "The devices know nothing about it. The label exists only on the cable between switches, called the trunk." },
    ],
    maths: [
      { say: "The label (**802.1Q**) has four bytes, 12 bits of them for the number. Two values are reserved:", tex: "2^{12} - 2 = 4094\\ \\text{VLANs}" },
      { say: "Calls to everybody reach only the own VLAN. With $n$ devices in $k$ equal groups, each device hears calls from:", tex: "\\frac{n}{k} - 1\\ \\text{others}" },
      { say: "To stop loops, **spanning tree** keeps just enough cables to reach all switches and blocks the others. For $s$ switches:", tex: "\\text{cables in use} = s - 1" },
    ],
    bench: "Two switches and six devices. A green dot marks who hears a call to everybody.",
    experiments: [
      { try: "Let Office 1 call.", set: { vlans: "10,20,30,10,20,10", trunk: "10,20,30", router: false, from: 0, to: 3, cables: 1, tree: true }, see: "Only the two others in VLAN 10 hear it. The cameras and the guest are not even aware of the call." },
      { try: "Office 1 wants to see Camera 1.", set: { vlans: "10,20,30,10,20,10", trunk: "10,20,30", router: false, from: 0, to: 1 }, see: "There is no way, although both are plugged into the same switch. Switch on the router: now there is one, and the router can check each packet." },
      { try: "Forget VLAN 20 on the trunk.", set: { vlans: "10,20,30,10,20,10", trunk: "10", router: false, from: 1, to: 4 }, see: "The cameras no longer see each other. The offices work well, which makes this fault so hard to find. Always check both ends of the trunk." },
      { try: "Add a second cable and switch off spanning tree.", set: { cables: 2, tree: false, from: 0, to: 3, trunk: "10,20,30" }, see: "One single call goes in circles for ever. In a real network thousands of them pile up, and everything stands still. A guest with one wrongly plugged cable can cause it." },
    ],
    hood: [
      "Switches with spanning tree send each other small messages, choose one switch as the root and block every cable that would close a circle. If a cable breaks, a blocked one is opened: with the newer version (RSTP) after a second or so.",
      "Two cables can also be **bundled** so that they count as one (LACP). Then both carry data and there is no circle. Each connection stays on one of them, so that its packets do not overtake each other.",
    ],
    code: `# A Linux computer as a switch with VLANs
ip link add br0 type bridge vlan_filtering 1
ip link set eth1 master br0
ip link set eth2 master br0
bridge vlan add dev eth1 vid 10 pvid untagged     # a port for an office
bridge vlan add dev eth2 vid 10                   # the trunk: tagged
bridge vlan add dev eth2 vid 20
bridge vlan show`,
    practice: ["The usual plan for a small firm: staff, guests, cameras and phones each get a VLAN and an address range of their own. Access points carry one network name per VLAN. The rules between them sit in the router: a camera may talk to the recorder and to nobody else. Then a camera with an old fault in its software is an annoyance and not a catastrophe."],
    quiz: [
      { q: "Two devices are connected to the same switch but in different VLANs. How can they talk?", options: ["Directly", "Through a router", "Not at all"], answer: 1, why: "For the switch, these are separate networks. Only a router has a foot in both." },
      { q: "Why does a loop of cables hurt an Ethernet network more than a loop of routers?", options: ["Cables are faster", "A frame has no TTL, so nothing ever stops it"], answer: 1, why: "In a loop of routers, an IP packet dies after at most 255 hops. A frame does not die." },
    ],
    deeper: ["In large data centres, 4,094 numbers are not enough, and trees that block cables are a waste. There, Ethernet frames are packed into UDP packets (**VXLAN**, with 24 bits for the number), and all cables are used through routing. A separation is only as good as its settings: on ports for users, switch off trunking, and do not use VLAN 1, to which many devices belong by default."],
  },
  {
    slug: "tcp", title: "TCP: reliable and fast", minutes: 12, also: ["transmission control protocol", "congestion control", "window", "retransmission", "bandwidth delay product", "slow start", "latency", "throughput", "udp", "flow control", "syn", "fin", "time wait"],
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
    deeper: [
      "Today's systems mostly use CUBIC, which climbs faster on long lines, or BBR, which measures speed and round trip instead of waiting for losses. Wi-Fi repeats lost frames by itself, so that TCP hardly ever sees them, at the price of a changing delay. Calls and games prefer UDP: a late packet is worth nothing to them. QUIC, which carries HTTP/3, builds the ideas of TCP again on top of UDP.",
      "Two different brakes are at work. The **congestion** window protects the network. The **receive** window protects the other side: it says in each packet how much room is left in its memory. If it is 0, not the network is slow but the program that should be reading. Look for “zero window” in Wireshark. A connection ends with FIN on both sides, or with RST if something is wrong: “connection refused” is an RST, “timed out” is silence. The first means that a computer is there, but no program is listening.",
    ],
  },
  {
    slug: "nat-firewalls", title: "NAT and firewalls", minutes: 9, also: ["nat", "network address translation", "port forwarding", "stateful firewall", "connection tracking", "nftables", "iptables", "cgnat", "upnp", "stun", "vpn", "wireguard", "dmz"],
    summary: "Look into the router's memory, and find out why answers come in and strangers do not.",
    intuition: [
      "A firm has one phone number for all. When Priya calls somebody, the front desk notes: “If they call back, it is for Priya.” If a stranger calls and asks for nobody in particular, the desk does not know what to do and hangs up.",
      "Your router is this front desk. At home all devices have private addresses that mean nothing outside. The router puts its own public address on each packet and remembers, by the port number, who asked. This is **NAT**. The hanging up is a side effect of it. A **firewall** does it on purpose.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "192.168.1.10:50000", s: "at home", tone: "pos" }, { t: "Router", s: "writes it down" }, { t: "203.0.113.7:50000", s: "outside", tone: "goal" }], back: "the answer takes the same way back" }, say: "The port number tells the router which device an answer belongs to." },
    ],
    maths: [
      { say: "An entry joins two pairs of address and port:", tex: "(\\text{IP}_{\\text{in}},\\,\\text{port}_{\\text{in}}) \\leftrightarrow (\\text{IP}_{\\text{out}},\\,\\text{port}_{\\text{out}})" },
      { say: "A port has 16 bits. So one public address can serve at most this many connections to the same server at once:", tex: "2^{16} = 65536" },
      { say: "A stateful firewall lets a packet in only if it belongs to something that began inside:", tex: "\\text{allow}(p) \\iff p \\in \\text{answers to open connections}\\ \\lor\\ p\\in\\text{rules}" },
    ],
    bench: "A device at home asks a server. Then one packet comes from outside, and you choose which.",
    experiments: [
      { try: "Let the answer come.", set: { devices: 2, idle: 0, limit: 5, from: "server", strict: true, forward: false }, see: "The router finds the port in its table and passes the packet on. Two devices use the same port at home, so the second got another number outside." },
      { try: "Let the line be quiet for six minutes.", set: { devices: 2, idle: 6, limit: 5, from: "server", strict: true }, see: "The entry is gone, and the answer is lost. Programs that wait for messages therefore send a tiny packet every now and then to keep the entry alive." },
      { try: "A stranger tries the same port.", set: { devices: 2, idle: 0, limit: 5, from: "stranger", strict: true }, see: "The packet is dropped, since this address was never asked. Now switch the check off: the stranger gets in. Translation alone is not protection." },
      { try: "Open your own website to visitors.", set: { devices: 2, idle: 0, limit: 5, from: "web", forward: true }, see: "With a fixed rule the way in is open, for everybody in the world. Programs will knock within minutes. Keep that server up to date, and put it into a VLAN of its own." },
    ],
    hood: [
      "On Linux, the kernel keeps this list (**connection tracking**), and the rules are written in nftables. Rules are read from top to bottom. A good set ends with “drop everything else”.",
      "Many mobile and some home providers translate a second time, for thousands of customers at once (**CGNAT**). Then a rule in your own router does not help, as visitors do not get that far. Ways out are IPv6, or a tunnel that is opened from inside.",
    ],
    code: `table inet filter {
  chain forward {
    type filter hook forward priority 0; policy drop;
    ct state established,related accept      # answers
    iifname "lan" oifname "wan" accept       # whatever begins inside
    iifname "guests" oifname "wan" accept    # guests: out only
  }
}
table ip nat {
  chain post {
    type nat hook postrouting priority 100;
    oifname "wan" masquerade
  }
}`,
    practice: ["Two people behind two such routers want to make a video call. Neither can be reached. A helper outside tells each of them how they look from there (**STUN**), both send at the same time, and each opens the door for the other. If that fails, a server passes everything on (TURN). To reach home from outside, do not open many ports. Open one, for a **VPN** such as WireGuard, which stays silent towards strangers."],
    quiz: [
      { q: "Why does an answer find its way to the right device?", options: ["The server knows the private address", "The router remembered which device used that port"], answer: 1, why: "The server only ever sees the public address and a port." },
      { q: "With IPv6 there is usually no NAT. Is a home network then open to all?", options: ["Yes", "No, if the router still has a stateful firewall"], answer: 1, why: "The protection comes from “only answers may come in”, and this rule works without translating anything." },
    ],
    deeper: ["A firewall sees addresses and ports, and since nearly everything is encrypted, not much more. It cannot tell a good visit on port 443 from a bad one. Hence the newer idea of **zero trust**: being inside the network proves nothing, and each service checks who is asking. Look also at what goes **out**: a camera that sends data abroad at night is stopped by a rule for outgoing packets, which most homes do not have."],
  },
  {
    slug: "dhcp", title: "DHCP: getting an address", minutes: 9, also: ["dynamic host configuration", "lease", "discover offer request", "169.254", "ip address assignment", "dora", "dhcp relay", "reservation", "static address"],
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
      "The call to everybody ends at the router. If one server is to serve many networks, the router in each of them passes the calls on (**relay**) and adds from which network they came, so that the server picks the right range. A **reservation** gives the same address to the same MAC each time. This is better than an address typed in by hand, because it is all in one list.",
    ],
    practice: ["If a computer shows an address that begins with `169.254`, it called and nobody answered. It then invented an address for itself. The Wi-Fi works, the DHCP server does not. This one number saves you half an hour of searching."],
    quiz: [
      { q: "Why is the first message sent to everybody?", options: ["So that others learn the new address", "Because the device does not know the server yet", "Because it is safer"], answer: 1, why: "It has no address of its own and knows no other." },
      { q: "A company has 200 desks with fixed computers and 250 addresses. Which lease fits?", options: ["Some days", "A few minutes"], answer: 0, why: "The devices hardly change, so a long lease saves messages and survives a short failure of the server." },
    ],
    deeper: ["Any computer in the network can answer the call, a wrong one too. A router brought from home and plugged in the wrong way round hands out useless addresses to the whole office. Good switches only let answers through from the port of the real server (DHCP snooping)."],
  },
  {
    slug: "dns", title: "DNS: from names to addresses", minutes: 10, also: ["domain name system", "resolver", "nameserver", "ttl", "cache", "nslookup", "dig", "propagation", "cname", "mx", "txt", "ns", "ptr", "reverse dns", "spf", "split dns", "cdn"],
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
    deeper: [
      "Classic DNS is neither signed nor encrypted. Anybody on the way can read which names you ask for, and a forged answer that arrives first is believed. **DNSSEC** adds signatures to the answers. **DNS over HTTPS** and **DNS over TLS** hide the question from the network that you are in, though not from the resolver.",
      "More records you will meet: **CNAME** says “look under this other name”, **NS** says who is in charge of a part of the tree, **PTR** leads from an address back to a name, and **SPF** and **DKIM** in TXT records say who may send mail for a name. Large sites answer differently depending on where the question comes from, and so send you to a server nearby. Inside a firm, the same name may lead to an inner address. If something works only at home or only at the office, compare what each of the two resolvers says.",
    ],
  },
  {
    slug: "tls", title: "TLS: the lock in the browser", minutes: 10, also: ["https", "ssl", "certificate", "certificate authority", "public key", "diffie-hellman", "handshake", "quic", "http/3", "mtls", "let's encrypt", "post-quantum", "man in the middle", "encryption"],
    summary: "Agree on a secret in front of everybody, check who is on the other side, and be the attacker once.",
    intuition: [
      "Two people want to share a secret colour, but everybody can hear them. They agree in public on yellow. Each mixes in a secret colour of their own and shows the result. Each adds their secret to the mixture of the other. Both now have the same colour, and nobody who only saw the mixtures can make it.",
      "That solves half of the problem. The other half: **with whom** did you mix colours? For this the server shows a **certificate**, a kind of passport, signed by somebody whom your device already trusts. TLS does both, and all of it before the first page is sent.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Swap halves", s: "a secret in public", tone: "pos" }, { t: "Certificate", s: "who are you?", tone: "goal" }, { t: "Encrypted talk", s: "quick, with one key", tone: "neg" }] }, say: "Slow arithmetic for the beginning, fast encryption for everything after it." },
    ],
    maths: [
      { say: "Both know $g$ and $p$. The browser picks a secret $a$, the server a secret $b$, and they swap:", tex: "A = g^a \\bmod p, \\qquad B = g^b \\bmod p" },
      { say: "Each raises what they got to their own secret. The result is the same:", tex: "B^a = g^{ba} = g^{ab} = A^b \\pmod p" },
      { say: "Who sees only $A$ and $B$ would have to find $a$ (a **discrete logarithm**). For large numbers nobody knows a fast way. For the small $p = 2579$ here, a few hundred tries are enough.", tex: "g^{x} \\equiv A \\pmod p \\;\\Rightarrow\\; x = \\,?" },
      { say: "The certificate ties a name to a public key. The server signs the conversation so far with the matching private key:", tex: "\\text{verify}(\\text{key}_{\\text{pub}},\\ \\text{conversation},\\ \\text{signature}) = \\text{true}" },
    ],
    bench: "A browser opens a page. Real arithmetic with small numbers, and a certificate that can be wrong in four ways.",
    experiments: [
      { try: "Compare the two keys.", set: { version: "1.3", again: false, rtt: 80, mine: 321, theirs: 1044, fault: "none", ignore: false }, see: "Both sides reach the same number, though only the halves went over the line. Change one of the secret numbers: the keys change, and stay equal." },
      { try: "Go back to TLS 1.2.", set: { version: "1.2", again: false, rtt: 200, fault: "none" }, see: "One more round trip. On a mobile line far from the server that is a fifth of a second. Version 1.3 sends its half together with the hello." },
      { try: "Use QUIC, for a second visit.", set: { version: "quic", again: true, rtt: 200, fault: "none" }, see: "The question goes out with the very first packet. HTTP/3 works like this. Such early data could be recorded and sent again, so it is only used for harmless questions." },
      { try: "Let an attacker sit in between.", set: { version: "1.3", again: false, fault: "middle", ignore: false }, see: "The arithmetic works perfectly, with the wrong person. Only the certificate gives them away. Now click the warning away: the lock would be there, and the attacker reads everything." },
    ],
    hood: [
      "Real halves are points on a curve (X25519), or since recently a mix of that and a method that would stand up to a **quantum computer** (ML-KEM). More than half of the web traffic of people already uses this mix. Somebody could record traffic today and open it in twenty years, so the change was made early.",
      "After the handshake, data is encrypted with AES or ChaCha20, and each piece carries a check, so that changes are noticed. A fresh secret for each connection means that a key stolen later does not open old recordings (**forward secrecy**).",
    ],
    code: `$ openssl s_client -connect example.com:443 -servername example.com </dev/null | openssl x509 -noout -subject -issuer -dates
$ curl -sv https://example.com -o /dev/null      # shows version, cipher and certificate
# time for each step
$ curl -so /dev/null -w "tcp %{time_connect}  tls %{time_appconnect}  first byte %{time_starttransfer}\\n" https://example.com`,
    practice: ["Public certificates live shorter and shorter: at most 200 days since March 2026, 100 days from March 2027 and 47 days from March 2029. Nobody renews that by hand. Programs do it (ACME, for example with Let's Encrypt). Still, watch the date from outside, because a renewal that fails quietly is one of the most frequent causes of an outage. Between services, both sides can show a certificate (**mTLS**)."],
    quiz: [
      { q: "The lock is shown. What does it tell you?", options: ["The site is honest", "Nobody reads along, and the server really has this name"], answer: 1, why: "A fraudster can get a valid certificate for a name of their own. Read the name." },
      { q: "What would happen without certificates?", options: ["Nothing could be encrypted", "You could have a secret talk with the attacker"], answer: 1, why: "The key exchange protects against listeners, not against somebody who pretends to be the server." },
    ],
    deeper: ["Somebody who listens still learns a few things: the addresses, the amount of data and, unless **Encrypted Client Hello** is used, the name of the site. Who watches the ones who sign certificates? Every public certificate has to be entered in open lists (**certificate transparency**). You can look up all certificates for your own domain there, and be warned if somebody else gets one."],
  },
];
