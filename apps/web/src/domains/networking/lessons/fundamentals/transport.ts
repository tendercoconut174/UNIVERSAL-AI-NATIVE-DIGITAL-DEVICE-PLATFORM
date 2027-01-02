import type { Lesson } from "../../../types.ts";

const chapter = "TCP and UDP";

export const TRANSPORT: Lesson[] = [
  {
    slug: "tcp-handshake", title: "TCP handshake: opening a connection", chapter, minutes: 11, also: ["three-way handshake", "syn", "syn-ack", "ack", "rst", "fin", "time wait", "connection refused", "connection timed out", "sequence number", "syn flood", "syn cookies"],
    summary: "The three messages before any data flows, and what “refused” and “timed out” really mean.",
    idea: {
      what: "The TCP handshake is a short exchange of three messages that opens a connection. After it, both sides know that the other one is there and listening.",
      problem: "You want to send a long letter to a server. But is it switched on? Does a program listen there? Do packets come back at all? It would be a waste to send everything first and find out later.",
      example: {
        say: "Your computer calls, the server answers, and your computer confirms:",
        table: { head: ["From", "Message", "Means"], rows: [["you", "SYN, 1000", "I want to talk. I count from 1000"], ["server", "SYN-ACK, 5000", "Fine. I count from 5000, and I got your 1000"], ["you", "ACK", "I got your 5000. Here comes the data"]] },
        then: "With a round trip of 80 ms, the data leaves your computer after 80 ms, together with the third message.",
      },
      words: [
        { term: "SYN", means: "“let us begin”, with the first number of the count." },
        { term: "ACK", means: "“received up to here”." },
        { term: "RST", means: "“no”. The computer is there but does not want this connection." },
        { term: "Round trip", means: "the time a message needs there and back." },
      ],
    },
    intuition: [
      "You phone somebody. “Hello, can you hear me?” – “Yes, can you hear me?” – “Yes. So, about tomorrow…” Three sentences, and both know that the line works in both directions.",
      "If the number does not exist, a voice tells you at once. If nobody picks up, you let it ring for a while and then give up. These are the two ways in which a connection fails, and they mean different things.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "SYN", s: "you", tone: "goal" }, { t: "SYN-ACK", s: "server", tone: "neg" }, { t: "ACK + data", s: "you", tone: "goal" }] }, say: "One full round trip before the first byte of data is on its way." },
    ],
    bench: "Your computer opens a connection. Time runs from top to bottom.",
    experiments: [
      { try: "Open a connection to a server that is ready.", set: { door: "open", lost: "none", rtt: 80 }, see: "Connected after 80 ms. The data leaves at the same time as the ACK." },
      { try: "Knock at a closed port.", set: { door: "closed", lost: "none", rtt: 80 }, see: "The server sends RST, and after 80 ms your program says “connection refused”. The computer is alive, but no program listens on this port." },
      { try: "Put a silent firewall in front.", set: { door: "silent", lost: "none", rtt: 80 }, see: "Seven tries and no answer at all. Your program gives up after 127 seconds with “timed out”." },
      { try: "Lose the first SYN.", set: { door: "open", lost: "syn", rtt: 80 }, see: "Your computer waits a full second before it tries again: 1.08 seconds instead of 0.08. On a bad line this is why some pages open at once and others after a pause." },
    ],
    hood: [
      "**1. Your side picks a number at random** and sends it with a SYN. All bytes will be counted from there.",
      "**2. The server picks its own number**, notes the half-open connection, and answers with SYN-ACK.",
      "**3. Your side confirms** with ACK, and may send data in the same packet.",
      "**4. If nothing comes back, the SYN is sent again** after 1 second, then after 2, 4, 8 and so on.",
      "**5. At the end, each side says FIN**, and the other confirms it. Both directions are closed one by one. RST ends everything at once.",
      "**6. Who closes first keeps a note** for a minute or so (TIME-WAIT), in case an old packet turns up late.",
      "**About the bench.** It follows the classic times, with six repeats. Newer Linux versions send the first few repeats every second and give up a little earlier.",
    ],
    maths: [
      { say: "The first byte of the answer cannot be there before two round trips, one for the handshake and one for question and answer:", tex: "t \\ge 2\\cdot RTT", where: [["RTT", "the round trip time, there and back"]] },
      { say: "The waits double. With six repeats, the program gives up after:", tex: "1 + 2 + 4 + 8 + 16 + 32 + 64 = 127\\ \\text{s}", where: [["64", "the wait after the last repeat"]] },
    ],
    code: `$ curl -so /dev/null -w "%{time_connect} s until connected\\n" http://example.com
$ nc -vz -w 3 203.0.113.80 8080
nc: connect to 203.0.113.80 port 8080 (tcp) failed: Connection refused
$ sudo tcpdump -n 'tcp[tcpflags] & (tcp-syn|tcp-rst) != 0'    # see only beginnings and refusals`,
    detail: {
      use: ["To tell a stopped program from a firewall: refused or timed out.", "To measure the round trip where ping is blocked.", "To explain why many short connections are slow. Keep one open instead."],
      avoid: ["Waiting 127 seconds in your own programs. Set a limit of a few seconds.", "Opening a new connection for every small question."],
      mistakes: [
        { see: "“Connection refused” right after the start of a service.", fix: "It is not listening yet, or on another port or address. Look with `ss -tlnp`." },
        { see: "“Timed out” from outside, fine from inside.", fix: "A firewall drops the SYN on the way. Check the rules, also those of the cloud." },
        { see: "Thousands of connections in TIME-WAIT.", fix: "Usually harmless. If ports run out, let connections stay open and use them again." },
      ],
      compare: { head: ["You see", "On the line", "Look at"], rows: [["Refused", "RST", "the program"], ["Timed out", "silence", "firewall, address, route"], ["Reset by peer", "RST in the middle", "the program crashed, or a box cut it"]] },
    },
    practice: ["An attacker can send millions of SYNs and never the third message. The server keeps a note for each and runs out of memory (**SYN flood**). The answer is clever: the server puts its note into the number that it sends back (**SYN cookie**), and remembers nothing until the third message returns it."],
    quiz: [
      { q: "A program says “connection refused”. What is certain?", options: ["A computer answered", "The cable is broken", "A firewall silently dropped the packet"], answer: 0, why: "Silence would end in “timed out”. Somebody sent an RST." },
      { q: "A server is 150 ms away (round trip). How long does the handshake take before you can send data?", options: ["75 ms", "150 ms", "450 ms"], answer: 1, why: "SYN there and SYN-ACK back is one round trip. The ACK travels together with the data." },
    ],
    deeper: ["The starting numbers are random for a reason. If they could be guessed, an attacker could send packets in your name without ever seeing the answers. With **TCP Fast Open**, a client that has been there before may send data in the first SYN. It is rarely used, because boxes on the way throw such packets away. QUIC reaches the same goal in another way."],
  },
  {
    slug: "flow-control", title: "Flow control", chapter, minutes: 11, also: ["receive window", "rwnd", "zero window", "window scaling", "receive buffer", "bandwidth delay product", "backpressure", "slow reader"],
    summary: "How a slow receiver keeps a fast sender from flooding it.",
    idea: {
      what: "Flow control is the rule that the sender may only send as much as the receiver has room for. The receiver reports its free room in every answer.",
      problem: "A server sends a film to your phone at 100 megabits per second. The app on the phone is busy and does not read. Where should the data go? The memory is full after a moment, and everything after that would be lost.",
      example: {
        say: "The phone has room for 256 kB. The app reads nothing for a moment:",
        table: { head: ["Waiting in memory", "Phone reports", "Server sends"], rows: [["0 kB", "256 kB free", "256 kB"], ["256 kB", "0 kB free", "nothing, waits"], ["56 kB (app read 200)", "200 kB free", "200 kB"]] },
        then: "Nothing was thrown away and nothing had to be sent twice. The server simply stood still until there was room.",
      },
      words: [
        { term: "Receive window", means: "the free room at the receiver, reported with every ACK." },
        { term: "Buffer", means: "the piece of memory where data waits until the program reads it." },
        { term: "Zero window", means: "the report “no room”. The sender must stop." },
        { term: "Round trip", means: "the time until a report arrives after data was sent." },
      ],
    },
    intuition: [
      "You pour water through a funnel into a bottle. If you pour faster than it runs through, the funnel fills up. So you watch the level and stop in time.",
      "The sender cannot see the funnel, because it is far away. So the receiver keeps calling: “room for one more litre… for half a litre… stop!” Each call takes time to arrive. If the funnel is small and the way is long, you spend most of the time waiting for the next call.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Sender", s: "only as much as fits", tone: "goal" }, { t: "Memory", s: "fills and empties", tone: "pos" }, { t: "Program", s: "reads", tone: "neg" }], back: "“room for 200 kB”" }, say: "The report travels back with every answer. It is a brake that the receiver holds." },
    ],
    bench: "A download of five seconds over a line of 100 Mbit/s. The green curve shows the room that the receiver reports.",
    experiments: [
      { try: "Let the program read quickly, with 256 kB of room.", set: { reads: 200, room: 256, pause: 0 }, see: "Only 51 of 100 Mbit/s. The memory is empty most of the time, but the room is too small for the distance: after each filling the sender waits 40 ms for the next report." },
      { try: "Give it 1 MB of room.", set: { reads: 200, room: 1024, pause: 0 }, see: "100 Mbit/s. There is always room for more than one round trip, so the sender never has to wait." },
      { try: "Let the program read only 40 Mbit/s.", set: { reads: 40, room: 256, pause: 0 }, see: "The download runs at exactly 40. A faster line would change nothing, because the brake is the program." },
      { try: "Let the program stop for two seconds.", set: { reads: 200, room: 256, pause: 2 }, see: "The room falls to zero and the sender stands still for about two seconds. Not a single packet is lost, and then it goes on." },
    ],
    hood: [
      "**1. The receiver sets some memory aside** for the connection.",
      "**2. Arriving data waits there** until the program reads it.",
      "**3. Every ACK says how much room is left.**",
      "**4. The sender keeps count**: what is on its way must never be more than the last reported room.",
      "**5. If the room is 0, it stops.** From time to time it sends a tiny packet to ask whether there is room again, in case the good news was lost.",
      "**6. Modern systems make the memory larger** while a connection is fast and far away.",
      "**About the bench.** It calculates one round trip of 40 ms after another. The line itself loses nothing here, so you see this brake alone.",
    ],
    maths: [
      { say: "At most one window is sent per round trip:", tex: "\\text{speed} \\le \\frac{\\text{window}}{RTT}", where: [["\\text{window}", "the reported room. 256 kB are 2,048 kbit"], ["RTT", "the round trip time, here 0.04 s"]] },
      { say: "To use the whole line, the room must hold what fits into one round trip:", tex: "\\text{room} \\ge \\text{line speed} \\times RTT", where: [["\\text{line speed} \\times RTT", "100 Mbit/s × 0.04 s = 4 Mbit = 500 kB"]] },
    ],
    code: `$ ss -tmi dst 203.0.113.80          # look into a running connection
  rcv_space:65535 ... rwnd_limited:1200ms(24%)    # waited for the receiver this long
# In Wireshark, these packets show the brake at work:
#   tcp.analysis.zero_window
$ sysctl net.ipv4.tcp_rmem          # least, usual and largest memory per connection
net.ipv4.tcp_rmem = 4096 131072 6291456`,
    detail: {
      use: ["When a transfer is slow although nothing is lost: look for a zero window.", "For large copies over long distances: check the size of the memory."],
      avoid: ["Giving every connection a huge memory. A server with 100,000 connections has not that much.", "Blaming the network before you have looked at the program that reads."],
      mistakes: [
        { see: "“Zero window” in Wireshark, and the user blames the network.", fix: "The program on that side does not read. It is waiting for a disk or a database." },
        { see: "A copy to another continent never gets above 13 Mbit/s.", fix: "The room is 64 kB: an old system, or a box on the way that breaks window scaling." },
        { see: "A chat server slows down because of one bad phone.", fix: "The server waits for this one connection. Give each its own queue, and drop those that are too slow." },
      ],
      compare: { head: ["Brake", "Protects", "Set by"], rows: [["Flow control", "the receiver", "the receiver, exactly"], ["Congestion control", "the network", "the sender, by guessing"]] },
    },
    practice: ["The same thought appears wherever something is passed on: a queue between two programs, a printer, a kitchen. If the slow part cannot say “stop”, the queue in between grows until the memory is full. In programs this is called **backpressure**."],
    quiz: [
      { q: "The reported room is 0. What does that say about the network?", options: ["It is overloaded and is dropping packets from its queues", "Nothing. The program at the receiver is too slow", "A cable is broken somewhere between sender and receiver"], answer: 1, why: "The room fills up only if the data arrives faster than the program reads." },
      { q: "The receiver has 64 kB of room. The round trip grows from 40 to 80 ms. What happens to the highest speed?", options: ["It halves, with one window per round trip", "It stays the same, the window size alone decides", "It doubles, because the receiver waits longer"], answer: 0, why: "One window per round trip, and there are now half as many round trips per second." },
    ],
    deeper: ["The field for the room has only 16 bits, so it could say at most 64 kB. That was plenty in 1981. Later a trick was added: at the start both sides agree on a factor (**window scaling**), up to 16,384, and so the room can be a gigabyte. HTTP/2 and QUIC have the same brake a second time for each stream, so that one slow download does not stop all others."],
  },
  {
    slug: "tcp", title: "Congestion control in TCP", chapter, minutes: 13, also: ["transmission control protocol", "tcp", "congestion control", "congestion window", "retransmission", "slow start", "cubic", "bbr", "reno", "latency", "throughput", "packet loss", "bufferbloat"],
    summary: "How a sender finds out how fast it may send, although nobody tells it.",
    idea: {
      what: "Congestion control is the way in which a sender finds the right speed for a network that it cannot see. It speeds up until packets get lost, and then slows down.",
      problem: "Between you and a server lie 15 routers. One of them is shared with thousands of others and is full right now. No router tells you. If everybody just sent at full speed, most packets would be lost, sent again, and lost again.",
      example: {
        say: "The sender begins with a few packets and watches what happens. One line is one round trip:",
        table: { head: ["Round trip", "Packets sent", "Result"], rows: [["1", "10", "all arrive, so double"], ["2", "20", "all arrive, so double"], ["3", "40", "one is lost, so halve"], ["4", "20", "all arrive, so one more"], ["5", "21", "all arrive, so one more"]] },
        then: "It climbs quickly at first, then carefully. After each loss it takes half and climbs again.",
      },
      words: [
        { term: "Congestion window", means: "how many packets may be on their way at the same time." },
        { term: "Segment", means: "a piece of data in one packet, usually 1,460 bytes." },
        { term: "Queue", means: "packets that wait in a router. If it is full, new ones are thrown away." },
        { term: "Slow start", means: "the beginning, when the window doubles each round trip." },
      ],
    },
    intuition: [
      "You send a friend a book by post, one page per letter, over a road that sometimes loses letters. You number the pages, and your friend writes back what has arrived. If you wait for each answer before you send the next page, it takes for ever. So you keep many pages on their way at once.",
      "How many? This number is the **window**, and TCP has to guess it. It starts small, sends more each time, and treats a lost packet as a sign of a jam. Then it halves the window and starts to climb again.",
    ],
    picture: [
      { d: { kind: "curve", x: [0, 12], y: [0, 10], xName: "round trips", yName: "window", lines: [{ f: (x) => (x < 3 ? 2 ** x : x < 5 ? 8 - 4 * (x >= 4 ? 1 : 0) + (x >= 4 ? x - 4 : x - 3) : 4 + ((x - 5) % 4)), name: "segments on the way", tone: "goal" }] }, say: "Doubling at first, then one more per round trip, and half as many after each loss. The line looks like the teeth of a saw." },
    ],
    bench: "A sender that never runs out of data. Press Send and watch its window.",
    experiments: [
      { try: "Send over a clean line of 100 Mbit/s.", set: { rtt: 40, band: 100, loss: 0, room: 1000, queue: 50, playing: true }, see: "The window doubles until the queue overflows, then draws its saw teeth. It uses about 80% of the line, and it found this out by itself." },
      { try: "Lose one packet in a hundred.", set: { rtt: 40, band: 100, loss: 1, room: 1000, queue: 50, playing: true }, see: "The speed falls to about 4 Mbit/s, on the same line. A loss of 1% does not cost 1%. It costs nearly everything, because the sender believes in a jam each time." },
      { try: "Give the receiver room for only 44 segments, which is 64 kilobytes.", set: { rtt: 40, band: 100, loss: 0, room: 44, queue: 50, playing: true }, see: "The line holds 342 segments, but only 44 may be on their way. The speed stays at 13 Mbit/s, and a faster line would not change it." },
      { try: "Move the same receiver five times as far away.", set: { rtt: 200, band: 100, loss: 0, room: 44, queue: 50, playing: true }, see: "2.5 Mbit/s: a fifth. The window is the same, but each trip takes five times as long." },
    ],
    hood: [
      "**1. Start with a small window**, today about 10 packets.",
      "**2. For each round trip without loss, double it** (slow start).",
      "**3. When a packet is lost, take half of the window** and send the lost packet again.",
      "**4. From now on, add only one packet per round trip.**",
      "**5. At the next loss, halve again.** So the window goes up and down like the teeth of a saw, close to what the line can carry.",
      "A loss is noticed when the receiver confirms the same number three times: something is missing in between. If nothing comes back at all, the sender waits, and begins again from the bottom.",
      "**About the bench.** It calculates one round trip after another. Each segment may be lost by chance, and those that do not fit into the line and the queue are lost for sure. The rules are the classic ones, called Reno.",
    ],
    maths: [
      { say: "One window is sent per round trip, so the speed cannot be higher than:", tex: "\\text{speed} \\le \\frac{\\text{window}}{\\text{round trip}}", where: [["\\text{window}", "the smaller one of the congestion window and the room at the receiver"]] },
      { say: "To fill a line, as much must be on its way as the line holds:", tex: "\\text{window} = \\text{line speed}\\times\\text{round trip}", where: [["\\text{line speed}", "of the slowest link on the way"]] },
      { say: "With random losses at a rate of $p$, halving and climbing balance at about this speed:", tex: "\\text{speed} \\approx \\frac{\\text{segment}}{\\text{round trip}}\\cdot\\frac{1.22}{\\sqrt p}", where: [["p", "the share of lost packets, 0.01 for 1%"], ["1.22", "comes from the shape of the saw teeth"]] },
    ],
    code: `$ sysctl net.ipv4.tcp_congestion_control
net.ipv4.tcp_congestion_control = cubic
$ ss -ti dst 203.0.113.80              # look into a running connection
  cubic rtt:41.2/3.1 cwnd:87 ssthresh:62 retrans:0/14
$ iperf3 -c 203.0.113.80 -t 20         # measure: watch the column "Cwnd"`,
    detail: {
      use: ["To explain why a transfer is slower than the line.", "To choose a method for a server: BBR often helps over long ways with some loss.", "To judge how bad a loss of 1% is."],
      avoid: ["Many connections at once to get a larger share. It is unfair and fills the queues.", "Testing the speed with one short download. It ends before the window has grown."],
      mistakes: [
        { see: "The line has 1 Gbit/s, and a download runs at 5 Mbit/s.", fix: "Look for losses: bad Wi-Fi, a damaged cable, a full link. Even 1% is enough." },
        { see: "During an upload every page takes seconds.", fix: "The queue in the router is far too long (bufferbloat). Switch on fair queueing there (fq_codel or CAKE)." },
        { see: "Small files are slow and large ones are fast.", fix: "Small ones end during slow start. Keep connections open and use them again." },
      ],
      compare: { head: ["Method", "Slows down when", "Good at"], rows: [["Reno", "a packet is lost", "short ways, and for learning"], ["CUBIC", "a packet is lost", "fast lines. The usual default"], ["BBR", "the queue seems to grow", "long ways with some loss"]] },
    },
    practice: ["A download from far away is slow although the line is fast? Compare speed × round trip with the window. Bad Wi-Fi is slow for the other reason, losses. This is also why videos are stored near you: a short round trip makes everything else easier."],
    quiz: [
      { q: "The round trip doubles, and the window is limited by the receiver. What happens to the speed?", options: ["It halves", "It stays the same", "It doubles"], answer: 0, why: "One window per round trip." },
      { q: "Why does TCP slow down after a loss?", options: ["Because the packet has to be sent again", "Because it takes the loss for a jam", "Because the receiver asks for it"], answer: 1, why: "In cables, losses nearly always mean that a queue overflowed. Over radio this guess is often wrong." },
    ],
    deeper: ["Wi-Fi repeats lost frames by itself, so TCP hardly ever sees such losses, at the price of a changing delay. Routers can also mark packets when a queue begins to fill, instead of throwing them away (**ECN**). A newer method called **L4S** builds on this and keeps the queues nearly empty, so that calls and games do not suffer from a download beside them."],
  },
  {
    slug: "udp-quic", title: "UDP and QUIC", chapter, minutes: 12, also: ["user datagram protocol", "udp", "quic", "http/3", "datagram", "head-of-line blocking", "streams", "real-time", "jitter buffer", "connection migration", "forward error correction", "voip"],
    summary: "When it is better to lose a packet than to wait for it, and what HTTP/3 makes of that.",
    idea: {
      what: "UDP is the simplest way to send: a packet goes out, and nobody checks whether it arrives. QUIC is built on top of it and adds order and repeats only where they are needed.",
      problem: "You are in a phone call. One packet with 20 milliseconds of sound is lost. TCP would hold back everything that follows until this packet has been sent again. You would hear a pause, and then old sound.",
      example: {
        say: "Packets 1 to 4 are sent, 20 ms apart. Number 2 is lost and takes 120 ms longer to come:",
        table: { head: ["Packet", "TCP hands it over", "UDP hands it over"], rows: [["1", "at once", "at once"], ["2", "120 ms late", "never"], ["3", "100 ms late", "at once"], ["4", "80 ms late", "at once"]] },
        then: "With UDP you miss one tiny piece of sound. With TCP you wait for three. For a file, TCP is right. For a call, UDP is.",
      },
      words: [
        { term: "Datagram", means: "one single UDP packet, complete in itself." },
        { term: "Stream", means: "a row of data that must stay in order. QUIC has many in one connection." },
        { term: "Held up", means: "a packet is there, but must wait for an earlier one. The technical term is head-of-line blocking." },
        { term: "HTTP/3", means: "the web's newest version. It runs over QUIC." },
      ],
    },
    intuition: [
      "TCP is a single queue at a counter. If the first person has a problem, all others wait. UDP has no counter. Everybody walks through, and if somebody is missing, nobody notices.",
      "**QUIC** opens several counters. One has a problem, and only the people behind that one wait. A web page consists of many files, so this fits well: a lost packet of one picture does not hold up the text.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "TCP", items: [{ t: "1", tone: "goal" }, { t: "2 lost", tone: "pos" }, { t: "3 waits" }, { t: "4 waits" }, { t: "5 waits" }] }, { name: "UDP", items: [{ t: "1", tone: "goal" }, { t: "2 lost", tone: "pos" }, { t: "3", tone: "goal" }, { t: "4", tone: "goal" }, { t: "5", tone: "goal" }] }, { name: "QUIC", items: [{ t: "1", tone: "goal" }, { t: "2 lost", tone: "pos" }, { t: "3", tone: "goal" }, { t: "4", tone: "goal" }, { t: "6 waits" }] }] }, say: "In QUIC only the packets of the same stream wait. Here 2 and 6 belong together." },
    ],
    bench: "A call of two seconds: 100 packets, one every 20 ms. A packet is useful only if it comes in time.",
    experiments: [
      { try: "Send the call over TCP, with 5% loss.", set: { how: "tcp", loss: 5, wait: 100, seed: 2 }, see: "Only 73 of 100 are in time. Seven were really lost. The other 20 were there but had to wait for them." },
      { try: "Send it with UDP.", set: { how: "udp", loss: 5, wait: 100, seed: 2 }, see: "93 in time and 7 missing. A good program covers such small gaps, and you hardly hear them." },
      { try: "Use QUIC with four streams.", set: { how: "quic", loss: 5, wait: 100, seed: 2 }, see: "Also 93 in time, and the other 7 come a little later. No other packet was held up, and nothing is missing in the end." },
      { try: "Go back to TCP and let the program wait 180 ms.", set: { how: "tcp", loss: 5, wait: 180, seed: 2 }, see: "All 100 are useful. Films do this: they wait for some seconds at the start, and then TCP is fine. In a talk you would interrupt each other all the time." },
    ],
    hood: [
      "**UDP.** 1. The program hands over a piece of data. 2. The system puts 8 bytes in front: two ports, a length and a check sum. 3. The packet leaves. That is all. There is no handshake, no repeat and no speed limit. If the program needs any of these, it has to do them itself.",
      "**QUIC.** 1. The first packet already begins the encryption, so one round trip is enough for both. 2. Data is split into streams, each with its own order. 3. Lost pieces are sent again, and only their own stream waits. 4. It limits its speed like TCP.",
      "**5. The connection has a number of its own**, and not only addresses and ports. So a download goes on when your phone changes from Wi-Fi to mobile data.",
      "**About the bench.** One way takes 50 ms, and a repeat 120 ms more. The packets go to the four QUIC streams in turn. A single call over QUIC would use its simple packets without repeats, and behave like UDP.",
    ],
    maths: [
      { say: "With TCP, a loss holds up all packets that are sent until the repeat arrives:", tex: "\\text{held up} \\approx \\frac{t_{\\text{again}}}{t_{\\text{gap}}} = \\frac{120}{20} = 6", where: [["t_{\\text{again}}", "the extra time until the repeat arrives"], ["t_{\\text{gap}}", "the time between two packets"]] },
      { say: "With $s$ streams, only every $s$-th of them belongs to the same stream:", tex: "\\text{held up} \\approx \\frac{6}{s}", where: [["s", "the number of streams, here 4"]] },
    ],
    code: `import socket
s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)    # UDP
s.settimeout(1)                                          # nobody promises an answer
s.sendto(b"hello", ("127.0.0.1", 9999))
try: print(s.recvfrom(1500))
except OSError as e: print("no answer:", e)
# Does a website offer HTTP/3?   curl -sI https://example.com | grep -i alt-svc`,
    detail: {
      use: ["UDP: calls, games, live video, and short questions such as DNS.", "QUIC: websites and apps, above all on mobile networks.", "TCP: files, mail, databases, everything that must be complete."],
      avoid: ["UDP for a file, unless you build the repeats yourself.", "UDP without a speed limit. You would push all others aside."],
      mistakes: [
        { see: "Large UDP packets never arrive.", fix: "Above about 1,400 bytes they are cut into pieces, and many firewalls drop pieces. Send smaller ones." },
        { see: "HTTP/3 is never used in the company network.", fix: "The firewall blocks UDP 443. Browsers then quietly go back to TCP." },
        { see: "Sound comes in the wrong order.", fix: "UDP does not sort. Number your packets and keep a small buffer." },
      ],
      compare: { head: ["", "TCP", "UDP", "QUIC"], rows: [["Complete and in order", "yes", "no", "per stream"], ["Before the first data", "1 round trip", "nothing", "1, with encryption"], ["Encrypted", "only with TLS", "no", "always"], ["Header", "20 bytes", "8 bytes", "8 + about 20"]] },
    },
    practice: ["Call programs repair small losses in clever ways: they send a little extra data with which a lost packet can be worked out (**forward error correction**), or they invent 20 ms of sound that fit. They keep a small buffer of about 40 to 100 ms, so that packets which come unevenly still play evenly."],
    quiz: [
      { q: "Why do games send positions with UDP?", options: ["UDP is encrypted, so nobody can change the positions", "An old position is worthless once the next one comes", "UDP never loses packets, so every position arrives in order"], answer: 1, why: "Waiting for a repeat would only bring news from the past." },
      { q: "A lost packet holds up all data of a page over HTTP/2, but not over HTTP/3. Why?", options: ["HTTP/2 uses one TCP connection with one order for all", "HTTP/3 loses fewer packets on the way", "HTTP/3 sends each file on its own cable"], answer: 0, why: "TCP does not know that the data belongs to different files. QUIC does." },
    ],
    deeper: ["Why was QUIC built on UDP and not as something new next to TCP? Because millions of boxes on the way, such as firewalls and home routers, drop everything that is neither TCP nor UDP. For the same reason TCP itself can hardly be changed any more. QUIC encrypts nearly its whole header, so that no box can get used to it, and it lives in the program and not in the operating system. So it can be improved with every new browser."],
  },
];
