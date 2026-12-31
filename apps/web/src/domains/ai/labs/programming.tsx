"use client";

import { Bench, Cells, Choice, Slider, Terminal, Toggle, useParams, Wide } from "./kit";

/* ------------------------------------------------------- values and names */
export function ValuesAndVariables() {
  const [p, set] = useParams({ step: 0, alias: false });
  const lines = [
    "price = 4",
    "count = 3",
    "total = price * count",
    "price = 5",
    "count = count + 1",
    p.alias ? "xs = [1, 2]; ys = xs; ys.append(3)" : "xs = [1, 2]; ys = xs.copy(); ys.append(3)",
  ];
  const names: string[] = [];
  if (p.step >= 1) names.push(`price = ${p.step >= 4 ? 5 : 4}`);
  if (p.step >= 2) names.push(`count = ${p.step >= 5 ? 4 : 3}`);
  if (p.step >= 3) names.push("total = 12");
  if (p.step >= 6) names.push(`xs = [${p.alias ? "1, 2, 3" : "1, 2"}]`, "ys = [1, 2, 3]");
  const shown = p.step === 0
    ? "# Nothing has run yet. Move the slider to run one line at a time."
    : lines.slice(0, p.step).map((line, i) => `${i + 1}  ${line}`).join("\n");
  return (
    <Bench p={p}
      stage={<Terminal tall label="A short Python program, and the names it has made so far">{`${shown}\n\nNames now:\n${names.length ? names.map((n) => `  ${n}`).join("\n") : "  (no names yet)"}`}</Terminal>}
      readout={[
        { label: "Line", value: p.step },
        { label: "total", value: p.step >= 3 ? 12 : "not yet", tone: "pos" },
        { label: "Items in xs", value: p.step < 6 ? 0 : p.alias ? 3 : 2, tone: "goal" },
      ]}
      say={
        p.step === 0 ? "Nothing has run yet, so there are no names. Run the lines one at a time and watch what each one changes."
        : p.step === 1 ? "This line gives the name price to the number 4. A name is a label stuck on a value."
        : p.step === 2 ? "Now count is a second name, for 3. Giving a name does not change the first one."
        : p.step === 3 ? "The right-hand side is worked out first: price times count is 4 times 3. Then the answer, 12, is given the name total."
        : p.step === 4 ? "price now points at 5 instead of 4. But total does not update by itself: it still holds the 12 that was worked out earlier."
        : p.step === 5 ? "count = count + 1 reads the old count, adds one, and sticks the name count on the new number. So count goes from 3 to 4."
        : p.alias ? "ys = xs does not copy the list. Both names point at the same list, so adding 3 through ys also changes what xs shows. That is why xs now has three items."
        : "ys = xs.copy() makes a separate list with the same items. Adding 3 to ys leaves xs alone, so xs still has two items."
      }
    >
      <Wide><Slider label="Lines run" min={0} max={6} step={1} value={p.step} onChange={(step) => set({ step })} /></Wide>
      <Wide><Toggle label="Make ys the same list as xs (ys = xs, no copy)" on={p.alias} onChange={(alias) => set({ alias })} /></Wide>
    </Bench>
  );
}

/* ---------------------------------------------------------- choices, loops */
export function ChoicesAndLoops() {
  const [p, set] = useParams({ start: 0, stop: 5, step: 1, offByOne: false });
  const end = p.stop + (p.offByOne ? 1 : 0);
  const values: number[] = [];
  for (let i = p.start; i < end; i += Math.max(1, p.step)) values.push(i);
  let running = 0;
  const rows = values.map((i) => `  i = ${String(i).padStart(2)}    running total = ${(running += i)}`);
  const baseCount = Math.max(0, Math.ceil((p.stop - p.start) / Math.max(1, p.step)));
  return (
    <Bench p={p}
      stage={<Terminal tall label="A loop over a range of numbers, and each turn of the loop">{`total = 0\nfor i in range(${p.start}, ${p.stop}${p.offByOne ? " + 1" : ""}, ${p.step}):\n    total = total + i\n    print(i, total)\n\nValues i takes: ${values.length ? values.join(", ") : "(none)"}\n${rows.length ? rows.join("\n") : "  (the loop body never runs)"}\n\ntotal = ${running}`}</Terminal>}
      readout={[
        { label: "Times round the loop", value: values.length, tone: "pos" },
        { label: "Sum", value: running, tone: "goal" },
        { label: "Last value", value: values.length ? values[values.length - 1] : "—" },
      ]}
      say={
        values.length === 0 ? "The loop never runs: the start is already at or past the stopping point, so there is nothing to count and the sum stays at zero."
        : p.offByOne && values.length > baseCount ? "Adding 1 to the stop moves the stopping point one further, so the loop takes one extra value it would otherwise have missed. One too many or one too few is the classic off-by-one mistake."
        : p.offByOne ? "Adding 1 to the stop moved the stopping point, but the step jumps over the gap, so no extra value was picked up this time."
        : p.step > 1 ? `range starts at ${p.start}, jumps ${p.step} at a time, and stops before ${p.stop}. The stop value itself is never included.`
        : `range starts at ${p.start} and stops before ${p.stop}, so ${p.stop} itself is not included. That is the part people most often get wrong.`
      }
    >
      <Slider label="Start (first value)" min={0} max={5} step={1} value={p.start} onChange={(start) => set({ start })} />
      <Slider label="Stop (not included)" min={1} max={12} step={1} value={p.stop} onChange={(stop) => set({ stop })} />
      <Slider label="Step (jump each time)" min={1} max={4} step={1} value={p.step} onChange={(step) => set({ step })} />
      <Wide><Toggle label="Add 1 to the stop (the off-by-one version)" on={p.offByOne} onChange={(offByOne) => set({ offByOne })} /></Wide>
    </Bench>
  );
}

