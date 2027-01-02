import type { Lesson } from "../../../types.ts";

const chapter = "Getting connected";

export const NAMES: Lesson[] = [
  {
    slug: "dhcp", title: "DHCP: getting an IP address", chapter, minutes: 11, also: ["dynamic host configuration", "lease", "discover offer request", "169.254", "ip address assignment", "dora", "dhcp relay", "dhcp snooping", "reservation", "static address"],
    summary: "How a device gets its address automatically when it joins a network.",
    idea: {
      what: "DHCP is a service that lends an IP address to each device that joins a network, and tells it everything else it needs.",
      problem: "A guest opens a laptop in your café. It needs an address that nobody else has, the address of the router and that of a name server. You cannot walk to each table and type them in.",
      example: {
        say: "The laptop and the router exchange four messages, in less than a second:",
        table: { head: ["From", "Message", "Says"], rows: [["laptop", "Discover", "Is there anybody who gives out addresses?"], ["router", "Offer", "You could have 192.168.1.23"], ["laptop", "Request", "Good, I take it"], ["router", "Acknowledge", "It is yours for one hour"]] },
        then: "After half an hour the laptop asks for more time. If it has left by then, the address becomes free after the hour.",
      },
      words: [
        { term: "Lease", means: "the time for which an address is lent." },
        { term: "Pool", means: "all addresses that the server may hand out." },
        { term: "Reservation", means: "the same address each time for one certain device." },
        { term: "Broadcast", means: "a message to everybody in the network. The laptop knows nobody yet." },
      ],
    },
    intuition: [
      "At a swimming pool you get a key for a locker. You did not have to know which one was free, and at the end of the day you give it back. If people take their keys home, the pool soon has no lockers left, although nobody is swimming.",
      "**DHCP** hands out IP addresses like this. A new device calls into the network, and the router lends it an address for a certain time, the **lease**. Most guests leave without giving it back.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Discover", s: "is there a server?", tone: "pos" }, { t: "Offer", s: "you could have this", tone: "goal" }, { t: "Request", s: "I take it", tone: "pos" }, { t: "Acknowledge", s: "yours until…", tone: "goal" }] }, say: "Four messages. The first goes to everybody, because the device does not know anybody yet." },
    ],
    bench: "One day in a café with 50 addresses. Guests come all day and stay for half an hour.",
    experiments: [
      { try: "Lend each address for 24 hours.", set: { pool: 50, perHour: 20, lease: 24, stay: 0.5 }, see: "The list is full before 11 o'clock, and 190 of 240 guests get nothing. At any moment only about ten are in the café." },
      { try: "Lend it for 1 hour.", set: { pool: 50, perHour: 20, lease: 1, stay: 0.5 }, see: "At most 30 addresses are taken, and nobody is sent away. The number of addresses did not change." },
      { try: "Keep 24 hours, but give the router 200 addresses.", set: { pool: 200, perHour: 20, lease: 24, stay: 0.5 }, see: "It helps for longer, but 40 guests still come away empty. A longer list only moves the problem to the evening." },
      { try: "Go back to 1 hour, and let 60 guests come per hour.", set: { pool: 50, perHour: 60, lease: 1, stay: 0.5 }, see: "Now even the short lease is not enough. Guests × hours is more than 50." },
    ],
    hood: [
      "**1. The device calls to everybody** (Discover), with its MAC address. It has no IP address yet, so it writes 0.0.0.0.",
      "**2. The server picks a free address** and offers it, together with the prefix, the router and the name server.",
      "**3. The device takes one offer** (Request), again to everybody, so that other servers know that they were not chosen.",
      "**4. The server confirms** and writes down who has the address and until when.",
      "**5. After half of the lease**, the device quietly asks for more time. A short lease costs a few extra messages and nothing else.",
      "**6. The call ends at the router.** If one server is to serve many networks, the router in each of them passes the calls on (**relay**) and adds from which network they came.",
      "**About the bench.** Guests come at even distances from 8 to 20 o'clock. Nobody gives an address back early, just as in real life.",
    ],
    maths: [
      { say: "If $g$ guests come per hour and each blocks an address for $L$ hours, this many are taken at the same time:", tex: "\\text{addresses in use} = g \\cdot L", where: [["g", "new guests per hour"], ["L", "the lease in hours"]] },
      { say: "So the longest lease that works with $N$ addresses is:", tex: "L \\le \\frac{N}{g}", where: [["N", "the addresses in the pool"], ["g", "new guests per hour"]] },
    ],
    code: `# dnsmasq, the program in many home routers
dhcp-range=192.168.1.100,192.168.1.199,1h         # the pool, lent for one hour
dhcp-option=option:router,192.168.1.1
dhcp-option=option:dns-server,192.168.1.1
dhcp-host=5c:e9:1e:07:44:20,192.168.1.50          # always the same address
$ sudo tcpdump -ni wlan0 port 67 or port 68       # watch the four messages`,
    detail: {
      use: ["In every network where people bring devices.", "For servers and printers too, with a reservation. Then all addresses are in one list."],
      avoid: ["For the router itself and the DHCP server. They need fixed addresses.", "Two servers in one network that do not know of each other. They hand out the same addresses twice."],
      mistakes: [
        { see: "A device shows an address that begins with 169.254.", fix: "Nobody answered. Is the server running, is the pool full, is the VLAN right?" },
        { see: "New guests cannot get online in the evening.", fix: "The pool is full of devices that left long ago. Shorten the lease." },
        { see: "Some computers get strange addresses.", fix: "Somebody plugged in a router of their own. Find its MAC address in the switch, and switch on DHCP snooping." },
      ],
      compare: { head: ["Way", "Good for", "Weak point"], rows: [["DHCP", "guests, staff", "the address can change"], ["DHCP with reservation", "printers, servers", "you need the MAC address"], ["Typed in by hand", "routers", "nobody keeps the list"]] },
    },
    practice: ["If a computer shows an address that begins with `169.254`, it called and nobody answered. It then invented an address for itself. The Wi-Fi works, the DHCP server does not. This one number saves you half an hour of searching."],
    quiz: [
      { q: "Why is the first message sent to everybody?", options: ["So that others learn the new address", "Because the device does not know the server yet", "Because it is safer"], answer: 1, why: "It has no address of its own and knows no other." },
      { q: "A company has 200 desks with fixed computers and 250 addresses. Which lease fits?", options: ["Some days, since the desks hardly change", "A few minutes, so addresses are freed quickly", "No lease, a new address for every packet sent"], answer: 0, why: "The devices hardly change, so a long lease saves messages and survives a short failure of the server." },
    ],
    deeper: ["Any computer in the network can answer the call, a wrong one too. A router brought from home and plugged in the wrong way round hands out useless addresses to the whole office. Good switches only let answers through from the port of the real server (DHCP snooping)."],
  },
  {
    slug: "dns", title: "DNS: from names to addresses", chapter, minutes: 12, also: ["domain name system", "resolver", "nameserver", "ttl", "cache", "nslookup", "dig", "propagation", "cname", "mx", "txt", "ns", "ptr", "reverse dns", "spf", "split dns", "cdn"],
    summary: "How a name such as example.com is turned into an address.",
    idea: {
      what: "DNS is the phone book of the internet. You give it a name, and it gives you the IP address.",
      problem: "People remember www.example.org. Packets need 203.0.113.80. There are hundreds of millions of names, and thousands change every minute. No single computer could keep such a list and answer everybody.",
      example: {
        say: "Nobody knows www.example.org yet. A helper asks from the right end of the name to the left:",
        table: { head: ["Asks", "Gets the answer"], rows: [["the root", "for .org, ask over there"], ["the servers for .org", "for example.org, ask over there"], ["the servers of example.org", "www is 203.0.113.80"]] },
        then: "It writes the address down, for example for five minutes. The next person who asks gets it at once.",
      },
      words: [
        { term: "Resolver", means: "the helper that asks for you and remembers answers." },
        { term: "Record", means: "one entry, such as “www has the address 203.0.113.80”." },
        { term: "Time to live (TTL)", means: "how many seconds an answer may be kept. The owner of the name decides." },
        { term: "Cache", means: "the memory of the resolver." },
      ],
    },
    intuition: [
      "You need the number of a colleague in another company. The information desk does not know it, but knows who runs that company. Its reception does not know it either, but knows the department. The department tells you. Next time you look at your own note.",
      "**DNS** finds addresses for names in this way. A **resolver** asks the root, then the servers for `.org`, then those of `example.org`. Then it keeps the answer for as long as the owner allows.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "read from the right", items: [{ t: "www", tone: "pos" }, { t: "example", tone: "goal" }, { t: "org", tone: "neg" }, { t: "(root)" }] }] }, say: "Each part of a name is looked after by somebody else. That is why nobody needs a list of all names." },
    ],
    bench: "An hour of questions to one resolver. Choose how long it may keep an answer.",
    experiments: [
      { try: "Keep answers for 5 minutes, with a question every 30 seconds.", set: { ttl: 300, gap: 30, moves: 1000, now: 0 }, see: "Nine out of ten come from memory, and the average wait falls from 71 to about 11 ms." },
      { try: "Keep them for a whole hour.", set: { ttl: 3600, gap: 30, moves: 1000, now: 40 }, see: "Now 99% come from memory. But when the site moves, the resolver hands out the old address until the hour is over." },
      { try: "Keep them for only 30 seconds.", set: { ttl: 30, gap: 30, moves: 1000, now: 40 }, see: "Every question goes all the way. A move is noticed at once, and everybody pays for it with waiting time." },
      { try: "Let somebody ask only every 10 minutes.", set: { ttl: 300, gap: 600, moves: 1000, now: 0 }, see: "The memory is always empty again before the next question. It only helps for names that many people ask for." },
    ],
    hood: [
      "**1. A program asks the system** for the address of a name.",
      "**2. The system asks its resolver.** It learned the address of the resolver from DHCP.",
      "**3. The resolver looks into its memory.** If the answer is there and not too old, it is done.",
      "**4. If not, it asks a root server**, then the servers for the ending, then those of the owner. In practice it remembers the first two for days, so that one question is enough.",
      "**5. It keeps the answer** for as long as the owner allows, and hands it on.",
      "Besides addresses (`A` for IPv4, `AAAA` for IPv6), DNS tells where mail should go (`MX`), and carries small texts that prove who owns a name (`TXT`).",
      "**About the bench.** It counts through one hour of questions to one resolver, and notes each time whether the answer came from memory.",
    ],
    maths: [
      { say: "If a share $h$ of the questions can be answered from memory, the average wait is:", tex: "t = h\\cdot t_{near} + (1-h)\\cdot t_{far}", where: [["h", "the share of questions answered from memory"], ["t_{near},\\ t_{far}", "the time from memory, and the time for asking all the way"]] },
      { say: "One question fills the memory, and the following ones use it until the time $T$ has run out. With a question every $g$ seconds:", tex: "h \\approx 1 - \\frac{g}{T}", where: [["g", "seconds between two questions"], ["T", "the time to live in seconds"]] },
      { say: "The price: after a change, the old answer can still be given for up to $T$ seconds." , tex: "\\text{wrong for} \\le T", where: [["T", "the time to live that the old answer had"]] },
    ],
    code: `$ dig www.example.org +short          # only the address
203.0.113.80
$ dig www.example.org | grep -A1 ANSWER    # the number is the time that is left
www.example.org.  217  IN  A  203.0.113.80
$ dig +trace www.example.org          # walk from the root yourself
$ dig @1.1.1.1 example.org MX         # ask another resolver, for mail`,
    detail: {
      use: ["For everything that people or programs reach by name.", "To move a service without telling anybody: only the record changes.", "To spread visitors over several servers."],
      avoid: ["Typing addresses into programs and settings. They change. Use names.", "A time to live of a few seconds. Every visit becomes slower, and every failure of the server hits at once."],
      mistakes: [
        { see: "The new address works for some people only.", fix: "The others still have the old answer. Wait for the old time to live, and lower it beforehand next time." },
        { see: "It works with the address and not with the name.", fix: "Ask two resolvers with `dig`. If only yours fails, the fault is there." },
        { see: "A new name is “not found”, although you have created it.", fix: "“Not found” is remembered as well, often for some minutes to an hour. Do not ask before you create it." },
      ],
      compare: { head: ["Record", "Says"], rows: [["A, AAAA", "the address (IPv4, IPv6)"], ["CNAME", "look under this other name"], ["MX", "mail goes there"], ["NS", "these servers are in charge"], ["TXT", "a text, for proofs"]] },
    },
    practice: ["If you move a website, lower the time to live to a few minutes a day before. The old value must run out first. After the move, raise it again. People who say that DNS “needs 24 hours to spread” are really waiting for old notes to expire."],
    quiz: [
      { q: "Pages do not open, but `ping 1.1.1.1` works. What is a likely reason?", options: ["The Wi-Fi is down, so no packets leave the house at all", "The name server does not answer", "The router is down and cannot pass packets onward"], answer: 1, why: "Packets reach the internet. Only the step from name to address fails." },
      { q: "Who decides how long an answer may be kept?", options: ["The owner of the name", "Your browser", "The root server"], answer: 0, why: "The time to live is part of the answer." },
    ],
    deeper: [
      "Classic DNS is neither signed nor encrypted. Anybody on the way can read which names you ask for, and a forged answer that arrives first is believed. **DNSSEC** adds signatures to the answers. **DNS over HTTPS** and **DNS over TLS** hide the question from the network that you are in, though not from the resolver.",
      "More records you will meet: **PTR** leads from an address back to a name, and **SPF** and **DKIM** in TXT records say who may send mail for a name. Large sites answer differently depending on where the question comes from, and so send you to a server nearby. Inside a firm, the same name may lead to an inner address. If something works only at home or only at the office, compare what each of the two resolvers says.",
    ],
  },
];
