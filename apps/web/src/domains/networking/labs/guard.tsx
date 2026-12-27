"use client";

import { Bench, C, Choice, Slider, Toggle, Wide, useParams } from "@/labs/kit";
import { cn, fmt } from "@/lib/utils";
import { bytesOf, hex } from "../lib/crypto";
import { CALL, fallback, goodbyes, guesses, guessing, pick, readable, REJOIN, THINGS, twoMessages, type Kind, type Net, type Offer, type Proof, type Shield } from "../lib/guard";
import { Ladder, TextBox } from "./parts";

const RED = "#ff6b6b";
const YEAR = 31557600;
const words = (n: number): string => (n < 1e4 ? fmt(n, 0) : n < 1e6 ? `${fmt(n / 1e3, 0)} thousand` : n < 1e9 ? `${fmt(n / 1e6, 0)} million` : n < 1e12 ? `${fmt(n / 1e9, 0)} billion` : `10 to the ${Math.round(Math.log10(n))}`);
const span = (s: number): string => (s < 1 ? "under a second" : s < 100 ? `${fmt(s, 0)} seconds` : s < 7200 ? `${fmt(s / 60, 0)} minutes` : s < 172800 ? `${fmt(s / 3600, 0)} hours` : s < 2 * YEAR ? `${fmt(s / 86400, 0)} days` : `${words(s / YEAR)} years`);

/** How long it takes to try every password of a kind, on a scale where each step is ten times longer. */
export function Guessing() {
  const [p, set] = useParams({ kind: "digits" as string, chars: 8, words: 4, home: true, cards: "1" });
  const kind = p.kind as Kind, long = kind === "words" ? p.words : p.chars;
  const r = guessing({ kind, long, home: p.home, cards: Number(p.cards) });
  const at = (s: number) => 20 + (520 * Math.min(24, Math.max(0, Math.log10(s)))) / 24;
  const marks: [string, number][] = [["1 s", 1], ["a day", 86400], ["a life", 80 * YEAR], ["age of the universe", 13.8e9 * YEAR]];
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 130" role="img" aria-label={`Trying all takes ${span(r.seconds)}`} className="block h-auto w-full rounded-lg bg-bench-deep">
          <rect x={20} y={30} width={520} height={34} rx={6} fill={C.line} opacity={0.5} />
          <rect x={20} y={30} width={Math.max(4, at(r.seconds) - 20)} height={34} rx={6} fill={r.seconds > 80 * YEAR ? C.goal : RED} />
          {marks.map(([t, s], i) => <g key={t}><line x1={at(s)} x2={at(s)} y1={24} y2={72} stroke={C.ink} strokeWidth={1.5} /><text x={at(s)} y={i % 2 ? 108 : 90} textAnchor={i ? "middle" : "start"} fontSize={13} fill={C.soft}>{t}</text></g>)}
        </svg>
      }
      readout={[{ label: "Possible passwords", value: words(r.count) }, { label: "Bits", value: fmt(r.bits, 0), tone: "goal" }, { label: "Trying all of them", value: span(r.seconds), tone: "neg" }]}
      say={`${words(guesses(p.home, Number(p.cards)))} guesses per second. ${p.home ? "Nobody notices them, because they happen at home on a recording." : "Each one has to go to the access point, which answers slowly and can count them. More computers do not help."} On average, half of the time is enough.`}
    >
      <Wide><Choice label="Chosen at random from" value={p.kind} options={[["digits", "digits"], ["lower", "small letters"], ["all", "all signs"], ["words", "a list of 7,776 words"]]} onChange={(kind) => set({ kind })} /></Wide>
      {kind === "words" ? <Slider label="Words" min={2} max={8} step={1} value={p.words} onChange={(words) => set({ words })} /> : <Slider label="Signs" min={8} max={20} step={1} value={p.chars} onChange={(chars) => set({ chars })} />}
      <Choice label="Graphics cards of the attacker" value={p.cards} options={[["1", "1"], ["100", "100"], ["10000", "10,000"]]} onChange={(cards) => set({ cards })} />
      <Wide><Toggle label="Guessing at home, on a recording (WPA2). Off: at the door (WPA3)" on={p.home} onChange={(home) => set({ home })} /></Wide>
    </Bench>
  );
}

