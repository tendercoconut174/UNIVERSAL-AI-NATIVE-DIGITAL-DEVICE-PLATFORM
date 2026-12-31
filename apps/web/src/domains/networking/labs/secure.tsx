"use client";

import { useMemo } from "react";
import { Bench, C, Choice, LabButton, Slider, Toggle, Transport, Wide, useParams, useSim, useTicker } from "@/labs/kit";
import { range, rng } from "@/lib/num";
import { cn, fmt } from "@/lib/utils";
import { bytesOf, commit, element, explains, hex, masterKey, proof, Q, sessionKey, sharedKey } from "../lib/crypto";
import { mac } from "../lib/packet";
import { COMMANDS, devicesIn, FAULTS, grep, patientOf, run, stillPossible, STORIES, writeLog, type Command, type Fault, type Story } from "../lib/repair";
import { AP, apConf, join, myConf, PHONE, STAGES, type Setup } from "../lib/wifi";
import { Ladder, Terminal, TextBox } from "./parts";

const nonce = (seed: number) => { const r = rng(seed); return range(32).map(() => Math.floor(r() * 256)); };
const short = (b: number[]) => `${hex(b).slice(0, 12)}…`;
const HELLO = bytesOf("message 2: here is my random number");
const LIST = ["password", "12345678", "qwertyuiop", "iloveyou", "mangomango", "sunshine", "password1", "football", "letmein123", "welcome1"];
const session = (password: string, ssid: string, seed: number) => sessionKey(masterKey(password, ssid), mac(AP), mac(PHONE), nonce(seed), nonce(seed + 1000));
const kinds = (s: string) => (/[a-z]/.test(s) ? 26 : 0) + (/[A-Z]/.test(s) ? 26 : 0) + (/\d/.test(s) ? 10 : 0) + (/[^a-zA-Z\d]/.test(s) ? 33 : 0) || 1;
const YEAR = 31557600;
const howLong = (s: number) => (s < 60 ? `${fmt(s, 1)} s` : s < 3600 ? `${fmt(s / 60, 0)} min` : s < 86400 ? `${fmt(s / 3600, 0)} hours` : s < YEAR ? `${fmt(s / 86400, 0)} days` : s < 1e6 * YEAR ? `${Math.round(s / YEAR).toLocaleString("en")} years` : "over a million years");

export function Handshake() {
  const [p, set] = useParams({ ssid: "Mango Cafe", ap: "mangomango", phone: "mangomango", visit: 1, playing: false });
  const right = useMemo(() => session(p.ap, p.ssid, p.visit), [p.ap, p.ssid, p.visit]);
  const mine = useMemo(() => (p.phone === p.ap ? right : session(p.phone, p.ssid, p.visit)), [p.phone, p.ap, p.ssid, p.visit, right]);
  const seen = proof(mine, HELLO);
  const fine = hex(seen) === hex(proof(right, HELLO));
  const long = Math.min(p.ap.length, p.phone.length) >= 8;
  // The listener knows everything that was sent in the clear, and tries passwords at home.
  const [tried, step, restart] = useSim([p.ssid, p.phone, p.visit].join("|"), () => ({ n: 0, hit: "" }));
  const over = tried.hit !== "" || tried.n >= LIST.length;
  const guess = () => step((t) => (t.hit || t.n >= LIST.length ? t : { n: t.n + 1, hit: hex(proof(session(LIST[t.n], p.ssid, p.visit), HELLO)) === hex(seen) ? LIST[t.n] : "" }));
  useTicker(p.playing && !over, guess, 4);
  const all = kinds(p.ap) ** p.ap.length;
  return (
    <Bench p={p} steps={tried.n}
      stage={
        <div className="space-y-4">
          <Ladder who={["Access point", "Phone"]} label="The four-way handshake" items={[
            { from: 0, to: 1, text: `1: random number ${short(nonce(p.visit))}`, note: "in the clear" },
            { from: 1, to: 0, text: `2: random number ${short(nonce(p.visit + 1000))}`, note: `proof ${short(seen)}`, tone: C.pos },
            ...(fine ? [{ from: 0, to: 1, text: "3: my proof, and the group key", note: "encrypted" }, { from: 1, to: 0, text: "4: done", note: "from here on, everything is encrypted", tone: C.pos }] : [{ from: 0, to: 1, text: "no message 3", note: `expected ${short(proof(right, HELLO))}`, lost: true }]),
          ]} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg bg-bench-deep p-3 font-mono text-xs [overflow-wrap:anywhere]">
            <dt className="text-goal">Key at the access point</dt><dd>{hex(right.slice(32))}</dd>
            <dt className="text-pos">Key at the phone</dt><dd>{hex(mine.slice(32))}</dd>
          </dl>
        </div>
      }
      readout={[{ label: "The phone", value: fine ? "gets in" : "is refused", tone: fine ? "goal" : "neg" }, { label: "Passwords tried", value: `${tried.n} of ${LIST.length}` }, { label: "The listener", value: tried.hit ? "found it" : tried.n >= LIST.length ? "found nothing" : "is guessing", tone: "neg" }, { label: "Trying all of this kind", value: howLong(all / 1e6) }]}
      say={!long ? "WPA2 passwords have at least 8 characters. The sums still work here." : tried.hit ? `“${tried.hit}” gives the same proof as message 2. The listener never had to ask the access point.` : tried.n >= LIST.length ? "None of the ten common passwords fits. A longer list would cost more time, but nobody would notice it." : fine ? "Both sides worked out the same key, and neither sent it. The last line of the readings assumes a million guesses a second." : "The proof does not match. The access point only knows that the key is wrong, not which letter."}
    >
      <TextBox label="Password at the access point" value={p.ap} max={63} onChange={(ap) => set({ ap })} />
      <TextBox label="Password typed on the phone" value={p.phone} max={63} onChange={(phone) => set({ phone })} />
      <TextBox label="Name of the network" value={p.ssid} max={32} onChange={(ssid) => set({ ssid })} />
      <Slider label="Visit number" min={1} max={20} step={1} value={p.visit} onChange={(visit) => set({ visit })} />
      <Wide><p className="mb-2 text-sm text-bench-soft">Somebody recorded messages 1 and 2 and tries ten common passwords:</p><Transport play="Guess" playing={p.playing && !over} disabled={over} onPlay={(playing) => set({ playing })} onStep={guess} onReset={() => { restart(); set({ playing: false }); }} /></Wide>
    </Bench>
  );
}

