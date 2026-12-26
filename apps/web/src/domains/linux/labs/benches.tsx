"use client";

import { useId, useState } from "react";
import { Bench, C, Choice, LabButton, Odds, Slider, Toggle, Wide, useParams } from "@/labs/kit";
import { range } from "@/lib/num";
import { cn, fmt } from "@/lib/utils";
import { letters, may, octal, WANT, WHO, type Want, type Who } from "../lib/files";
import { DAY, live, unitFile, type Policy, type Spell } from "../lib/service";
import { outOfMemory, share, weight, type Work } from "../lib/processes";
import { run, type Stage } from "../lib/shell";
import { read, resolve, used, world, type Deed, type Link } from "../lib/tree";

const Screen = ({ children, label }: { children: string; label: string }) => <pre tabIndex={0} aria-label={label} className="max-h-72 overflow-auto rounded-lg bg-bench-deep p-3 font-mono text-[0.78rem] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{children}</pre>;

function Stages({ stages, at, onPick }: { stages: Stage[]; at: number; onPick: (i: number) => void }) {
  const s = stages[at];
  return (
    <div className="space-y-3">
      <ol className="flex flex-wrap items-center gap-2">{stages.map((x, i) => (
        <li key={i} className="flex items-center gap-2">{i > 0 && <span aria-hidden className="text-bench-soft">|</span>}
          <button type="button" aria-pressed={i === at} onClick={() => onPick(i)} className={cn("min-h-10 rounded-md border px-3 text-left font-mono text-xs", x.error ? "border-[#ff6b6b] text-[#ff6b6b]" : i === at ? "border-goal" : "border-bench-line")}>{x.cmd}<span className="block text-bench-soft">{x.error ? "stops here" : `${x.out.length} lines`}</span></button></li>
      ))}</ol>
      <Screen label="Output of this step">{s ? (s.error ?? (s.out.join("\n") || "(nothing)")) : "(nothing)"}</Screen>
    </div>
  );
}
function Line({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  return <div data-setting="Command" data-value={value}><label htmlFor={id} className="mb-1.5 block text-sm text-bench-soft">Command</label><input id={id} type="text" value={value} maxLength={160} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" onChange={(e) => onChange(e.target.value)} className="min-h-11 w-full rounded-md border border-bench-line bg-bench-deep px-3 font-mono text-base" /></div>;
}
const PIECES = ["grep 401", "grep -v 200", "cut -d ' ' -f 1", "sort", "uniq -c", "sort -rn", "head -3", "wc -l"];

export function Pipelines() {
  const [p, set] = useParams({ line: "cat access.log | grep 401", step: 9 });
  const stages = run(p.line);
  const at = Math.min(p.step, stages.length - 1);
  const last = stages.at(-1);
  const cut = p.line.lastIndexOf("|");
  return (
    <Bench p={p}
      stage={<Stages stages={stages} at={at} onPick={(step) => set({ step })} />}
      readout={[{ label: "Programs", value: stages.length }, { label: "Lines in the file", value: stages[0]?.out.length ?? 0 }, { label: "Lines at the end", value: last && !last.error ? last.out.length : 0, tone: "goal" }, { label: "First line at the end", value: <span className="font-mono text-base">{last?.out[0]?.trim() ?? "–"}</span>, tone: "pos" }]}
      say={last?.error ?? "Tap a program to see what it passes on. Each one reads the lines of the one before and knows nothing about the others."}
    >
      <Wide><Line value={p.line} onChange={(line) => set({ line, step: 9 })} /></Wide>
      <Wide><div className="flex flex-wrap gap-2">{PIECES.map((x) => <LabButton key={x} onClick={() => set({ line: `${p.line.trim()} | ${x}`, step: 9 })}><code className="text-xs">| {x}</code></LabButton>)}<LabButton disabled={cut < 0} onClick={() => set({ line: p.line.slice(0, cut).trim(), step: 9 })}>Remove the last</LabButton></div></Wide>
    </Bench>
  );
}

const ORDER = ["cut -d ' ' -f 1", "sort", "uniq -c", "sort -rn", "head -3"];
/** On the front page of the domain. */
export function FirstPipe() {
  const [n, setN] = useState(1);
  const stages = run(["cat access.log", ...ORDER.slice(0, n)].join(" | "));
  return (
    <div className="space-y-4">
      <Stages stages={stages} at={stages.length - 1} onPick={(i) => setN(i)} />
      <div className="flex flex-wrap items-center gap-3"><LabButton primary disabled={n >= ORDER.length} onClick={() => setN(n + 1)}>Add the next program</LabButton>{n > 0 && <LabButton onClick={() => setN(0)}>Start over</LabButton>}<p aria-live="polite">{n >= ORDER.length ? "Sixty lines have become an answer: who visits most often." : "Who visits this website most often?"}</p></div>
    </div>
  );
}

const CLASS = ["Owner", "Group", "Others"];
export function Permissions() {
  const [p, set] = useParams({ mode: 0o640, who: "ben" as string, want: "r" as string });
  const [who, want] = [p.who as Who, p.want as Want];
  const ok = may(p.mode, who, want);
  const mine = ["asha", "ben", "cara"].indexOf(who);
  const bit = { r: 0, w: 1, x: 2 }[want];
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4 rounded-lg bg-bench-deep p-4">
          <p className="font-mono text-sm [overflow-wrap:anywhere]">-{letters(p.mode)} 1 asha staff 812 backup.sh</p>
          <div className="grid grid-cols-3 gap-2">{CLASS.map((c, k) => (
            <div key={c} className={cn("rounded-lg border p-3", k === mine ? "border-bench-ink" : "border-bench-line")}>
              <p className="mb-2 text-sm">{c}</p>
              <div className="flex gap-1">{range(3).map((b) => { const i = k * 3 + b; const on = (p.mode >> (8 - i)) & 1; const asked = k === mine && b === bit; return <button key={b} type="button" aria-pressed={Boolean(on)} aria-label={`${c}: ${["read", "change", "run"][b]}`} onClick={() => set({ mode: p.mode ^ (1 << (8 - i)) })} className={cn("h-11 flex-1 rounded-md font-mono text-lg", on ? "bg-goal text-bench" : "bg-bench-raise text-bench-soft", asked && "outline-3 outline-offset-2 outline-pos")}>{on ? "rwx"[b] : "-"}</button>; })}</div>
              <p className="mt-2 font-mono text-sm text-bench-soft">{[4, 2, 1].map((v, b) => ((p.mode >> (8 - k * 3 - b)) & 1 ? v : 0)).join("+")} = {(p.mode >> (6 - 3 * k)) & 7}</p>
            </div>))}</div>
          <p className="font-mono text-sm">$ chmod {octal(p.mode)} backup.sh</p>
        </div>
      }
      readout={[{ label: "Mode", value: octal(p.mode), tone: "goal" }, { label: `May ${WHO[who].split(",")[0]} ${WANT[want]} it?`, value: ok ? "yes" : "no", tone: ok ? "goal" : "neg" }, { label: "Rights given in all", value: letters(p.mode).replace(/-/g, "").length }]}
      say={`${WHO[who]}: only the box “${CLASS[mine]}” counts, and the bit with the orange frame decides.`}
    >
      <Choice label="Who asks" value={p.who} options={Object.entries(WHO).map(([k, v]) => [k, v] as const)} onChange={(w) => set({ who: w })} />
      <Choice label="And wants to" value={p.want} options={Object.entries(WANT).map(([k, v]) => [k, v] as const)} onChange={(w) => set({ want: w })} />
      <Wide><div className="flex flex-wrap gap-2">{["600", "640", "644", "700", "755", "777"].map((m) => <LabButton key={m} onClick={() => set({ mode: parseInt(m, 8) })}>{m}</LabButton>)}</div></Wide>
    </Bench>
  );
}