/* ---------------------------------------------------------------- functions */
export function FunctionsBench() {
  const [p, set] = useParams({ x: 3, depth: 2, mutating: false });
  const inner = p.x * 2, middle = inner + 1, outer = middle * 10;
  const result = p.depth === 1 ? inner : p.depth === 2 ? middle : outer;
  const frames = p.depth === 1
    ? `inner(v = ${p.x})  ->  returns ${inner}`
    : p.depth === 2
      ? `middle(v = ${p.x})\n  inner(v = ${p.x})  ->  returns ${inner}\n  middle works out ${inner} + 1\nmiddle returns ${middle}`
      : `outer(v = ${p.x})\n  middle(v = ${p.x})\n    inner(v = ${p.x})  ->  returns ${inner}\n    middle works out ${inner} + 1, returns ${middle}\n  outer works out ${middle} * 10\nouter returns ${outer}`;
  const call = p.depth === 1 ? "inner" : p.depth === 2 ? "middle" : "outer";
  return (
    <Bench p={p}
      stage={<Terminal tall label="Functions calling functions, and a function given a list">{`def inner(v):\n    return v * 2\n\ndef middle(v):\n    return inner(v) + 1\n\ndef outer(v):\n    return middle(v) * 10\n\n${call}(${p.x})  ->  ${result}\n\nCalls, one inside another (each is a frame):\n${frames}\n\nbasket = [1, 2]\n\ndef add(items):\n${p.mutating ? "    items.append(3)\n    return items" : "    return items + [3]"}\n\nnew_basket = add(basket)\nbasket is now [${p.mutating ? "1, 2, 3" : "1, 2"}]\nnew_basket is [1, 2, 3]`}</Terminal>}
      readout={[
        { label: "Result", value: result, tone: "goal" },
        { label: "Frames", value: p.depth, tone: "pos" },
        { label: "Items in the original list", value: p.mutating ? 3 : 2, tone: "neg" },
      ]}
      say={`${p.depth === 1 ? "Only inner runs: it doubles the number it was given and hands the answer back." : p.depth === 2 ? "middle cannot finish until inner has answered, so two calls are open at once. Each call keeps its own v while it waits." : "outer waits for middle, and middle waits for inner, so three calls are open at once. The answers then come back out, innermost first."} ${p.mutating ? "And add changes the very list it was given, so the original basket grows too. That surprises people who expected it to stay as it was." : "And add builds a new list instead of changing the one it was given, so the original basket is left alone."}`}
    >
      <Slider label="Number given to the function (x)" min={0} max={9} step={1} value={p.x} onChange={(x) => set({ x })} />
      <Slider label="Calls deep (frames open at once)" min={1} max={3} step={1} value={p.depth} onChange={(depth) => set({ depth })} />
      <Wide><Toggle label="add() changes the list it is given" on={p.mutating} onChange={(mutating) => set({ mutating })} /></Wide>
    </Bench>
  );
}