export function Sae() {
  const [p, set] = useParams({ ap: "mangomango", phone: "mangomango", a: 411, b: 905, guess: "sunshine" });
  const macs = AP + PHONE;
  const [sa, sb, sg] = [element(p.ap, macs), element(p.phone, macs), element(p.guess, macs)];
  const [ma, mb] = [(p.a * 7 + 13) % Q, (p.b * 5 + 29) % Q];
  const [ca, cb] = [commit(sa, p.a, ma), commit(sb, p.b, mb)];
  const [ka, kb] = [sharedKey(sa, p.a, cb), sharedKey(sb, p.b, ca)];
  const fine = sa === sb && ka === kb;
  const story = explains(sg, ca);
  return (
    <Bench p={p}
      stage={
        <Ladder who={["Access point", "Phone"]} label="SAE" items={[
          { from: 0, to: 1, text: `commit: ${ca.scalar} and ${ca.element}`, note: `its secrets ${p.a} and ${ma} stay at home` },
          { from: 1, to: 0, text: `commit: ${cb.scalar} and ${cb.element}`, note: `its secrets ${p.b} and ${mb} stay at home`, tone: C.pos },
          { from: 0, to: 1, text: `confirm: I have a key`, note: `works out ${ka}`, lost: !fine },
          { from: 1, to: 0, text: `confirm: so do I`, note: `works out ${kb}`, tone: C.pos, lost: !fine },
        ]} />
      }
      readout={[{ label: "Starting element", value: `${sa} and ${sb}` }, { label: "Key at the access point", value: ka, tone: "goal" }, { label: "Key at the phone", value: kb, tone: "pos" }, { label: "The phone", value: fine ? "gets in" : "is refused", tone: fine ? "goal" : "neg" }]}
      say={story === null ? "This guess does not fit." : <>A listener tries “{p.guess}”. It would explain the first commit perfectly, with {story} as the second secret. So would every other password. What was sent gives no hint which one is right.</>}
    >
      <TextBox label="Password at the access point" value={p.ap} max={63} onChange={(ap) => set({ ap })} />
      <TextBox label="Password typed on the phone" value={p.phone} max={63} onChange={(phone) => set({ phone })} />
      <Slider label="Secret of the access point" min={2} max={1200} step={1} value={p.a} onChange={(a) => set({ a })} />
      <Slider label="Secret of the phone" min={2} max={1200} step={1} value={p.b} onChange={(b) => set({ b })} />
      <TextBox wide label="The listener guesses" value={p.guess} max={63} onChange={(guess) => set({ guess })} />
    </Bench>
  );
}

