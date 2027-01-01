"use client";

import { Bar, Bench, C, Choice, Curve, Dot, Note, Plot, Slider, Terminal, Toggle, useParams, Wide } from "./kit";

const fmt = (n: number) => n.toLocaleString("en-GB");

/* ------------------------------------------------- searching and sorting */
const SIZES = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000];
const START = [5, 2, 8, 1, 7, 3, 6, 4];

interface Snap { bars: number[]; comparisons: number; moves: number }
function insertionSnaps(): Snap[] {
  const a = [...START];
  let comparisons = 0, moves = 0;
  const snaps: Snap[] = [{ bars: [...a], comparisons, moves }];
  for (let i = 1; i < a.length; i++) {
    const key = a[i];
    let j = i - 1;
    while (j >= 0) {
      comparisons++;
      if (a[j] > key) { a[j + 1] = a[j]; moves++; j--; } else break;
    }
    a[j + 1] = key;
    snaps.push({ bars: [...a], comparisons, moves });
  }
  return snaps;
}
function bubbleSnaps(): Snap[] {
  const a = [...START];
  let comparisons = 0, moves = 0;
  const snaps: Snap[] = [{ bars: [...a], comparisons, moves }];
  for (let end = a.length - 1; end > 0; end--) {
    for (let i = 0; i < end; i++) {
      comparisons++;
      if (a[i] > a[i + 1]) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; moves++; }
    }
    snaps.push({ bars: [...a], comparisons, moves });
  }
  return snaps;
}
const SORTS: Record<string, Snap[]> = { insertion: insertionSnaps(), bubble: bubbleSnaps() };

/** Worst case: the name searched for is not in the list at all. */
function binaryChecks(n: number): number[] {
  const remaining: number[] = [];
  let lo = 0;
  const hi = n - 1;
  while (lo <= hi) {
    remaining.push(hi - lo + 1);
    const mid = Math.floor((lo + hi) / 2);
    lo = mid + 1; // the name would come after every entry checked
  }
  return remaining;
}