const HUE: Record<Spell["is"], string> = { runs: C.goal, waits: C.pos, off: "#ff6b6b" };
export function Services() {
  const [p, set] = useParams({ after: false, restart: "on-failure" as string, wait: 0.1, life: 120, clean: false, day: 1 });
  const u = { after: p.after, restart: p.restart as Policy, wait: p.wait, life: p.life, clean: p.clean };
  const o = live(u, p.day);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <svg viewBox="0 0 600 64" role="img" aria-label={`Ten minutes after switching on. The service runs ${Math.round(o.up * 100)}% of the time and is started ${o.starts} times.`} className="block h-auto w-full rounded-lg bg-bench-deep">
            {o.spells.map((x, i) => <rect key={i} x={(x.from / DAY) * 600} y={12} width={Math.max(0.6, ((x.to - x.from) / DAY) * 600)} height={26} fill={HUE[x.is]} opacity={x.is === "off" ? 0.55 : 1} />)}
            {[0, 2, 4, 6, 8, 10].map((m) => <text key={m} x={Math.min(m * 60, 578)} y={56} fontSize={12} fill={C.soft}>{m} min</text>)}
          </svg>
          <ul className="flex flex-wrap gap-x-5 text-sm">{([["runs", "runs"], ["waits", "waits for a start"], ["off", "stays off"]] as const).map(([k, t]) => <li key={k} className="flex items-center gap-2"><span className="size-3 rounded-sm" style={{ background: HUE[k] }} />{t}</li>)}</ul>
          <div className="grid gap-4 md:grid-cols-2"><Screen label="camera.service">{unitFile(u)}</Screen><Screen label="Journal">{o.log.join("\n")}</Screen></div>
        </div>
      }
      readout={[{ label: "Doing its work", value: `${fmt(o.up * 100, 0)}%`, tone: "goal" }, { label: "Starts", value: o.starts, tone: "pos" }, { label: "State after ten minutes", value: o.end, tone: o.end === "active" ? "goal" : "neg" }]}
      say={o.end === "failed" && o.starts >= 5 ? "Five starts within ten seconds: systemd takes the program for hopeless and leaves it off." : o.end === "failed" ? "It failed, and nobody told systemd to try again." : o.end === "inactive" && p.clean && p.restart !== "always" ? "It ended without an error, so for “on-failure” there is nothing to repair." : "The network is ready 8 seconds after switching on. A start before that fails at once."}
    >
      <Toggle label="Wait for the network first" on={p.after} onChange={(after) => set({ after })} />
      <Choice label="Restart" value={p.restart} options={[["no", "no"], ["on-failure", "on-failure"], ["always", "always"]]} onChange={(restart) => set({ restart })} />
      <Choice label="Pause before a new start" value={String(p.wait)} options={[["0.1", "0.1 s"], ["1", "1 s"], ["5", "5 s"], ["30", "30 s"]]} onChange={(v) => set({ wait: Number(v) })} />
      <Slider label="The program stops on average after" min={5} max={600} step={5} value={p.life} show={(v) => `${v} s`} onChange={(life) => set({ life })} />
      <Toggle label="It stops without an error" on={p.clean} onChange={(clean) => set({ clean })} />
      <Slider label="Another day" min={1} max={9} step={1} value={p.day} onChange={(day) => set({ day })} />
    </Bench>
  );
}

