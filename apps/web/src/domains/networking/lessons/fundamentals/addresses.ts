import type { Lesson } from "../../../types.ts";

const chapter = "Addresses";

export const ADDRESSES: Lesson[] = [
  {
    slug: "ip-addresses", title: "IP addresses and subnets", chapter, minutes: 13, also: ["subnetting", "subnet mask", "cidr", "prefix", "ipv4", "subnet calculator", "broadcast address", "private address", "rfc 1918", "loopback"],
    summary: "The numbers that computers use to find each other, and how they are grouped.",
    idea: {
      what: "An IP address is a number for one device in a network. A subnet is a group of such numbers that belong to the same local network.",
      problem: "Your laptop wants to reach 192.168.10.130. Is that the printer in the next room, or a machine behind the router? The laptop has to know before it sends the first packet, and it can only look at the number.",
      example: {
        say: "Your laptop is 192.168.10.77/26. The /26 cuts the last number into blocks of 64. Which block is each address in?",
        table: { head: ["Address", "Block", "Same as you?"], rows: [["…10.77 (you)", "64 to 127", "–"], ["…10.100", "64 to 127", "yes, send directly"], ["…10.130", "128 to 191", "no, ask the router"]] },
        then: "The number 130 looks close to 77, but it is in another block. So your laptop hands the packet to the router.",
      },
      words: [
        { term: "Prefix, /26", means: "how many bits from the left name the network. The rest names the device." },
        { term: "Mask", means: "the same border, written as an address: /26 is 255.255.255.192." },
        { term: "Bit", means: "a 0 or a 1. An IPv4 address has 32 of them." },
        { term: "Gateway", means: "the router of your network. Everything for other networks goes to it." },
      ],
    },
    intuition: [
      "A telephone number has a part for the city and a part for the phone. If the first part is the same as yours, the call stays in the city. If not, it goes to the exchange.",
      "An **IP address** works like this, with one difference: the border between the two parts can be anywhere. A number after a slash says where it is. In `192.168.10.77/26` the first 26 bits name the network, and the remaining 6 name the device in it.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "address", items: [{ t: "192", tone: "pos" }, { t: "168", tone: "pos" }, { t: "10", tone: "pos" }, { t: "77", tone: "neg" }] }, { name: "last number", items: [{ t: "01", tone: "pos" }, { t: "001101", tone: "neg" }] }] }, say: "With /26, the border runs through the middle of the last number. Orange names the network, blue the device." },
    ],
    bench: "Tap a bit of the address to switch it, and move the border.",
    experiments: [
      { try: "Compare .77 with .130 at /26.", set: { ip: "192.168.10.77", prefix: 26, other: 130 }, see: "They look like neighbours, but the 25th bit differs. A /26 cuts the last number into four blocks of 64, and these two sit in different blocks." },
      { try: "Move the border back to /24.", set: { ip: "192.168.10.77", prefix: 24, other: 130 }, see: "Now the whole last number belongs to the devices, and both share a network with 254 places. Nothing about the addresses has changed, only the mask." },
      { try: "Make the network as small as possible.", set: { ip: "192.168.10.77", prefix: 30, other: 78 }, see: "Two addresses remain. This is a common choice for a cable between two routers." },
    ],
    hood: [
      "**1. Write both addresses as 32 bits**, your own and the one you want to reach.",
      "**2. Keep only the first bits**, as many as the prefix says. Set the others to 0.",
      "**3. Compare the two results.**",
      "**4. If they are equal**, the other device is a neighbour, and the packet goes straight to it.",
      "**5. If not**, the packet goes to the gateway, whose address your computer was given in advance.",
      "**About the bench.** It does this calculation with the real bits. Each light is one bit of the address.",
    ],
    maths: [
      { say: "The **mask** has a one for each bit of the network part. Keeping only those bits gives the network:", tex: "\\text{network} = \\text{address} \\;\\&\\; \\text{mask}", where: [["\\&", "keep a bit only if both are 1"], ["\\text{mask}", "ones for the network part, then zeros"]] },
      { say: "Two devices are neighbours if this gives the same for both:", tex: "a \\;\\&\\; m = b \\;\\&\\; m", where: [["a, b", "the two addresses"], ["m", "the mask"]] },
      { say: "With a prefix of $p$, there are $32-p$ bits left for devices. The first address names the network itself, the last one means “everybody”:", tex: "\\text{devices} = 2^{\\,32-p} - 2", where: [["p", "the prefix, for example 26"], ["-2", "the first address (the network) and the last one (everybody)"]] },
    ],
    code: `import ipaddress
net = ipaddress.ip_network("192.168.10.77/26", strict=False)
print(net, net.netmask, net.num_addresses - 2)      # 192.168.10.64/26 255.255.255.192 62
print(ipaddress.ip_address("192.168.10.130") in net)  # False: ask the router`,
    detail: {
      use: ["To give staff, guests and cameras ranges of their own.", "To write rules: one line for a whole network.", "To check whether two devices should reach each other directly."],
      avoid: ["192.168.0.0/24 and 192.168.1.0/24 for an office. Half of all homes use them, and a VPN from there will clash.", "Networks cut as tight as possible. You will need more addresses next year."],
      mistakes: [
        { see: "Some devices in the same room answer and others do not.", fix: "One device has a wrong mask. It looks next door for what is behind the router, or the other way round." },
        { see: "“Address conflict”", fix: "Two devices have the same address. One was typed in by hand from the range that DHCP hands out." },
        { see: "An address ending in 0 or 255 does not work.", fix: "In a /24 these two are reserved. In a /23 some of them are ordinary addresses." },
      ],
      compare: { head: ["Prefix", "Mask", "Devices"], rows: [["/24", "255.255.255.0", "254"], ["/26", "255.255.255.192", "62"], ["/28", "255.255.255.240", "14"], ["/30", "255.255.255.252", "2"]] },
    },
    practice: ["In a company, printers, guests and cash registers get networks of their own. A guest then cannot reach a register directly, because the packet has to pass a router, and the router can refuse."],
    quiz: [
      { q: "How many devices fit into a /24?", options: ["256", "254", "24"], answer: 1, why: "8 bits give 256 addresses. The first and the last are reserved." },
      { q: "You make the prefix one longer. What happens to the network?", options: ["It splits into two halves", "It becomes twice as large", "It keeps its size, only the name grows"], answer: 0, why: "One more bit names the network, so one fewer is left for devices." },
    ],
    deeper: [
      "The addresses beginning with 10, 172.16 to 172.31 and 192.168 are private: anybody may use them, and no router on the internet passes them on. Your home router replaces them with its own public address on the way out. With 32 bits there are only 4.3 billion addresses, which is why IPv6 has 128. There, nearly every home network is a /64, and nobody counts devices any more.",
      "Three ranges are private and exist in millions of homes at once: 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16. Nobody can reach them from outside. 127.0.0.1 always means the device itself. If you connect two firms or a VPN and both use 192.168.1.0/24, neither side knows where a packet belongs. So choose an unusual range when you plan a network that may ever meet another one.",
    ],
  },
  {
    slug: "ipv6", title: "IPv6", chapter, minutes: 12, also: ["ipv6", "128 bit", "slaac", "link-local", "neighbour discovery", "router advertisement", "dual stack", "prefix delegation", "fe80", "unique local address", "privacy extensions"],
    summary: "The newer, much longer kind of internet address.",
    idea: {
      what: "IPv6 is the newer version of the internet's addresses. An address has 128 bits instead of 32, so there are enough for every device.",
      problem: "The old addresses, IPv4, are used up. There are about 4 billion of them, and more people than that. So whole families, and sometimes whole towns, share one, and nobody can reach a device at home directly.",
      example: {
        say: "An IPv6 address has eight groups of four hex digits. Two rules make it shorter:",
        table: { head: ["Step", "Address"], rows: [["in full", "2001:0db8:0000:0042: 0000:0000:0000:0017"], ["drop leading zeros", "2001:db8:0:42:0:0:0:17"], ["one run of zeros is ::", "2001:db8:0:42::17"]] },
        then: "All three are the same address. The first four groups name the network, the last four the device.",
      },
      words: [
        { term: "Hex digit", means: "0 to 9 and a to f. One digit stands for 4 bits." },
        { term: "Prefix", means: "the first part, which names the network. In homes it is 64 bits long." },
        { term: "fe80::", means: "the start of an address that is valid only on this one cable or Wi-Fi." },
        { term: "Dual stack", means: "a device uses IPv4 and IPv6 at the same time." },
      ],
    },
    intuition: [
      "A town plans its phone numbers with seven digits. Then everybody has a phone, a tablet, a watch and a doorbell. The numbers run out, and families begin to share one. It works somehow, but nobody can be called directly any more.",
      "This happened to the internet. IPv4 has about four billion addresses, fewer than there are people. **IPv6** has so many that every single home network gets more than the whole of IPv4. Sharing is no longer needed. The addresses look frightening, but they follow a simpler plan.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "provider", items: [{ t: "2001:db8:0", tone: "goal" }] }, { name: "your networks", items: [{ t: "42", tone: "pos" }] }, { name: "device", items: [{ t: "0:0:0:17", tone: "neg" }] }] }, say: "The first half finds the network, the second half finds the device. The cut is nearly always in the middle, at 64." },
    ],
    bench: "Eight groups of four hex digits. Type an address, or take one of the examples.",
    experiments: [
      { try: "Look at the long form and the short one.", set: { text: "2001:0db8:0000:0042:0000:0000:0000:0017", prefix: 56, half: "typed" }, see: "Leading zeros go, and one run of zero groups becomes “::”. It may be used only once, or nobody could tell how many zeros stand where." },
      { try: "Take an address that begins with fe80.", set: { text: "fe80::1", half: "typed" }, see: "Every device gives itself such an address, without asking anybody. It is only valid on this one cable or Wi-Fi. A device often has three or more IPv6 addresses at a time." },
      { try: "Let the device make its half from the MAC address.", set: { text: "2001:db8:0:42::17", half: "mac" }, see: "You can read the MAC address, with ff:fe in the middle. A website could follow this device from home to work and to the hotel." },
      { try: "Now use a random half.", set: { text: "2001:db8:0:42::17", half: "random" }, see: "Nothing can be read from it. Phones and laptops do this by default and change it regularly." },
    ],
    hood: [
      "**1. The device gives itself an address** that begins with fe80. It works only on this network.",
      "**2. The router announces the prefix**, for example 2001:db8:0:42::/64.",
      "**3. The device adds its own 64 bits**, today mostly random ones. This is called **SLAAC**, and it needs no server that hands out addresses.",
      "**4. It asks whether anybody already uses this address.** If nobody answers, it is taken.",
      "**5. To find a neighbour, it asks a small group** and not everybody (neighbour discovery, a part of ICMPv6).",
      "**6. If a packet is too large for the way**, a router no longer cuts it. It sends back a message, and the sender makes smaller ones.",
      "**About the bench.** It reads and shortens the address by the real rules. The MAC address and the random half are fixed examples.",
    ],
    maths: [
      { say: "There are this many addresses:", tex: "2^{128} \\approx 3.4\\cdot 10^{38}", where: [["10^{38}", "a 1 with 38 zeros"]] },
      { say: "A home usually gets a prefix of 56 bits. The bits up to 64 are free for numbering networks:", tex: "2^{64-56} = 256\\ \\text{networks}", where: [["56", "the length of the prefix from your provider"], ["64", "where the part for the device begins"]] },
      { say: "Each of them has room for more devices than anybody could ever connect:", tex: "2^{64} \\approx 1.8\\cdot 10^{19}", where: [["2^{64}", "all patterns of the last 64 bits"]] },
    ],
    code: `$ ip -6 addr show wlan0
    inet6 2001:db8:0:42:5d1c:90e3:7ab4:26f8/64 scope global temporary dynamic
    inet6 fe80::a683:e7ff:fe2b:105c/64 scope link
$ ip -6 route
default via fe80::1 dev wlan0 proto ra
$ ping -6 fe80::1%wlan0        # a link address needs the name of the port`,
    detail: {
      use: ["Next to IPv4 in every new network.", "For services that should be reachable at home when the provider shares IPv4 addresses.", "In data centres where private IPv4 ranges run out."],
      avoid: ["Switching it off “to be safe”. Phones and many providers rely on it.", "Counting addresses as with IPv4. Give each network a /64 and stop there."],
      mistakes: [
        { see: "Small pages load and large ones hang.", fix: "A firewall drops ICMPv6, and with it the message “too large”. Let ICMPv6 through." },
        { see: "Pages open only after a short wait.", fix: "IPv6 is broken, and the browser falls back to IPv4. Test with `ping -6`." },
        { see: "Your firewall rules work, but only for IPv4.", fix: "IPv6 needs rules of its own, or one table for both, such as `inet` in nftables." },
      ],
      compare: { head: ["", "IPv4", "IPv6"], rows: [["Bits", "32", "128"], ["Finds neighbours by", "ARP, to everybody", "a question to a small group"], ["Sharing one address", "usual", "not needed"], ["Usual network", "/24", "/64"]] },
    },
    practice: ["About half of those who use Google now come over IPv6, and in India it is more than two thirds. Most networks run both side by side (**dual stack**). A browser tries both and takes what answers first. This can hide faults: if IPv6 is broken, pages open after a short wait, and nobody knows why. Test the two separately with “ping -4” and “ping -6”."],
    quiz: [
      { q: "What is the short form of 2001:db8:0:0:1:0:0:1?", options: ["2001:db8::1::1", "2001:db8::1:0:0:1", "2001:db8:1:1"], answer: 1, why: "“::” may stand only once. With two runs of the same length, the first is shortened." },
      { q: "Devices have public addresses with IPv6. Who protects them?", options: ["Nobody, a public address is open to every packet", "The firewall in the router, which lets in only answers", "The provider, which hides the devices behind one address"], answer: 1, why: "Being reachable and being allowed in are two things. The lesson on firewalls takes them apart." },
    ],
    deeper: ["How do networks with only IPv6 reach old servers? The router translates (**NAT64**), and a DNS server invents an IPv6 address for names that have none (DNS64). Many mobile networks work like this. Private addresses exist as well (fd00::/8), for things that should never be seen outside. A prefix from the provider may change, and then all addresses at home change with it. So use names, not addresses."],
  },
];