export function SearchingAndSorting() {
  const [p, set] = useParams({ mode: "race" as string, n: 100, sort: "insertion" as string, step: 0 });
  const remaining = binaryChecks(p.n);
  const snaps = SORTS[p.sort] ?? SORTS.insertion;
  const snap = snaps[Math.min(p.step, snaps.length - 1)];
  const sorted = snap.bars.every((v, i) => v === i + 1);
  const raceStage = (
    <Terminal tall label="Searching a list that does not contain the name, checking one by one and halving">
      {`A list of ${fmt(p.n)} names. The name you want is not in it (the worst case).

Linear search — check each name in turn:
  checks every one of the ${fmt(p.n)} names before giving up.

Binary search — the list is sorted, so check the middle
and throw away the half that cannot contain the name:
  names still possible: ${remaining.map(fmt).join(" → ")} → 0
  ${remaining.length} checks, and it is certain the name is absent.`}
    </Terminal>
  );
  const sortStage = (
    <div className="space-y-3">
      <Plot x={[-0.6, 7.6]} y={[0, 9.6]} h={260} axes={false}
        label={`Eight bars being sorted by ${p.sort} sort, step ${p.step} of 7. The bars now read ${snap.bars.join(", ")}.`}>
        {snap.bars.map((v, i) => (
          <Bar key={i} x={i} width={0.68} y={v} color={v === i + 1 ? C.goal : C.neg} />
        ))}
        {snap.bars.map((v, i) => (
          <Note key={i} x={i} y={v + 0.35} anchor="middle">{v}</Note>
        ))}
      </Plot>
      <Terminal label="The sort being stepped through">
        {p.sort === "bubble"
          ? `Bubble sort: compare each neighbouring pair and swap any that\nare the wrong way round. One step is one full pass, after\nwhich the largest remaining bar has bubbled to the end.\n\nStep ${p.step} of 7:  [${snap.bars.join(", ")}]`
          : `Insertion sort: take the next bar and slide it left into its\nplace among the bars already sorted. One step inserts one bar;\nthe sorted part grows from the left.\n\nStep ${p.step} of 7:  [${snap.bars.join(", ")}]`}
      </Terminal>
    </div>
  );
  return (
    <Bench p={p}
      stage={p.mode === "sort" ? sortStage : raceStage}
      readout={p.mode === "sort"
        ? [
            { label: "Comparisons so far", value: snap.comparisons, tone: "pos" as const },
            { label: "Swaps or shifts", value: snap.moves, tone: "neg" as const },
            { label: "Sorted", value: sorted ? "yes" : "not yet", tone: "goal" as const },
          ]
        : [
            { label: "List size", value: fmt(p.n) },
            { label: "Linear comparisons", value: fmt(p.n), tone: "neg" as const },
            { label: "Binary comparisons", value: remaining.length, tone: "goal" as const },
          ]}
      say={p.mode === "sort"
        ? sorted
          ? p.sort === "bubble"
            ? `The bars are in order, but bubble sort does not know that: it keeps making passes, comparing neighbours, until every pass is done. That is why its comparisons keep rising after the bars look sorted.`
            : `Sorted, in ${snap.comparisons} comparisons. Insertion sort did less comparing than bubble sort on these bars, because each bar only slides past the larger bars to its left.`
          : p.sort === "bubble"
            ? "Each pass compares every neighbouring pair once and swaps the pairs that are the wrong way round, so the largest bar left standing ends each pass at the right-hand end."
            : "Each step takes one more bar from the unsorted right-hand side and slides it left until it sits in order among the bars already sorted."
        : `With ${fmt(p.n)} names, checking one by one takes ${fmt(p.n)} comparisons in the worst case. Halving a sorted list takes only ${remaining.length}: each check throws away about half of what is left. Make the list ten times longer and linear search does ten times the work, while binary search needs only about three more checks.`}
    >
      <Wide><Choice label="Look at" value={p.mode} options={[["race", "Race the searches"], ["sort", "Sort eight bars"]]} onChange={(mode) => set({ mode })} /></Wide>
      {p.mode === "race" && (
        <Wide>
          <Slider label="List size (names in the list)" min={0} max={SIZES.length - 1} step={1}
            value={Math.max(0, SIZES.indexOf(p.n))} show={() => fmt(p.n)}
            onChange={(i) => set({ n: SIZES[i] })} />
        </Wide>
      )}
      {p.mode === "sort" && <>
        <Choice label="Sort" value={p.sort} options={[["insertion", "Insertion sort"], ["bubble", "Bubble sort"]]} onChange={(sort) => set({ sort })} />
        <Slider label="Step" min={0} max={7} step={1} value={p.step} onChange={(step) => set({ step })} />
      </>}
    </Bench>
  );
}

/* ------------------------------------------------------ cost of a program */
const NS = [16, 32, 64, 128, 256, 512, 1024];
const FAMILIES: { name: string; f: (n: number) => number; color: string; example: string }[] = [
  { name: "O(1)", f: () => 1, color: C.goal, example: "look a price up in a dict" },
  { name: "O(log n)", f: (n) => Math.log2(Math.max(1, n)), color: "#7fe3c4", example: "binary search a sorted list" },
  { name: "O(n)", f: (n) => n, color: C.neg, example: "check every name in a list" },
  { name: "O(n log n)", f: (n) => n * Math.log2(Math.max(1, n)), color: "#e79bff", example: "a good sort, such as sorted()" },
  { name: "O(n²)", f: (n) => n * n, color: C.pos, example: "compare every pair, or bubble sort" },
];

