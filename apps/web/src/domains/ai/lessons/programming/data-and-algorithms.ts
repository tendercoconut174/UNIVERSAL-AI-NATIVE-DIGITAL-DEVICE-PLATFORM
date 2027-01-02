import type { Lesson } from "../../../types.ts";

const chapter = "Data and algorithms";

export const DATA_AND_ALGORITHMS: Lesson[] = [
  {
    slug: "searching-and-sorting", title: "Searching and sorting", chapter, minutes: 12, also: ["linear search", "binary search", "insertion sort", "bubble sort", "sorted list", "algorithm", "comparisons"],
    summary: "Finding one thing in a list, and putting a list in order, without checking everything.",
    idea: {
      what: "Searching is finding whether a value is in a list, and where. Linear search checks each item in turn. If the list is sorted, binary search checks the middle and throws away the half that cannot contain the value, again and again. Sorting puts a list in order: insertion sort slides each item into place among those already sorted; bubble sort swaps neighbouring pairs that are the wrong way round.",
      problem: "The café is asked all day whether an item is on the menu. Checking every entry for every customer is fine for eight items and hopeless for a million. Sorting once makes every later search cheap.",
      example: {
        say: "Eight sorted prices: [2, 3, 4, 5, 7, 9, 11, 14]. Find 11: check the middle, keep the half that could hold it, repeat.",
        table: { head: ["Check", "Middle value", "11 compared with it", "Half kept"], rows: [["1", "5", "11 is larger", "the right half: 7, 9, 11, 14"], ["2", "9", "11 is larger", "the right half: 11, 14"], ["3", "11", "equal — found", "—"]] },
        then: "Three checks, where linear search checks seven prices before reaching 11. Each check halves what is left, so checks grow very slowly as the list grows. The catch: the list must be sorted, or “the half that cannot contain it” means nothing.",
      },
      words: [
        { term: "Linear search", means: "checking items one by one from the start until the value is found or the list ends." },
        { term: "Binary search", means: "checking the middle of a sorted list and discarding the half that cannot hold the value." },
        { term: "Comparison", means: "one check of a value against another. Counting them measures the work." },
        { term: "Insertion sort", means: "sliding each item left into its place among those already sorted." },
        { term: "Bubble sort", means: "passes swapping out-of-order neighbours, so large items bubble to the end." },
        { term: "Worst case", means: "the most work possible, such as searching for something absent." },
      ],
    },
    intuition: ["Linear search is reading a guest list from the top. Binary search is opening a phone book in the middle: too far, go left; not far enough, go right. It works only because the book is in order."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "1,000 names", s: "sorted" }, { t: "Check the middle", s: "500 left", tone: "neg" }, { t: "Check the middle again", s: "250, then 125…", tone: "pos" }, { t: "Found or absent", s: "within 10 checks", tone: "goal" }] }, say: "Halving is powerful: a thousand names, ten checks; a million, twenty." },
      { d: { kind: "tokens", rows: [{ name: "Insertion sort, sorted part growing", items: [{ t: "2, 5", tone: "goal" }, { t: "8, 1, 7, 3, 6, 4", tone: "plain" }] }, { name: "Bubble sort, largest bubbled to the end", items: [{ t: "2, 5, 1, 7, 3, 6, 4", tone: "plain" }, { t: "8", tone: "goal" }] }] }, say: "Insertion sort grows a sorted stretch from the left; bubble sort settles the largest bar at the right." },
    ],
    bench: "Linear against binary search as the list grows from 10 to 1,000,000 names (the name is absent: the worst case), and eight bars to sort step by step.",
    experiments: [
      { try: "Race the searches with a list size of 1,000.", set: { mode: "race", n: 1000, sort: "insertion", step: 0 }, see: "“Linear comparisons” reads 1,000, “Binary comparisons” 10. Linear search checked every name; binary search halved 1,000 → 500 → 250 and was certain after ten checks." },
      { try: "Double the list size to 2,000.", set: { mode: "race", n: 2000, sort: "insertion", step: 0 }, see: "Linear comparisons double to 2,000; binary comparisons rise by one, to 11. One extra halving deals with twice as many names." },
      { try: "Sort the eight bars with insertion sort, stepping to step 7, the end.", set: { mode: "sort", n: 2000, sort: "insertion", step: 7 }, see: "“Sorted” reads yes, after 19 comparisons and 14 shifts. Each bar slid left past only the larger bars." },
      { try: "Sort the same bars with bubble sort, also to step 7.", set: { mode: "sort", n: 2000, sort: "bubble", step: 7 }, see: "Also sorted, same 14 swaps — but 28 comparisons. The bars were in order by step 4; bubble sort kept comparing for three more passes. Same answer, more work." },
    ],
    hood: [
      "**1. Linear search needs nothing.** Any order works; for a short list it is the right tool. Worst case, it checks everything.",
      "**2. Binary search needs order.** Keep two ends, `lo` and `hi`; check the middle and move one end past it.",
      "**3. Halving runs out fast.** $n$ items need about $\\log_2 n$ checks: 10 for a thousand, 20 for a million.",
      "**4. Sorting is the entrance fee.** A good sort costs about $n \\log n$ comparisons, paid once; then every search is cheap.",
      "**5. Python already sorts.** `sorted(xs)` returns a new list, `xs.sort()` sorts in place — both far faster than the bench sorts.",
    ],
    maths: [
      { say: "Worst-case comparisons, for a list of $n$ items:", tex: "\\text{linear} = n \\qquad \\text{binary} = \\lfloor \\log_2 n \\rfloor + 1", where: [["\\log_2 n", "how many times $n$ can be halved before reaching 1"], ["\\lfloor \\cdot \\rfloor", "round down to a whole number"]] },
      { say: "For a million names, that is the difference between a million checks and twenty:", tex: "\\lfloor \\log_2 1{,}000{,}000 \\rfloor + 1 = 19 + 1 = 20" },
      { say: "Bubble sort compares every neighbouring pair on every pass, which adds up to:", tex: "(n-1) + (n-2) + \\dots + 1 = \\frac{n(n-1)}{2} \\qquad n = 8: \\ \\frac{8 \\times 7}{2} = 28", where: [["n", "how many bars are being sorted"]] },
    ],
    code: "def linear_search(xs, target):\n    for place, value in enumerate(xs):\n        if value == target:\n            return place\n    return -1\n\ndef binary_search(xs, target):   # xs must be sorted\n    lo, hi = 0, len(xs) - 1\n    checks = 0\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        checks += 1\n        if xs[mid] == target:\n            return mid, checks\n        elif xs[mid] < target:\n            lo = mid + 1         # throw away the left half\n        else:\n            hi = mid - 1         # throw away the right half\n    return -1, checks\n\nprices = [2, 3, 4, 5, 7, 9, 11, 14]\nprint(linear_search(prices, 11))   # 6, after checking 7 prices\nprint(binary_search(prices, 11))   # (6, 3)\nprint(binary_search(prices, 6))    # (-1, 3), absent, and certain\n\ndef insertion_sort(xs):\n    xs = xs.copy()\n    for i in range(1, len(xs)):\n        key = xs[i]\n        j = i - 1\n        while j >= 0 and xs[j] > key:\n            xs[j + 1] = xs[j]\n            j -= 1\n        xs[j + 1] = key\n    return xs\n\nprint(insertion_sort([5, 2, 8, 1]))   # [1, 2, 5, 8]\nprint(sorted([5, 2, 8, 1]))           # [1, 2, 5, 8], the built-in",
    detail: {
      use: ["Binary search (or `bisect`) on a large list that stays sorted and is searched often.", "Insertion sort’s idea for a nearly sorted list: each item slides only a little.", "`sorted()` and `in` for everyday code; hand-written versions for understanding."],
      avoid: ["Binary searching an unsorted list: wrong answers, quietly.", "Sorting before one search of a short list; the sort costs more than the scan."],
      mistakes: [
        { see: "Binary search says a present item is absent.", fix: "The list was not sorted as the search assumes. Check the order." },
        { see: "The search loop never ends.", fix: "`lo` or `hi` is not moving past `mid`. Write `lo = mid + 1` and `hi = mid - 1`, not `lo = mid`." },
        { see: "JavaScript sorts [10, 9, 100] as [10, 100, 9].", fix: "It sorts as text by default; pass a comparing function." },
      ],
      compare: { head: ["Python", "On this site (JavaScript)", "Note"], rows: [["11 in prices", "prices.includes(11)", "Both scan the list one by one."], ["prices.index(11)", "prices.indexOf(11)", "Both give the place, and both scan."], ["sorted(prices)", "[...prices].sort((a, b) => a - b)", "JavaScript needs the function, or sorts as text."], ["prices.sort()", "prices.sort((a, b) => a - b)", "Both sort the list itself, in place."], ["import bisect; bisect.bisect(prices, 11)", "no built-in", "Python’s binary search, ready-made."], ["(lo + hi) // 2", "Math.floor((lo + hi) / 2)", "Whole-number division, spelt differently."], ["return -1", "return -1;", "“Not found” is -1 in both, by convention."]] },
    },
    practice: ["Predict worst-case binary comparisons at 1,000,000 names, then check on the bench. Sort [4, 1, 3, 2] by hand both ways, counting comparisons (6 each) — then find four numbers where they differ."],
    quiz: [
      { q: "Binary search is run on the unsorted list [7, 2, 9, 4] looking for 4. What can go wrong?", options: ["Nothing; it works on any list, sorted or not", "It is slower but still finds the right answer", "It can report 4 absent, because halves assume order"], answer: 2, why: "It checks the middle, 2, keeps the right half, then checks 9 and discards everything from there on — including the 4. Without order, “the half that cannot contain it” is a guess." },
      { q: "A sorted list doubles from 1,000 to 2,000 names. Worst-case binary comparisons go from 10 to…", options: ["20 comparisons, twice as many", "11 comparisons, one more halving", "10 comparisons, unchanged"], answer: 1, why: "Doubling adds one halving. Linear search would double to 2,000." },
      { q: "Insertion sort is run on eight bars that are already sorted. How many comparisons?", options: ["7", "28", "0"], answer: 0, why: "Each later bar is compared once with its neighbour and left in place. Bubble sort still makes all 28." },
    ],
    deeper: [
      "**Real sorts are cleverer.** Python’s Timsort spots stretches already in order and merges them, at about $n \\log n$ comparisons. Bubble sort survives because it is easy to see.",
      "**Searching without sorting.** A dict or set finds things faster still — the hashing lesson, later in this chapter. Sorting wins when you need items in order, or the nearest value.",
    ],
  },
  {
    slug: "cost-of-a-program", title: "The cost of a program", chapter, minutes: 11, also: ["big O", "complexity", "time complexity", "growth", "O(n)", "O(n log n)", "quadratic", "scaling"],
    summary: "How the work a program does grows as its input grows, and why that matters more than speed on small inputs.",
    idea: {
      what: "The cost of a program is how many operations it does, counted against its input size, $n$. Big O names the shape of that growth: $O(1)$ never grows, $O(\\log n)$ grows by halving, $O(n)$ in step with the input, $O(n \\log n)$ a little faster, $O(n^2)$ as the square. Constant multipliers are dropped.",
      problem: "The café’s program is instant on a day’s orders and unusable on a year’s. Nothing changed except $n$. Timing small inputs cannot say which programs survive large ones; the growth shape can.",
      example: {
        say: "Three programs over the same orders: check each once, sort them well, and compare every pair. Count operations as $n$ grows.",
        table: { head: ["n (orders)", "O(n): check each", "O(n log n): a good sort", "O(n²): every pair"], rows: [["16", "16", "64", "256"], ["64", "64", "384", "4,096"], ["1,024", "1,024", "10,240", "1,048,576"]] },
        then: "At 16 orders all three feel instant. At 1,024 the pair-comparing program does a thousand times the work of the checking one. The shapes pulled apart — that is what Big O warns about.",
      },
      words: [
        { term: "n", means: "the size of the input: items in the list, orders in the day, rows in the table." },
        { term: "Operation", means: "one small step of work, such as a comparison." },
        { term: "Big O", means: "the growth shape of the cost as $n$ grows, written $O(n)$, $O(n^2)$ and so on. Constants are dropped." },
        { term: "Constant factor", means: "a fixed multiplier, such as $100n$ operations instead of $n$. Outgrown at large $n$." },
        { term: "Quadratic", means: "$O(n^2)$: double the input, quadruple the work. Nested loops usually mean this." },
        { term: "Logarithmic", means: "$O(\\log n)$ growth: double the input, add one step. Halving searches grow this way." },
      ],
    },
    intuition: ["Serving customers one at a time is $O(n)$: twice the customers, twice the wait. Every customer greeting every other is $O(n^2)$: twice the customers, four times the handshakes."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "n doubles", s: "16 → 32 → 64" }, { t: "O(log n)", s: "one more step", tone: "goal" }, { t: "O(n)", s: "twice the work", tone: "pos" }, { t: "O(n²)", s: "four times the work", tone: "neg" }] }, say: "Ask what doubling the input does. That one question sorts most programs into their family." },
      { d: { kind: "tokens", rows: [{ name: "At n = 1,024, operations", items: [{ t: "O(1): 1", tone: "goal" }, { t: "O(log n): 10", tone: "pos" }, { t: "O(n): 1,024", tone: "plain" }, { t: "O(n²): 1,048,576", tone: "neg" }] }] }, say: "The families are not close. At a thousand items the quadratic program does a million operations." },
    ],
    bench: "The five growth curves against $n$, operations for each family at the chosen $n$, and a log-scale switch to see slow curves beside fast ones.",
    experiments: [
      { try: "Set n to 1,024, with the log scale off.", set: { n: 1024, logScale: false }, see: "“Operations, O(n²)” reads 1,048,576; O(n) reads 1,024, O(n log n) 10,240. The quadratic curve has shot off the top and squashed the rest flat." },
      { try: "Set n back to 16, log scale still off.", set: { n: 16, logScale: false }, see: "O(n²) reads only 256, against 16 for O(n). Every program feels instant at this size — why small tests hide quadratic costs." },
      { try: "Return n to 1,024 and switch the log scale on.", set: { n: 1024, logScale: true }, see: "All five curves fit, each step up meaning ten times the operations. The gap between O(n log n) and O(n²) is about two steps: a hundredfold." },
      { try: "Halve n to 512 and switch the log scale off.", set: { n: 512, logScale: false }, see: "O(n²) falls to 262,144 — a quarter of its value at 1,024, not a half. O(n log n) falls only to 4,608." },
    ],
    hood: [
      "**1. Count operations, not seconds.** Seconds depend on the machine; operations depend on the program and $n$.",
      "**2. Drop constants and small terms.** $100n + 5$ is $O(n)$: as $n$ grows, the shape is the $n$.",
      "**3. Loops multiply.** One loop over $n$ items is $O(n)$; a loop inside it is $O(n^2)$.",
      "**4. Halving is logarithmic.** Anything that discards half its remaining work each step — binary search above all — is $O(\\log n)$.",
      "**5. Sorting sits in the middle.** A good sort is $O(n \\log n)$ — hence “sort, then search”.",
    ],
    maths: [
      { say: "The five families, as operations at input size $n$:", tex: "1 \\qquad \\log_2 n \\qquad n \\qquad n \\log_2 n \\qquad n^2", where: [["\\log_2 n", "halvings needed to reduce $n$ to 1"], ["n^2", "$n$ times $n$: every item against every item"]] },
      { say: "At a million items the families are worlds apart:", tex: "n = 10^6: \\quad \\log_2 n \\approx 20, \\quad n \\log_2 n \\approx 2 \\times 10^7, \\quad n^2 = 10^{12}" },
      { say: "A constant factor is outgrown. $100n$ beats $n^2$ once $n$ passes 100:", tex: "100n < n^2 \\iff n > 100 \\qquad \\text{at } n = 1{,}000: \\ 100{,}000 < 1{,}000{,}000", where: [["\\iff", "exactly when"]] },
    ],
    code: "def count_pairs(xs):\n    count = 0\n    for a in xs:              # n turns…\n        for b in xs:          # …each with n turns: O(n^2)\n            count += 1\n    return count\n\nfor n in [10, 100, 1000]:\n    print(n, count_pairs(range(n)))   # 10 100, 100 10000, 1000 1000000\n\nprices = {\"tea\": 2, \"coffee\": 3, \"cake\": 4}\nprint(prices[\"cake\"])   # 4, one lookup however big the dict: O(1)\n\ndef halvings(n):\n    steps = 0\n    while n > 1:\n        n //= 2\n        steps += 1\n    return steps\n\nprint(halvings(1000), halvings(1000000))   # 9 19, near log2 of each",
    detail: {
      use: ["Ask what doubling the input does; that names the family.", "Replace nested loops with dict or set lookups: $O(n^2)$ often collapses to $O(n)$.", "Sort once if you will search many times, rather than scanning each time."],
      avoid: ["Judging cost on tiny inputs; at $n = 16$ even quadratic looks fine.", "Shaving constants while a quadratic shape is the real problem."],
      mistakes: [
        { see: "Fast in testing, crawls on real data.", fix: "The test $n$ was small. Count operations at ten times the size." },
        { see: "`x in some_list` inside a loop is slow.", fix: "That test scans, making the loop $O(n^2)$. Use a set: $O(1)$." },
        { see: "“$O(1)$” was read as “instant”.", fix: "It means the cost does not grow with $n$. One operation can still be a slow one; it just stays one." },
      ],
      compare: { head: ["Python", "On this site (JavaScript)", "Note"], rows: [["len(xs)", "xs.length", "Both O(1): the length is kept, not counted."], ["prices[\"cake\"]", "prices.cake", "Dict and object lookup, both O(1)."], ["x in some_set", "someSet.has(x)", "Set membership, O(1) in both."], ["x in some_list", "someList.includes(x)", "List membership scans: O(n) in both."], ["sorted(xs)", "[...xs].sort((a, b) => a - b)", "A good sort: O(n log n) in both."], ["for a in xs: for b in xs:", "for (const a of xs) for (const b of xs)", "Nested loops: O(n²) in both."], ["xs.append(x)", "xs.push(x)", "Adding to the end: O(1) in both."]] },
    },
    practice: ["Work out operations at $n = 10^6$ per family: 1; about 20; a million; about twenty million; a trillion. At a hundred million operations a second, how long is each?"],
    quiz: [
      { q: "Program A does $100n$ operations and program B does $n^2$. At $n = 10{,}000$, which does fewer?", options: ["A: 1,000,000 against B’s 100,000,000", "B, because it has no constant factor", "They are equal"], answer: 0, why: "Past $n = 100$ the square pulls away. Growth beats constants." },
      { q: "An $O(n^2)$ program takes 4 seconds at some input size. The input doubles. Expect roughly…", options: ["4 seconds; size does not matter", "8 seconds, twice the work", "16 seconds, four times the work"], answer: 2, why: "Doubling $n$ quadruples $n^2$. Four times the work is about four times the time: 16 seconds." },
      { q: "What does $O(1)$ promise?", options: ["The operation is instant", "The cost does not grow as $n$ grows", "The program does one operation in total"], answer: 1, why: "A dict lookup is $O(1)$ at ten entries or ten million. It may take time; it does not multiply." },
    ],
    deeper: [
      "**Memory has a cost too.** A copy of the list is $O(n)$ space; a table of every pair is $O(n^2)$.",
      "**Worst case is not always the case.** Quicksort is $O(n^2)$ at worst, $O(n \\log n)$ typically — hence its use everywhere.",
    ],
  },
  {
    slug: "recursion-trees-graphs", title: "Recursion, trees and graphs", chapter, minutes: 12, also: ["recursion", "base case", "tree", "graph", "node", "edge", "neighbours", "adjacency list", "call stack"],
    summary: "Functions that call themselves, and the branching shapes — trees and graphs — that such calls walk over.",
    idea: {
      what: "Recursion is a function calling itself on a smaller problem, until a base case answers directly and the calls unwind. A tree is branching data: each node has children, no cycles. A graph is nodes joined by edges, stored as a dict of lists — each node a key, its neighbours the list.",
      problem: "The café menu is a tree: drinks, food, and under food, cakes — branching to no fixed depth, like folders. The paths between café, park and station form a graph, where loops are allowed and routes must be found.",
      example: {
        say: "A function `explore(depth)` that calls itself twice with one less depth, returning 1 at depth 0. Count the calls, level by level, for depth 3.",
        table: { head: ["Level", "Calls at this level", "Running total"], rows: [["0 (the first call)", "1", "1"], ["1", "2", "3"], ["2", "4", "7"], ["3 (the base cases)", "8", "15"]] },
        then: "Each level doubles: 1, 2, 4, 8. The eight base cases return 1 each, so `explore(3)` returns 8, from 15 calls. The calls form a tree, the same shape as the data it walks.",
      },
      words: [
        { term: "Recursion", means: "a function calling itself, each time on a smaller problem." },
        { term: "Base case", means: "the smallest problem, answered directly. Without it, recursion never stops." },
        { term: "Tree", means: "branching data: a root node, children under it, and no way to loop back." },
        { term: "Node", means: "one item in a tree or graph: a menu section, a place, a person." },
        { term: "Edge", means: "a connection between two nodes: a path between places, a parent-child link." },
        { term: "Neighbours", means: "nodes joined directly to a given node — its list in the dict." },
      ],
    },
    intuition: ["Recursion is asking the person in front how many are ahead, and them asking onward, until the front answers “none”. Answers travel back, each adding one. A graph is a map of paths: you can walk in a circle and come home."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "explore(3)", s: "1 call" }, { t: "explore(2), explore(2)", s: "2 calls", tone: "neg" }, { t: "Four explore(1)", s: "4 calls", tone: "pos" }, { t: "Eight explore(0)", s: "base cases return 1", tone: "goal" }] }, say: "Calls branch like the data. The base cases at the bottom are where answers begin." },
      { d: { kind: "tokens", rows: [{ name: "paths, a dict of lists", items: [{ t: "cafe: park, market", tone: "goal" }, { t: "park: cafe, river, library", tone: "pos" }, { t: "river: park, station", tone: "plain" }] }] }, say: "A graph needs no special machinery: a dict, each key a place, each list its neighbours." },
    ],
    bench: "A function calling itself twice, depth slider showing how calls multiply; and a graph of places near the café, where choosing a place shows its neighbours.",
    experiments: [
      { try: "Set depth to 4 in the recursion view.", set: { mode: "recursion", depth: 4, node: "cafe" }, see: "“Calls at the bottom” reads 16, “Calls in all” 31: 1 + 2 + 4 + 8 + 16. So `explore(4)` returns 16." },
      { try: "Raise depth by one, to 5.", set: { mode: "recursion", depth: 5, node: "cafe" }, see: "Calls at the bottom double to 32, in all 63. Branching recursion is exponential, $2^{depth}$ — depth must be watched." },
      { try: "Switch to the graph and choose the park.", set: { mode: "graph", depth: 5, node: "park" }, see: "“Neighbours” reads 3: cafe, river, library — exactly the park’s list. The graph has 6 places, 7 paths." },
      { try: "Choose the station instead.", set: { mode: "graph", depth: 5, node: "station" }, see: "“Neighbours” reads 2: river, market. The café is two paths away: station to market to cafe." },
    ],
    hood: [
      "**1. Every recursion needs a base case**, and calls must move towards it. `explore(depth)` unchanged would call itself for ever.",
      "**2. Calls stack up and unwind.** Each waiting call keeps its own locals; answers combine on the way back.",
      "**3. Branching multiplies.** One call per level makes a chain; two make a tree with $2^{depth}$ leaves.",
      "**4. Trees are nested data.** Handle a node, recurse into its children, and any depth is walked.",
      "**5. Graphs allow cycles.** Each edge appears at both ends; walking needs a visited set, or a cycle loops for ever.",
    ],
    maths: [
      { say: "Calls at the bottom of a branching recursion, and in all:", tex: "\\text{bottom} = 2^{\\text{depth}} \\qquad \\text{in all} = 2^{\\text{depth}+1} - 1", where: [["\\text{depth}", "levels below the first call"], ["2^{\\text{depth}}", "doubling once per level"]] },
      { say: "At depth 10 that is already over a thousand base cases:", tex: "2^{10} = 1{,}024 \\qquad 2^{11} - 1 = 2{,}047 \\text{ calls in all}" },
      { say: "In a graph, every edge is counted at both ends, so the neighbour lists add up to twice the edges:", tex: "\\sum \\text{neighbours} = 2 \\times \\text{edges} \\qquad \\text{on the bench: } 14 = 2 \\times 7", where: [["\\sum", "add up over every place"]] },
    ],
    code: "def factorial(n):\n    if n == 0:            # the base case\n        return 1\n    return n * factorial(n - 1)\n\nprint(factorial(5))   # 120, that is 5*4*3*2*1\n\nmenu = {\n    \"drinks\": [\"tea\", \"coffee\"],\n    \"food\": {\"cakes\": [\"rye\", \"plum\"], \"soup\": [\"tomato\"]},\n}\n\ndef count_items(node):\n    if isinstance(node, list):\n        return len(node)\n    return sum(count_items(child) for child in node.values())\n\nprint(count_items(menu))   # 5, however deep the menu nests\n\npaths = {\n    \"cafe\": [\"park\", \"market\"],\n    \"park\": [\"cafe\", \"river\", \"library\"],\n    \"river\": [\"park\", \"station\"],\n    \"station\": [\"river\", \"market\"],\n    \"market\": [\"station\", \"cafe\", \"library\"],\n    \"library\": [\"park\", \"market\"],\n}\nprint(paths[\"park\"])                 # ['cafe', 'river', 'library']\nprint(\"market\" in paths[\"cafe\"])    # True, one path from cafe to market",
    detail: {
      use: ["Recursion when data branches to unknown depth: menus, folders.", "A dict of lists for a graph, with a `visited` set when walking it.", "Write the base case first; check calls move towards it."],
      avoid: ["Recursion for chains a loop handles; the call stack has a limit.", "Branching recursion recomputing the same sub-problems."],
      mistakes: [
        { see: "Maximum recursion depth exceeded.", fix: "Base case missing, or calls not shrinking towards it." },
        { see: "Walking a graph loops for ever.", fix: "A cycle is being revisited. Keep a `visited` set and skip nodes already in it." },
        { see: "A route is missing although the path exists.", fix: "The edge was written at one end only. Add each neighbour to the other’s list." },
      ],
      compare: { head: ["Python", "On this site (JavaScript)", "Note"], rows: [["def factorial(n):", "function factorial(n) {", "Recursion works the same in both."], ["if n == 0: return 1", "if (n === 0) return 1;", "The base case, in both spellings."], ["paths[\"park\"]", "paths.park", "Dict and object lookup for the neighbour list."], ["\"market\" in paths[\"cafe\"]", "paths.cafe.includes(\"market\")", "Checking one edge."], ["visited = set()", "const visited = new Set();", "The guard against cycles, in both."], ["node.values()", "Object.values(node)", "Children of a tree node."], ["isinstance(node, list)", "Array.isArray(node)", "Asking whether a node is a leaf list."]] },
    },
    practice: ["Predict `explore(6)` — bottom and total calls — then check. Find a library-to-station route from the neighbour lists. Write `count_items` for a menu three levels deep."],
    quiz: [
      { q: "What does the base case do in a recursive function?", options: ["Makes each call faster than the last", "Names the function for later calls", "Answers the smallest problem directly, stopping calls"], answer: 2, why: "Without it, each call makes another for ever. With it, answers begin at the bottom and combine on the way back up." },
      { q: "`explore` calls itself twice per call. At depth 5, how many calls sit at the bottom?", options: ["32", "10", "5"], answer: 0, why: "The bottom row doubles each level: 1, 2, 4, 8, 16, 32. That is $2^5$, and 63 calls in all." },
      { q: "In `paths = {\"cafe\": [\"park\", \"market\"], …}`, what is `paths[\"cafe\"]`?", options: ["The number of places in the map", "The cafe's neighbours, one path away", "Every route starting from the cafe"], answer: 1, why: "A dict of lists stores direct neighbours only. Longer routes are found by following those lists from place to place." },
    ],
    deeper: [
      "**Remembering answers.** Naive Fibonacci recomputes values exponentially often. Storing answers in a dict — memoisation — turns the tree into a chain.",
      "**Walking a graph.** Level by level, nearest first, is breadth-first search: shortest routes. Deep first is depth-first search: recursion with a visited set.",
    ],
  },
  {
    slug: "hashing-and-sets", title: "Hashing and sets", chapter, minutes: 11, also: ["hash", "hash map", "hash table", "set", "dict", "collision", "bucket", "membership", "deduplicate"],
    summary: "Turning a key into a bucket number, so lookups stay fast however much is stored — and sets, which keep each thing once.",
    idea: {
      what: "Hashing is turning a value, such as “cake”, into a number, and that number chooses a bucket to store it in. A dict or set keeps entries in buckets, so a lookup hashes the key, goes to one bucket, and checks only the short chain there. A set is the same machinery, keeping each value once.",
      problem: "Checking whether a name is in a list means scanning it, $O(n)$ every time — and the café asks constantly: on the menu? seen before? Hashing makes each check take the same small effort, however much is stored.",
      example: {
        say: "A toy hash: add up the letter codes and take the remainder on dividing by 4 buckets. Four menu words go in.",
        table: { head: ["Word", "Letter codes added", "Bucket (remainder ÷ 4)"], rows: [["tea", "116 + 101 + 97 = 314", "2"], ["coffee", "99 + 111 + 102 + 102 + 101 + 101 = 616", "0"], ["cake", "99 + 97 + 107 + 101 = 404", "0"], ["milk", "109 + 105 + 108 + 107 = 429", "1"]] },
        then: "Coffee and cake share a bucket: a collision, kept as a chain. Looking up “cake” goes to bucket 0 and checks coffee, then cake — never the other buckets. Real hashes mix letters far more thoroughly, so anagrams like “tea” and “eat” do not collide.",
      },
      words: [
        { term: "Hash", means: "a number worked out from a value, always the same for that value, choosing its bucket." },
        { term: "Bucket", means: "one of the numbered slots entries are spread across. More buckets, shorter chains." },
        { term: "Collision", means: "two values hashing to the same bucket. Normal, and handled by keeping a short chain there." },
        { term: "Chain", means: "the entries sharing one bucket, checked one by one during a lookup." },
        { term: "Set", means: "a collection keeping each value once, with fast membership tests and no promised order." },
        { term: "Load", means: "entries per bucket on average, kept near one by growing the buckets." },
      ],
    },
    intuition: ["Hashing is a pigeonhole shelf: the name on the order decides the hole by a fixed rule, so staff go straight there instead of reading every ticket. Two orders in one hole: a short rummage, not a search of the shelf."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "“cake”", s: "the key" }, { t: "Hash it", s: "a number from the letters", tone: "neg" }, { t: "Remainder ÷ buckets", s: "the bucket number", tone: "pos" }, { t: "Check that chain only", s: "a few entries at most", tone: "goal" }] }, say: "A lookup never scans the whole store. It computes where the key must be, and looks only there." },
      { d: { kind: "tokens", rows: [{ name: "Buckets, with a collision in bucket 0", items: [{ t: "0: coffee → cake", tone: "neg" }, { t: "1: milk", tone: "pos" }, { t: "2: tea", tone: "pos" }, { t: "3: (empty)", tone: "plain" }] }] }, say: "Entries spread across buckets. A shared bucket holds a chain; an empty one is the price of short chains." },
    ],
    bench: "Twelve café words hashed into a chosen number of buckets, showing chains, collisions and the longest chain.",
    experiments: [
      { try: "Set the buckets to 4.", set: { buckets: 4 }, see: "“Longest chain” reads 5, “Collisions” 8, average 3 per bucket. The worst lookup checks five words — better than twelve, but chains are doing real work." },
      { try: "Double the buckets to 8.", set: { buckets: 8 }, see: "Longest chain 3, collisions 5, average 1.5. Twice the buckets, roughly half the chain." },
      { try: "Double again, to 16 buckets for twelve words.", set: { buckets: 16 }, see: "Longest chain 2, collisions 2, average 0.75. Most lookups check one word; empty buckets are memory spent to buy speed." },
      { try: "Set buckets to 12, one per word on average.", set: { buckets: 12 }, see: "Average exactly 1 per bucket, yet longest chain 3, collisions 4. Hashing spreads unevenly by chance; load near one is the aim, not perfection." },
    ],
    hood: [
      "**1. Hash, then remainder.** The remainder on dividing by the bucket count picks the bucket — always the same for the same key.",
      "**2. Collisions are kept, not feared.** Entries sharing a bucket form a chain, checked by equality. Short chains are the game.",
      "**3. Grow to keep chains short.** As load rises, a dict or set rebuilds with more buckets, keeping lookup $O(1)$ on average.",
      "**4. A set is a dict without values.** So `x in some_set` is fast where `x in some_list` scans.",
      "**5. Keys must not change.** A changing hash would lose the entry, so lists cannot be keys; tuples and strings can.",
    ],
    maths: [
      { say: "The expected chain length is the load: entries divided by buckets.", tex: "\\text{expected chain} = \\frac{\\text{entries}}{\\text{buckets}} \\qquad \\frac{12}{4} = 3, \\quad \\frac{12}{16} = 0.75", where: [["\\text{entries}", "words stored, twelve on the bench"], ["\\text{buckets}", "slots they are spread across"]] },
      { say: "A lookup checks one chain, so its expected cost follows the load, not the total stored:", tex: "\\text{lookup} \\approx O(1) \\text{ while the load stays near } 1" },
      { say: "Keeping the load near one means buckets must grow with entries — a hundred entries want about a hundred buckets:", tex: "\\text{buckets} \\approx \\text{entries} \\quad \\Longrightarrow \\quad \\frac{\\text{entries}}{\\text{buckets}} \\approx 1", where: [["\\Longrightarrow", "gives, therefore"]] },
    ],
    code: "prices = {\"tea\": 2, \"coffee\": 3, \"cake\": 4}\nprint(prices[\"cake\"])        # 4, one bucket checked, not a scan\nprint(\"milk\" in prices)      # False, just as fast\n\norders = [\"tea\", \"cake\", \"tea\", \"milk\", \"cake\", \"tea\"]\nseen = set(orders)\nprint(sorted(seen))          # ['cake', 'milk', 'tea'], each once\nprint(len(orders), len(seen))   # 6 3\n\ncounts = {}\nfor word in orders:\n    counts[word] = counts.get(word, 0) + 1\nprint(counts)   # {'tea': 3, 'cake': 2, 'milk': 1}\n\n# The bench's hash, by hand:\ndef bucket_of(word, buckets):\n    h = 5381\n    for letter in word:\n        h = (h * 33 + ord(letter)) % (2 ** 32)\n    return h % buckets\n\nprint(bucket_of(\"cake\", 8))   # the bucket cake lands in, of 8",
    detail: {
      use: ["A set for membership and duplicates; a dict when keys carry values.", "A set inside a loop instead of `in` on a list — often removes a hidden $O(n^2)$.", "Count with a dict rather than rescanning a list per word."],
      avoid: ["Expecting a set to keep order, or hold lists. Sort it; use tuples.", "Writing your own hash for real work; dict and set already do it correctly."],
      mistakes: [
        { see: "“Unhashable type: list” when adding to a set or using a dict key.", fix: "Lists can change, so they cannot be hashed safely. Use a tuple, which cannot change." },
        { see: "A set prints in a surprising order.", fix: "Sets promise no order; the order shown follows the buckets. `sorted(some_set)` gives a list in order." },
        { see: "Membership tests slow although a set was made.", fix: "It is rebuilt inside the loop, or the test is against the list. Build once, before." },
      ],
      compare: { head: ["Python", "On this site (JavaScript)", "Note"], rows: [["prices[\"cake\"]", "prices.cake", "Dict and object lookup, both hashed."], ["\"milk\" in prices", "\"milk\" in prices", "The same spelling, happily."], ["seen = set(orders)", "const seen = new Set(orders);", "Duplicates removed in both."], ["\"tea\" in seen", "seen.has(\"tea\")", "Membership: a word in Python, a method in JavaScript."], ["seen.add(\"rye\")", "seen.add(\"rye\")", "The same, apart from the semicolon."], ["len(seen)", "seen.size", "A function in Python, a property in JavaScript."], ["sorted(seen)", "[...seen].sort()", "Turning a set back into an ordered list."]] },
    },
    practice: ["100 entries, 25 buckets: expected chain length? And if buckets double? Predict the longest chain at 4 buckets before setting it; explain why 12 buckets leaves a chain of 3."],
    quiz: [
      { q: "Why is `x in some_set` fast even when the set is huge?", options: ["Sets are kept sorted, so search is binary", "The hash names one bucket; only its chain is checked", "Python remembers recent answers in a cache"], answer: 1, why: "The lookup computes where `x` must live and looks only there." },
      { q: "Two words hash to the same bucket. What happens?", options: ["One overwrites the other in the bucket", "An error is raised and the program stops", "They share the bucket as a chain; both are checked"], answer: 2, why: "Collisions are expected and handled. They only hurt when chains grow long, which more buckets prevent." },
      { q: "120 entries are spread over 30 buckets. The expected chain length is…", options: ["4", "30", "120"], answer: 0, why: "Expected chain length is the load: entries divided by buckets, $120 / 30 = 4$. Doubling the buckets would halve it to 2." },
    ],
    deeper: [
      "**Hashing beyond dicts.** The same trick checks files for changes and spots duplicates. A good hash changes completely when one letter changes.",
      "**When hashing goes wrong.** Many collisions lengthen chains and lookup slides towards $O(n)$. Python randomises string hashes each run, so colliding keys cannot be prepared in advance.",
    ],
  },
];
