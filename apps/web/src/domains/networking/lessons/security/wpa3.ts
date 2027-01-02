import type { Lesson } from "../../../types.ts";

const chapter = "The better login: WPA3";

export const WPA3: Lesson[] = [
  {
    slug: "wpa3-sae", title: "WPA3 and the SAE handshake", chapter, minutes: 14, also: ["sae", "dragonfly", "simultaneous authentication of equals", "forward secrecy", "zero knowledge", "wpa3-personal", "diffie-hellman", "hash to element", "dragonblood"],
    summary: "The newer login, in which a recorded connection does not help to guess the password.",
    idea: {
      what: "WPA3 is the successor of WPA2. Its login, called SAE, is built so that a recording gives no hint about the password.",
      problem: "In WPA2, one recorded login is enough to try millions of passwords per second at home. Longer passwords help, but people do not choose them. Can a login be made in which even a weak password can't be tested on a recording?",
      example: {
        say: "A listener has recorded a login and tests three passwords on it:",
        table: { head: ["Password", "WPA2 recording", "WPA3 recording"], rows: [["12345678", "does not fit", "would fit"], ["sunshine", "does not fit", "would fit"], ["mangomango", "fits: found", "would fit"]] },
        then: "In WPA3 every password fits, as each could have led to exactly these messages. So the recording says nothing. The only way left is to ask the access point, once per guess.",
      },
      words: [
        { term: "SAE", means: "“simultaneous authentication of equals”, the login of WPA3." },
        { term: "Commit", means: "the first message: numbers mixed with fresh secrets." },
        { term: "Confirm", means: "the second message: a proof that both have the same key." },
        { term: "Forward secrecy", means: "old recordings stay unreadable, even if the password becomes known later." },
      ],
    },
    intuition: [
      "Two people each mix a colour from a shared secret colour and a private one of their own, and swap the mixtures across the room. Each adds their private colour again. Both end up with the same shade. The listeners saw two mixtures, but they cannot take them apart.",
      "**SAE**, the login of WPA3, does this with numbers. The password picks the starting colour. Whoever starts from another one gets another result. And here is the trick: for a listener, each password explains the mixtures equally well.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Password", tone: "neg" }, { t: "Starting element", s: "never sent" }, { t: "Commit", s: "mixed with fresh secrets", tone: "pos" }, { t: "Same key on both sides", tone: "goal" }] }, say: "Only the commits travel through the air, and they are different at every login." },
    ],
    bench: "SAE in a tiny group, so that you can follow the numbers. Move a secret or change a password.",
    experiments: [
      { try: "Log in with the right password.", set: { ap: "mangomango", phone: "mangomango", a: 411, b: 905, guess: "sunshine" }, see: "Both sides reach the same key, although neither secret and no password was sent. Compare the numbers under the arrows." },
      { try: "Get one letter wrong on the phone.", set: { ap: "mangomango", phone: "mangomangi", a: 411, b: 905, guess: "sunshine" }, see: "The starting elements differ, and so do the keys. The confirm messages do not fit, and the phone is refused." },
      { try: "Guess the right password as the listener.", set: { ap: "mangomango", phone: "mangomango", a: 411, b: 905, guess: "mangomango" }, see: "It explains the commit, but “sunshine” did that too. The recording cannot tell the right password from a wrong one. To test a guess, an attacker has to talk to the access point, once for each guess." },
      { try: "Move the secret of the phone.", set: { ap: "mangomango", phone: "mangomango", a: 411, b: 300, guess: "sunshine" }, see: "Every login gives a new key that does not depend on the password alone. If the password becomes known next year, today's recordings stay unreadable. This is called **forward secrecy**." },
    ],
    hood: [
      "**1. Both turn the password into a starting element**, together with both addresses. It is never sent.",
      "**2. Each side draws two secret random numbers.**",
      "**3. Commit:** each sends two values that are mixed from the start and its secrets.",
      "**4. Each works out the common key** from its own secret and the other's commit.",
      "**5. Confirm:** each proves that it has the key.",
      "**6. The four-way handshake of WPA2 follows**, but its master key is now new for each login.",
      "An access point can count wrong tries and slow them down.",
      "**About the bench.** It uses the prime 2,579 and a group of 1,289 elements, so the numbers here protect nothing. Real WPA3 uses points on an elliptic curve with about $2^{256}$ elements, and the same equations.",
    ],
    maths: [
      { say: "Multiplying a number $g$ by itself, modulo a prime $p$, is easy to do and hard to undo. The password picks the start $g$. Each side draws two secrets, $a$ and $m$, and sends:", tex: "s_A = a + m,\\qquad E_A = g^{-m}", where: [["g", "the start that comes from the password"], ["a, m", "two fresh secrets"], ["s_A, E_A", "the two values of the commit"]] },
      { say: "With its own secret $a$, a side works out from the other's commit:", tex: "K = \\big(g^{\\,s_B}\\cdot E_B\\big)^{a} = \\big(g^{\\,b+m_B-m_B}\\big)^{a} = g^{\\,ab}", where: [["K", "the common key"], ["b, m_B", "the secrets of the other side. They cancel out or stay hidden"]] },
      { say: "For every other start $g'$ there is some $m'$ that gives the same $E_A$, so a commit rules out no password:", tex: "\\forall g'\\ \\exists m':\\quad g'^{-m'} = E_A", where: [["\\forall g'", "for every other start, that is, every other password"], ["\\exists m'", "there is a second secret that would explain the message"]] },
    ],
    code: `p, q = 2579, 1289                       # tiny numbers, only to follow the steps
g = pow(1234, 2, p)                      # the start. In WPA3 it comes from the password
a, ma, b, mb = 411, 313, 905, 696        # fresh secrets of both sides
sa, ea = (a + ma) % q, pow(g, q - ma, p) # commit of the access point
sb, eb = (b + mb) % q, pow(g, q - mb, p) # commit of the phone
print(pow(pow(g, sb, p) * eb % p, a, p) == pow(pow(g, sa, p) * ea % p, b, p))   # True`,
    detail: {
      use: ["In every new network, as soon as all devices can do it.", "On 6 GHz, where it is compulsory."],
      avoid: ["As an excuse for “12345678”. Common passwords can still be tried at the door.", "Alone, if you have important devices without WPA3."],
      mistakes: [
        { see: "An old printer no longer finds the network.", fix: "It knows only WPA2. Give it a separate network with WPA2, not the whole house." },
        { see: "Joining takes long on a small device.", fix: "The sums are heavier than in WPA2. A second or so is normal for a tiny processor." },
        { see: "A device joins at 5 GHz, but not at 6.", fix: "At 6 GHz the newer way of making the start, “hash to element”, is required. Look for an update." },
      ],
      compare: { head: ["Attacker has", "WPA2", "WPA3"], rows: [["a recording", "can guess at home", "has nothing"], ["the password, later", "reads old recordings", "does not"], ["the password, now", "can join", "can join"]] },
    },
    practice: ["Look at your router: the setting is often called “WPA3-Personal” or “SAE”. Phones since about 2019 and laptops since about 2020 can do it. Switch it on and watch for a week which devices are missing. These are the ones to replace or to put into a network of their own."],
    quiz: [
      { q: "An attacker recorded a WPA3 login and has a list of a million passwords. What can they do at home?", options: ["Test the whole list", "Nothing useful", "Read the traffic"], answer: 1, why: "Each password explains the recording. There is nothing to compare a guess with." },
      { q: "Somebody learns your WPA3 password today. Can they read what they recorded last month?", options: ["No, those keys came from secrets that no longer exist", "Yes, as with WPA2, the recording and password are enough", "Yes, if the recording includes the first login message"], answer: 0, why: "Forward secrecy. The random secrets were thrown away after the login." },
    ],
    deeper: ["Theory and practice differ. In 2019, the Dragonblood work showed that the first way of turning a password into a point took a different amount of time for different passwords, and this time could be measured. A listener with a stopwatch could test guesses after all. The newer way, “hash to element”, always takes the same time, and it is required on 6 GHz."],
  },
  {
    slug: "transition-mode", title: "Mixed mode: WPA2 and WPA3 together", chapter, minutes: 9, also: ["transition mode", "downgrade attack", "transition disable", "wpa2/wpa3 mixed", "wpa3 compatibility"],
    summary: "Why a network that offers both logins is often only as safe as the older one.",
    idea: {
      what: "Mixed mode means that a network accepts WPA2 and WPA3 with the same password, so that old and new devices can both join.",
      problem: "Your phone can do WPA3, your old television only WPA2. The router offers a setting for both. It sounds perfect: each takes the best it can. But who makes sure that your phone really takes the better one?",
      example: {
        say: "Three devices in a mixed network, and what somebody nearby gets from each:",
        table: { head: ["Device", "Uses", "A listener gets"], rows: [["new phone", "WPA3", "nothing"], ["old television", "WPA2", "a proof to guess with"], ["new phone at a copy that offers only WPA2", "WPA2", "a proof to guess with"]] },
        then: "The password is the same for all. If it is found through the television, the whole network is open. So the weakest device decides.",
      },
      words: [
        { term: "Transition mode", means: "the official name for mixed mode." },
        { term: "Downgrade", means: "somebody makes two sides use an older, weaker method than they could." },
        { term: "Transition disable", means: "a note from the network: do not use the old login here any more." },
      ],
    },
    intuition: [
      "A house gets a new front door with an excellent lock. For the grandparents, the old back door stays as it was. The same key opens both. Thieves do not even look at the new lock.",
      "And there is a second trick. Somebody puts up a door that looks like yours, with only the old lock. You put your key in, since you are used to both. **Mixed** means that you accept both, and that is what the trick needs.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Your phone", s: "accepts both", tone: "goal" }, { t: "False copy", s: "“I do only WPA2”", tone: "pos" }, { t: "Message 2", s: "with a proof", tone: "pos" }, { t: "Guessing at home", tone: "pos" }] }, say: "The copy does not need to know the password. It breaks off after the second message." },
    ],
    bench: "A phone joins a network. Choose what each side can do, and put up a false copy.",
    experiments: [
      { try: "Let a new phone join a mixed network.", set: { offer: "both", fresh: true, copy: false, lock: false }, see: "It uses WPA3. Nothing can be guessed. So far so good." },
      { try: "Put up a copy that offers only WPA2.", set: { offer: "both", fresh: true, copy: true, lock: false }, see: "The phone falls back to WPA2 and shows its proof. Now the password can be tested at home, as if there were no WPA3." },
      { try: "Let the network tell its devices to forget WPA2.", set: { offer: "both", fresh: true, copy: true, lock: true }, see: "The phone ignores the copy. The old television can still join the real network with WPA2, and stays the weak spot." },
      { try: "Offer only WPA3, and bring the old television.", set: { offer: "wpa3", fresh: false, copy: false, lock: false }, see: "It stays outside. That is the price of a network without a back door." },
    ],
    hood: [
      "**1. The access point lists both logins** in its beacon, WPA2 and SAE.",
      "**2. The device picks the best that it knows.**",
      "**3. It saves which logins it will accept** for this name. In mixed mode, that is both.",
      "**4. A false copy lists only WPA2.** For the device, this fits what it has saved.",
      "**5. After a WPA3 login, the real network can send “transition disable”.** The device then deletes WPA2 from its saved settings.",
      "**6. For devices that only know WPA2 nothing changes.**",
      "**About the bench.** The copy is always the stronger signal here, so a phone that accepts it goes there first.",
    ],
    maths: [
      { say: "The safety of a network with several ways in is that of the weakest one:", tex: "\\text{safety} = \\min(\\text{WPA2},\\ \\text{WPA3})", where: [["\\min", "the smaller of the two"]] },
      { say: "If each device leaves a usable proof with chance $q$ per day, the chance that at least one of $n$ does so in $d$ days is:", tex: "1 - (1-q)^{\\,n\\,d}", where: [["n", "devices that use WPA2"], ["d", "days that somebody listens"]] },
    ],
    code: `# hostapd.conf: mixed mode, and new devices are told to drop WPA2
wpa=2
wpa_key_mgmt=WPA-PSK SAE
ieee80211w=1                 # protected management frames: possible for old, required for SAE
sae_require_mfp=1
transition_disable=0x01      # devices with SAE delete WPA2 for this name
# Which login does a laptop use right now?
$ sudo wpa_cli status | grep key_mgmt
key_mgmt=SAE`,
    detail: {
      use: ["For the months in which you replace old devices.", "Together with “transition disable”, as soon as all access points can do WPA3."],
      avoid: ["As a final state. Plan a date for switching WPA2 off.", "With a weak password. In mixed mode it is as easy to guess as before."],
      mistakes: [
        { see: "“We have WPA3 now”, says the settings page.", fix: "Look whether it says WPA2/WPA3. Then count how many devices really use SAE." },
        { see: "One old device keeps the whole network in mixed mode.", fix: "Give it a network of its own, with another password and no access to the rest." },
        { see: "After “transition disable”, a laptop can't join at a friend's house with the same name and WPA2.", fix: "It has deleted WPA2 for this name. Forget the network and join again, and use names that are not the same everywhere." },
      ],
      compare: { head: ["Setting", "Old devices", "Password safe from guessing"], rows: [["Only WPA2", "yes", "no"], ["Mixed", "yes", "no"], ["Two networks", "yes, separately", "for the main one"], ["Only WPA3", "no", "yes"]] },
    },
    practice: ["The best way for a home with old devices is two names: the main network with only WPA3, and a second one with WPA2 and its own long password for the television, the printer and the plugs. Many routers call it a guest network. This also keeps cheap devices away from your computers."],
    quiz: [
      { q: "All your phones use WPA3, but the network is mixed. What does a false copy with WPA2 achieve?", options: ["Nothing, phones always take the best", "A phone may fall back and show a proof", "It copies the password from a phone"], answer: 1, why: "The phone takes the best that is offered. The copy offers only the old one." },
      { q: "What is the cleanest solution for one old device?", options: ["Mixed mode for all, so every device uses the same network", "A separate network with a password of its own", "No password, so the old device cannot hold others back"], answer: 1, why: "Then a guessed password opens only this small network." },
    ],
    deeper: ["Downgrading is an old pattern. TLS had the same trouble: attackers made browsers use a version from the nineties, until the old versions were removed. The lesson from it is that support for old methods is a risk even if hardly anybody uses them. A good protocol also lets both sides compare afterwards what was offered at the beginning. In WPA2 this check comes only in message 3, and the copy never sends one."],
  },
  {
    slug: "protected-frames", title: "Protected management frames", chapter, minutes: 9, also: ["pmf", "802.11w", "mfp", "deauthentication attack", "deauth", "sa query", "disassociation", "denial of service", "bip"],
    summary: "How a device tells a real goodbye from a forged one.",
    idea: {
      what: "Protected management frames are goodbyes and similar control messages that carry a proof, so that nobody can forge them.",
      problem: "Your data is encrypted with the best method. But the message “you are logged out, goodbye” was sent without any protection for twenty years. Anybody nearby could send it in the name of your access point. Your camera or your call was gone, again and again. Why did the encryption not help?",
      example: {
        say: "Two goodbyes reach your phone, both with the address of your access point as the sender:",
        table: { head: ["", "Without protection", "With protection"], rows: [["Real goodbye", "believed", "proof is right: believed"], ["Forged goodbye", "believed", "no proof: ignored"]] },
        then: "An address can be copied by anybody. A proof needs the key of your visit.",
      },
      words: [
        { term: "Management frame", means: "a message that runs the network: joining, leaving, changing." },
        { term: "Deauthentication", means: "the goodbye. Who gets it is out at once." },
        { term: "PMF", means: "short for protected management frames. In settings also 802.11w." },
        { term: "Jamming", means: "sending noise so that nobody understands anything." },
      ],
    },
    intuition: [
      "A letter comes: “Your contract is cancelled. Signed, your bank.” Without a signature that you can check, you would have to believe every such letter. Anybody with a printer could close your account.",
      "**Protected management frames** add the signature. The forged letters still arrive, but they go into the bin. What they can't stop is somebody who blocks your letterbox altogether.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Goodbye arrives", tone: "neg" }, { t: "Check the proof", s: "with the key of this visit" }, { t: "Right: leave", tone: "goal" }] }, say: "If the proof is missing or wrong, the message is dropped, and the connection goes on." },
    ],
    bench: "A call of one minute. Red dots are forged goodbyes from somebody nearby.",
    experiments: [
      { try: "No protection, and a forged goodbye every 10 seconds.", set: { shield: "off", able: true, every: 10, noise: false }, see: "The call works for 45 of 60 seconds. Every goodbye throws the device out for 3 seconds." },
      { try: "Send them every 3 seconds.", set: { shield: "off", able: true, every: 3, noise: false }, see: "3 seconds of 60. The device has hardly come back when it is thrown out again. A cheap little transmitter is enough for this." },
      { try: "Switch the protection on.", set: { shield: "can", able: true, every: 3, noise: false }, see: "All 60 seconds. The goodbyes still come, 19 of them, and none is believed." },
      { try: "Now somebody sends pure noise.", set: { shield: "must", able: true, every: 3, noise: true }, see: "Nothing works. No proof helps against noise. But a jammer has to send all the time, so it can be found, and it is forbidden." },
    ],
    hood: [
      "**1. In the beacon, the access point says** whether it can protect these frames, or demands it.",
      "**2. While joining, the device says the same.** If one demands it and the other can't, the device stays outside.",
      "**3. In the four-way handshake, keys for it are handed over.** One is for messages to everybody.",
      "**4. Goodbyes to one device are encrypted** like data. Those to everybody carry a check value.",
      "**5. The receiver tests them** and drops what does not fit.",
      "**6. Before joining there are no keys yet.** Beacons and the first messages stay unprotected.",
      "**About the bench.** Coming back always takes 3 seconds here. Real devices need from a tenth of a second to several seconds.",
    ],
    maths: [
      { say: "Without protection, with a forged goodbye every $T$ seconds and $r$ seconds for coming back, you are connected for:", tex: "1 - \\frac{r}{T}", where: [["r", "seconds until the device is back, here 3"], ["T", "seconds between two forged goodbyes. With T = 10, about 70% if it goes on for long"]] },
      { say: "The chance to guess a check value of 128 bits by luck:", tex: "2^{-128} \\approx 3\\cdot 10^{-39}", where: [["128", "the length of the check value in bits"]] },
    ],
    code: `# hostapd.conf
ieee80211w=1        # 0 = off, 1 = if the device can, 2 = required (WPA3 needs 2, mixed mode 1)
# Does the connection of this laptop use it?
$ sudo wpa_cli status | grep pmf
pmf=1
# Goodbyes on the air of your own network, with a card in monitor mode:
$ sudo tcpdump -i mon0 -e 'type mgt subtype deauth'`,
    detail: {
      use: ["Always “if possible”, and “required” as soon as all devices can do it.", "For cameras and alarm systems over Wi-Fi. A cable is better still."],
      avoid: ["“Required” with devices from before about 2014. Many can't join then.", "Relying on it against jamming."],
      mistakes: [
        { see: "A device can't join, and the log says “management frame protection”.", fix: "One side demands it, and the other can't do it. Set the access point to 1." },
        { see: "All devices drop out at the same moment, several times.", fix: "Look for goodbyes on the air. If they carry your access point's address and its own log has none, they are forged." },
        { see: "A single device is thrown out all the time.", fix: "Usually this is no attack but a weak signal or a sleeping device. Read the reason in the log first." },
      ],
      compare: { head: ["Attack", "PMF helps", "What else"], rows: [["Forged goodbye", "yes", "–"], ["False access point", "no", "check certificates"], ["Jamming", "no", "a cable, or find the source"]] },
    },
    practice: ["Forged goodbyes were used for more than annoying people. Thrown out, a phone joins again, and that gives a fresh handshake to record. So PMF also takes a tool away from those who guess passwords. In WPA3 it is compulsory, and on 6 GHz as well."],
    quiz: [
      { q: "Why could anybody forge a goodbye before?", options: ["The encryption was too weak for it", "It carried only an address, and addresses can be copied", "Goodbyes were never sent before PMF"], answer: 1, why: "Encryption covered only data. The goodbye had no protection at all." },
      { q: "Which attack does PMF not stop?", options: ["Noise on the whole channel", "A forged goodbye", "A forged “change to another channel”"], answer: 0, why: "Noise is no message. There is nothing to check." },
    ],
    deeper: ["What if the access point restarts and has forgotten the keys? The phone tries to go on, and the access point says goodbye without a proof, since it has none. A strict phone would then hang for a long time. So there is a question: “Are you still there?” (**SA query**), protected by the key. If no proper answer comes within a second or so, the connection is over. Newer networks also protect beacons after joining, so that nobody can forge a change of channel."],
  },
];