export function CostOfProgram() {
  const [p, set] = useParams({ n: 64, logScale: false });
  const plot = (v: number) => (p.logScale ? Math.log10(Math.max(1, v)) : v);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <Plot x={[0, 1024]} y={p.logScale ? [0, 6.4] : [0, 1100000]} h={320}
            label={`Growth curves for operations against list size n, on a ${p.logScale ? "logarithmic" : "ordinary"} scale. At n equals ${p.n}, the operations are ${FAMILIES.map((f) => `${f.name} ${fmt(Math.round(f.f(p.n)))}`).join(", ")}.`}
            xLabel="n (items)" yLabel={p.logScale ? "log10(operations)" : "operations"}>
            {FAMILIES.map((f) => (
              <Curve key={f.name} f={(x) => plot(f.f(x))} color={f.color} />
            ))}
            {FAMILIES.map((f) => (
              <Dot key={f.name} x={p.n} y={plot(f.f(p.n))} color={f.color} />
            ))}
            {p.logScale && FAMILIES.map((f) => (
              <Note key={f.name} x={1030} y={plot(f.f(1024))} dx={-58} dy={4} color={f.color}>{f.name}</Note>
            ))}
          </Plot>
          <Terminal label="What each growth family looks like in a program">
            {FAMILIES.map((f) => `${f.name.padEnd(11)} ${f.example}`).join("\n")}
          </Terminal>
        </div>
      }
      readout={FAMILIES.map((f) => ({
        label: `Operations, ${f.name}`,
        value: fmt(Math.round(f.f(p.n))),
        tone: (f.name === "O(n²)" ? "neg" : f.name === "O(1)" ? "goal" : "pos") as "neg" | "goal" | "pos",
      }))}
      say={p.logScale
        ? `On a log scale each step up is ten times the operations, so all five curves fit on one picture. Read the gaps: at n = ${fmt(p.n)}, O(n²) is ${fmt(p.n * p.n)} operations while O(n log n) is ${fmt(p.n * Math.log2(p.n))}. The shape of the curve, not where it starts, decides who wins as n grows.`
        : `On an ordinary scale the O(n²) curve shoots off the top and squashes the rest flat along the bottom — which is the point. At n = ${fmt(p.n)} it already needs ${fmt(p.n * p.n)} operations, against ${fmt(p.n)} for O(n). Switch the log scale on to see the other curves at all.`}
    >
      <Slider label="List size (n)" min={0} max={NS.length - 1} step={1}
        value={Math.max(0, NS.indexOf(p.n))} show={() => fmt(p.n)}
        onChange={(i) => set({ n: NS[i] })} />
      <Toggle label="Log scale for operations (each step up is ×10)" on={p.logScale} onChange={(logScale) => set({ logScale })} />
    </Bench>
  );
}

/* ---------------------------------------------- recursion, trees, graphs */
const GRAPH: Record<string, string[]> = {
  cafe: ["park", "market"],
  park: ["cafe", "river", "library"],
  river: ["park", "station"],
  station: ["river", "market"],
  market: ["station", "cafe", "library"],
  library: ["park", "market"],
};

function treeLines(depth: number, prefix = ""): string[] {
  if (depth === 0) return [`${prefix}explore(0)  →  returns 1`];
  return [
    `${prefix}explore(${depth})`,
    ...treeLines(depth - 1, `${prefix}  `),
    ...treeLines(depth - 1, `${prefix}  `),
  ];
}

export function RecursionTreesGraphs() {
  const [p, set] = useParams({ mode: "recursion" as string, depth: 2, node: "cafe" as string });
  const bottom = 2 ** p.depth;
  const total = 2 ** (p.depth + 1) - 1;
  const shownDepth = Math.min(p.depth, 4);
  const neighbours = GRAPH[p.node] ?? [];
  const edges = Object.values(GRAPH).reduce((sum, ns) => sum + ns.length, 0) / 2;
  const recursionStage = (
    <Terminal tall label={`A function that calls itself twice, ${p.depth} levels deep, ${total} calls in all`}>
      {`def explore(depth):
    if depth == 0:            # the base case: stop here
        return 1
    return explore(depth - 1) + explore(depth - 1)

explore(${p.depth})  →  ${bottom}

The calls form a tree${p.depth > shownDepth ? ` (first ${shownDepth} levels shown)` : ""}:
${treeLines(shownDepth).join("\n")}${p.depth > shownDepth ? `\n  … and ${fmt(total - (2 ** (shownDepth + 1) - 1))} more calls below` : ""}`}
    </Terminal>
  );
  const graphStage = (
    <Terminal tall label={`A graph of places near the café, stored as a dict of lists, with the neighbours of ${p.node}`}>
      {`paths = {
${Object.entries(GRAPH).map(([place, ns]) => `    "${place}": [${ns.map((n) => `"${n}"`).join(", ")}],`).join("\n")}
}

paths["${p.node}"]  →  [${neighbours.map((n) => `"${n}"`).join(", ")}]

From the ${p.node} you can walk straight to: ${neighbours.join(", ")}.
Each path is written twice, once at each end, because
you can walk it in either direction.`}
    </Terminal>
  );
  return (
    <Bench p={p}
      stage={p.mode === "graph" ? graphStage : recursionStage}
      readout={p.mode === "graph"
        ? [
            { label: "Neighbours", value: neighbours.length, tone: "goal" as const },
            { label: "Places in the graph", value: Object.keys(GRAPH).length, tone: "pos" as const },
            { label: "Paths (edges)", value: edges, tone: "neg" as const },
          ]
        : [
            { label: "Depth", value: p.depth },
            { label: "Calls at the bottom", value: fmt(bottom), tone: "neg" as const },
            { label: "Calls in all", value: fmt(total), tone: "goal" as const },
          ]}
      say={p.mode === "graph"
        ? `A graph is stored as a dict of lists: each place is a key, and its list holds the places it connects to. Looking up the ${p.node} gives its ${neighbours.length} neighbours at once, and a route is just following those lists from place to place.`
        : `Each call makes two smaller calls, so the calls form a tree. One more level of depth doubles the calls at the bottom: at depth ${p.depth} there are ${fmt(bottom)} of them, and ${fmt(total)} calls in all. The base case, depth 0, is what stops the tree growing for ever.`}
    >
      <Wide><Choice label="Look at" value={p.mode} options={[["recursion", "Recursion: a tree of calls"], ["graph", "A graph: places and paths"]]} onChange={(mode) => set({ mode })} /></Wide>
      {p.mode === "graph"
        ? <Wide><Choice label="Place" value={p.node} options={Object.keys(GRAPH).map((place) => [place, place] as const)} onChange={(node) => set({ node })} /></Wide>
        : <Wide><Slider label="Depth (levels below the first call)" min={0} max={6} step={1} value={p.depth} onChange={(depth) => set({ depth })} /></Wide>}
    </Bench>
  );
}