const METHOD = [["WPA-PSK", "WPA2"], ["both", "Both"], ["SAE", "WPA3"]] as const;
const SHIELD = [["0", "Off"], ["1", "If possible"], ["2", "Required"]] as const;
export function Hostapd() {
  const [p, set] = useParams({ apName: "Mango Cafe", myName: "Mango Cafe", samePass: true, apKey: "WPA-PSK" as string, myKey: "WPA-PSK" as string, apMfp: 1, myMfp: 1, band: "g" as string, only24: false });
  const s = p as unknown as Setup;
  const o = join(s);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">{STAGES.map((x, i) => <li key={x} className={cn("rounded-md border px-3 py-2 text-sm", i < o.stage || o.stage === 3 ? "border-goal text-goal" : i === o.stage ? "border-[#ff6b6b] text-[#ff6b6b]" : "border-bench-line text-bench-soft")}>{i < o.stage || o.stage === 3 ? "✓" : i === o.stage ? "×" : "·"} {x}</li>)}</ol>
          <div className="grid gap-4 md:grid-cols-2"><div><p className="mb-1 text-sm text-goal">hostapd.conf</p><Terminal label="hostapd.conf">{apConf(s)}</Terminal></div><div><p className="mb-1 text-sm text-pos">wpa_supplicant.conf</p><Terminal label="wpa_supplicant.conf">{myConf(s)}</Terminal></div></div>
          <Terminal label="Log of both programs">{o.log.join("\n")}</Terminal>
        </div>
      }
      readout={[{ label: "Steps passed", value: `${o.stage === 3 ? 4 : o.stage} of 4`, tone: o.stage === 3 ? "goal" : "neg" }, { label: "Result", value: o.stage === 3 ? "connected" : "not connected" }]}
      say={o.why}
    >
      <TextBox label="Name in hostapd" value={p.apName} max={32} onChange={(apName) => set({ apName })} />
      <TextBox label="Name at the client" value={p.myName} max={32} onChange={(myName) => set({ myName })} />
      <Choice label="Access point accepts" value={p.apKey} options={METHOD} onChange={(apKey) => set({ apKey })} />
      <Choice label="Client accepts" value={p.myKey} options={METHOD} onChange={(myKey) => set({ myKey })} />
      <Choice label="Protected management frames, access point" value={String(p.apMfp)} options={SHIELD} onChange={(v) => set({ apMfp: Number(v) })} />
      <Choice label="Protected management frames, client" value={String(p.myMfp)} options={SHIELD} onChange={(v) => set({ myMfp: Number(v) })} />
      <Choice label="Access point sends on" value={p.band} options={[["g", "2.4 GHz"], ["a", "5 GHz"]]} onChange={(band) => set({ band })} />
      <div className="space-y-3"><Toggle label="Client only knows 2.4 GHz" on={p.only24} onChange={(only24) => set({ only24 })} /><Toggle label="Password typed correctly" on={p.samePass} onChange={(samePass) => set({ samePass })} /></div>
    </Bench>
  );
}

const NIGHTS: Story[] = ["password", "range", "sleep", "fine", "range", "password", "fine", "sleep"];
export function Logs() {
  const [p, set] = useParams({ log: 1, find: "", say: "" as string });
  const story = NIGHTS[p.log - 1];
  const { lines, who } = writeLog(story, p.log);
  const hits = grep(lines, p.find);
  const devices = devicesIn(hits);
  const most = devices[0]?.[1] ?? 1;
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <Terminal tall label="Log">{hits.join("\n") || "(no line fits)"}</Terminal>
          <ul className="space-y-1 font-mono text-xs">{devices.map(([m, n]) => <li key={m} className="flex items-center gap-3"><button type="button" onClick={() => set({ find: `${p.find} ${m}`.trim() })} className="min-h-7 underline decoration-bench-line underline-offset-4">{m}</button><span className="h-3 rounded-sm bg-pos" style={{ width: `${(45 * n) / most}%` }} />{n}</li>)}</ul>
        </div>
      }
      readout={[{ label: "Lines in this hour", value: lines.length }, { label: "Lines that fit", value: hits.length, tone: "goal" }, { label: "Devices in them", value: devices.length, tone: "pos" }, { label: "Diagnosis", value: !p.say ? "open" : p.say === story ? "right" : "wrong", tone: p.say && p.say !== story ? "neg" : "goal" }]}
      say={!p.say ? "Narrow the log down until only one story is left. Several words must all be in the line, and a word with a minus must not be." : p.say === story ? (story === "fine" ? "Right. Devices come and go, keys are renewed, and nothing repeats." : `Right. The device is ${who}.`) : "That does not explain these lines. Look for the device with the most lines, and for the line that keeps coming back."}
    >
      <Slider label="Log" min={1} max={8} step={1} value={p.log} show={(v) => `hour ${v}`} onChange={(log) => set({ log, say: "", find: "" })} />
      <TextBox label="Show only lines with" value={p.find} max={80} onChange={(find) => set({ find })} />
      <Wide><div className="flex flex-wrap gap-2">{["mismatch", "inactivity", "acknowledge", "connected", "group key"].map((w) => <LabButton key={w} onClick={() => set({ find: w })}>{w}</LabButton>)}{p.find && <LabButton onClick={() => set({ find: "" })}>Show all</LabButton>}</div></Wide>
      <Wide><Choice label="What is wrong?" value={p.say} options={(Object.keys(STORIES) as Story[]).map((s) => [s, STORIES[s]] as const)} onChange={(say) => set({ say })} /></Wide>
    </Bench>
  );
}

