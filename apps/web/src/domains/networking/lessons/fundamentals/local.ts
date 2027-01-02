import type { Lesson } from "../../../types.ts";

const chapter = "The local network";

export const LOCAL: Lesson[] = [
  {
    slug: "switching", title: "Network switches and MAC addresses", chapter, minutes: 10, also: ["ethernet switch", "switching", "mac table", "mac address", "hub", "lan", "broadcast", "flooding", "port security"],
    summary: "How devices in the same building reach each other.",
    idea: {
      what: "A network switch is a box with many sockets that joins the devices in one place. It learns which device is at which socket and sends data only there.",
      problem: "Twenty computers in an office are plugged into one box. If the box simply copied everything to everybody, each computer would hear the talk of all the others, and the lines would be full of data that nobody needs.",
      example: {
        say: "The switch has just been switched on and knows nothing. Watch its table:",
        table: { head: ["What happens", "It learns", "Copies sent"], rows: [["A at socket 1 writes to C", "A is at 1", "to all"], ["C at socket 3 answers A", "C is at 3", "1, to socket 1"], ["A writes to C again", "nothing new", "1, to socket 3"]] },
        then: "After one message in each direction, nobody else hears them any more. Nobody had to set anything up.",
      },
      words: [
        { term: "MAC address", means: "a number built into every network card, such as a4:83:e7:2b:10:5c." },
        { term: "Frame", means: "a packet with its Ethernet header around it." },
        { term: "Port", means: "here: a socket of the switch. It has nothing to do with TCP ports." },
        { term: "Broadcast", means: "a frame that is meant for everybody in the network." },
      ],
    },
    intuition: [
      "A new receptionist does not know who sits where. When a parcel comes for Mira, they call through every room. But when Mira brings a parcel down, the receptionist remembers which door she came from. After a day, the calling stops.",
      "A **switch** does exactly this. It reads the sender of each frame and notes the port. If it knows the receiver, the frame leaves through one port. If not, it leaves through all the others.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "A frame arrives" }, { t: "Note the sender", s: "at this port", tone: "goal" }, { t: "Look up the receiver", tone: "neg" }, { t: "One port, or all", tone: "pos" }] }, say: "It learns from senders and uses what it learned for receivers." },
    ],
    bench: "Six devices on a switch. Send one frame after another and watch its table fill.",
    experiments: [
      { try: "Send the first frame.", set: { n: 1, seed: 3, hub: false }, see: "The table is empty, so everybody gets a copy. But the switch has now learned where the sender is." },
      { try: "Send the reply.", set: { n: 2, seed: 3, hub: false }, see: "The receiver answers, and this frame goes straight to its goal. No one else hears it." },
      { try: "Go on to 12 frames.", set: { n: 12, seed: 3, hub: false }, see: "Every device that spoke is in the table. There were 12 needless copies in all, every one of them made at the beginning." },
      { try: "Replace the switch by a hub.", set: { n: 12, seed: 3, hub: true }, see: "A hub copies each frame to all ports for ever: 48 needless copies instead of 12. It also means that anybody can read along." },
    ],
    hood: [
      "**1. A frame comes in** through one of the sockets.",
      "**2. The switch reads the sender** and writes down: this MAC address is at this socket.",
      "**3. It looks up the receiver** in the same table.",
      "**4. If it is there**, the frame leaves through that one socket.",
      "**5. If not, or if it is a broadcast**, the frame leaves through all sockets except the one it came from.",
      "**6. Old entries are thrown away** after some minutes, often five. So a laptop that moves to another desk is found again.",
      "**About the bench.** It follows these rules for six devices. Every second frame is an answer to the one before.",
    ],
    maths: [
      { say: "With $n$ devices, a frame to an unknown receiver makes needless copies:", tex: "n - 2", where: [["n", "the number of devices"], ["-2", "neither the sender nor the receiver counts as needless"]] },
      { say: "Each device has to speak once until its place is known. After that, a frame costs exactly one copy, however large the network:", tex: "\\text{copies per frame}: \\; n-1 \\;\\to\\; 1", where: [["n-1", "copies while the place is unknown"], ["1", "copy as soon as it is known"]] },
    ],
    code: `$ bridge fdb show br br0            # the table of a Linux switch
a4:83:e7:2b:10:5c dev eth1 master br0
5c:e9:1e:07:44:20 dev eth3 master br0
$ ip link show eth0 | grep ether    # your own MAC address`,
    detail: {
      use: ["To connect devices in one building with cables.", "To find out at which socket a device hangs: look into the table.", "Behind every Wi-Fi access point, which contains a small one."],
      avoid: ["One huge switched network for a whole company. Broadcasts reach everybody. Cut it with VLANs and routers.", "The MAC address as a proof of who somebody is. It can be changed in seconds."],
      mistakes: [
        { see: "A device that was moved cannot be reached for some minutes.", fix: "The old entry is still in the table. It goes as soon as the device sends something." },
        { see: "The same MAC address jumps between two sockets in the log.", fix: "There is a circle in the cabling, or two devices have the same address." },
        { see: "Frames for a silent device go to all sockets.", fix: "That is normal. The switch cannot know where it is until it speaks." },
      ],
      compare: { head: ["Box", "Reads", "Sends to"], rows: [["Hub", "nothing", "everybody, always"], ["Switch", "MAC address", "one socket"], ["Router", "IP address", "another network"]] },
    },
    quiz: [
      { q: "From which part of a frame does a switch learn?", options: ["From the sender's address", "From the receiver's address", "From the IP address"], answer: 0, why: "A frame that comes in through a port proves that its sender lives there. The receiver could be anywhere." },
      { q: "A device only listens and never sends. What does the switch do with frames for it?", options: ["It drops them", "It sends them to all ports", "It asks the router"], answer: 1, why: "Its place is unknown, so the frame goes everywhere. It still arrives." },
    ],
    practice: ["Cheap switches need no settings at all. The ones for companies are called managed: you can see their table, count errors on each socket, switch sockets off and divide the switch into VLANs. The number of errors on a socket is the quickest way to find a bad cable."],
    deeper: ["The table has a limited size. If an attacker sends frames with thousands of invented senders, it overflows, and some switches then behave like a hub, so that everybody can listen. Better switches limit how many addresses one socket may have (**port security**)."],
  },
  {
    slug: "arp", title: "ARP: from IP address to MAC address", chapter, minutes: 10, also: ["address resolution protocol", "arp", "arp table", "arp cache", "arp spoofing", "arp poisoning", "dynamic arp inspection", "gratuitous arp", "ip neigh", "man in the middle"],
    summary: "How a device finds out which network card has a certain IP address.",
    idea: {
      what: "ARP is the question “Who has this IP address?”, sent to everybody in the local network. The owner answers with its MAC address.",
      problem: "Your laptop wants to print on 192.168.1.20. It knows the IP address. But the switch in between understands only MAC addresses. Which one belongs on the frame?",
      example: {
        say: "Your laptop asks, and one device answers:",
        table: { head: ["From", "To", "Says"], rows: [["you", "everybody", "Who has 192.168.1.20?"], ["printer", "you", "I have. My MAC is 5c:e9:1e:07:44:20"], ["you", "printer", "the page to print"]] },
        then: "Your laptop writes the answer into a small table. For the next page it does not need to ask.",
      },
      words: [
        { term: "MAC address", means: "the number of a network card. It is used only inside one local network." },
        { term: "ARP table", means: "the list of answers that a device remembers for a minute or so." },
        { term: "Gateway", means: "your router. Packets for other networks go to its MAC address." },
        { term: "ARP spoofing", means: "giving a false answer, so that the packets come to you." },
      ],
    },
    intuition: [
      "You are in a waiting room and have a letter for Mr Khan. You do not know his face. So you call: “Who is Mr Khan?” One person raises a hand. You remember the face and hand over the letter.",
      "Nobody checks a passport. If a stranger raises a hand too and calls a little later and louder, you believe the stranger. **ARP** has exactly this weakness.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "192.168.1.20", s: "you know this" }, { t: "Who has it?", s: "to everybody", tone: "pos" }, { t: "5c:e9:1e:…", s: "the owner answers", tone: "goal" }, { t: "Send the frame", tone: "neg" }] }, say: "One question for a new neighbour, and none while the answer is in the table." },
    ],
    bench: "You send one packet in your local network. Read the messages from top to bottom.",
    experiments: [
      { try: "Send a page to the printer.", set: { to: "near", known: false, liar: false, guard: false }, see: "Two messages come first: the question to everybody and one answer. Then your packet goes to the printer." },
      { try: "Open a website instead.", set: { to: "far", known: false, liar: false, guard: false }, see: "You do not ask for the website. It is not in your network. You ask for the router, and its MAC address goes on the frame." },
      { try: "Let a stranger answer too.", set: { to: "far", known: false, liar: true, guard: false }, see: "The later answer replaces the right one. The stranger reads your packet and passes it on. The page opens as usual, so you notice nothing." },
      { try: "Let the switch check the answers.", set: { to: "far", known: false, liar: true, guard: true }, see: "The switch knows from DHCP who has which address, and drops the false answer. The packet goes to the router again." },
    ],
    hood: [
      "**1. Is the address in my network?** If not, take the address of the gateway instead.",
      "**2. Is there an entry in the ARP table?** If yes, use it. No message is needed.",
      "**3. If not, send the question** to the broadcast address ff:ff:ff:ff:ff:ff. The switch passes it to all sockets.",
      "**4. The owner answers**, and only to you. All others ignore the question.",
      "**5. Write the answer down**, put the MAC address on the frame and send it.",
      "**6. Ask again after a while**, because devices leave and addresses change hands.",
      "**About the bench.** It follows these steps. The stranger answers a moment later than the real owner, and the later answer wins.",
    ],
    maths: [
      { say: "Each device asks for its neighbours again and again. Every question reaches everybody, so with $n$ devices each hears:", tex: "\\text{questions heard per minute} = (n-1)\\cdot k", where: [["n", "devices in one local network"], ["k", "questions that each one asks per minute"]] },
      { say: "In the whole network the number of copies grows with the square. Ten times as many devices mean about a hundred times as many copies:", tex: "\\text{copies} \\approx n^2\\cdot k", where: [["n^2", "every device asks, and every device hears it"]] },
    ],
    code: `$ ip neigh                         # the ARP table (old name: arp -a)
192.168.1.1  dev wlan0 lladdr 5c:e9:1e:07:44:20 REACHABLE
192.168.1.20 dev wlan0 lladdr 00:1b:a9:33:0c:71 STALE
192.168.1.99 dev wlan0 FAILED      # nobody answered
$ sudo arping -c 3 192.168.1.20    # ask by hand`,
    detail: {
      use: ["To see whether a device in your own network is alive, even if it does not answer ping.", "To find two devices with the same IP address.", "To find the MAC address of a device you want to give a fixed address."],
      avoid: ["To look for devices behind a router. The question does not get that far.", "As a proof of who somebody is. Everybody can answer."],
      mistakes: [
        { see: "“Destination host unreachable”, sent by your own computer.", fix: "Nobody answered the ARP question. The device is off, on another network, or you have a wrong mask." },
        { see: "After replacing the router, nobody gets out for some minutes.", fix: "The old MAC address is still in the tables. Wait, or empty them. Good routers announce themselves at the start." },
        { see: "Two IP addresses show the same MAC address, and one of them is the router.", fix: "Possibly ARP spoofing. Find the socket of this MAC address in the table of the switch." },
      ],
      compare: { head: ["", "ARP", "DNS"], rows: [["You have", "an IP address", "a name"], ["You get", "a MAC address", "an IP address"], ["You ask", "everybody nearby", "one server"]] },
    },
    practice: ["In an open Wi-Fi of a café, ARP spoofing is a real risk if the access point lets guests see each other. The best protection is not in the network: HTTPS and a VPN make sure that the person in the middle reads only noise. Companies also switch on **dynamic ARP inspection** in their switches, as in the last experiment."],
    quiz: [
      { q: "You open a website on another continent. Whose MAC address does your laptop ask for?", options: ["The web server's", "Your router's", "Nobody's"], answer: 1, why: "ARP works only in the local network. The router takes care of the rest of the way." },
      { q: "Why can a stranger fool ARP so easily?", options: ["The answers are not checked or signed", "MAC addresses are secret", "The switch is too slow"], answer: 0, why: "ARP is from 1982, when everybody in a network knew each other." },
    ],
    deeper: ["A device can also announce its address without being asked (**gratuitous ARP**). This is useful: if a spare router takes over from a broken one, it announces the old address with its own MAC, and all tables change within a moment. IPv6 has no ARP. It asks a small group with ICMPv6 messages, and it has the same weakness if switches do not check the answers."],
  },
  {
    slug: "vlans", title: "VLANs", chapter, minutes: 12, also: ["vlan", "802.1q", "trunk", "tagged", "untagged", "access port", "network segmentation", "inter-vlan routing", "vxlan"],
    summary: "Several separate networks on the same cables and switches.",
    idea: {
      what: "A VLAN is a network of its own inside a shared switch. The switch behaves as if it were several separate ones.",
      problem: "A small hotel has one switch. The cash desk, the cameras and the guests are all plugged into it. A guest with a laptop could try out the cash desk. Do you need to buy three switches and lay three sets of cables?",
      example: {
        say: "You give each socket of the switch a number:",
        table: { head: ["Socket", "Device", "VLAN"], rows: [["1", "cash desk", "10"], ["2", "camera", "20"], ["3", "guest", "30"], ["4", "office computer", "10"]] },
        then: "The cash desk and the office computer reach each other. The guest does not even hear them, although all four are plugged into the same box.",
      },
      words: [
        { term: "Tag", means: "a small label with the VLAN number, put on a frame between two switches." },
        { term: "Trunk", means: "the cable between switches that carries several VLANs." },
        { term: "Access port", means: "a socket for a normal device. It belongs to one VLAN, and the device knows nothing of it." },
        { term: "Router between VLANs", means: "the only way from one VLAN to another, and the place for the rules." },
      ],
    },
    intuition: [
      "An office block has one lift for three firms. Each person wears a coloured badge, and the lift stops for them only at floors of their colour. One lift, three separate firms.",
      "A **VLAN** does this with a switch. Each port gets a number, and frames only come out at ports with the same number. On the cable between two switches, a small label with the number is stuck on each frame, so that the other side knows where it belongs.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Port", s: "VLAN 10", tone: "goal" }, { t: "+ label 10" }, { t: "Trunk", s: "carries 10, 20, 30" }, { t: "− label" }, { t: "Port", s: "VLAN 10", tone: "goal" }] }, say: "The devices know nothing about it. The label exists only on the cable between switches, called the trunk." },
    ],
    bench: "Two switches and six devices. A green dot marks who hears a call to everybody.",
    experiments: [
      { try: "Let Office 1 call.", set: { vlans: "10,20,30,10,20,10", trunk: "10,20,30", router: false, from: 0, to: 3, cables: 1, tree: true }, see: "Only the two others in VLAN 10 hear it. The cameras and the guest are not even aware of the call." },
      { try: "Office 1 wants to see Camera 1.", set: { vlans: "10,20,30,10,20,10", trunk: "10,20,30", router: false, from: 0, to: 1, cables: 1, tree: true }, see: "There is no way, although both are plugged into the same switch. Switch on the router: now there is one, and the router can check each packet." },
      { try: "Forget VLAN 20 on the trunk.", set: { vlans: "10,20,30,10,20,10", trunk: "10", router: false, from: 1, to: 4, cables: 1, tree: true }, see: "The cameras no longer see each other. The offices work well, which makes this fault so hard to find. Always check both ends of the trunk." },
    ],
    hood: [
      "**1. A frame comes in from a device.** The switch notes the VLAN of this socket.",
      "**2. It looks up the receiver** only among the sockets of the same VLAN.",
      "**3. If the way leads over the trunk**, the switch adds the tag with the number.",
      "**4. The other switch reads the tag**, takes it off and goes on in the same VLAN.",
      "**5. If the receiver is in another VLAN**, the frame has to go to a router. It has an address in both and decides who may pass.",
      "**About the bench.** It follows these rules for two switches. The buttons for a second cable belong to the next lesson.",
    ],
    maths: [
      { say: "The label (**802.1Q**) has four bytes, 12 bits of them for the number. Two values are reserved:", tex: "2^{12} - 2 = 4094\\ \\text{VLANs}", where: [["2^{12}", "all numbers with 12 bits"], ["-2", "0 and 4095 are reserved"]] },
      { say: "Calls to everybody reach only the own VLAN. With $n$ devices in $k$ equal groups, each device hears calls from:", tex: "\\frac{n}{k} - 1\\ \\text{others}", where: [["n", "all devices"], ["k", "the number of VLANs, all of the same size"]] },
    ],
    code: `# A Linux computer as a switch with VLANs
ip link add br0 type bridge vlan_filtering 1
ip link set eth1 master br0
ip link set eth2 master br0
bridge vlan add dev eth1 vid 10 pvid untagged     # a port for an office
bridge vlan add dev eth2 vid 10                   # the trunk: tagged
bridge vlan add dev eth2 vid 20
bridge vlan show`,
    detail: {
      use: ["To keep guests, cameras and cash desks apart from the computers of the staff.", "To give each Wi-Fi name a network of its own.", "To cut a large, noisy network into smaller ones."],
      avoid: ["Where everything may talk to everything anyway. You only get more work.", "As your only protection. Without rules in the router, all VLANs meet there again."],
      mistakes: [
        { see: "Devices work on one switch and not on the other.", fix: "The VLAN is missing on the trunk, at one of its two ends." },
        { see: "A new device gets no address.", fix: "Its socket is in the wrong VLAN, or this VLAN has no DHCP server." },
        { see: "Everything lands in VLAN 1.", fix: "This is the default for all sockets. Do not use it for real devices." },
      ],
      compare: { head: ["Way to separate", "Cost", "Strength"], rows: [["Separate switches", "high", "very strong"], ["VLANs", "none", "strong, if set up well"], ["Different IP ranges only", "none", "weak: a user can change it"]] },
    },
    practice: ["The usual plan for a small firm: staff, guests, cameras and phones each get a VLAN and an address range of their own. Access points carry one network name per VLAN. The rules between them sit in the router: a camera may talk to the recorder and to nobody else. Then a camera with an old fault in its software is an annoyance and not a catastrophe."],
    quiz: [
      { q: "Two devices are connected to the same switch but in different VLANs. How can they talk?", options: ["Directly, since they share one switch", "Through a router", "Not at all, even through a router"], answer: 1, why: "For the switch, these are separate networks. Only a router has a foot in both." },
      { q: "Where is the tag with the VLAN number?", options: ["On every frame, everywhere", "Only on the cable between switches", "In the IP header"], answer: 1, why: "Normal devices never see it. The switch adds it for the trunk and takes it off again." },
    ],
    deeper: ["In large data centres, 4,094 numbers are not enough. There, Ethernet frames are packed into UDP packets (**VXLAN**, with 24 bits for the number) and sent over ordinary routing. A separation is only as good as its settings: on sockets for users, switch off trunking, so that a laptop cannot pretend to be a switch."],
  },
  {
    slug: "spanning-tree", title: "Spanning tree", chapter, minutes: 11, also: ["stp", "rstp", "802.1d", "802.1w", "broadcast storm", "loop", "root bridge", "blocked port", "bpdu guard", "lacp", "link aggregation"],
    summary: "How switches stop data from going in circles when there are spare cables.",
    idea: {
      what: "Spanning tree is a method by which switches find circles in their cabling and block just enough cables to break them.",
      problem: "You join two switches with a second cable, in case the first one breaks. Within a second the whole network stands still. A call to everybody goes over one cable, comes back over the other, and goes round for ever.",
      example: {
        say: "Three switches are joined in a triangle. A is chosen as the root. Each of the others keeps its shortest way to A:",
        table: { head: ["Cable", "Used for", "State"], rows: [["A–B", "B's way to A", "open"], ["A–C", "C's way to A", "open"], ["B–C", "nobody's shortest way", "blocked"]] },
        then: "No circle is left, and everybody still reaches everybody. If A–C breaks, B–C is opened.",
      },
      words: [
        { term: "Root", means: "the switch that all others measure their distance to." },
        { term: "Blocked", means: "the cable is plugged in but carries no data. It waits." },
        { term: "Broadcast storm", means: "copies of calls to everybody that go round and fill the network." },
        { term: "Tree", means: "connections without any circle, like the branches of a tree." },
      ],
    },
    intuition: [
      "A village has many paths, and some of them form a circle. The rule for a message is: whoever hears it tells all neighbours, except the one it came from. In a circle, the message never stops.",
      "So the villagers agree: we choose one house as the middle, each house uses only its shortest path there, and the other paths are closed with a rope. If a path is washed away, one rope is taken down.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Choose a root", s: "the lowest number", tone: "goal" }, { t: "Shortest way to it", s: "for each switch", tone: "neg" }, { t: "Block the rest", tone: "pos" }], back: "again when a cable breaks" }, say: "The switches do this among themselves, with small messages every two seconds." },
    ],
    bench: "Five switches and six cables, so there are two circles. The curve shows the copies of one single call from switch A.",
    experiments: [
      { try: "Switch spanning tree off.", set: { on: false, root: "A", cut: "none" }, see: "One call becomes 58 copies after ten steps, and it goes on growing. In a real network a step takes microseconds. Computers stop answering because they are busy reading calls." },
      { try: "Switch it on.", set: { on: true, root: "A", cut: "none" }, see: "Two cables are blocked, B–C and D–E. The call reaches every switch once and is over after two steps." },
      { try: "Break the cable from A to C.", set: { on: true, root: "A", cut: "A-C" }, see: "B–C is opened, and C is connected again. Only D–E stays blocked. This is what the spare cable was for." },
      { try: "Choose D as the root.", set: { on: true, root: "D", cut: "none" }, see: "Other cables are blocked now, A–C and C–E. The choice of the root decides which way your data takes, so do not leave it to chance." },
    ],
    hood: [
      "**1. Every switch says: I am the root.** It sends its number to its neighbours.",
      "**2. Who hears a lower number gives in** and passes the lower one on. After a moment all agree.",
      "**3. Each switch finds its shortest way to the root** and keeps this cable open.",
      "**4. On every other cable, one side blocks.** It still listens for the small messages, but passes on no data.",
      "**5. If the messages stop**, the way is gone. The switch opens its next best cable. The newer version, RSTP, needs about a second, the old one up to 50.",
      "**About the bench.** All cables count the same here. In real switches a faster cable is shorter. If two ways are equally long, the first letter wins.",
    ],
    maths: [
      { say: "To join $s$ switches without a circle, you need exactly:", tex: "\\text{open cables} = s - 1", where: [["s", "the number of switches. With 5 switches, 4 cables stay open"]] },
      { say: "All others are blocked:", tex: "\\text{blocked} = c - (s - 1)", where: [["c", "all cables between switches, here 6"]] },
      { say: "Without a tree, each switch with $k$ further cables makes $k$ copies of every copy. So their number grows with each step $t$ like:", tex: "\\text{copies} \\sim a^{t},\\quad a > 1", where: [["t", "steps since the call"], ["a", "how much it grows per step. With one single circle it stays the same for ever"]] },
    ],
    code: `# Linux as a switch, with spanning tree
ip link set br0 type bridge stp_state 1
ip link set br0 type bridge priority 4096     # low number: this one becomes the root
bridge link show                              # state forwarding or blocking
# On a managed switch, for sockets where only computers belong (Cisco):
#   spanning-tree portfast
#   spanning-tree bpduguard enable`,
    detail: {
      use: ["Wherever two switches could be joined by more than one way, on purpose or by accident.", "In every office: one guest with a cable in two sockets is enough for a storm."],
      avoid: ["As a way to use two cables at the same time. It blocks one. Bundle them instead (LACP).", "In large new data centres. They route between switches, so that all cables carry data."],
      mistakes: [
        { see: "Everything is slow, and all lights of the switch flash together.", fix: "A storm. Pull out cables one by one until it stops, then switch on spanning tree." },
        { see: "A computer needs 30 seconds until it gets an address.", fix: "The old version waits before it opens a socket. Mark sockets for computers as edge ports (portfast)." },
        { see: "All data makes a detour over an old, slow switch.", fix: "It has the lowest number and became the root. Give the switch in the middle a lower priority." },
      ],
      compare: { head: ["Two cables", "Carry data", "One breaks"], rows: [["Without protection", "a storm", "–"], ["Spanning tree", "one", "a second of silence"], ["Bundle (LACP)", "both", "hardly noticed"]] },
    },
    practice: ["Many small switches without settings have no spanning tree. If somebody plugs both ends of one cable into such a box, the storm begins, and it reaches every other switch behind it. Managed switches can guard against it: they close a socket when a message from another switch arrives where only a computer should be (**BPDU guard**)."],
    quiz: [
      { q: "Why does a circle hurt an Ethernet network more than a circle of routers?", options: ["Cables are faster, so frames pile up before switches react", "A frame has no time to live, so nothing ever stops it", "Ethernet frames grow at every switch until they fill the cable"], answer: 1, why: "In a circle of routers, an IP packet dies after at most 255 steps. A frame does not die, and it is copied as well." },
      { q: "Four switches are joined by five cables. How many does spanning tree block?", options: ["1", "2", "4"], answer: 1, why: "Three cables join four switches. 5 − 3 = 2 are left over." },
    ],
    deeper: ["Radia Perlman invented the method in 1985. The blocked cables cost money and do nothing, so networks have looked for something better ever since. Two switches can act as one towards their neighbours (MLAG), or the network between them is routed and VLANs are carried on top (VXLAN with EVPN). Spanning tree often stays switched on at the edge, as a protection against mistakes."],
  },
];
