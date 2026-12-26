import type { Reply } from "./serve";

const plainWorker = () => new Worker(new URL("./run-code.worker.ts", import.meta.url), { type: "module" });
/** Runs a program in a worker of its own, so that an endless loop cannot freeze the page. Returns a way to stop it. */
export function runCode(code: string, seconds: number, then: (r: Reply) => void, make: () => Worker = plainWorker): () => void {
  const w = make();
  const stop = () => { clearTimeout(timer); w.terminate(); };
  const finish = (r: Reply) => { stop(); then(r); };
  const timer = setTimeout(() => finish({ rows: [], error: `Stopped after ${seconds} seconds. Is there a loop that never ends?` }), seconds * 1000);
  w.onmessage = (e: MessageEvent<Reply>) => finish(e.data);
  w.onerror = (e) => finish({ rows: [], error: e.message || "The program could not be started." });
  w.postMessage(code);
  return stop;
}