/* ---------------------------------------------------- lists, dicts, strings */
export function ListsDictsStrings() {
  const [p, set] = useParams({ tab: "slice" as string, start: 0, stop: 3, step: 1, key: "tea" as string });
  const numbers = [10, 20, 30, 40, 50, 60];
  const picked = numbers.slice(p.start, p.stop).filter((_, i) => i % p.step === 0);
  const places = numbers.map((_, i) => i).slice(p.start, p.stop).filter((_, i) => i % p.step === 0);
  const prices: Record<string, number> = { tea: 2, coffee: 3, cake: 4 };
  const sentence = "the cat sat on the mat the cat";
  const counts: Record<string, number> = {};
  for (const word of sentence.split(" ")) counts[word] = (counts[word] ?? 0) + 1;
  const distinct = Object.keys(counts).length;
  const stage = p.tab === "lookup"
    ? `prices = {"tea": 2, "coffee": 3, "cake": 4}\n\nprices["${p.key}"]  ->  ${prices[p.key]}\n\nThe name "${p.key}" is the key.\n${prices[p.key]} is the value stored under it.`
    : p.tab === "words"
      ? `sentence = "${sentence}"\n\ncounts = {}\nfor word in sentence.split():\n    counts[word] = counts.get(word, 0) + 1\n\ncounts  ->  {${Object.entries(counts).map(([w, n]) => `"${w}": ${n}`).join(", ")}}`
      : `numbers = [10, 20, 30, 40, 50, 60]\n# places:  0   1   2   3   4   5\n\nnumbers[${p.start}:${p.stop}:${p.step}]  ->  [${picked.join(", ")}]\n\nPlaces picked: ${places.length ? places.join(", ") : "(none)"}`;
  return (
    <Bench p={p}
      stage={<Terminal tall label="Slicing a list, looking up a dict, or counting words">{stage}</Terminal>}
      readout={
        p.tab === "lookup"
          ? [{ label: "Items in the result", value: 1, tone: "goal" as const }, { label: "Price", value: prices[p.key], tone: "pos" as const }, { label: "Looked up", value: p.key }]
          : p.tab === "words"
            ? [{ label: "Items in the result", value: distinct, tone: "goal" as const }, { label: "Words in the sentence", value: sentence.split(" ").length, tone: "pos" as const }, { label: "Times \"the\" appears", value: counts.the }]
            : [{ label: "Items in the result", value: picked.length, tone: "goal" as const }, { label: "Result", value: `[${picked.join(", ")}]`, tone: "pos" as const }, { label: "Items in the list", value: numbers.length }]
      }
      say={
        p.tab === "lookup" ? "A dict stores a value under a name, called a key. You ask by name, not by place, so the order of the entries does not matter."
        : p.tab === "words" ? "split() cuts the sentence into words. Each word becomes a key in the dict, and a word seen again raises its count instead of making a second entry. So seven words leave five entries."
        : picked.length === 0 ? "The slice is empty: the start is at or past the stop, so no places are picked. Python gives an empty list rather than an error."
        : p.step > 1 ? `The slice starts at place ${p.start}, takes every ${p.step === 2 ? "second" : "third"} item, and stops before place ${p.stop}. The stop place itself is never included.`
        : `The slice takes places ${p.start} up to, but not including, place ${p.stop}. The stop is left out, just as it is in range.`
      }
    >
      <Wide><Choice label="Look at" value={p.tab} options={[["slice", "Slicing a list"], ["lookup", "Looking up in a dict"], ["words", "Counting words"]]} onChange={(tab) => set({ tab })} /></Wide>
      {p.tab === "slice" && <>
        <Slider label="Start place" min={0} max={5} step={1} value={p.start} onChange={(start) => set({ start })} />
        <Slider label="Stop place (not included)" min={0} max={6} step={1} value={p.stop} onChange={(stop) => set({ stop })} />
        <Wide><Slider label="Step (take every …th item)" min={1} max={3} step={1} value={p.step} onChange={(step) => set({ step })} /></Wide>
      </>}
      {p.tab === "lookup" && <Wide><Choice label="Key to look up" value={p.key} options={[["tea", "tea"], ["coffee", "coffee"], ["cake", "cake"]]} onChange={(key) => set({ key })} /></Wide>}
      {p.tab === "words" && <Wide><p className="text-sm text-bench-soft">The sentence never changes here. Compare the seven words going in with the entries that come out.</p></Wide>}
    </Bench>
  );
}