const TEXT: Record<Deed, string> = { nothing: "", edit: "echo “draft 2” > report.txt", delete: "rm report.txt", rename: "mv report.txt old.txt", replace: "mv new.txt report.txt" };
export function Files() {
  const [p, set] = useParams({ link: "soft" as string, deed: "nothing" as string, open: false, path: "../photos/./2026" });
  const t = world(p.link as Link, p.deed as Deed, p.open);
  const names = Object.keys(t.names).sort(), inodes = Object.keys(t.inodes).map(Number);
  const y = (i: number) => 46 + i * 62;
  const shows = read(t, "latest.txt");
  const make = { copy: "cp report.txt latest.txt", hard: "ln report.txt latest.txt", soft: "ln -s report.txt latest.txt" }[p.link];
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <svg viewBox={`0 0 560 ${40 + Math.max(names.length, inodes.length) * 62}`} role="img" aria-label={`${names.join(", ")}. latest.txt shows ${shows ?? "nothing"}`} className="block h-auto w-full rounded-lg bg-bench-deep">
            <text x={20} y={22} fontSize={12} fill={C.soft}>names in the folder</text><text x={330} y={22} fontSize={12} fill={C.soft}>files on the disk</text>
            {names.map((n, i) => { const e = t.names[n]; const j = "inode" in e ? inodes.indexOf(e.inode) : -1, k = "path" in e ? names.indexOf(e.path) : -1; return (
              <g key={n}>
                {j >= 0 && <path d={`M170 ${y(i) + 16}L318 ${y(j) + 16}`} stroke={C.goal} strokeWidth={3} />}
                {"path" in e && <path d={k >= 0 ? `M20 ${y(i) + 16}C-6 ${y(i) + 16} -6 ${y(k) + 16} 20 ${y(k) + 16}` : `M170 ${y(i) + 16}h60`} fill="none" stroke={k >= 0 ? C.pos : "#ff6b6b"} strokeWidth={3} strokeDasharray="5 4" />}
                {"path" in e && k < 0 && <text x={236} y={y(i) + 21} fontSize={13} fill="#ff6b6b">nowhere</text>}
                <rect x={20} y={y(i)} width={150} height={34} rx={6} fill={C.raise} stroke={"path" in e ? C.pos : C.goal} /><text x={32} y={y(i) + 22} fontSize={14} fontFamily="monospace" fill={C.ink}>{n}</text>
              </g>); })}
            {inodes.map((id, j) => { const f = t.inodes[id]; return <g key={id}><rect x={318} y={y(j)} width={222} height={34} rx={6} fill={C.raise} stroke={f.names ? C.neg : "#ff6b6b"} /><text x={330} y={y(j) + 22} fontSize={13} fill={C.ink}>no. {id}: “{f.text}”{f.names ? "" : ", no name left"}</text></g>; })}
          </svg>
          <Screen label="Commands">{`$ ${make}${p.deed === "nothing" ? "" : `\n$ ${TEXT[p.deed as Deed]}`}\n$ cat latest.txt\n${shows ?? "cat: latest.txt: No such file or directory"}`}</Screen>
        </div>
      }
      readout={[{ label: "latest.txt shows", value: shows ?? "an error", tone: shows ? "goal" : "neg" }, { label: "Space in use", value: `${used(t)} kB`, tone: "pos" }, { label: "The path leads to", value: <span className="font-mono text-base">{resolve("/home/asha/notes", p.path)}</span> }]}
      say={inodes.some((i) => !t.inodes[i].names) ? "The name is gone, but a program still has the file open. The space is only freed when it closes the file. This is why a full disk sometimes stays full after deleting." : p.link === "soft" ? (shows ? "A symbolic link holds only a path. Whatever has that name now is what you get." : "The path in the link leads nowhere now. The link is broken, and the content is out of its reach.") : p.link === "hard" ? "Both names belong to the same file, with equal rights. The file lives as long as one of its names does." : "A copy is a file of its own. Changes do not cross over, and it takes its own space."}
    >
      <Choice label="latest.txt is" value={p.link} options={[["copy", "a copy"], ["hard", "a hard link"], ["soft", "a symbolic link"]]} onChange={(link) => set({ link })} />
      <Choice label="Then report.txt is" value={p.deed} options={[["nothing", "left alone"], ["edit", "changed"], ["rename", "renamed"], ["delete", "deleted"], ["replace", "replaced by a new file"]]} onChange={(deed) => set({ deed })} />
      <Toggle label="A program has report.txt open" on={p.open} onChange={(open) => set({ open })} />
      <div data-setting="Path" data-value={p.path}><label className="block text-sm text-bench-soft">You are in /home/asha/notes and type the path<input type="text" value={p.path} maxLength={60} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" onChange={(e) => set({ path: e.target.value })} className="mt-1.5 min-h-10 w-full rounded-md border border-bench-line bg-bench-deep px-3 font-mono text-base text-bench-ink" /></label></div>
    </Bench>
  );
}

