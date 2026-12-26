import type { Lesson } from "../../types.ts";

export const security: Lesson[] = [
  {
    slug: "wpa2-handshake", title: "WPA2: the four-way handshake", minutes: 12, also: ["psk", "pmk", "ptk", "mic", "nonce", "pbkdf2", "802.11i", "wifi password", "4-way handshake", "wpa2-personal"],
    summary: "Watch a phone prove that it knows the password without ever saying it, and find the weak spot.",
    intuition: [
      "Two people want to check that they know the same secret, in a room full of listeners. One says: “Take my number 48 and your number 15, stir in the secret, and tell me the result.” The other does the same sum. If the results agree, both know the secret. The listeners have heard only two numbers and a result.",
      "The **four-way handshake** does this. Both sides also get a fresh key for this visit out of it. But a listener who guesses the secret can do the same sum at home, and check the guess against the result.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Password + network name", s: "4,096 rounds", tone: "neg" }, { t: "Master key" }, { t: "+ two random numbers", s: "+ both addresses", tone: "pos" }, { t: "Key of this visit", tone: "goal" }] }, say: "The slow first step happens once. The rest is new for every visit." },
    ],
    maths: [
      { say: "The master key. The name of the network is stirred in, and 4,096 rounds make each guess expensive:", tex: "PMK = \\text{PBKDF2}(\\text{password},\\ \\text{name},\\ 4096)" },
      { say: "The key of the visit, from the master key, both addresses $A$ and both random numbers $N$:", tex: "PTK = \\text{PRF}(PMK,\\ A_1, A_2, N_1, N_2)" },
      { say: "The proof is a keyed sum over the message:", tex: "MIC = \\text{HMAC}(PTK,\\ \\text{message})" },
      { say: "With $a$ different characters, a password of length $\\ell$ is one of:", tex: "a^{\\ell}" },
    ],
    bench: "A complete handshake for a made-up café, with the real sums. Change a letter of the password on the phone.",
    experiments: [
      { try: "Get one letter wrong.", set: { ap: "mangomango", phone: "mangomangi", ssid: "Mango Cafe", visit: 1, playing: false }, see: "The key at the phone is completely different, not just a little. The access point sees a wrong proof and sends no message 3. It cannot tell how close the guess was." },
      { try: "Come back for a second visit.", set: { ap: "mangomango", phone: "mangomango", ssid: "Mango Cafe", visit: 2, playing: false }, see: "The password is the same, but the random numbers are new, and so are the keys. Yesterday's recording does not help to read today's traffic by itself." },
      { try: "Let the listener guess against a common password.", set: { ap: "mangomango", phone: "mangomango", ssid: "Mango Cafe", visit: 1, playing: true }, see: "“mangomango” is on the list and is found at the fifth try. The access point was never asked, so it could not slow the guessing down." },
      { try: "Choose four unrelated words and let the listener guess again.", set: { ap: "copper violin after monsoon", phone: "copper violin after monsoon", ssid: "Mango Cafe", visit: 1, playing: true }, see: "It is not on any list, and trying all texts of this length would take longer than the universe is old. The weak spot is not the handshake. It is the password." },
    ],
    hood: [
      "Your browser really calculates PBKDF2 with 4,096 rounds of HMAC-SHA1 here, as an access point does. This is why a guess takes a moment. The results agree with the test values that are printed in the standard. A graphics card manages about a million guesses a second.",
      "Because the name of the network is stirred in, lists of finished keys must be made for each name separately. For names such as “linksys” or “default” somebody has already done it.",
    ],
    practice: ["Use a long password for your Wi-Fi, four or five random words, and change the name that the router came with. In companies everybody signs in with an account of their own (WPA2-Enterprise, 802.1X), so there is no shared password that could leak.", "Only test networks that belong to you, or whose owner agreed in writing."],
    quiz: [
      { q: "What does a listener need to try passwords at home?", options: ["The first two messages and the name of the network", "The master key", "A connection to the access point"], answer: 0, why: "These hold both random numbers and a proof to compare with." },
      { q: "Everybody in the café has the same password. Do they have the same session key?", options: ["Yes", "No, the random numbers and addresses differ"], answer: 1, why: "But somebody who knows the password and recorded your handshake can work out yours. WPA3 closes this gap." },
    ],
    deeper: ["In 2017, the KRACK attack showed that message 3 could be replayed. The phone then set its key again and started the packet counter from zero, which reuses the key stream. The password stayed safe, but packets could be read. Updates fixed it by not setting a key twice. The sums were right. The mistake was in the order of steps, which is where most protocols fail."],
  },
  {
    slug: "wpa3-sae", title: "WPA3: a password nobody can test", minutes: 12, also: ["sae", "dragonfly", "simultaneous authentication of equals", "forward secrecy", "zero knowledge", "wpa3-personal", "diffie-hellman", "pmf"],
    summary: "See why a recording of a WPA3 login fits every password equally well.",
    intuition: [
      "Two people each mix a colour from a shared secret colour and a private one of their own, and swap the mixtures across the room. Each adds their private colour again. Both end up with the same shade. The listeners saw two mixtures, but they cannot take them apart.",
      "**SAE**, the login of WPA3, does this with numbers. The password picks the starting colour. Whoever starts from another one gets another result. And here is the trick: for a listener, each password explains the mixtures equally well.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Password", tone: "neg" }, { t: "Starting element", s: "never sent" }, { t: "Commit", s: "mixed with fresh secrets", tone: "pos" }, { t: "Same key on both sides", tone: "goal" }] }, say: "Only the commits travel through the air, and they are different at every login." },
    ],
    maths: [
      { say: "Multiplying a number $g$ by itself, modulo a prime $p$, is easy to do and hard to undo. The password picks the start $g$. Each side draws two secrets, $a$ and $m$, and sends:", tex: "s_A = a + m,\\qquad E_A = g^{-m}" },
      { say: "With its own secret $a$, a side works out from the other's commit:", tex: "K = \\big(g^{\\,s_B}\\cdot E_B\\big)^{a} = \\big(g^{\\,b+m_B-m_B}\\big)^{a} = g^{\\,ab}" },
      { say: "For every other start $g'$ there is some $m'$ that gives the same $E_A$, so a commit rules out no password:", tex: "\\forall g'\\ \\exists m':\\quad g'^{-m'} = E_A" },
    ],
    bench: "SAE in a tiny group, so that you can follow the numbers. Move a secret or change a password.",
    experiments: [
      { try: "Log in with the right password.", set: { ap: "mangomango", phone: "mangomango", a: 411, b: 905, guess: "sunshine" }, see: "Both sides reach the same key, although neither secret and no password was sent. Compare the numbers under the arrows." },
      { try: "Get one letter wrong on the phone.", set: { ap: "mangomango", phone: "mangomangi", a: 411, b: 905, guess: "sunshine" }, see: "The starting elements differ, and so do the keys. The confirm messages do not fit, and the phone is refused." },
      { try: "Guess the right password as the listener.", set: { ap: "mangomango", phone: "mangomango", a: 411, b: 905, guess: "mangomango" }, see: "It explains the commit, but “sunshine” did that too. The recording cannot tell the right password from a wrong one. To test a guess, an attacker has to talk to the access point, once for each guess." },
      { try: "Move the secret of the phone.", set: { ap: "mangomango", phone: "mangomango", a: 411, b: 300, guess: "sunshine" }, see: "Every login gives a new key that does not depend on the password alone. If the password becomes known next year, today's recordings stay unreadable. This is called **forward secrecy**." },
    ],
    hood: [
      "The bench uses the prime 2,579 and a group of 1,289 elements. A computer tries all secrets of such a small group in no time, so the numbers here protect nothing. Real WPA3 uses points on an elliptic curve with about $2^{256}$ elements, and the same equations.",
      "An access point can count how many guesses come in and slow them down. This is why SAE turns a weak password from a disaster into a smaller problem. It does not make “12345678” a good idea.",
    ],
    practice: ["Many routers offer a mixed mode for WPA2 and WPA3, so that old devices still get in. The password is then only as safe as with WPA2, because an attacker can wait for an old device or pretend that only WPA2 is there. If all your devices can do it, choose WPA3 alone."],
    quiz: [
      { q: "An attacker recorded a WPA3 login and has a list of a million passwords. What can they do at home?", options: ["Test the whole list", "Nothing useful", "Read the traffic"], answer: 1, why: "Each password explains the recording. There is nothing to compare a guess with." },
      { q: "Somebody learns your WPA3 password today. Can they read what they recorded last month?", options: ["No, those keys came from secrets that no longer exist", "Yes, as with WPA2"], answer: 0, why: "Forward secrecy. The random secrets were thrown away after the login." },
    ],
    deeper: ["Theory and practice differ. In 2019, the Dragonblood work showed that the first way of turning a password into a point took a different amount of time for different passwords, and this time could be measured. A listener with a stopwatch could test guesses after all. The newer way, “hash to element”, always takes the same time, and it is required on 6 GHz."],
  },
];