/* ------------------------------------------------------------------- numpy */
export function NumpyArrays() {
  const [p, set] = useParams({ op: "add" as string, amount: 1, whole: true });
  const grid = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  const change = (v: number) => p.op === "add" ? v + p.amount : p.op === "multiply" ? v * p.amount : v > p.amount ? 1 : 0;
  const out = grid.map((row) => row.map(change));
  const changed = out.flat().filter((v, i) => v !== grid.flat()[i]).length;
  const sum = out.flat().reduce((a, b) => a + b, 0);
  const wholeLine = p.op === "add" ? `b = a + ${p.amount}` : p.op === "multiply" ? `b = a * ${p.amount}` : `b = (a > ${p.amount}).astype(int)`;
  const cellLine = p.op === "add" ? `a[row, col] + ${p.amount}` : p.op === "multiply" ? `a[row, col] * ${p.amount}` : `1 if a[row, col] > ${p.amount} else 0`;
  const code = p.whole
    ? `import numpy as np\na = np.array([[1, 2, 3], [4, 5, 6], [7, 8, 9]])\n\n# the operation, in one line:\n${wholeLine}`
    : `import numpy as np\na = np.array([[1, 2, 3], [4, 5, 6], [7, 8, 9]])\n\n# the same operation, visiting every cell:\nb = a.copy()\nfor row in range(3):\n    for col in range(3):\n        b[row, col] = ${cellLine}`;
  return (
    <Bench p={p}
      stage={
        <div className="grid items-start gap-3 sm:grid-cols-[13rem_1fr]">
          <Cells label="The array after the operation" m={out} max={Math.max(...out.flat(), 1)} digits={0} size={56} mark={(i, j) => out[i][j] !== grid[i][j]} />
          <Terminal label="The numpy code that made the array">{code}</Terminal>
        </div>
      }
      readout={[
        { label: "Lines of code", value: p.whole ? 1 : 4, tone: "pos" },
        { label: "Sum", value: sum, tone: "goal" },
        { label: "Cells changed", value: changed, tone: "neg" },
      ]}
      say={`${p.op === "threshold" ? `Every cell is asked the same question — is it more than ${p.amount}? — and becomes 1 for yes and 0 for no.` : p.op === "multiply" ? `Every cell is multiplied by ${p.amount} at once.` : `The amount ${p.amount} is added to every cell at once.`} ${changed === 0 ? "Nothing actually changed this time, which is worth noticing before you trust the result. " : ""}${p.whole ? "One line says what to do to the whole array, and numpy does the visiting for you. The outlined cells are the ones that changed." : "Written as loops, you have to visit every cell yourself and say where each answer goes. The result is the same; there is just more to get wrong."}`}
    >
      <Wide><Choice label="Operation" value={p.op} options={[["add", "Add"], ["multiply", "Multiply"], ["threshold", "More than the amount? (1 or 0)"]]} onChange={(op) => set({ op })} /></Wide>
      <Slider label="Amount" min={0} max={5} step={1} value={p.amount} onChange={(amount) => set({ amount })} />
      <Wide><Toggle label="Do it to the whole array at once" on={p.whole} onChange={(whole) => set({ whole })} /></Wide>
    </Bench>
  );
}