/* ----------------------------------------------------- hashing and sets */
const WORDS = ["tea", "coffee", "cake", "milk", "sugar", "oat", "rye", "jam", "soup", "rice", "plum", "fig"];

/** A small hash of the kind real ones use: mix each letter in, then take the remainder. */
function bucketOf(word: string, buckets: number): number {
  let h = 5381;
  for (const ch of word) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return h % buckets;
}

export function HashingAndSets() {
  const [p, set] = useParams({ buckets: 6 });
  const buckets: string[][] = Array.from({ length: p.buckets }, () => []);
  for (const word of WORDS) buckets[bucketOf(word, p.buckets)].push(word);
  const longest = Math.max(...buckets.map((b) => b.length));
  const collisions = buckets.reduce((sum, b) => sum + Math.max(0, b.length - 1), 0);
  const cakeBucket = bucketOf("cake", p.buckets);
  return (
    <Bench p={p}
      stage={
        <Terminal tall label={`Twelve café words hashed into ${p.buckets} buckets, the longest chain holding ${longest} words`}>
          {`Twelve words from the café menu, each hashed to a bucket:
  h = 5381; for each letter: h = h * 33 + letter code
  bucket = h % ${p.buckets}   (the remainder on dividing by ${p.buckets})

${buckets.map((b, i) => `  bucket ${String(i).padStart(2)}: ${b.length ? b.join(" → ") : "(empty)"}`).join("\n")}

Looking up "cake": hash it, go straight to bucket ${cakeBucket},
then check only that chain: ${buckets[cakeBucket].join(", ")}.`}
        </Terminal>
      }
      readout={[
        { label: "Buckets", value: p.buckets },
        { label: "Longest chain", value: longest, tone: "neg" },
        { label: "Collisions", value: collisions, tone: "pos" },
        { label: "Words per bucket (average)", value: (WORDS.length / p.buckets).toFixed(2).replace(/\.?0+$/, ""), tone: "goal" },
      ]}
      say={`The hash sends each word to a bucket, so a lookup only searches one short chain instead of all twelve words. With ${p.buckets} buckets the longest chain holds ${longest} word${longest === 1 ? "" : "s"} and ${collisions} word${collisions === 1 ? "" : "s"} landed in a bucket that was already taken — those are the collisions. More buckets mean shorter chains, at the cost of more empty buckets.`}
    >
      <Wide><Slider label="Buckets" min={3} max={16} step={1} value={p.buckets} onChange={(buckets) => set({ buckets })} /></Wide>
    </Bench>
  );
}
