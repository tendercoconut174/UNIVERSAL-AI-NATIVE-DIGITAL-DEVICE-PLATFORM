import type { Lesson } from "../../../types.ts";

const chapter = "The border of your network";

export const BORDER: Lesson[] = [
  {
    slug: "nat-firewalls", title: "NAT: sharing one address", chapter, minutes: 11, also: ["nat", "network address translation", "masquerade", "connection tracking", "cgnat", "stun", "turn", "hole punching", "private address"],
    summary: "How all devices of a home share one internet address.",
    idea: {
      what: "NAT is what your router does when it replaces the private address of a device with its own public one. It notes who asked, so that the answer finds its way back.",
      problem: "Your provider gives you one public address. At home there are a laptop, two phones and a television. Their own addresses, such as 192.168.1.10, exist in millions of homes. No server could send an answer to them.",
      example: {
        say: "Two devices open the same website. The router writes a line for each:",
        table: { head: ["Inside", "Outside"], rows: [["192.168.1.10 : 50000", "203.0.113.7 : 50000"], ["192.168.1.11 : 50000", "203.0.113.7 : 50001"]] },
        then: "An answer comes to 203.0.113.7, port 50001. The router looks into its list and sends it to 192.168.1.11. The website never learns of the inner address.",
      },
      words: [
        { term: "Private address", means: "an address that anybody may use at home. It is not valid on the internet." },
        { term: "Public address", means: "an address that exists once in the world." },
        { term: "Port", means: "the number next to the address. Here it tells the devices apart." },
        { term: "Entry", means: "one line in the router's list. It is deleted when nothing has been heard for a while." },
      ],
    },
    intuition: [
      "A firm has one phone number for all. When Priya calls somebody, the front desk notes: “If they call back, it is for Priya.” When the call back comes, the desk looks at the note and connects it.",
      "If a stranger calls and asks for nobody in particular, there is no note, and the desk hangs up. So **NAT** also keeps strangers out, but only as a side effect.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "192.168.1.10:50000", s: "at home", tone: "pos" }, { t: "Router", s: "writes it down" }, { t: "203.0.113.7:50000", s: "outside", tone: "goal" }], back: "the answer takes the same way back" }, say: "The port number tells the router which device an answer belongs to." },
    ],
    bench: "A device at home asks a server. Then one packet comes from outside, and you choose which.",
    experiments: [
      { try: "Let the answer come.", set: { devices: 2, idle: 0, limit: 5, from: "server", strict: true, forward: false }, see: "The router finds the port in its table and passes the packet on. Two devices use the same port at home, so the second got another number outside." },
      { try: "Let the line be quiet for six minutes.", set: { devices: 2, idle: 6, limit: 5, from: "server", strict: true, forward: false }, see: "The entry is gone, and the answer is lost. Programs that wait for messages therefore send a tiny packet every now and then to keep the entry alive." },
      { try: "A stranger tries the same port.", set: { devices: 2, idle: 0, limit: 5, from: "stranger", strict: true, forward: false }, see: "The packet is dropped, since this address was never asked. Now switch the check off: the stranger gets in. Translation alone is not protection." },
    ],
    hood: [
      "**1. A packet from inside reaches the router.** It carries a private address and a port.",
      "**2. The router looks for an entry** for this connection. If there is none, it makes one and picks a free port outside.",
      "**3. It replaces the sender** with its own public address and this port, and corrects the check sums.",
      "**4. An answer comes to that port.** The router finds the entry, puts the private address back and passes the packet on.",
      "**5. If nothing is heard for a while**, the entry is deleted: often after 30 seconds to 5 minutes for UDP, and after hours for TCP.",
      "**6. A packet without an entry is dropped.**",
      "**About the bench.** It keeps such a list for up to a few devices. All of them use the same port inside, which is rare in life but shows best why the port must change.",
    ],
    maths: [
      { say: "An entry joins two pairs of address and port:", tex: "(\\text{IP}_{\\text{in}},\\,\\text{port}_{\\text{in}}) \\leftrightarrow (\\text{IP}_{\\text{out}},\\,\\text{port}_{\\text{out}})", where: [["\\text{in}", "address and port at home"], ["\\text{out}", "the public address and the port that the router picked"]] },
      { say: "A port has 16 bits. So one public address can serve at most this many connections to the same server at once:", tex: "2^{16} = 65536", where: [["2^{16}", "all port numbers. For another server, the same port can be used again"]] },
    ],
    code: `# Linux as a home router (nftables)
table ip nat {
  chain post {
    type nat hook postrouting priority 100;
    oifname "wan" masquerade
  }
}
$ sudo conntrack -L | head -2           # the list of entries
tcp 431999 ESTABLISHED src=192.168.1.10 dst=203.0.113.80 sport=50000 dport=443 ...`,
    detail: {
      use: ["At home and in small offices, where the provider gives one IPv4 address.", "In the cloud, so that servers without a public address can fetch updates."],
      avoid: ["With IPv6. There are enough addresses, and a firewall does the protecting.", "As your only protection. It is a list for answers, not a guard."],
      mistakes: [
        { see: "A connection that was quiet for a while is dead.", fix: "The entry was deleted. Let the program send a sign of life every 25 seconds or so." },
        { see: "Calls connect, but you hear nothing.", fix: "The program told the other side its private address. It needs a helper that says how it looks from outside (STUN)." },
        { see: "Two routers in a row, and games complain about “double NAT”.", fix: "Set the second one to work as a plain access point." },
      ],
      compare: { head: ["Kind", "Who shares", "Can you be reached?"], rows: [["Home router", "one household", "yes, with port forwarding"], ["Provider (CGNAT)", "many customers", "no"], ["IPv6", "nobody", "yes, if your firewall allows it"]] },
    },
    practice: ["Two people behind two such routers want to make a video call. Neither can be reached. A helper outside tells each of them how they look from there (**STUN**), both send at the same time, and each opens the door for the other. If that fails, a server passes everything on (**TURN**)."],
    quiz: [
      { q: "Why does an answer find its way to the right device?", options: ["The server knows the private address", "The router remembered which device used that port", "The server broadcasts it to every device at home"], answer: 1, why: "The server only ever sees the public address and a port." },
      { q: "A chat app gets no messages after five quiet minutes, until you open it. What is a likely reason?", options: ["The entry in the router was deleted", "The IP address of the server changed", "The Wi-Fi password changed while it waited"], answer: 0, why: "Without an entry, the router does not know for whom the message is." },
    ],
    deeper: ["Many mobile and some home providers translate a second time, for thousands of customers at once (**CGNAT**). Their routers use addresses from 100.64.0.0/10 in between. If one of these customers misbehaves, a website that blocks the address blocks all of them. That is one more reason to use IPv6."],
  },
  {
    slug: "port-forwarding", title: "Port forwarding", chapter, minutes: 10, also: ["port forwarding", "dnat", "upnp", "dynamic dns", "exposed host", "vpn", "wireguard", "tunnel", "reverse proxy", "self-hosting", "dmz"],
    summary: "How to make a server at home reachable, and what to do instead.",
    idea: {
      what: "Port forwarding is a fixed rule in your router: whatever comes to this port, send to that device at home.",
      problem: "You keep your photos on a small server at home and want to see them on a journey. Your router drops every packet that nobody asked for, and yours looks like that too.",
      example: {
        say: "You enter one rule: port 443 goes to 192.168.1.50. Then your phone calls from the hotel:",
        table: { head: ["Step", "From", "To"], rows: [["phone sends", "phone", "203.0.113.7 : 443"], ["router changes it", "phone", "192.168.1.50 : 443"], ["server answers", "192.168.1.50 : 443", "phone"], ["router changes it back", "203.0.113.7 : 443", "phone"]] },
        then: "It works. But the rule makes no difference between you and anybody else in the world.",
      },
      words: [
        { term: "Rule", means: "one line in the router: port outside, device and port inside." },
        { term: "Dynamic DNS", means: "a name that follows your address when the provider changes it." },
        { term: "CGNAT", means: "your provider shares one public address between many customers." },
        { term: "VPN", means: "an encrypted tunnel into your network. You appear to be at home." },
      ],
    },
    intuition: [
      "The front desk of the firm gets a fixed instruction: “Whoever asks for deliveries is sent to the back door.” Now suppliers get in. So does everybody else who says the word.",
      "A **VPN** is a different idea. There is one door with a good lock, and only you have the key. To strangers it looks like a wall. Behind it you can go to every room.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Visitor", s: "any computer" }, { t: "Router", s: "rule for port 443", tone: "pos" }, { t: "Server at home", s: "192.168.1.50", tone: "goal" }] }, say: "Between the visitor and the program are several gates. All of them have to be open." },
    ],
    bench: "A visitor wants to open a website that runs on a server at your home. Shut one gate at a time and see what they notice.",
    experiments: [
      { try: "Leave all gates open.", set: { rule: true, fixed: true, wall: true, runs: true, shared: false }, see: "The visitor sees the page. All five gates have to be right for that." },
      { try: "Stop the program.", set: { rule: true, fixed: true, wall: true, runs: false, shared: false }, see: "“Connection refused”. That is the good kind of fault: the way is open to the end, only the program is missing." },
      { try: "Give the server a new address by DHCP.", set: { rule: true, fixed: false, wall: true, runs: true, shared: false }, see: "It worked for weeks, and today it is “timed out”. The rule points to the old address. Reserve a fixed address for the server." },
      { try: "Let the provider share one address.", set: { rule: true, fixed: true, wall: true, runs: true, shared: true }, see: "Everything at home is right, and it still cannot work. The packet ends at the provider. You need IPv6 or a tunnel that is opened from inside." },
    ],
    hood: [
      "**1. A packet comes to the public address**, port 443. No entry in the list fits.",
      "**2. The router looks at its fixed rules** and finds one for this port.",
      "**3. It replaces the destination** with the address of the server at home and makes an entry.",
      "**4. The server answers.** The router finds the entry and puts its public address back as the sender.",
      "**5. The visitor notices nothing** of all this.",
      "**About the bench.** The gates are checked in the order in which the packet meets them. The first one that is shut decides what the visitor sees. A gate behind it can be shut as well, and you find it only after you have repaired the first.",
    ],
    maths: [
      { say: "The service can be reached only if every gate is open:", tex: "\\text{works} = g_1 \\cdot g_2 \\cdot g_3 \\cdot g_4 \\cdot g_5", where: [["g_i", "1 if the gate is open, 0 if it is shut. One 0 makes the whole product 0"]] },
      { say: "Programs that search the whole IPv4 internet for one open port need less than an hour. At a million packets per second:", tex: "\\frac{2^{32}}{10^6\\ \\text{per second}} \\approx 4295\\ \\text{s} \\approx 72\\ \\text{min}", where: [["2^{32}", "all IPv4 addresses, about 4.3 billion"]] },
    ],
    code: `# The rule on a Linux router (nftables)
table ip nat {
  chain pre {
    type nat hook prerouting priority -100;
    iifname "wan" tcp dport 443 dnat to 192.168.1.50
  }
}
# The better way: a VPN. /etc/wireguard/wg0.conf on the server
[Interface]
Address = 10.9.0.1/24
ListenPort = 51820
PrivateKey = ...
[Peer]                                  # your phone
PublicKey = ...
AllowedIPs = 10.9.0.2/32`,
    detail: {
      use: ["For something that everybody may see, such as your own website.", "For one single port of a VPN."],
      avoid: ["Cameras, storage devices, remote desktop and databases. They are found within hours. Use a VPN.", "UPnP, which lets any program at home open ports without asking you."],
      mistakes: [
        { see: "It works from outside and not from your own Wi-Fi.", fix: "The router does not turn such packets round. Use the inner address at home, or an inner DNS name." },
        { see: "The address in the router and the one on “what is my IP” differ.", fix: "Your provider shares addresses. Ask for a public one, use IPv6 or a tunnel." },
        { see: "It stops working every few weeks.", fix: "Your public address changed. Use dynamic DNS." },
      ],
      compare: { head: ["Way", "Who gets in", "With CGNAT"], rows: [["Port forwarding", "everybody can knock", "no"], ["VPN at home", "only who has a key", "only over IPv6"], ["Tunnel from inside", "who the service allows", "yes"]] },
    },
    practice: ["To reach your home from outside, do not open many ports. Open one, for a VPN such as WireGuard. It does not even answer to strangers, so a scan does not find it. If you do run a public website at home, keep it up to date and put the server into a VLAN of its own, so that a break-in ends there."],
    quiz: [
      { q: "A visitor sees “connection refused”. Which gate is it?", options: ["The rule in the router is missing", "The program does not run", "The provider shares the address"], answer: 1, why: "Somebody sent a refusal, so the packet reached the server. The others end in silence." },
      { q: "Why does a VPN at home need only one open port?", options: ["Everything else goes through the tunnel", "A VPN does not use ports at all", "Each device gets its own public address"], answer: 0, why: "Once the tunnel stands, you are inside and reach every device as if you were at home." },
    ],
    deeper: ["Services such as Cloudflare Tunnel or Tailscale turn the direction round: a program at home opens a connection to the outside and keeps it open. Visitors come in through it. This works behind every router, because connections from inside are always allowed. The price is that you have to trust the service in the middle."],
  },
  {
    slug: "firewalls", title: "Firewalls", chapter, minutes: 12, also: ["firewall", "stateful firewall", "packet filter", "nftables", "iptables", "default deny", "rule order", "egress filtering", "security group", "zero trust", "waf"],
    summary: "A list of rules that decides which packets may pass, and why their order matters.",
    idea: {
      what: "A firewall is a list of rules that every packet has to pass. For each packet it says accept or drop.",
      problem: "Your camera sends pictures to a server abroad at night. A guest looks for your printer. A stranger tries passwords at your storage device. All of these are ordinary packets. Who decides which of them may go on?",
      example: {
        say: "The list is read from top to bottom, and the first rule that fits decides:",
        table: { head: ["", "Rule", "Then"], rows: [["1", "answer to an open connection", "accept"], ["2", "from home to the internet", "accept"], ["3", "from guests to the internet", "accept"], ["4", "everything else", "drop"]] },
        then: "A stranger knocks: rules 1 to 3 do not fit, so rule 4 drops the packet. A guest tries the printer: also rule 4. Nobody had to think of these cases beforehand.",
      },
      words: [
        { term: "Drop", means: "throw the packet away without a word. “Reject” would tell the sender." },
        { term: "Stateful", means: "the firewall remembers open connections and knows which packets are answers." },
        { term: "Default", means: "what happens if no rule fits. The most important line of all." },
        { term: "Outgoing rules", means: "rules for what may leave your network." },
      ],
    },
    intuition: [
      "A doorman has a list. It could say: “Do not let in Mr Smith and Mr Jones.” Then every other thief walks in. Or it could say: “Let in only these ten people.” Then nobody has to know the thieves by name.",
      "A good **firewall** has the second kind of list. And the doorman reads from the top and stops at the first line that fits. So a line further down can be right and still never be read.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Packet" }, { t: "Rule 1 fits?", s: "then done", tone: "goal" }, { t: "Rule 2 fits?", s: "then done", tone: "goal" }, { t: "Nothing fits", s: "drop", tone: "pos" }] }, say: "The first rule that fits decides. The rest of the list is not read." },
    ],
    bench: "Six packets meet the rules of a home. You want three to pass: your laptop's, the answer and the guest's.",
    experiments: [
      { try: "Look at the first version.", set: { rest: "drop", answers: true, order: "late" }, see: "Five of six are right. The camera gets out, although there is a rule against it. The rule above it already lets everything from home out." },
      { try: "Move the rule for the camera up.", set: { rest: "drop", answers: true, order: "early" }, see: "Now all six are right. The same rules in another order give another result." },
      { try: "Let everything else pass.", set: { rest: "accept", answers: true, order: "early" }, see: "The stranger gets in, and the guest reaches your printer. No rule says that they may. No rule says that they may not either, and now that is enough." },
      { try: "Forget the rule for answers.", set: { rest: "drop", answers: false, order: "early" }, see: "Your laptop asks the website, and the answer is dropped at your own door. No page opens. This rule belongs at the top of every list." },
    ],
    hood: [
      "**1. A packet arrives.** The firewall reads the two addresses, the protocol, the ports and the side it came from.",
      "**2. It looks into its list of open connections.** If the packet belongs to one, it is an answer.",
      "**3. It goes through the rules from the top.**",
      "**4. The first rule that fits decides**, and the search ends.",
      "**5. If none fits, the default counts.** It should be “drop”.",
      "**6. If a new connection is accepted**, it is written into the list, so that its answers can come back.",
      "**About the bench.** It uses real rules in this order on six packets. “Wrong” means that the decision is not what you want.",
    ],
    maths: [
      { say: "With the default “drop”, only this gets in:", tex: "\\text{allow}(p) \\iff p \\in \\text{answers}\\ \\lor\\ p\\in\\text{rules}", where: [["p", "a packet"], ["\\lor", "or"], ["\\iff", "exactly if"]] },
      { say: "The order matters if two rules fit the same packet and say different things. The first in the list wins:", tex: "\\text{decision}(p) = \\text{rule}_{k}, \\quad k = \\min\\{\\,i : \\text{rule}_i \\text{ fits } p\\,\\}", where: [["k", "the number of the first rule that fits"]] },
    ],
    code: `table inet filter {
  chain forward {
    type filter hook forward priority 0; policy drop;    # the default
    ct state established,related accept                  # answers
    ct state invalid drop
    ip saddr 192.168.1.60 oifname "wan" drop             # the camera
    iifname "lan" oifname "wan" accept                   # home: out
    iifname "guests" oifname "wan" accept                # guests: out only
  }
}
$ sudo nft list ruleset
$ sudo nft monitor trace        # follow single packets through the rules`,
    detail: {
      use: ["At the border of every network, and between VLANs.", "On every server too, so that one infected neighbour cannot reach it.", "For outgoing traffic of cameras, televisions and other small devices."],
      avoid: ["As a replacement for updates. What you let through is not checked.", "Rules that nobody understands any more. Write down why each one is there."],
      mistakes: [
        { see: "A new rule has no effect.", fix: "An earlier rule already fits. Move the new one up, and watch the counters of both." },
        { see: "You locked yourself out of a server.", fix: "Before a change, start a timer that puts the old rules back in five minutes." },
        { see: "IPv4 is protected, and over IPv6 everything is open.", fix: "Use one table for both (`inet`), and test from outside with both." },
      ],
      compare: { head: ["Kind", "Looks at", "Does not see"], rows: [["Packet filter", "addresses and ports", "who began"], ["Stateful firewall", "also open connections", "the content"], ["Web firewall (WAF)", "the requests to a website", "other programs"]] },
    },
    practice: ["In the cloud, the same thing is called a **security group**. It contains only “accept” rules and drops the rest, so the order does not matter there. The most frequent mistake is a rule for 0.0.0.0/0 on port 22, 3389 or a database, made “only for a quick test” and then forgotten."],
    quiz: [
      { q: "Rule 3 says “accept everything from home”. Rule 5 says “drop the camera”. The camera is at home. What happens?", options: ["Its packets are dropped", "Its packets pass", "Half its packets pass, half are dropped"], answer: 1, why: "Rule 3 fits first. Rule 5 is never read." },
      { q: "With IPv6 there is usually no NAT. Is a home network then open to all?", options: ["Yes, without NAT every device can be reached from outside", "No, if the router still has a stateful firewall", "No, IPv6 addresses are too many for anybody to find"], answer: 1, why: "The protection comes from “only answers may come in”, and this rule works without translating anything." },
    ],
    deeper: ["A firewall sees addresses and ports, and since nearly everything is encrypted, not much more. It cannot tell a good visit on port 443 from a bad one. Hence the newer idea of **zero trust**: being inside the network proves nothing, and each service checks who is asking, every time."],
  },
];
