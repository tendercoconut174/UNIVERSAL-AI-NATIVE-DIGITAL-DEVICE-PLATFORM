import type { Lesson } from "../../../types.ts";

const chapter = "A password for all: WPA2";

export const PASSWORDS: Lesson[] = [
  {
    slug: "wpa2-handshake", title: "WPA2: the four-way handshake", chapter, minutes: 13, also: ["psk", "pmk", "ptk", "mic", "nonce", "pbkdf2", "802.11i", "wifi password", "4-way handshake", "wpa2-personal", "wps"],
    summary: "How a phone and an access point agree on secret keys when you join.",
    idea: {
      what: "WPA2 is the most common protection for Wi-Fi. When you join, four short messages prove that both sides know the password, without anybody saying it.",
      problem: "You type the Wi-Fi password into your phone. The phone must now show the router that it is right. But everybody nearby can hear every message. If the phone simply sent the password, all of them would have it. How do you prove that you know something without saying it?",
      example: {
        say: "Try it with small numbers. The secret is 7, and the rule is: both numbers times the secret.",
        table: { head: ["Step", "Said aloud", "Kept quiet"], rows: [["Router", "my number is 48", "secret 7"], ["Phone", "my number is 15, my result is 5,040", "48 × 15 × 7"], ["Router", "right, mine too", "does the same sum"]] },
        then: "The secret was never said. But with such an easy rule, a listener divides 5,040 by 48 and by 15 and has it. So WPA2 uses a rule that can't be undone. Then only guessing is left.",
      },
      words: [
        { term: "Nonce", means: "a random number that is used only once." },
        { term: "Master key", means: "the password, stirred together with the name of the network 4,096 times." },
        { term: "Session key", means: "the key for this one visit. It encrypts your data." },
        { term: "Proof (MIC)", means: "a check value that only somebody with the right key can work out." },
      ],
    },
    intuition: [
      "Two people want to check that they know the same secret, in a room full of listeners. One says: “Take my number 48 and your number 15, stir in the secret, and tell me the result.” The other does the same sum. If the results agree, both know the secret. The listeners have heard only two numbers and a result.",
      "The **four-way handshake** does this. Both sides also get a fresh key for this visit out of it. But a listener who guesses the secret can do the same sum at home, and check the guess against the result.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Password + network name", s: "4,096 rounds", tone: "neg" }, { t: "Master key" }, { t: "+ two random numbers", s: "+ both addresses", tone: "pos" }, { t: "Key of this visit", tone: "goal" }] }, say: "The slow first step happens once. The rest is new for every visit." },
    ],
    bench: "A complete handshake for a made-up café, with the real sums. Change a letter of the password on the phone.",
    experiments: [
      { try: "Get one letter wrong.", set: { ap: "mangomango", phone: "mangomangi", ssid: "Mango Cafe", visit: 1, playing: false }, see: "The key at the phone is completely different, not just a little. The access point sees a wrong proof and sends no message 3. It cannot tell how close the guess was." },
      { try: "Come back for a second visit.", set: { ap: "mangomango", phone: "mangomango", ssid: "Mango Cafe", visit: 2, playing: false }, see: "The password is the same, but the random numbers are new, and so are the keys. Yesterday's recording does not help to read today's traffic by itself." },
      { try: "Let the listener guess against a common password.", set: { ap: "mangomango", phone: "mangomango", ssid: "Mango Cafe", visit: 1, playing: true }, see: "“mangomango” is on the list and is found at the fifth try. The access point was never asked, so it could not slow the guessing down." },
      { try: "Choose four unrelated words and let the listener guess again.", set: { ap: "copper violin after monsoon", phone: "copper violin after monsoon", ssid: "Mango Cafe", visit: 1, playing: true }, see: "It is not on any list, and trying all texts of this length would take longer than the universe is old. The weak spot is not the handshake. It is the password." },
    ],
    hood: [
      "**1. Both sides work out the master key** from the password and the network name. It is slow on purpose.",
      "**2. Message 1:** the access point sends its random number.",
      "**3. The phone draws its own number.** From the master key, both numbers and both addresses it makes the session key.",
      "**4. Message 2:** the phone sends its number, and a proof made with the session key.",
      "**5. The access point does the same sum** and compares the proof. If it is wrong, it says no more.",
      "**6. Message 3:** the access point shows its own proof, and sends the key for messages to everybody, encrypted.",
      "**7. Message 4:** the phone confirms. From now on all data is encrypted.",
      "**About the bench.** Your browser really calculates PBKDF2 with 4,096 rounds of HMAC-SHA1, as an access point does. The results agree with the test values printed in the standard.",
    ],
    maths: [
      { say: "The master key. The name of the network is stirred in, and 4,096 rounds make each guess expensive:", tex: "PMK = \\text{PBKDF2}(\\text{password},\\ \\text{name},\\ 4096)", where: [["\\text{PBKDF2}", "a function that stirs again and again, so that each guess costs time"], ["4096", "the number of rounds"]] },
      { say: "The key of the visit, from the master key, both addresses $A$ and both random numbers $N$:", tex: "PTK = \\text{PRF}(PMK,\\ A_1, A_2, N_1, N_2)", where: [["A_1, A_2", "the MAC addresses of both sides"], ["N_1, N_2", "both random numbers"], ["\\text{PRF}", "stirs all of it into a key"]] },
      { say: "The proof is a keyed sum over the message:", tex: "MIC = \\text{HMAC}(PTK,\\ \\text{message})", where: [["\\text{HMAC}", "a check sum that needs a key"]] },
    ],
    code: `import hashlib
name, password = b"IEEE", b"password"
print(hashlib.pbkdf2_hmac("sha1", password, name, 4096, 32).hex())
# f42c6fc52df0ebef9ebb4b90b38a5f902e83fe1b135a70e23aed762e9710a12e
# The same value is printed in the standard, so this is a real master key.`,
    detail: {
      use: ["At home and in small places with devices that do not know WPA3.", "With a long, random password."],
      avoid: ["Where people come and go. Everybody who knows the password keeps it.", "If all your devices can do WPA3."],
      mistakes: [
        { see: "The log says “4-way handshake failed” or “pre-shared key may be incorrect”.", fix: "The password is wrong. The access point stops after message 2." },
        { see: "The password is right, but only one device fails.", fix: "Let it forget the network and join again. It has often saved an old password." },
        { see: "WPS is on, for joining at the push of a button.", fix: "Switch off WPS with a PIN. Its eight digits are checked in two halves, so about 11,000 tries are enough, whatever your password is." },
      ],
      compare: { head: ["", "WPA2", "WPA3"], rows: [["A recording helps to guess", "yes", "no"], ["Old recordings stay safe", "no", "yes"], ["Since", "2004", "2018"]] },
    },
    practice: ["Because the network name is stirred in, lists of finished keys have to be made for each name separately. For names such as “linksys” or “default”, somebody has already done it. So change the name that the router came with, and take four or five random words as a password.", "Only test networks that belong to you, or whose owner agreed in writing."],
    quiz: [
      { q: "What does a listener need to try passwords at home?", options: ["The first two messages and the name of the network", "The master key, which the access point sends in the clear", "A connection to the access point that stays up all night"], answer: 0, why: "These hold both random numbers and a proof to compare with." },
      { q: "Everybody in the café has the same password. Do they have the same session key?", options: ["Yes, the same password always makes the same session key", "No, the random numbers and addresses differ", "Yes, unless the café changes the password every day"], answer: 1, why: "But somebody who knows the password and recorded your handshake can work out yours. WPA3 closes this gap." },
    ],
    deeper: ["In 2017, the **KRACK** attack showed that message 3 could be sent to the phone a second time. The phone then set its key again and started its packet counter from the beginning. The password stayed safe, but packets could be read. The next lessons show why a repeated counter is so bad. Updates fixed it by never setting a key twice. The sums were right. The mistake was in the order of the steps, which is where most protocols fail."],
  },
  {
    slug: "password-guessing", title: "Guessing Wi-Fi passwords, and what stops it", chapter, minutes: 10, also: ["brute force", "dictionary attack", "offline attack", "entropy", "diceware", "passphrase", "hashcat", "password strength"],
    summary: "How long a password holds against somebody who tries millions a second.",
    idea: {
      what: "Guessing means trying one password after another until one fits. How long that takes depends on how many there are, and on how many can be tried per second.",
      problem: "Somebody sat in front of your house for a minute and recorded your phone joining the Wi-Fi. Now they are at home with a fast computer. Nobody can slow them down, and nobody sees them. Your password is all that is left between them and your network. Is it good enough?",
      example: {
        say: "A graphics card tries about a million passwords per second. How many are there of each kind?",
        table: { head: ["Password", "How many", "Trying all"], rows: [["8 digits", "100 million", "2 minutes"], ["8 small letters", "209 billion", "2 days"], ["10 small letters", "10 to the 14", "4 years"], ["4 random words", "about 4,000 trillion", "116 years"]] },
        then: "This only counts if the password was chosen at random. “sunshine” has 8 letters, but it stands near the top of every list and falls within a second.",
      },
      words: [
        { term: "At home (offline)", means: "guessing on a recording, as fast as the computer can." },
        { term: "At the door (online)", means: "asking the access point each time. It is slow, and it can be noticed." },
        { term: "Bits", means: "a measure for how many there are. One bit more doubles the number." },
        { term: "Word list", means: "passwords that people really use, from old leaks. They are tried first." },
      ],
    },
    intuition: [
      "A lock with three dials has 1,000 numbers. A thief who turns one per second needs a quarter of an hour. With six dials it is a million, and eleven days. Each dial makes it ten times longer.",
      "Now the thief brings a thousand helpers. Three more dials undo that. **Guessing** gets faster only by buying more computers, one by one. Your password gets better with each sign by multiplying. That is why length wins.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "8 digits", v: 27, tone: "pos", note: "27 bits" }, { t: "8 small letters", v: 38, tone: "pos", note: "38 bits" }, { t: "8 of all signs", v: 52, tone: "neg", note: "52 bits" }, { t: "4 random words", v: 52, tone: "neg", note: "52 bits" }, { t: "6 random words", v: 78, tone: "goal", note: "78 bits" }] }, say: "Four words are as good as eight wild signs, and you can remember them." },
    ],
    bench: "How long it takes to try all passwords of a kind. Each step on the scale is ten times as long, up to the age of the universe and beyond.",
    experiments: [
      { try: "Take 8 digits, such as a date of birth.", set: { kind: "digits", chars: 8, words: 4, home: true, cards: "1" }, see: "2 minutes for all of them. A real date of birth is found even faster, as there are only some 30,000." },
      { try: "Take 8 signs of all kinds, against 10,000 cards.", set: { kind: "all", chars: 8, words: 4, home: true, cards: "10000" }, see: "7 days. It looks wild, but it is too short against somebody with money." },
      { try: "Take 6 random words against the same attacker.", set: { kind: "words", chars: 8, words: 6, home: true, cards: "10000" }, see: "About 700 thousand years. And you can still say it on the phone." },
      { try: "Go back to 8 digits, but make the attacker ask at the door.", set: { kind: "digits", chars: 8, words: 4, home: false, cards: "10000" }, see: "116 days instead of minutes, and 10,000 cards do not help. This is what WPA3 changes. It rescues weak passwords for a while, but does not make them good." },
    ],
    hood: [
      "**1. The attacker records the first two messages** of somebody joining. They contain both random numbers and a proof.",
      "**2. They take a password from the list** and stir it with the network name, 4,096 times.",
      "**3. They make the session key** from it and the proof for message 2.",
      "**4. They compare.** If it is the same, the password is found. If not, they take the next one.",
      "**5. The order matters.** First come leaked passwords, then words with a year or an exclamation mark, then everything of a certain length.",
      "This is why “Summer2024!” is weak, although it has all kinds of signs. Its pattern is known.",
      "**About the bench.** It counts passwords drawn at random. A card tries a million per second, which is about what a fast one does for WPA2. At the door it allows ten per second.",
    ],
    maths: [
      { say: "With $a$ signs to choose from and length $\\ell$ there are:", tex: "a^{\\ell}", where: [["a", "10 digits, 26 letters, 94 signs, or 7,776 words"], ["\\ell", "how many signs or words"]] },
      { say: "In bits, the lengths simply add up:", tex: "\\text{bits} = \\ell\\cdot\\log_2 a", where: [["\\log_2 a", "bits for each sign: 3.3 for a digit, 4.7 for a letter, 12.9 for a word"]] },
      { say: "On average, the attacker needs half of all tries:", tex: "t = \\frac{a^{\\ell}}{2\\,v}", where: [["v", "guesses per second"]] },
    ],
    code: `import math, secrets
words = open("words.txt").read().split()        # any list with a few thousand words
password = "-".join(secrets.choice(words) for _ in range(5))
print(password, round(5 * math.log2(len(words))), "bits")
# secrets, not random: the numbers of random can be predicted`,
    detail: {
      use: ["To decide how long a password has to be.", "To judge a rule such as “at least one capital letter”. Length brings more."],
      avoid: ["As a measure for passwords that people made up. They are far weaker than the count suggests.", "On networks that are not yours."],
      mistakes: [
        { see: "The password is the name of the café and the year.", fix: "It will be among the first thousand tries. Draw words at random." },
        { see: "The router came with 8 digits as a password.", fix: "Change it today. All of them can be tried within minutes." },
        { see: "A password checker on the web says “very strong”.", fix: "It counts signs and does not know the lists. And you have just told it your password." },
      ],
      compare: { head: ["Password", "Easy to say", "Against 10,000 cards"], rows: [["8 of all signs", "no", "7 days"], ["4 random words", "yes", "4 days"], ["5 random words", "yes", "90 years"], ["6 random words", "yes", "700 thousand years"]] },
    },
    practice: ["For a Wi-Fi password, five random words are a good measure. You type it once per device. Nobody has to type it at all if you show a QR code: phones can make one from a saved network. Changing a good password every few months brings nothing. Change it when somebody who should no longer have it knows it."],
    quiz: [
      { q: "What makes a password of random letters stronger?", options: ["Two more random letters", "A computer that is twice as slow at the attacker", "A capital letter at the start of it"], answer: 0, why: "Two letters multiply the number by 676. The slow computer only doubles the time." },
      { q: "Why does WPA3 help even with a weak password?", options: ["It makes the password longer", "Each guess has to go to the access point", "It hides the name of the network"], answer: 1, why: "A recording is no use for guessing, so there are no millions per second." },
    ],
    deeper: ["Some access points make it even easier. To speed up roaming, they send a value called **PMKID** in the first message, and guesses can be tested against it. Then nobody has to join while the attacker is listening. The defence is the same: a password that holds. For the choice of words, people roll five dice per word and look it up in a list of 7,776 (**Diceware**). The list is public, and that does no harm. The safety is in the dice."],
  },
  {
    slug: "wifi-encryption", title: "Encryption on the air: WEP, TKIP and AES", chapter, minutes: 11, also: ["wep", "tkip", "ccmp", "gcmp", "aes", "key stream", "stream cipher", "nonce reuse", "krack", "rc4", "counter mode", "wpa"],
    summary: "How packets are hidden, and why a counter must never be used twice.",
    idea: {
      what: "Encryption here means that each packet is mixed with a stream of random-looking bytes. Whoever has the key can make the same stream and take it away again.",
      problem: "Your phone now has a key. The first protection for Wi-Fi, WEP, had a key too, and still it could be broken in minutes. In 2017 even WPA2 could be read for a while, without anybody finding the key. How can encryption fail if the key is safe?",
      example: {
        say: "Take digits, and mix by adding without carrying. The stream is 5 8 3:",
        table: { head: ["", "Text", "Stream", "On the air"], rows: [["Packet 1", "1 2 3", "5 8 3", "6 0 6"], ["Packet 2", "4 4 4", "5 8 3", "9 2 7"]] },
        then: "Somebody knows packet 1, because every connection begins with it. 6 0 6 minus 1 2 3 gives 5 8 3. Now they subtract the same from packet 2 and read 4 4 4. The key was never needed. The mistake was to use the stream twice.",
      },
      words: [
        { term: "Key stream", means: "bytes that look random and are made from a key and a counter." },
        { term: "Counter", means: "goes up by one for each packet, so that each has a stream of its own." },
        { term: "AES", means: "the method that makes the stream today. No useful attack on it is known." },
        { term: "Check value", means: "shows whether somebody has changed the packet on the way." },
      ],
    },
    intuition: [
      "Think of a pad of paper with random numbers, one page for each message. You and your friend have the same pad. Whoever finds a message without the pad sees only random numbers.",
      "If you use a page twice, two messages have the same numbers on top. Lay one over the other, and the numbers cancel out. What is left is one message on top of the other, and people can solve that. The **encryption** itself was perfect. You only took the wrong page.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Key + counter 1", tone: "neg" }, { t: "Stream 1", s: "for packet 1", tone: "goal" }] }, say: "The next packet has counter 2 and a completely different stream." },
      { d: { kind: "tokens", rows: [{ name: "text", items: [{ t: "H", tone: "goal" }, { t: "e", tone: "goal" }, { t: "y", tone: "goal" }] }, { name: "stream", items: [{ t: "9c" }, { t: "41" }, { t: "e7" }] }, { name: "on the air", items: [{ t: "d4", tone: "neg" }, { t: "24", tone: "neg" }, { t: "9e", tone: "neg" }] }] }, say: "Mixing means XOR: bits that are equal become 0, and different ones become 1. Mix again, and the text is back." },
    ],
    bench: "Two messages under one key. The listener knows the first and has recorded both. The lab really encrypts them.",
    experiments: [
      { try: "Give each message its own counter.", set: { one: "GET /index.html HTTP", two: "my PIN is 4071", same: false }, see: "The listener gets a muddle. One letter fits by chance." },
      { try: "Use the same counter for both.", set: { one: "GET /index.html HTTP", two: "my PIN is 4071", same: true }, see: "14 of 14 letters. The PIN is readable, and the key is still secret." },
      { try: "Let the listener know only a short piece of message 1.", set: { one: "GET /", two: "my PIN is 4071", same: true }, see: "Only the first 5 letters can be read. They can read as far as they know the other message." },
    ],
    hood: [
      "**1. The sender raises its counter by one** and writes it into the packet, in the clear.",
      "**2. AES makes a stream** from the session key, the sender's address and this counter.",
      "**3. Text and stream are mixed** bit by bit.",
      "**4. A check value is added** that depends on the key and on the whole packet.",
      "**5. The receiver makes the same stream**, takes it away and tests the check value.",
      "**6. It accepts only counters that are larger than the last one.** So an old packet can't be sent a second time.",
      "**About the bench.** The stream here is made with HMAC-SHA1 instead of AES. That changes nothing about what you see.",
    ],
    maths: [
      { say: "Encrypting and decrypting are the same step:", tex: "C = T \\oplus S,\\qquad C \\oplus S = T", where: [["T", "the text"], ["S", "the stream"], ["\\oplus", "XOR: 1 if the two bits differ"]] },
      { say: "If two packets have the same stream, it cancels out:", tex: "C_1 \\oplus C_2 = T_1 \\oplus T_2", where: [["C_1, C_2", "what everybody can hear"], ["T_1, T_2", "the two texts. If one is known, the other follows"]] },
      { say: "WEP's counter had only 24 bits, so the streams ran out:", tex: "2^{24} \\approx 16.8\\ \\text{million packets}", where: [["2^{24}", "at 1,000 packets per second, that is less than five hours"]] },
    ],
    code: `import secrets
mix = lambda a, b: bytes(x ^ y for x, y in zip(a, b))
stream = secrets.token_bytes(32)
one, two = b"GET /index.html HTTP", b"my PIN is 4071"
c1, c2 = mix(one, stream), mix(two, stream)      # the mistake: one stream for both
print(mix(mix(c1, c2), one))                     # b'my PIN is 4071'`,
    detail: {
      use: ["AES (CCMP) or GCMP, in every network.", "The thought about counters wherever you encrypt something yourself."],
      avoid: ["WEP and TKIP. Both are broken or outdated.", "Encryption that you made up. Use a finished library."],
      mistakes: [
        { see: "Your Wi-Fi never gets faster than 54 Mbit/s.", fix: "Look for WEP or TKIP in the settings. With these, Wi-Fi 4 and newer do not allow their high speeds. Choose AES only." },
        { see: "The router offers “WPA/WPA2 mixed”.", fix: "That switches TKIP on for old devices. Take WPA2 with AES, or WPA2 with WPA3." },
        { see: "“My Wi-Fi is encrypted, so everything is.”", fix: "Only up to the access point. Behind it, your data travels on without this layer. TLS covers the whole way." },
      ],
      compare: { head: ["Method", "Year", "Today"], rows: [["WEP", "1997", "broken in minutes"], ["TKIP (WPA)", "2003", "outdated"], ["AES-CCMP (WPA2)", "2004", "good"], ["GCMP-256 (WPA3)", "since Wi-Fi 5", "good, and faster"]] },
    },
    practice: ["Look into the settings of an old router at your family's or friends' home. If the choice says WEP, WPA or TKIP, change it. If a device does not come back after that, it is over 15 years old, and it is a risk for all others."],
    quiz: [
      { q: "The key is secret, but the same counter was used twice. What can a listener do?", options: ["Work out the key from the two messages and the counter", "Read one message if they know the other", "Nothing, the key is still secret and protects both"], answer: 1, why: "The stream cancels out. The key itself stays hidden." },
      { q: "The counter is sent in the clear. Is that a problem?", options: ["Yes, it must be secret too", "No, it only must never repeat", "Yes, it reveals the stream"], answer: 1, why: "Without the key, nobody can make the stream from it." },
    ],
    deeper: ["Now KRACK makes sense: the phone was made to set its key again, and with it the counter went back to the start. The next packets used the same streams as the first ones. Newer methods are built so that a repeated counter does less harm (AES-GCM-SIV). In Wi-Fi, the cure was simply not to set the same key twice."],
  },
];
