"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil, Play, Undo2 } from "lucide-react";
import { CLIENT, type Programs } from "@/domains/client";
import { LabButton } from "./controls";
import type { Params, Spot } from "./params";
import { plain } from "./program";
import { runCode } from "./run-code";
import type { Reply } from "./serve";

/** Lessons finish in a moment. The large labs repeat their whole training, which takes longer. */
const limit = (name: string) => (name.startsWith("lab-") ? 60 : 10);

interface Props { spot: Spot; p: Params; idle: boolean }
/** Fetches the programs of the domain when somebody asks for the code. */
export function LiveCode(props: Props) {
  const { domain } = props.spot;
  const [all, setAll] = useState<Programs | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let on = true;
    const load = CLIENT[domain].programs?.();
    if (!load) { queueMicrotask(() => { if (on) setFailed(true); }); return () => { on = false; }; }
    load.then((m) => { if (on) setAll(m); }, () => { if (on) setFailed(true); });
    return () => { on = false; };
  }, [domain, tries]);
  if (all) return <Program {...props} all={all} />;
  return failed
    ? <p className="text-sm text-bench-soft">The code could not be loaded. <button type="button" className="font-semibold underline underline-offset-4" onClick={() => { setFailed(false); setTries(tries + 1); }}>Try again</button></p>
    : <p className="text-sm text-bench-soft">Fetching the code…</p>;
}

/** The calculation behind the bench as a short program. Lime parts follow the controls. It can be edited and really runs. */
function Program({ spot, p, idle, all }: Props & { all: Programs }) {
  const program = all.CODE[spot.name];
  const parts = program ? program(p) : [];
  const live = plain(parts);
  const [mine, setMine] = useState<string | null>(null);
  const [out, setOut] = useState<Reply | "running" | null>(null);
  const [ran, setRan] = useState("");
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const code = mine ?? live;
  // The with-code list and the programs are checked against each other in
  // tests; if they ever drift, the bench keeps working and only the code
  // view is missing, instead of the whole bench falling over.
  if (!program) return <p className="text-sm text-bench-soft">The code behind this bench is not available.</p>;

  const run = () => {
    stop.current?.();
    setOut("running");
    setRan(code);
    stop.current = runCode(code, limit(spot.name), setOut, all.worker);
  };

  return (
    <div id="code" className="scroll-mt-24 space-y-3">
      {mine === null ? (
        <pre className="max-h-[26rem] overflow-auto rounded-lg bg-bench-deep p-3 font-mono text-[0.8rem] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]" tabIndex={0} aria-label="Code that follows the controls">
          {parts.map((x, i) => (x.live ? <b key={i} className="font-semibold text-goal">{x.t}</b> : <span key={i}>{x.t}</span>))}
        </pre>
      ) : (
        <textarea
          aria-label="Your version of the code" value={mine} spellCheck={false} autoCapitalize="off" autoCorrect="off" rows={Math.min(26, mine.split("\n").length + 1)} onChange={(e) => setMine(e.target.value)}
          className="block w-full resize-y rounded-lg border border-bench-line bg-bench-deep p-3 font-mono text-base leading-relaxed whitespace-pre sm:text-[0.8rem]"
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <LabButton primary onClick={run} disabled={out === "running"}><Play /> {out === "running" ? "Running…" : "Run the code"}</LabButton>
        {mine === null ? <LabButton onClick={() => setMine(live)}><Pencil /> Edit</LabButton> : <LabButton onClick={() => setMine(null)}><Undo2 /> Follow the bench again</LabButton>}
      </div>
      {out && out !== "running" && (
        <div aria-live="polite" className="rounded-lg bg-bench-deep p-3 text-sm" data-output>
          {out.error && <p className="font-mono text-[0.8rem] text-pos">{out.error}</p>}
          <dl className="space-y-1.5">{out.rows.map((r, i) => <div key={i} className="flex flex-wrap items-baseline gap-x-3"><dt className="text-bench-soft">{r.label}</dt><dd className="font-mono text-[0.85rem] font-semibold whitespace-pre-wrap">{r.value}</dd></div>)}</dl>
          {ran !== code && <p className="mt-2 text-xs text-bench-soft">The code has changed since this result.</p>}
        </div>
      )}
      <p className="text-xs leading-relaxed text-bench-soft" data-idle={idle}>{mine === null && idle && "The bench has not run yet. The code runs the simulation to its end. "}{mine === null ? "JavaScript. The lime parts change with the controls above." : "This is your copy. It no longer follows the controls."} It runs on your device with the same functions the bench uses.</p>
      <Functions code={code} domain={spot.domain} />
    </div>
  );
}

/** The source of every library function the program calls, straight from the file the bench runs. */
function Functions({ code, domain }: { code: string; domain: string }) {
  const [all, setAll] = useState<Record<string, string> | null>(null);
  const used = all ? Object.keys(all).filter((n) => new RegExp(`\\b${n}\\b`).test(code)) : [];
  return (
    <details className="text-sm" onToggle={(e) => { if (e.currentTarget.open && !all) fetch(`/${domain}/library.json`).then((r) => r.json()).then(setAll, () => {}); }}>
      <summary className="cursor-pointer font-semibold">How those functions are written</summary>
      <div className="mt-3 space-y-3">{used.map((n) => <pre key={n} className="overflow-x-auto rounded-lg bg-bench-deep p-3 font-mono text-[0.76rem] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{all![n]}</pre>)}</div>
    </details>
  );
}
