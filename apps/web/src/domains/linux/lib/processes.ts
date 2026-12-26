export interface Work { name: string; wants: number; weight: number; gb: number }
/** Each step of "nice" gives a process about a fifth less than its neighbours. */
export const weight = (nice: number): number => 1.25 ** -nice;
/** Shares out the cores by weight. Nobody gets more than they want, and what is left goes to the others. */
export function share(cores: number, work: Work[]): number[] {
  const got = work.map(() => 0);
  let left = cores, open = work.map((_, i) => i);
  while (open.length && left > 1e-9) {
    const all = open.reduce((s, i) => s + work[i].weight, 0);
    const full = open.filter((i) => work[i].wants <= (left * work[i].weight) / all + 1e-12);
    if (!full.length) { for (const i of open) got[i] = (left * work[i].weight) / all; break; }
    for (const i of full) { got[i] = work[i].wants; left -= work[i].wants; }
    open = open.filter((i) => !full.includes(i));
  }
  return got;
}
/** If memory runs out, the kernel kills the largest process, again and again, until the rest fits. */
export function outOfMemory(work: Work[], gb: number): { left: Work[]; killed: string[] } {
  let left = [...work];
  const killed: string[] = [];
  while (left.reduce((s, w) => s + w.gb, 0) > gb + 1e-9) { const big = left.reduce((a, b) => (b.gb > a.gb ? b : a)); left = left.filter((w) => w !== big); killed.push(big.name); }
  return { left, killed };
}