const seen = (b: number[]) => b.map((x) => (x >= 32 && x < 127 ? String.fromCharCode(x) : "·")).join("");
/** Two messages under one key stream, or under two. */
export function KeyStream() {
  const [p, set] = useParams({ one: "GET /index.html HTTP", two: "my PIN is 4071", same: false });
  const r = twoMessages(p.one, p.two, p.same), size = bytesOf(p.two).length;
  const rows: [string, string, string][] = [["Message 1", p.one, "text-goal"], ["on the air", hex(r.sent[0]), "text-bench-soft"], ["Message 2", p.two, "text-pos"], ["on the air", hex(r.sent[1]), "text-bench-soft"], ["The listener works out", seen(r.read), r.right > size / 2 ? "text-[#ff6b6b]" : "text-bench-ink"]];
  return (
    <Bench p={p}
      stage={<dl className="grid gap-x-4 gap-y-1 rounded-lg bg-bench-deep p-4 text-sm sm:grid-cols-[auto_1fr]">{rows.map(([n, v, c], i) => <div key={i} className="contents"><dt className={cn("pt-1", c)}>{n}</dt><dd className="font-mono [overflow-wrap:anywhere]">{v || "–"}</dd></div>)}</dl>}
      readout={[{ label: "Counter of message 1", value: 1 }, { label: "Counter of message 2", value: p.same ? 1 : 2, tone: p.same ? "neg" : "goal" }, { label: "Letters read of message 2", value: `${r.right} of ${size}`, tone: r.right > size / 2 ? "neg" : "goal" }]}
      say={p.same ? `Both were mixed with the same stream. Whoever knows message 1 can take the stream away and read message 2, without the key.${size > bytesOf(p.one).length ? " Only the part beyond the end of message 1 stays hidden." : ""}` : "Each message has a stream of its own. Knowing message 1 tells nothing about message 2. A letter that fits is chance."}
    >
      <TextBox label="Message 1, which the listener knows" value={p.one} max={40} onChange={(one) => set({ one })} />
      <TextBox label="Message 2, the secret one" value={p.two} max={40} onChange={(two) => set({ two })} />
      <Wide><Toggle label="Use the same counter for both" on={p.same} onChange={(same) => set({ same })} /></Wide>
    </Bench>
  );
}

/** What a phone falls back to when a copy of the network offers only the old login. */
export function Transition() {
  const [p, set] = useParams({ offer: "both" as string, fresh: true, copy: false, lock: false });
  const r = fallback({ offer: p.offer as Offer, fresh: p.fresh, copy: p.copy, lock: p.lock });
  const offers = p.offer === "both" ? "WPA2 or WPA3" : p.offer.toUpperCase();
  return (
    <Bench p={p}
      stage={
        <Ladder who={[r.fooled ? "False copy" : "Access point", "Phone"]} label="Joining" items={[
          ...(p.copy && !r.fooled ? [{ from: 0, to: 1, text: "a copy says: I do WPA2", note: "the phone ignores it", tone: RED, lost: true }] : []),
          { from: 0, to: 1, text: `beacon: I do ${r.fooled ? "only WPA2" : offers}`, tone: r.fooled ? RED : C.goal },
          r.uses === "none" ? { from: 1, to: 0, text: "I can't do that", note: "this device stays outside", tone: C.pos, lost: true } : { from: 1, to: 0, text: `then ${r.uses}`, note: r.uses === "WPA2" ? "its proof can be tested at home" : "gives nothing away", tone: C.pos },
          ...(r.fooled ? [{ from: 0, to: 1, text: "nothing more", note: "the copy has what it wanted", tone: RED, lost: true }] : r.inside ? [{ from: 0, to: 1, text: "welcome", tone: C.goal }] : []),
        ]} />
      }
      readout={[{ label: "The phone accepts", value: r.accepts.join(", ") }, { label: "It uses", value: r.uses, tone: r.uses === "WPA3" ? "goal" : "neg" }, { label: "The password can be guessed at home", value: r.exposed ? "yes" : "no", tone: r.exposed ? "neg" : "goal" }, { label: "The phone", value: r.inside ? "gets in" : "stays outside" }]}
      say={r.fooled ? "The copy does not know the password, and does not need to. The phone shows its proof in the second message, and that is enough for guessing." : r.uses === "none" ? "Safe, but this device can't use the network." : r.uses === "WPA2" ? "Whoever listens now can take the proof home and try passwords." : p.copy ? "The phone was told not to use WPA2 for this name any more, so the copy gets nothing." : "The phone picks the better one. But would it also refuse the worse one?"}
    >
      <Choice label="The access point offers" value={p.offer} options={[["wpa2", "WPA2"], ["both", "both"], ["wpa3", "WPA3"]]} onChange={(offer) => set({ offer })} />
      <Toggle label="The phone knows WPA3" on={p.fresh} onChange={(fresh) => set({ fresh })} />
      <Toggle label="Somebody puts up a copy that offers only WPA2" on={p.copy} onChange={(copy) => set({ copy })} />
      <Toggle label="The network has told its devices: from now on only WPA3" on={p.lock} onChange={(lock) => set({ lock })} />
    </Bench>
  );
}