/* ---------------------------------------------------------------- debugging */
interface Bug {
  name: string;
  wrong: number;
  right: number;
  program: (fixed: boolean) => string;
  clues: (fixed: boolean) => Record<string, string[]>;
  fix: string;
  hint: string;
}
const BUGS: Record<string, Bug> = {
  "off-by-one": {
    name: "Loop stops early",
    wrong: 5,
    right: 9,
    program: (fixed) => `prices = [2, 3, 4]\ntotal = 0\nfor i in range(len(prices)${fixed ? "" : " - 1"}):${fixed ? "   # fixed" : ""}\n    total = total + prices[i]\nprint(total)`,
    clues: (fixed) => ({
      input: ["prices is [2, 3, 4]: three prices go in."],
      middle: fixed
        ? ["i takes the values 0, 1, 2, so every price is visited.", "The running total goes 2, then 5, then 9."]
        : ["i takes only the values 0 and 1, so the last price is never visited.", "The running total goes 2, then 5, and then the loop ends."],
      output: [fixed ? "It prints 9, and 2 + 3 + 4 is 9. They match." : "It prints 5, but 2 + 3 + 4 is 9. The answer is short by exactly the last price."],
    }),
    fix: "range(len(prices)) already stops before the length, so subtracting 1 as well drops the last price. Taking the - 1 away lets the loop visit all three.",
    hint: "The input looks right, so follow the loop: which values does i actually take, and does it ever reach the last price?",
  },
  "wrong-variable": {
    name: "Wrong name used",
    wrong: 6,
    right: 8,
    program: (fixed) => `apples = 3\noranges = 5\ntotal = apples + ${fixed ? "oranges" : "apples"}${fixed ? "   # fixed" : ""}\nprint(total)`,
    clues: (fixed) => ({
      input: ["apples is 3 and oranges is 5: both numbers go in."],
      middle: fixed
        ? ["The addition is 3 + 5: each name is used once.", "Both names that were set up are actually used."]
        : ["The addition is 3 + 3: apples is used twice.", "oranges was set up and then never used anywhere."],
      output: [fixed ? "It prints 8, and 3 + 5 is 8. They match." : "It prints 6, but 3 + 5 is 8. The answer is what you get from doubling the first number."],
    }),
    fix: "The second apples should have been oranges. A name that is set up and never used is often the sign of exactly this mistake.",
    hint: "Check each name in the addition against the names that were set up. Is one of them never used?",
  },
  "not-updated": {
    name: "Total overwritten",
    wrong: 6,
    right: 15,
    program: (fixed) => `points = [4, 5, 6]\ntotal = 0\nfor point in points:\n    total = ${fixed ? "total + point" : "point"}${fixed ? "   # fixed" : ""}\nprint(total)`,
    clues: (fixed) => ({
      input: ["points is [4, 5, 6]: three scores go in."],
      middle: fixed
        ? ["total goes 4, then 9, then 15: each score is added to what was there.", "Nothing that was counted is thrown away."]
        : ["total goes 4, then 5, then 6: each score replaces the one before.", "Whatever was counted before is thrown away every turn."],
      output: [fixed ? "It prints 15, and 4 + 5 + 6 is 15. They match." : "It prints 6, which is just the last score. The earlier scores have vanished."],
    }),
    fix: "total = point throws the old total away each turn. total = total + point keeps it and adds the new score on top.",
    hint: "Watch total turn by turn. Does it grow, or does each new score simply replace it?",
  },
  "early-return": {
    name: "Return too soon",
    wrong: 2,
    right: 9,
    program: (fixed) => `def add_prices(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n${fixed ? "    return total   # fixed: outside the loop" : "        return total"}\n\nprint(add_prices([2, 3, 4]))`,
    clues: (fixed) => ({
      input: ["The function is given [2, 3, 4]: three prices go in."],
      middle: fixed
        ? ["The loop runs three times before anything is returned.", "total reaches 9, and only then does the function hand it back."]
        : ["The loop runs only once: return ends the function on the first turn.", "total is still just 2 when it is handed back."],
      output: [fixed ? "It prints 9, and 2 + 3 + 4 is 9. They match." : "It prints 2, which is only the first price. The rest were never reached."],
    }),
    fix: "The return was indented inside the loop, so the function left on the first turn. Moving it out, level with the for, lets the loop finish first.",
    hint: "Count how many times the loop body runs. Something is ending the function early — look at the indentation.",
  },
};

export function DebuggingBench() {
  const [p, set] = useParams({ bug: "off-by-one" as string, inspect: "output" as string, fixed: false });
  const bug = BUGS[p.bug] ?? BUGS["off-by-one"];
  const clues = bug.clues(p.fixed)[p.inspect] ?? [];
  const where = p.inspect === "input" ? "the input" : p.inspect === "middle" ? "the middle" : "the output";
  return (
    <Bench p={p}
      stage={<Terminal tall label="A small program with a bug, and what you see when you look at it">{`${bug.program(p.fixed)}\n\nLooking at ${where}:\n${clues.map((c) => `  - ${c}`).join("\n")}\n\nAnswer: ${p.fixed ? bug.right : bug.wrong}${p.fixed ? "  (right)" : ""}`}</Terminal>}
      readout={[
        { label: "Answer", value: p.fixed ? bug.right : bug.wrong, tone: p.fixed ? "goal" : "neg" },
        { label: "Clues shown", value: clues.length, tone: "pos" },
        { label: "Fixed", value: p.fixed ? "yes" : "no" },
      ]}
      say={p.fixed ? bug.fix : p.inspect === "input" ? "Start by checking what goes in. If the input is what you expected, the mistake is in what the program does with it, so look in the middle next." : p.inspect === "middle" ? bug.hint : "Compare what came out with what you expected. The size of the gap is itself a clue: it often equals exactly the piece that went missing."}
    >
      <Wide><Choice label="Bug" value={p.bug} options={Object.entries(BUGS).map(([k, v]) => [k, v.name] as const)} onChange={(bug) => set({ bug })} /></Wide>
      <Wide><Choice label="Look at" value={p.inspect} options={[["input", "The input"], ["middle", "The middle"], ["output", "The output"]]} onChange={(inspect) => set({ inspect })} /></Wide>
      <Wide><Toggle label="Show the fix" on={p.fixed} onChange={(fixed) => set({ fixed })} /></Wide>
    </Bench>
  );
}