const RAM = 8;
export function Processes() {
  const [p, set] = useParams({ cores: 2, jobs: 4, nice: 0, gb: 0.5, stop: "none" as string });
  const jobs = Math.max(0, p.jobs - (p.stop === "none" ? 0 : 1));
  const wanted: Work[] = [{ name: "web server", wants: 0.8, weight: 1, gb: 1 }, ...range(jobs).map((i) => ({ name: `photo job ${i + 1}`, wants: 1, weight: weight(p.nice), gb: p.gb }))];
  const { left, killed } = outOfMemory(wanted, RAM);
  const got = share(p.cores, left);
  const web = left.findIndex((w) => w.name === "web server");
  const need = wanted.reduce((s, w) => s + w.gb, 0);
  const load = left.reduce((s, w) => s + w.wants, 0);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <div className="rounded-lg bg-bench-deep p-4"><Odds items={left.map((w, i) => ({ name: w.name, p: got[i], color: i === web ? C.goal : C.neg, note: `${fmt(got[i] * 100, 0)}%` }))} /></div>
          <Screen label="What the system says">{[...(p.stop === "TERM" ? ["$ kill 4711", "photo job: finishing the current photo, then leaving"] : p.stop === "KILL" ? ["$ kill -9 4711", "photo job: gone at once. A half-written photo is left behind"] : []), ...killed.map((k) => `kernel: Out of memory: Killed process (${k})`)].join("\n") || "(nothing unusual)"}</Screen>
        </div>
      }
      readout={[{ label: "The web server gets", value: web < 0 ? "0%" : `${fmt((100 * got[web]) / 0.8, 0)}%`, tone: "goal" }, { label: "Load", value: fmt(load, 1), tone: load > p.cores ? "neg" : "pos" }, { label: "Memory wanted", value: `${fmt(need, 1)} of ${RAM} GB`, tone: need > RAM ? "neg" : "ink" }, { label: "Killed by the kernel", value: killed.length, tone: killed.length ? "neg" : "ink" }]}
      say={killed.length ? "Memory cannot be shared out like time. When it runs out, the kernel kills the largest process, whatever it is doing." : load <= p.cores ? "The load is below the number of cores, so everybody gets what they want." : p.nice > 0 ? "The photo jobs are nice: they step back when somebody else needs the processor, and take all that is left." : "More work than cores. Everybody waits a part of the time, the web server included."}
    >
      <Slider label="Processor cores" min={1} max={8} step={1} value={p.cores} onChange={(cores) => set({ cores })} />
      <Slider label="Photo jobs" min={0} max={12} step={1} value={p.jobs} onChange={(v) => set({ jobs: v })} />
      <Slider label="Nice value of the jobs" min={0} max={19} step={1} value={p.nice} onChange={(nice) => set({ nice })} />
      <Slider label="Memory per job" min={0.1} max={4} step={0.1} value={p.gb} show={(v) => `${fmt(v, 1)} GB`} onChange={(gb) => set({ gb })} />
      <Choice label="Stop one job" value={p.stop} options={[["none", "no"], ["TERM", "ask it (TERM)"], ["KILL", "force it (KILL)"]]} onChange={(stop) => set({ stop })} />
    </Bench>
  );
}
