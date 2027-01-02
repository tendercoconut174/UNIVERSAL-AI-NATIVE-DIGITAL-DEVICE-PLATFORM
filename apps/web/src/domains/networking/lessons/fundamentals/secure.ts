import type { Lesson } from "../../../types.ts";

const chapter = "HTTPS";

export const SECURE: Lesson[] = [
  {
    slug: "tls", title: "TLS and HTTPS", chapter, minutes: 13, also: ["https", "ssl", "public key", "diffie-hellman", "tls handshake", "key exchange", "forward secrecy", "post-quantum", "man in the middle", "encryption", "encrypted client hello"],
    summary: "How a connection is encrypted, and how you know who is on the other side.",
    idea: {
      what: "TLS is the method that encrypts a connection and checks who is at the other end. HTTPS is the web running over TLS.",
      problem: "You type a password in a café. It passes through the café's router and ten others. To encrypt it, you and the server need a common secret. But you have never met, and everything you send to agree on one can be read by all of them.",
      example: {
        say: "Everybody may know the numbers 3 and 17. Each side picks a secret and sends only a remainder:",
        table: { head: ["", "Browser", "Server"], rows: [["Secret, never sent", "4", "6"], ["Sends", "3⁴ mod 17 = 13", "3⁶ mod 17 = 15"], ["Calculates", "15⁴ mod 17 = 16", "13⁶ mod 17 = 16"]] },
        then: "Both have 16, and 16 was never sent. With real numbers of 77 digits, a listener who saw 13 and 15 could not find it out.",
      },
      words: [
        { term: "Key", means: "a secret number that locks and unlocks the data." },
        { term: "mod", means: "the remainder after dividing: 81 mod 17 = 13." },
        { term: "Certificate", means: "a signed statement: this key belongs to this name." },
        { term: "Man in the middle", means: "somebody who sits between the two and pretends to be the other side to each." },
      ],
    },
    intuition: [
      "Two people want to share a secret colour, but everybody can hear them. They agree in public on yellow. Each mixes in a secret colour of their own and shows the result. Each adds their secret to the mixture of the other. Both now have the same colour, and nobody who only saw the mixtures can make it.",
      "That solves half of the problem. The other half: **with whom** did you mix colours? For this the server shows a **certificate**, a kind of passport, signed by somebody whom your device already trusts. TLS does both, and all of it before the first page is sent.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Swap halves", s: "a secret in public", tone: "pos" }, { t: "Certificate", s: "who are you?", tone: "goal" }, { t: "Encrypted talk", s: "quick, with one key", tone: "neg" }] }, say: "Slow arithmetic for the beginning, fast encryption for everything after it." },
    ],
    bench: "A browser opens a page. Real arithmetic with small numbers, and a certificate that can be wrong in four ways.",
    experiments: [
      { try: "Compare the two keys.", set: { version: "1.3", again: false, rtt: 80, mine: 321, theirs: 1044, fault: "none", ignore: false }, see: "Both sides reach the same number, though only the halves went over the line. Change one of the secret numbers: the keys change, and stay equal." },
      { try: "Go back to TLS 1.2.", set: { version: "1.2", again: false, rtt: 200, fault: "none" }, see: "One more round trip. On a mobile line far from the server that is a fifth of a second. Version 1.3 sends its half together with the hello." },
      { try: "Use QUIC, for a second visit.", set: { version: "quic", again: true, rtt: 200, fault: "none" }, see: "The question goes out with the very first packet. HTTP/3 works like this. Such early data could be recorded and sent again, so it is only used for harmless questions." },
      { try: "Let an attacker sit in between.", set: { version: "1.3", again: false, fault: "middle", ignore: false }, see: "The arithmetic works perfectly, with the wrong person. Only the certificate gives them away. Now click the warning away: the lock would be there, and the attacker reads everything." },
    ],
    hood: [
      "**1. The browser says hello**, with the methods it knows and its half of the key exchange.",
      "**2. The server sends its half back.** From here on, everything is encrypted.",
      "**3. The server shows its certificate** and signs the conversation so far. Only the owner of the matching private key can do that.",
      "**4. The browser checks** the certificate and the signature.",
      "**5. Both work out the same keys** and send data with fast encryption (AES or ChaCha20). Each piece carries a check, so that changes are noticed.",
      "**6. The secrets are thrown away** at the end. A key stolen later does not open old recordings (**forward secrecy**).",
      "**About the bench.** It does this arithmetic with small numbers, p = 2579. Real connections use points on a curve (X25519), or since recently a mix of that and a method that would stand up to a **quantum computer** (ML-KEM). More than half of the web traffic of people already uses this mix.",
    ],
    maths: [
      { say: "Both know $g$ and $p$. The browser picks a secret $a$, the server a secret $b$, and they swap:", tex: "A = g^a \\bmod p, \\qquad B = g^b \\bmod p", where: [["g, p", "two public numbers"], ["a, b", "the two secrets"], ["\\bmod p", "the remainder after dividing by p"]] },
      { say: "Each raises what they got to their own secret. The result is the same:", tex: "B^a = g^{ba} = g^{ab} = A^b \\pmod p", where: [["B^a", "what the browser calculates"], ["A^b", "what the server calculates"]] },
      { say: "Who sees only $A$ and $B$ would have to find $a$ (a **discrete logarithm**). For large numbers nobody knows a fast way. For the small $p = 2579$ here, a few hundred tries are enough.", tex: "g^{x} \\equiv A \\pmod p \\;\\Rightarrow\\; x = \\,?", where: [["x", "the secret that a listener would have to find"]] },
      { say: "The certificate ties a name to a public key. The server signs the conversation so far with the matching private key:", tex: "\\text{verify}(\\text{key}_{\\text{pub}},\\ \\text{conversation},\\ \\text{signature}) = \\text{true}", where: [["\\text{key}_{\\text{pub}}", "the public key from the certificate"]] },
    ],
    code: `$ curl -sv https://example.com -o /dev/null      # shows version, cipher and certificate
# time for each step
$ curl -so /dev/null -w "tcp %{time_connect}  tls %{time_appconnect}  first byte %{time_starttransfer}\\n" https://example.com
$ openssl s_client -connect example.com:443 -tls1_1 </dev/null    # is an old version still accepted?`,
    detail: {
      use: ["For every website and every service, also inside your company.", "Between services with a certificate on both sides (**mTLS**)."],
      avoid: ["Encryption of your own design. Use the libraries that everybody uses.", "Switching off the check of the certificate, even “for a test”. This setting tends to stay."],
      mistakes: [
        { see: "A program works only with the check switched off (`-k`, `verify=False`).", fix: "A certificate is missing in its list. Add your company's root, and leave the check on." },
        { see: "Old devices cannot connect any more.", fix: "They know only TLS 1.0 or 1.1, which are switched off nearly everywhere. Update or replace them." },
        { see: "The lock is there, and the user was still robbed.", fix: "The lock says who the server is, not that it is honest. Read the name." },
      ],
      compare: { head: ["Version", "Round trips", "State"], rows: [["TLS 1.0, 1.1", "2", "do not use"], ["TLS 1.2", "2", "still fine, if set up well"], ["TLS 1.3", "1", "the usual one"], ["QUIC with TLS 1.3", "0 to 1", "HTTP/3"]] },
    },
    practice: ["A page that opens slowly from far away often loses its time here and not in the server: one round trip for TCP, one for TLS, one for the page. At 200 ms each, that is over half a second before the first letter. A server near the user, TLS 1.3 and connections that stay open solve this."],
    quiz: [
      { q: "The lock is shown. What does it tell you?", options: ["The site is honest and can be trusted with your money", "The talk is secret and the name checks out", "The site has been checked by the browser maker itself"], answer: 1, why: "The lock means nobody reads along, and the server really has this name. A fraudster can still get a valid certificate for a name of their own, so read the name." },
      { q: "What would happen without certificates?", options: ["Nothing could be encrypted at all", "You could have a secret talk with the attacker", "Only the bank could encrypt anything"], answer: 1, why: "The key exchange protects against listeners, not against somebody who pretends to be the server." },
    ],
    deeper: ["Somebody could record traffic today and open it in twenty years with a quantum computer. This is why the key exchange was changed early, long before such a machine exists. Somebody who listens today still learns a few things: the addresses, the amount of data and, unless **Encrypted Client Hello** is used, the name of the site."],
  },
  {
    slug: "certificates", title: "Certificates", chapter, minutes: 12, also: ["certificate", "certificate authority", "ca", "x.509", "root certificate", "intermediate certificate", "chain of trust", "let's encrypt", "acme", "wildcard certificate", "subject alternative name", "certificate transparency", "mtls", "self-signed", "expired certificate"],
    summary: "How a browser decides whether a server is who it claims to be.",
    idea: {
      what: "A certificate is a signed statement that says: this public key belongs to this name, until this date.",
      problem: "The connection is encrypted, but to whom? Somebody in the café could answer instead of your bank, with a perfect encryption of their own. Your browser has never met the bank. Whom can it ask?",
      example: {
        say: "The browser opens shop.example, gets a certificate and checks three things:",
        table: { head: ["Check", "Finds", "Result"], rows: [["Signed by somebody I know?", "by R3, and R3 by a root in my list", "yes"], ["Is the date all right?", "until 14 March", "yes"], ["Is it the right name?", "shop.example", "yes"]] },
        then: "All three are fine, so the page opens. If one is wrong, you see a warning, and it is right to stop.",
      },
      words: [
        { term: "Certificate authority", means: "an organisation that checks who owns a name and then signs." },
        { term: "Root", means: "a certificate that is already in your device. About 150 of them." },
        { term: "Middle certificate", means: "signed by the root, and used for the daily signing. Also called intermediate." },
        { term: "Wildcard", means: "a name with a star, *.shop.example, for all names one step below." },
      ],
    },
    intuition: [
      "A stranger shows you a passport. You do not know the stranger, but you know the country that issued it, and you know what its passports look like. So you look at three things: is it genuine, is it still valid, and is it the right person?",
      "A **certificate** is the passport of a server. The country is the certificate authority. A list of trusted countries came with your phone.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Root", s: "in your device", tone: "goal" }, { t: "Middle", s: "signed by the root", tone: "neg" }, { t: "Server", s: "signed by the middle", tone: "pos" }] }, say: "The browser goes from right to left until it finds something that it already trusts." },
    ],
    bench: "A browser checks the certificate of a shop. Change what the server sends, the name and the day.",
    experiments: [
      { try: "Open the shop with everything in order.", set: { name: "shop.example", cert: "one", middle: true, day: 10, life: "90", renew: false }, see: "Three checks pass. 80 days are left." },
      { try: "Open it with www in front.", set: { name: "www.shop.example", cert: "one", middle: true, day: 10, life: "90", renew: false }, see: "Wrong name. For the browser, www.shop.example is a different name. Take a certificate with both names, and it opens." },
      { try: "Forget the middle certificate.", set: { name: "shop.example", cert: "one", middle: false, day: 10, life: "90", renew: false }, see: "The chain is broken. In life this is nasty: a browser that has met the middle one before opens the page, and a phone or a program does not." },
      { try: "Wait 100 days.", set: { name: "shop.example", cert: "one", middle: true, day: 100, life: "90", renew: false }, see: "Expired 10 days ago, and all visitors see a warning. Switch on the renewal by a program: 50 days are left, and it stays that way for ever." },
    ],
    hood: [
      "**1. The owner of a name makes two keys**, a private and a public one. The private one never leaves the server.",
      "**2. They ask an authority** for a certificate with the public key and the name.",
      "**3. The authority checks who controls the name.** It says: put this number on your website, or into your DNS.",
      "**4. It signs** and sends back the certificate, together with the middle one.",
      "**5. The browser follows the signatures** from the server up to a root in its list, then compares the date and the name.",
      "**6. The server proves that it has the private key** by signing the conversation. A stolen copy of the certificate alone is useless.",
      "**About the bench.** It does the three checks in this order and stops at the first one that fails. A program renews when a third of the time is left.",
    ],
    maths: [
      { say: "Every link of the chain is one check of a signature:", tex: "\\text{verify}(\\text{key}_{\\text{root}},\\,C_{\\text{middle}}) \\;\\land\\; \\text{verify}(\\text{key}_{\\text{middle}},\\,C_{\\text{server}})", where: [["C", "a certificate: a name, a public key and a date"], ["\\land", "and"]] },
      { say: "If a program renews when a third of the life $L$ is left, this many renewals are needed per year:", tex: "\\frac{365}{\\tfrac23 L}", where: [["L", "the life in days. For 90 days about 6 times, for 47 days about 12 times"]] },
    ],
    code: `# What does a server send, and until when is it valid?
$ openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null \\
    | openssl x509 -noout -subject -issuer -enddate -ext subjectAltName
# A certificate from Let's Encrypt, renewed by a timer
$ sudo certbot --nginx -d shop.example -d www.shop.example
$ sudo certbot renew --dry-run          # does the renewal work?`,
    detail: {
      use: ["For every server that people or programs reach by name.", "For people and devices too: a company can log in laptops with certificates."],
      avoid: ["Renewing by hand. Sooner or later somebody forgets it.", "One star certificate on twenty servers. If one of them is broken into, all are affected."],
      mistakes: [
        { see: "The browser opens the page, but `curl` or a phone app complains.", fix: "The server does not send the middle certificate. Install the full chain, often called fullchain.pem." },
        { see: "It was renewed, and visitors still see the old one.", fix: "The web server read the file only at its start. Reload it after each renewal." },
        { see: "A certificate is “not valid yet”.", fix: "The clock of the device is wrong. After an empty battery this is quite common." },
      ],
      compare: { head: ["Kind", "Cost", "Trusted by"], rows: [["Public, from an authority", "free or paid", "everybody"], ["From your own company root", "work", "your own devices"], ["Signed by itself", "nothing", "nobody, so only for tests"]] },
    },
    practice: ["Public certificates live shorter and shorter: at most 200 days since March 2026, 100 days from March 2027 and 47 days from March 2029. Nobody renews that by hand. Programs do it (**ACME**, for example with Let's Encrypt). Still, watch the date from outside, because a renewal that fails quietly is one of the most frequent causes of an outage."],
    quiz: [
      { q: "A certificate is for *.shop.example. Which name does it cover?", options: ["shop.example", "www.shop.example", "eu.www.shop.example"], answer: 1, why: "The star stands for exactly one part of a name, no more and no less." },
      { q: "Somebody copies the certificate of your bank. Can they pretend to be the bank?", options: ["Yes, the certificate is the proof, whoever shows it", "No, they lack the private key", "Yes, if they copy it before the bank renews it"], answer: 1, why: "The certificate is public, everybody gets it. The proof is a signature that only the private key can make." },
    ],
    deeper: ["Who watches the ones who sign certificates? Every public certificate has to be entered in open lists (**certificate transparency**). You can look up all certificates for your own domain there, and be warned if somebody else gets one. If a private key is stolen, a certificate can be called back, but browsers check this only in part. Short lives are the better answer: a stolen one is worthless after a few weeks."],
  },
];
