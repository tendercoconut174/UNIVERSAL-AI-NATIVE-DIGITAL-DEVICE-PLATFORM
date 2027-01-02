import type { Lesson } from "../../../types.ts";

const chapter = "Packets";

export const PACKETS: Lesson[] = [
  {
    slug: "packets", title: "Packets and network layers", chapter, minutes: 12, also: ["ethernet frame", "ip header", "encapsulation", "osi model", "tcp/ip", "ttl", "checksum", "packet analysis", "icmp", "application layer", "seven layers", "mtu"],
    summary: "How data is cut into small parcels, and what is written on each one.",
    idea: {
      what: "A packet is a small piece of data with an address label in front of it. Everything you send over a network is cut into such pieces.",
      problem: "You send a photo of 3 megabytes. If it went as one block, everybody else on the line would have to wait until it is through. And if one bit were damaged, the whole photo would have to be sent again.",
      example: {
        say: "The photo is cut into about 2,000 packets. Each one gets three labels, called headers. This is what one of them carries:",
        table: { head: ["Part", "Says", "Bytes"], rows: [["Ethernet", "the next stop", "14"], ["IP", "the far computer", "20"], ["TCP", "the program", "20"], ["Data", "a piece of the photo", "1,460"]] },
        then: "Of 1,514 bytes, 54 are labels. That is under 4%, a small price: if one packet is lost, only 1,460 bytes are sent again and not 3 megabytes.",
      },
      words: [
        { term: "Header", means: "the label in front of the data, with addresses and a few numbers." },
        { term: "Layer", means: "one level of the work, with its own header. Each layer reads only its own." },
        { term: "Router", means: "a device that passes packets from one network to the next." },
        { term: "Check sum", means: "a number worked out from the bytes. If it no longer fits, something was damaged." },
      ],
    },
    intuition: [
      "You put a letter into an envelope and write the address of a person on it. The post office puts the envelope into a sack for the next city. At the sorting centre the sack is opened, and the envelope goes into another sack. The envelope stays closed all the way.",
      "Networks do the same. Your data is cut into **packets**. Each packet gets an envelope for the program that should read it, one for the computer at the far end, and one for the next stop on the way. Every stop opens only the outermost one.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Data", s: "what the program says" }, { t: "TCP or UDP", s: "which program", tone: "goal" }, { t: "IP", s: "which computer", tone: "pos" }, { t: "Ethernet or Wi-Fi", s: "the next stop", tone: "neg" }] }, say: "On the way out, each layer adds its own envelope around the one before. At the other end they come off in the opposite order." },
    ],
    bench: "A complete packet as a network card would send it. Tap the bytes, type another text, or damage one bit.",
    experiments: [
      { try: "Send a single letter.", set: { say: "a", proto: "tcp", hurt: -1 }, see: "One byte of data travels in 54 bytes of wrapping. This is why programs collect what they have to say before they send it." },
      { try: "Damage a bit in the IP header.", set: { say: "GET /", proto: "tcp", hurt: 22 }, see: "The sum over the header no longer gives zero. The next router notices and throws the packet away without a message to anyone." },
      { try: "Damage a bit in the data instead.", set: { say: "GET /", proto: "tcp", hurt: 56 }, see: "Routers do not look there, so the packet goes all the way. The computer at the end checks the second sum, which covers the data, and drops it." },
      { try: "Send the same text with UDP.", set: { say: "GET /", proto: "udp", hurt: -1 }, see: "The header shrinks from 20 bytes to 8. What is missing is what TCP needs to put things in order and to repeat what was lost." },
    ],
    hood: [
      "**1. The program hands over its data**, for example “GET /”.",
      "**2. TCP or UDP puts its header in front.** It holds the port numbers, which say which program is meant.",
      "**3. IP puts its header in front of that**, with the address of the sender and of the far computer.",
      "**4. Ethernet or Wi-Fi puts its own in front**, with the address of the next stop only.",
      "**5. Each router takes off the outermost header**, reads the IP address, and puts on a new outer header for the next stop. It also takes 1 away from the **time to live**. At 0 the packet is destroyed, so that no packet goes round for ever.",
      "**6. At the far end the headers come off** in the opposite order, until only the data is left.",
      "**About the bench.** It builds a real packet, byte by byte. It leaves out the last 4 bytes of an Ethernet frame, a stronger check that the network card usually removes before any program can look.",
    ],
    maths: [
      { say: "Every envelope costs bytes. The useful share of a packet with $n$ bytes of data is:", tex: "\\frac{n}{n + 20_{\\,TCP} + 20_{\\,IP} + 14_{\\,Ethernet}}", where: [["n", "the bytes of data in one packet"], ["20 + 20 + 14", "the three headers, 54 bytes together"]] },
      { say: "The IP header protects itself with a sum. All its 16-bit words are added, a carry is added back in at the bottom, and all bits are turned round:", tex: "c = \\overline{w_1 + w_2 + \\dots + w_9}", where: [["w_1 \\dots w_9", "the header, read as numbers of 16 bits"], ["\\overline{x}", "all bits turned round: 0 becomes 1, and 1 becomes 0"]] },
      { say: "The receiver adds everything up again, the check sum included. If nothing was damaged, the result is zero:", tex: "\\overline{w_1 + \\dots + w_9 + c} = 0", where: [["c", "the check sum that the sender wrote down"]] },
    ],
    detail: {
      use: ["To look at what a program really sends, with Wireshark or tcpdump.", "To say on which layer a fault sits: cable, address or program.", "To understand why many tiny messages are slow."],
      avoid: ["As the first step in a search for a fault. Check the simple things first: link, address, name.", "To read what others send. That is illegal nearly everywhere, and most of it is encrypted anyway."],
      mistakes: [
        { see: "Small pages load, large ones hang.", fix: "Somewhere on the way packets of 1,500 bytes do not fit, often in a VPN. Lower the packet size (MTU) there." },
        { see: "You look for the web server's MAC address and never find it.", fix: "The outer header only names the next stop. Far away computers appear only in the IP header." },
        { see: "“Layer 8 problem”", fix: "A joke: there are seven layers in the OSI model, and the eighth is the person in front of the screen." },
      ],
      compare: { head: ["Layer", "Address", "Read by"], rows: [["2: Ethernet, Wi-Fi", "MAC address", "switches"], ["3: IP", "IP address", "routers"], ["4: TCP, UDP", "port", "the operating system"], ["7: web, mail", "a name or link", "the program"]] },
    },
    practice: ["Wireshark and tcpdump show you exactly this view of your own traffic: the bytes, and the fields that they stand for. If a program and a server disagree, the packets show which one is right."],
    quiz: [
      { q: "Your computer asks a web server on another continent. Whose MAC address is in the Ethernet header?", options: ["The web server's", "Your router's", "Your provider's"], answer: 1, why: "The outer envelope only names the next stop. The IP header names the far end." },
      { q: "Which header does a router have to change?", options: ["The IP header, because the time to live goes down", "The TCP header, because the port changes at each router", "None, a router passes every header on unchanged"], answer: 0, why: "It takes one from the counter and corrects the sum. A plain router leaves TCP alone. A home router that shares one address also rewrites ports." },
    ],
    deeper: ["The sum over the header is simple enough to be done for every packet, and weak: two swapped words give the same result. IPv6 dropped it, because Ethernet, Wi-Fi and TCP check anyway. The largest packet on Ethernet normally holds 1,500 bytes, which leaves 1,460 for data after IP and TCP. You will meet this number again."],
  },
  {
    slug: "ports", title: "Ports", chapter, minutes: 10, also: ["port", "port number", "socket", "listening", "localhost", "well-known ports", "ephemeral port", "ss", "netstat", "address already in use", "0.0.0.0", "127.0.0.1"],
    summary: "How one computer runs many services, and each packet finds the right program.",
    idea: {
      what: "A port is a number from 1 to 65,535 that says which program on a computer a packet is for.",
      problem: "A packet has reached the right computer. But a web server, a database and a login service all run there at the same time. Who gets it? The IP address does not help, because it is the same for all of them.",
      example: {
        say: "Each program asks the system for a number and waits there. The system keeps a list:",
        table: { head: ["Port", "Program", "For"], rows: [["22", "sshd", "logging in"], ["53", "named", "names (DNS)"], ["443", "nginx", "websites"]] },
        then: "A packet for 203.0.113.80, port 443, goes to nginx. A packet for port 80 goes to nobody, because nobody waits there. The computer answers “refused”.",
      },
      words: [
        { term: "To listen", means: "a program has asked for a port and waits for visitors." },
        { term: "Socket", means: "one end of a connection: an address together with a port, such as 203.0.113.80:443." },
        { term: "localhost", means: "the computer itself. Its address is always 127.0.0.1." },
        { term: "TCP and UDP", means: "two ways to send. Each has its own set of ports." },
      ],
    },
    intuition: [
      "The IP address is the address of a block of flats. The **port** is the number of the flat. The postman needs both. If nobody lives in flat 80, the letter comes back at once.",
      "Your own side has a number too. When your browser opens a page, the system lends it a free port, such as 50,000. The answer comes back to that number, so ten open tabs do not mix up their pages.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Packet", s: "to 203.0.113.80:443" }, { t: "The computer", s: "found by the address", tone: "neg" }, { t: "Its list of ports", s: "443?", tone: "pos" }, { t: "nginx", s: "gets the data", tone: "goal" }] }, say: "The network brings the packet to the computer. Only the last step uses the port." },
    ],
    bench: "Four programs wait on a server. Knock at one of its ports and see who answers.",
    experiments: [
      { try: "Knock at the website.", set: { port: "443", proto: "tcp", from: "other", wall: false }, see: "nginx answers. This is what happens each time you open a page." },
      { try: "Knock at the name server with TCP.", set: { port: "53", proto: "tcp", from: "other", wall: false }, see: "Refused, although 53 is in the list. The program listens on UDP 53, and TCP 53 is a different port. Change to UDP and it answers." },
      { try: "Knock at the database from outside.", set: { port: "5432", proto: "tcp", from: "other", wall: false }, see: "Refused. The database runs, but it listens only for the computer itself. Now knock from the server itself: it answers. This is how a database should be set up." },
      { try: "Switch on the firewall and knock at 22.", set: { port: "22", proto: "tcp", from: "other", wall: true }, see: "Silence instead of “refused”. The difference helps you: “refused” comes from the computer, silence from a firewall in front of it." },
    ],
    hood: [
      "**1. A program asks the system for a port**: “give me TCP 443”. If another program already has it, the request fails.",
      "**2. It says who may come**: `0.0.0.0` means everybody who can reach the computer, `127.0.0.1` only programs on the same computer.",
      "**3. A client gets a free port lent**, usually above 32,768.",
      "**4. A connection is known by four numbers**: both addresses and both ports. So thousands of visitors can use port 443 at the same time.",
      "**5. For each packet, the system looks for the connection**, then for a program that listens. If there is none, it says “refused”.",
      "**About the bench.** It has a fixed list of four programs and applies these rules to your packet.",
    ],
    maths: [
      { say: "A port has 16 bits, so there are this many numbers:", tex: "2^{16} = 65536", where: [["2^{16}", "each of the 16 bits is 0 or 1"]] },
      { say: "A connection is known by four values. Two connections are different if one of them differs:", tex: "(\\text{IP}_a,\\ \\text{port}_a,\\ \\text{IP}_b,\\ \\text{port}_b)", where: [["a", "your side"], ["b", "the server's side"]] },
    ],
    code: `$ ss -tulpn                 # which program listens where?
udp  0.0.0.0:53       named
tcp  0.0.0.0:22       sshd
tcp  0.0.0.0:443      nginx
tcp  127.0.0.1:5432   postgres    # only for this computer
$ nc -vz 203.0.113.80 443   # is this port open?
Connection to 203.0.113.80 443 port [tcp/https] succeeded!`,
    detail: {
      use: ["When a service runs but nobody can reach it: see where it listens.", "When you write rules for a firewall.", "To run several services on one computer."],
      avoid: ["Moving a service to an odd port to hide it. Scanners try all 65,535 in minutes.", "Letting a database listen on 0.0.0.0. Thousands have been stolen that way."],
      mistakes: [
        { see: "“Address already in use”", fix: "Another program has this port, often an old copy of the same one. `ss -tulpn` names it." },
        { see: "It works on the server and not from outside.", fix: "The program listens on 127.0.0.1. Let it listen on the address of the network, or put a web server in front." },
        { see: "In a container the port is open, but the browser finds nothing.", fix: "A container has its own list of ports. Publish the port with `-p 8080:80`." },
      ],
      compare: { head: ["Answer", "Means"], rows: [["The program speaks", "all is well"], ["Refused", "the computer is there, no program listens"], ["Silence", "a firewall drops it, or no computer is there"]] },
    },
    practice: ["Some numbers are worth knowing by heart: 22 SSH, 25 mail, 53 DNS, 80 and 443 the web, 3306 and 5432 databases, 3389 remote desktop. If a log shows many knocks at 22 or 3389, that is not aimed at you. Programs try every address on the internet, all day."],
    quiz: [
      { q: "Two tabs of your browser show pages of the same server, port 443. How are the answers kept apart?", options: ["By the port on your side", "By the port on the server", "By the MAC address"], answer: 0, why: "Each connection got another free port on your side. The other three values are the same." },
      { q: "You get “refused” from a computer. What do you know?", options: ["The computer is off and cannot answer at all", "The computer is there, but nothing listens on this port", "The password is wrong, so the computer refuses the login"], answer: 1, why: "Somebody had to send the refusal. A computer that is off is silent." },
    ],
    deeper: ["On Linux, ports below 1,024 are reserved for the administrator by default, so that no ordinary user can pretend to be the web server. A program can start with these rights, open port 443 and then give the rights away. **ICMP**, the protocol behind ping, has no ports at all: it speaks about the network itself, and the system answers without any program."],
  },
];