/** A call of one minute under forged goodbyes. */
export function Goodbyes() {
  const [p, set] = useParams({ shield: "off" as string, able: true, every: 10, noise: false });
  const r = goodbyes({ shield: p.shield as Shield, able: p.able, every: p.every, noise: p.noise }), x = (t: number) => 20 + (520 * t) / CALL;
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 130" role="img" aria-label={`Connected for ${r.on} of ${CALL} seconds`} className="block h-auto w-full rounded-lg bg-bench-deep">
          {r.forged.map((t) => <g key={t}><circle cx={x(t + 0.5)} cy={24} r={6} fill={RED} /><line x1={x(t + 0.5)} x2={x(t + 0.5)} y1={30} y2={46} stroke={RED} strokeWidth={2} strokeDasharray={r.safe ? "3 3" : undefined} /></g>)}
          {r.line.map((s, t) => <rect key={t} x={x(t) + 0.5} y={50} width={520 / CALL - 1} height={36} fill={s === "on" ? C.goal : C.line} />)}
          <text x={20} y={112} fontSize={13} fill={C.soft}>green: the call works</text><text x={540} y={112} textAnchor="end" fontSize={13} fill={C.soft}>60 s</text>
        </svg>
      }
      readout={[{ label: "The call works for", value: `${r.on} of ${CALL} s`, tone: r.on === CALL ? "goal" : "neg" }, { label: "Forged goodbyes", value: r.forged.length }, { label: "Believed", value: r.believed, tone: r.believed ? "neg" : "goal" }]}
      say={!r.inside ? "The network demands protection, and this device does not know it. It cannot join at all." : p.noise ? "Protection only helps against forged messages. Against plain noise on the channel, no message helps." : r.safe ? "Each goodbye must now carry a proof made with the key. The forged ones have none and are dropped." : `The device believes every goodbye, whoever sent it, and needs ${REJOIN} seconds to come back.`}
    >
      <Choice label="Protection at the access point" value={p.shield} options={[["off", "off"], ["can", "if possible"], ["must", "required"]]} onChange={(shield) => set({ shield })} />
      <Slider label="A forged goodbye every" min={2} max={30} step={1} value={p.every} show={(v) => `${v} s`} onChange={(every) => set({ every })} />
      <Toggle label="The device knows the protection" on={p.able} onChange={(able) => set({ able })} />
      <Toggle label="Somebody sends pure noise instead" on={p.noise} onChange={(noise) => set({ noise })} />
    </Bench>
  );
}

