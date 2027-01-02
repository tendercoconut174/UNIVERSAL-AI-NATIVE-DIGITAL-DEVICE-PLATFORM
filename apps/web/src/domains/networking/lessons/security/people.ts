import type { Lesson } from "../../../types.ts";

const chapter = "Strangers and staff";

export const PEOPLE: Lesson[] = [
  {
    slug: "enhanced-open", title: "Open Wi-Fi and Enhanced Open", chapter, minutes: 10, also: ["owe", "opportunistic wireless encryption", "public wifi", "cafe wifi", "captive portal", "hotspot", "vpn", "https"],
    summary: "What strangers can read in a café, and how a network without a password can still encrypt.",
    idea: {
      what: "Open Wi-Fi is a network without a password and without encryption. Enhanced Open is the newer kind: still no password, but every guest gets a secret key.",
      problem: "You sit in a café and join “Free Wi-Fi”. Ten strangers are in the room. Every packet you send can be heard by all of them. What do they learn about you? And would a password on the wall change that?",
      example: {
        say: "You open a news page and log in to your bank. A stranger with a laptop listens:",
        table: { head: ["What", "Open", "Password on the wall", "Enhanced Open"], rows: [["you are here", "yes", "yes", "yes"], ["names of the websites", "yes", "yes, with some work", "no"], ["your password at the bank", "no", "no", "no"]] },
        then: "The bank is protected by the lock in the browser (TLS), in every network. The names of the pages are not, and they already say a lot.",
      },
      words: [
        { term: "OWE", means: "the technical name of Enhanced Open: encryption without a password." },
        { term: "Lock", means: "the sign for HTTPS. Page and password are encrypted up to the website." },
        { term: "VPN", means: "a tunnel through which all your traffic goes to another place first." },
        { term: "Login page", means: "the page that asks for your room number or a click on “I agree”." },
      ],
    },
    intuition: [
      "In open Wi-Fi you talk across the café in a loud voice. With a password on the wall, everybody speaks a secret language, but the dictionary hangs next to the counter.",
      "With **Enhanced Open**, you and the waiter agree on a language of your own at each visit, by a trick that works even if all listen. But whether the person is really the waiter, you still do not know.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Guest", s: "sends half a key", tone: "goal" }, { t: "Access point", s: "sends the other half", tone: "neg" }, { t: "Common secret", s: "different for each guest", tone: "goal" }] }, say: "This is the key exchange from the TLS lesson. Listeners hear both halves and can't put them together." },
    ],
    bench: "What others can read of you in the café. Red means readable.",
    experiments: [
      { try: "Join the open network.", set: { net: "open", twin: false, vpn: false }, see: "Anybody nearby reads 3 of 4 things. Your bank password is safe, because the website encrypts it itself." },
      { try: "Take a café with a password on the wall.", set: { net: "shared", twin: false, vpn: false }, see: "Still 3 of 4. Everybody knows the password, and who recorded your handshake can work out your key." },
      { try: "Take Enhanced Open.", set: { net: "owe", twin: false, vpn: false }, see: "Only one thing is left: that you are there. And nobody had to type anything." },
      { try: "Now you have joined a false access point.", set: { net: "owe", twin: true, vpn: false }, see: "Back to 3. The encryption works, but it ends at the attacker. Switch the VPN on, and it is 1 again." },
    ],
    hood: [
      "**1. The access point says in its beacon** that it can do OWE.",
      "**2. While joining, the device sends one half** of a key exchange, and gets the other half back.",
      "**3. Both work out the same secret.** From it comes a master key.",
      "**4. The four-way handshake follows** as always, and all data is encrypted with AES.",
      "**5. For old devices, there is often a second, open network** beside it. New devices are led over to the encrypted one by themselves.",
      "The user sees only a name without a password. So few people know that it exists.",
      "**About the bench.** The table follows from how each method works. How much a listener really gets also depends on their equipment.",
    ],
    maths: [
      { say: "Both sides get the same secret from what the other one sent:", tex: "(g^{a})^{b} = (g^{b})^{a} = g^{ab}", where: [["a, b", "the secrets of guest and access point"], ["g^{a}, g^{b}", "what everybody hears"]] },
      { say: "With a shared password, there is one master key for all $n$ guests. With OWE there are:", tex: "n\\ \\text{guests} \\Rightarrow n\\ \\text{master keys}", where: [["n", "each guest has one of their own"]] },
    ],
    code: `# hostapd.conf: Enhanced Open
ssid=Cafe
wpa=2
wpa_key_mgmt=OWE
rsn_pairwise=CCMP
ieee80211w=2             # protected management frames are compulsory
# At the laptop:
$ nmcli device wifi list | grep Cafe
Cafe   Infra  36   270 Mbit/s   78   OWE`,
    detail: {
      use: ["In cafés, hotels and stations, instead of an open network or a password on the wall.", "For guests in an office, in a network apart from the staff."],
      avoid: ["Where you have to know who is on the network. It checks nobody.", "As protection against false access points."],
      mistakes: [
        { see: "A page warns about a wrong certificate in a hotel.", fix: "Do not click it away. It may be the login page getting in the way, or somebody in the middle. Open a simple page first, to get the login page." },
        { see: "After joining, no page opens.", fix: "The login page has not appeared. Open an address without a lock, such as neverssl.com." },
        { see: "“I use a VPN, so nobody sees anything.”", fix: "The owner of the VPN now sees the names of the websites. Choose one that you trust more than the café." },
      ],
      compare: { head: ["Network", "Encrypted", "Against false copies"], rows: [["Open", "no", "no"], ["Password on the wall", "a little", "no"], ["Enhanced Open", "yes", "no"], ["Login with certificate", "yes", "yes"]] },
    },
    practice: ["Is café Wi-Fi dangerous today? Much less than ten years ago, as nearly all pages have the lock. What remains: strangers see which pages you visit, and out-of-date apps without encryption. Keep your system up to date, never click a certificate warning away, and use your phone's own connection for something important."],
    quiz: [
      { q: "Does a password on the wall protect guests from each other?", options: ["Yes, fully, guests cannot read each other's traffic", "Hardly, because all of them know it", "Yes, if the password is changed every morning"], answer: 1, why: "In WPA2, the password and a recorded handshake give the key of a guest." },
      { q: "What does Enhanced Open not do?", options: ["Encrypt the traffic between guest and access point", "Show that the access point is the real one", "Give each guest a separate key for their traffic"], answer: 1, why: "Nobody shows who they are. For that you need a certificate or a secret known in advance." },
    ],
    deeper: ["The names of websites leak in two places: when your device asks the name server, and at the start of a TLS connection, where the name stands in the clear. For both there is a cure: encrypted DNS (DoH, DoT) and **Encrypted Client Hello**. With both, even in open Wi-Fi a listener sees only the addresses of large servers that host thousands of pages."],
  },
  {
    slug: "evil-twin", title: "Evil twins: false access points", chapter, minutes: 10, also: ["evil twin", "rogue access point", "honeypot", "karma attack", "auto join", "phishing portal", "wips", "man in the middle"],
    summary: "How a copy of a network catches phones, and which checks see through it.",
    idea: {
      what: "An evil twin is a false access point with the same name as a real one. Phones join it by themselves, because for them the name is all that counts.",
      problem: "At the airport your phone joins the Wi-Fi before you have taken it out of your pocket. It knows the name from last time. But a name is only a text that anybody can type into a small box. How does your phone know that it is the same airport?",
      example: {
        say: "Two access points call themselves “Airport Free”. What does your phone compare?",
        table: { head: ["", "Real one", "False one"], rows: [["Name", "Airport Free", "Airport Free"], ["Kind", "open", "open"], ["Signal", "−60 dBm", "−42 dBm"], ["Address", "a4:…:17", "any, or the same"]] },
        then: "The only difference is the signal, and there the false one wins, because it sits in the backpack next to you.",
      },
      words: [
        { term: "Saved network", means: "a name that your phone joins without asking." },
        { term: "Man in the middle", means: "somebody through whom all your traffic passes." },
        { term: "Certificate", means: "a signed proof that a server really has a certain name." },
        { term: "False login page", means: "a page that looks like the hotel's and asks for your password." },
      ],
    },
    intuition: [
      "Somebody puts on a yellow jacket and stands in front of the car park: “I'll take your key.” The jacket is easy to buy. Most people hand over the key, because it looks as it always does.",
      "An **evil twin** wears the jacket of your Wi-Fi. Against it helps only a question that a stranger can't answer: a password that they do not know, or a pass that somebody else has checked and signed.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Your phone", tone: "goal" }, { t: "False access point", s: "same name, stronger", tone: "pos" }, { t: "The internet", tone: "neg" }] }, say: "Everything seems to work, because the false one passes your traffic on. That is what makes it hard to notice." },
    ],
    bench: "Two access points with the same name. Your phone takes the strongest one that passes its check.",
    experiments: [
      { try: "An open network, and the false one is near.", set: { proof: "open", known: false, near: 3, far: 12 }, see: "The phone joins the false one. It is 18 dB stronger, and there is nothing to check." },
      { try: "Take a network with a password.", set: { proof: "password", known: false, near: 3, far: 12 }, see: "The false one does not know it, so the login fails. A stronger signal no longer helps." },
      { try: "But the password hangs on the wall.", set: { proof: "password", known: true, near: 3, far: 12 }, see: "Now the false one knows it as well, and the phone joins it. Even WPA3 does not help here: a secret known to all proves nothing." },
      { try: "Take a login with a certificate that is checked.", set: { proof: "cert", known: true, near: 3, far: 12 }, see: "The phone stays with the real one. A certificate can be shown by others, but not used without its private key. Now choose “unchecked”, and all is lost again." },
    ],
    hood: [
      "**1. The attacker reads the name** of a network from its beacons.",
      "**2. They start an access point with the same name** and the same kind of login.",
      "**3. They come closer or send louder**, or push phones off the real one with forged goodbyes.",
      "**4. Phones see one network with two access points**, and roam to the better one.",
      "**5. The traffic passes through the attacker.** Pages with a lock stay unreadable. Names, and everything without a lock, do not.",
      "**6. Often a false login page follows**, which asks for a password.",
      "**About the bench.** Both send with 20 dBm at 5 GHz and in open space. Real phones also look at how busy an access point is.",
    ],
    maths: [
      { say: "In open space, the nearer one is stronger by:", tex: "30\\,\\log_{10}\\frac{d_{\\text{real}}}{d_{\\text{false}}}\\ \\text{dB}", where: [["d", "the distances. 12 m against 3 m give 18 dB"], ["30", "a usual value indoors: ten times as far costs 30 dB"]] },
      { say: "The phone joins the false one if both are true:", tex: "\\text{check passed}\\ \\wedge\\ S_{\\text{false}} > S_{\\text{real}}", where: [["\\wedge", "and"], ["S", "the signal in dBm. You can only influence the first part"]] },
    ],
    code: `# Which access points use the name of my network? Compare the addresses with your own list.
$ sudo iw dev wlan0 scan | grep -E '^BSS|SSID: Office|signal'
# Do not join a saved network by itself (Linux):
$ nmcli connection modify "Airport Free" connection.autoconnect no`,
    detail: {
      use: ["To decide which networks your phone may join by itself.", "In companies: to look for strangers that use your name."],
      avoid: ["Trying it out in public. Catching other people's traffic is against the law.", "Relying on the name, the look of a login page, or full bars. All three are easy to copy."],
      mistakes: [
        { see: "Your phone joins networks that you used years ago.", fix: "Go through the saved networks, delete open ones, and switch “join automatically” off." },
        { see: "The hotel's login page asks for your email password.", fix: "No hotel needs it. Close the page and ask at the desk." },
        { see: "The laptop asks: “Trust this certificate?” at work.", fix: "Do not click yes. Ask the people who run the network. This is the moment in which an evil twin shows itself." },
      ],
      compare: { head: ["The network proves itself with", "Can be copied"], rows: [["its name", "always"], ["a password that all know", "yes"], ["a password that only you know", "no"], ["a checked certificate", "no"]] },
    },
    practice: ["Look at the list of saved networks on your phone now. Every open one in it, such as “Hotel” or “Free WiFi”, is a name that your phone will follow anywhere. Deleting them takes a minute and removes most of the risk. A home network with a good password is not affected."],
    quiz: [
      { q: "Why does an evil twin of your home network not work, although it has the same name?", options: ["It does not know the password", "Its signal is too weak", "The address is different"], answer: 0, why: "In the handshake both sides must show that they know it." },
      { q: "You are at an evil twin and open your bank with the lock in the browser. What does the attacker see?", options: ["Your password, as you type it into the page", "That you are at this bank", "Nothing at all, not even which bank it is"], answer: 1, why: "The content is encrypted up to the bank. The name can usually be seen." },
    ],
    deeper: ["Older phones made it even easier: they called out the names of their saved networks, and a false access point simply said yes to each. Today they mostly ask without a name. Only **hidden networks** still force them to call it out, wherever they are. So hiding the name of your network makes your phone less safe, not more. Phones also change their MAC address for each network, so that shops can't recognise them."],
  },
  {
    slug: "enterprise-wifi", title: "Enterprise Wi-Fi (802.1X)", chapter, minutes: 13, also: ["wpa2-enterprise", "wpa3-enterprise", "802.1x", "eap", "eap-tls", "peap", "radius", "freeradius", "eduroam", "certificate", "network access control", "radsec"],
    summary: "A login for each person instead of one password for everybody.",
    idea: {
      what: "Enterprise Wi-Fi is Wi-Fi in which every person or device has a login of its own. A server checks it, not the access point.",
      problem: "A firm has 60 people and one Wi-Fi password. Somebody leaves in anger. Do you now change the password on 60 laptops, 60 phones and all printers? Most firms do not. So the person can still get in from the car park, years later.",
      example: {
        say: "What has to be done if one laptop is stolen?",
        table: { head: ["", "One password", "A login for each"], rows: [["Devices to change", "60", "0"], ["To block", "the password", "one login"], ["You see who was on", "no", "yes"]] },
        then: "The price is a server that knows all logins, and a certificate by which the laptops recognise it.",
      },
      words: [
        { term: "802.1X", means: "the standard: no way in before a server has said yes." },
        { term: "RADIUS", means: "the language in which the access point asks the server." },
        { term: "EAP", means: "the messages of the login. There are several kinds, such as PEAP and EAP-TLS." },
        { term: "EAP-TLS", means: "a login with certificates on both sides and without any password." },
      ],
    },
    intuition: [
      "A house with one key for sixty people. One of them loses it. Now you change the lock and hand out sixty new keys, and you never learn who had the old one.",
      "With a doorman it is different. Each person shows a pass. If one is lost, exactly this one is cancelled. In Wi-Fi the doorman is a **login server**. The access point is only the door: it carries messages back and forth and opens when the server says so.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Device", s: "asks to get in", tone: "pos" }, { t: "Access point", s: "passes messages on" }, { t: "Login server", s: "decides", tone: "goal" }], back: "yes or no, a key, and a VLAN" }, say: "This is called 802.1X. The messages are EAP, and the server speaks RADIUS." },
    ],
    bench: "How a laptop gets in, with three methods. And what happens if somebody puts up an access point with the same name.",
    experiments: [
      { try: "Let one laptop be stolen, with one password for all.", set: { method: "psk", devices: 60, check: true, evil: false }, see: "All 60 devices need a new password. So in practice nobody changes it, and those who left years ago still have it." },
      { try: "Give everybody a name and a password.", set: { method: "peap", devices: 60, check: true, evil: false }, see: "One account is closed, and nothing else has to be done. The access point has never seen the password." },
      { try: "Put up a false access point. The laptop does not check the certificate.", set: { method: "peap", check: false, evil: true }, see: "The laptop connects by itself, since the name fits, and hands out something from which a weak password can be guessed. The user notices nothing." },
      { try: "Now let it check.", set: { method: "peap", check: true, evil: true }, see: "The laptop stops at the certificate. This one box in the settings decides whether the whole system is safe, and people often leave it unticked." },
      { try: "Use certificates on both sides.", set: { method: "tls", check: true, evil: true }, see: "No password exists that could be stolen or guessed. This is the best method, and needs a way to put a certificate on every device." },
    ],
    hood: [
      "**1. The laptop joins**, but only login messages get through.",
      "**2. The access point asks who it is** and passes the answer on to the server.",
      "**3. The server shows its certificate.** The laptop checks who signed it, and for which name.",
      "**4. A TLS tunnel opens** between laptop and server. The access point can't look inside.",
      "**5. In the tunnel, the laptop shows a password (PEAP) or its own certificate (EAP-TLS).**",
      "**6. The server says yes or no**, and can add a VLAN and a time limit.",
      "**7. Both have a fresh master key from the tunnel.** The server gives it to the access point, and the four-way handshake follows.",
      "**About the bench.** It follows these steps by rules. No real server is asked.",
    ],
    maths: [
      { say: "With one password for $n$ devices, one loss means $n$ changes. With logins:", tex: "\\text{changes after a loss} = \\begin{cases} n & \\text{one password}\\\\ 1 & \\text{one login each}\\end{cases}", where: [["n", "the number of devices"]] },
      { say: "The master key no longer comes from a password. Device and server work it out afresh at each login:", tex: "\\text{PMK} = \\text{KDF}(\\text{TLS secret of this login})", where: [["\\text{KDF}", "a function that makes a key from a secret"]] },
      { say: "After that, the four messages follow as usual:", tex: "\\text{PTK} = \\text{PRF}(\\text{PMK},\\ \\text{addresses},\\ \\text{random numbers})", where: [["\\text{PTK}", "the key of this visit"], ["\\text{PMK}", "the master key, new for each login"]] },
    ],
    code: `# wpa_supplicant: certificates on both sides
network={
  ssid="firm"
  key_mgmt=WPA-EAP WPA-EAP-SHA256
  ieee80211w=1
  eap=TLS
  identity="laptop-17@firm.example"
  ca_cert="/etc/wifi/ca.pem"              # whom to trust
  domain_suffix_match="login.firm.example" # and which name must be on it
  client_cert="/etc/wifi/laptop-17.pem"
  private_key="/etc/wifi/laptop-17.key"
}`,
    detail: {
      use: ["In every organisation with more than a handful of people.", "Where staff, guests and machines need different rights."],
      avoid: ["At home. The effort is too large.", "PEAP without a checked certificate. It is worse than it looks."],
      mistakes: [
        { see: "Nobody gets in on Monday morning.", fix: "The certificate of the server has run out. Put its date into your calendar, and into your monitoring." },
        { see: "People were told to click “do not check”.", fix: "Roll the settings out by a profile, never by a sheet of instructions. Then nobody has to choose." },
        { see: "Laptops with the right login are refused after a holiday.", fix: "Look at their clock. With a wrong date, every certificate seems invalid." },
      ],
      compare: { head: ["Method", "The person shows", "If the certificate is not checked"], rows: [["PEAP", "name and password", "the password can be stolen"], ["EAP-TTLS", "name and password", "the password can be stolen"], ["EAP-TLS", "a certificate", "no password is there to steal"]] },
    },
    practice: ["Universities all over the world share such a system, **eduroam**: the server of your own university decides, wherever you are. Printers and sensors that can't do it can often get a password for each device under the same name. That is much better than a second network that nobody looks after."],
    quiz: [
      { q: "Who decides whether a device may join?", options: ["The access point, which checks the password itself", "The login server behind it", "The provider, which keeps a list of allowed devices"], answer: 1, why: "The access point passes on the messages and carries out the decision." },
      { q: "What is the point of domain_suffix_match in the settings?", options: ["It speeds up the login by skipping the name check", "A certificate for another name is refused", "It tells the phone which password the network expects"], answer: 1, why: "With a public authority, anybody can get a certificate for a name of their own. The name has to be checked as well." },
    ],
    deeper: ["WPA3-Enterprise makes protected management frames compulsory and forbids skipping the certificate check. It also has a mode with 192-bit strength for high demands. The same 802.1X works on cables: a port on the switch stays closed until the device has logged in. RADIUS itself is old and was protected only weakly between access point and server. Run it through TLS (**RadSec**) if the way leads outside your building."],
  },
];