const ORDER = Object.keys(COMMANDS) as Command[];
const ASKS: Record<Command, string> = { link: "Is there a radio link?", addr: "Is there an address?", gateway: "Does the router answer?", outside: "Does the internet answer?", name: "Does the name server answer?", web: "Does the website answer?" };
export function Diagnostics() {
  const [p, set] = useParams({ fault: "none" as string, cmd: "gateway" as string });
  const fault = p.fault as Fault;
  const cmd = p.cmd as Command;
  const now = run(fault, cmd);
  const good = ORDER.filter((c) => run(fault, c).ok).length;
  const first = ORDER.find((c) => !run(fault, c).ok);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <ol className="space-y-1.5">{ORDER.map((c) => { const ok = run(fault, c).ok; return <li key={c}><button type="button" aria-pressed={c === cmd} onClick={() => set({ cmd: c })} className={cn("flex min-h-10 w-full items-center gap-3 rounded-md border px-3 text-left text-sm", c === cmd ? "border-bench-ink" : "border-bench-line")}><b className={ok ? "text-goal" : "text-[#ff6b6b]"}>{ok ? "✓" : "×"}</b><span className="flex-1">{ASKS[c]}</span><code className="hidden text-xs text-bench-soft sm:block">{COMMANDS[c]}</code></button></li>; })}</ol>
          <Terminal label="Output">{`$ ${COMMANDS[cmd]}\n${now.out}`}</Terminal>
        </div>
      }
      readout={[{ label: "Checks that pass", value: `${good} of ${ORDER.length}`, tone: "goal" }, { label: "First that fails", value: first ? ASKS[first] : "none", tone: "neg" }, { label: "Faults that fit this output", value: stillPossible(fault, [cmd]).length }]}
      say={first ? "Start at the first cross from the top. Everything below it fails only because this one does." : "Each check rests on the ones above it. When the last one passes, all of them do."}
    >
      <Wide><Choice label="What is broken" value={p.fault} options={(Object.keys(FAULTS) as Fault[]).map((f) => [f, FAULTS[f]] as const)} onChange={(f) => set({ fault: f })} /></Wide>
    </Bench>
  );
}

const usedOf = (s: string) => s.split(",").filter(Boolean) as Command[];
export function Troubleshooter() {
  const [p, set] = useParams({ patient: 1, used: "", say: "" as string });
  const fault = patientOf(p.patient);
  const used = usedOf(p.used);
  const left = stillPossible(fault, used).filter((f) => f !== "none");
  const right = p.say === fault;
  return (
    <Bench p={p}
      stage={<Terminal tall label="Terminal">{used.length ? used.map((c) => `$ ${COMMANDS[c]}\n${run(fault, c).out}`).join("\n\n") : "“The internet does not work.”\n\nThat is all you have been told. Choose a command."}</Terminal>}
      readout={[{ label: "Commands used", value: used.length }, { label: "Faults that still fit", value: left.length, tone: "pos" }, { label: "Diagnosis", value: !p.say ? "open" : right ? "right" : "wrong", tone: right ? "goal" : "neg" }]}
      say={!p.say ? "Each command costs time. Choose the one that rules out the most." : right ? `Right: ${FAULTS[fault].toLowerCase()}. ${left.length > 1 ? "But what you saw would also fit another fault, so this was partly luck." : `Proven with ${used.length} ${used.length === 1 ? "command" : "commands"}.`}` : left.some((f) => f === p.say) ? "It would fit what you have seen, but it is not that. Something else fits too." : "This does not fit the output you already have."}
    >
      <Wide><div className="flex flex-wrap gap-2">{ORDER.map((c) => <LabButton key={c} disabled={used.includes(c)} onClick={() => set({ used: [...used, c].join(",") })}><code className="text-xs">{COMMANDS[c]}</code></LabButton>)}</div></Wide>
      <Wide><Choice label="Your diagnosis" value={p.say} options={(Object.keys(FAULTS) as Fault[]).filter((f) => f !== "none").map((f) => [f, FAULTS[f]] as const)} onChange={(say) => set({ say })} /></Wide>
      <Slider label="Patient" min={1} max={30} step={1} value={p.patient} onChange={(patient) => set({ patient, used: "", say: "" })} />
      <div className="flex items-end"><LabButton onClick={() => set({ patient: (p.patient % 30) + 1, used: "", say: "" })}>Next patient</LabButton></div>
    </Bench>
  );
}