/** What others can read of you in a café. */
export function Cafe() {
  const [p, set] = useParams({ net: "open" as string, twin: false, vpn: false });
  const r = readable({ net: p.net as Net, twin: p.twin, vpn: p.vpn }), n = r.filter(Boolean).length;
  return (
    <Bench p={p}
      stage={<ul className="space-y-2">{THINGS.map((t, i) => <li key={t} className={cn("flex items-center justify-between gap-4 rounded-md border px-4 py-3", r[i] ? "border-[#ff6b6b]" : "border-goal")}><span>{t}</span><b className={cn("shrink-0 text-sm", r[i] ? "text-[#ff6b6b]" : "text-goal")}>{r[i] ? "can be read" : "hidden"}</b></li>)}</ul>}
      readout={[{ label: "Others can read", value: `${n} of ${THINGS.length}`, tone: n > 1 ? "neg" : "goal" }, { label: "Who reads", value: p.twin ? "the false access point" : "anybody nearby" }]}
      say={p.vpn ? "The VPN wraps everything until it leaves the café. Now the VPN's owner sees what the café saw before." : p.twin ? "Your device is properly encrypted, with the wrong partner. Encryption alone does not say who is at the other end." : p.net === "owe" ? "Each guest has a key of their own, without any password. A listener hears only noise." : p.net === "shared" ? "All guests know the password. Who also recorded your handshake can work out your key." : "Everything goes through the air as it is. Only the lock of the website protects you."}
    >
      <Wide><Choice label="The network of the café" value={p.net} options={[["open", "open"], ["shared", "WPA2, password on the wall"], ["owe", "Enhanced Open"]]} onChange={(net) => set({ net })} /></Wide>
      <Toggle label="You are at a false access point" on={p.twin} onChange={(twin) => set({ twin })} />
      <Toggle label="You use a VPN" on={p.vpn} onChange={(vpn) => set({ vpn })} />
    </Bench>
  );
}

const PROOFS: [Proof, string][] = [["open", "nothing, it is open"], ["password", "the password"], ["blind", "a certificate, unchecked"], ["cert", "a certificate, checked"]];
/** Two access points with one name. Which one does the phone take? */
export function Twin() {
  const [p, set] = useParams({ proof: "open" as string, known: false, near: 3, far: 12 });
  const r = pick({ proof: p.proof as Proof, known: p.known, near: p.near, far: p.far }), bad = r.joins === "false", x = (m: number) => 305 + m * 7.5;
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 150" role="img" aria-label={`The phone joins the ${r.joins} access point`} className="block h-auto w-full rounded-lg bg-bench-deep">
          <line x1={280} x2={bad ? 560 - x(p.near) : x(p.far)} y1={70} y2={70} stroke={bad ? RED : C.goal} strokeWidth={5} />
          <circle cx={280} cy={70} r={13} fill={C.ink} /><text x={280} y={106} textAnchor="middle" fontSize={14} fill={C.ink}>phone</text>
          <rect x={560 - x(p.near) - 11} y={59} width={22} height={22} rx={4} fill={RED} /><text x={560 - x(p.near)} y={44} textAnchor="middle" fontSize={14} fill={RED}>false</text>
          <rect x={x(p.far) - 11} y={59} width={22} height={22} rx={4} fill={C.goal} /><text x={x(p.far)} y={44} textAnchor="middle" fontSize={14} fill={C.goal}>real</text>
          <text x={14} y={138} fontSize={13} fill={C.soft}>{fmt(r.fake, 0)} dBm</text><text x={546} y={138} textAnchor="end" fontSize={13} fill={C.soft}>{fmt(r.real, 0)} dBm</text>
        </svg>
      }
      readout={[{ label: "The phone joins", value: `the ${r.joins} one`, tone: bad ? "neg" : "goal" }, { label: "The false one", value: r.passes ? "passes the check" : "fails the check", tone: r.passes ? "neg" : "goal" }, { label: "It is stronger by", value: `${fmt(r.fake - r.real, 0)} dB` }]}
      say={!r.passes ? (p.proof === "cert" ? "A certificate for the right name can't be copied. The phone stops there, however strong the signal is." : "The false one does not know the password, so the login fails.") : bad ? "Same name, check passed, stronger signal. For the phone this is simply the better access point of the same network." : "It would pass, but the real one is louder here. A few steps can change that."}
    >
      <Wide><Choice label="The network proves itself with" value={p.proof} options={PROOFS} onChange={(proof) => set({ proof })} /></Wide>
      <Slider label="Way to the false one" min={2} max={30} step={1} value={p.near} show={(v) => `${v} m`} onChange={(near) => set({ near })} />
      <Slider label="Way to the real one" min={2} max={30} step={1} value={p.far} show={(v) => `${v} m`} onChange={(far) => set({ far })} />
      <Wide><Toggle label="The false one knows the password too" on={p.known} onChange={(known) => set({ known })} /></Wide>
    </Bench>
  );
}
