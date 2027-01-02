import type { Lesson } from "../../../types.ts";


const DATA_AND_FIXING: Lesson[] = [
  {
    slug: "lists-dictionaries-strings", title: "Lists, dictionaries and strings", chapter: "Data and algorithms", minutes: 11, also: ["list", "dict", "dictionary", "string", "index", "slice", "key", "value", "split", "append"],
    summary: "Keep many values in order, look values up by name, and handle text.",
    idea: {
      what: "Lists, dictionaries and strings are three ways of keeping data together in Python. A list keeps values in order, a dictionary keeps a value under each name, and a string is text: a row of characters in order.",
      problem: "A café program needs prices, the order things were bought in, and the words of a customer's message. One variable per fact soon becomes a tangle; these containers let the program search, count and change the facts.",
      example: {
        say: "The prices are a dictionary, because each price is found by name. The order is a list, because the sequence matters. The message is a string, and splitting it on spaces gives a list of words.",
        table: { head: ["Container", "Written as", "Asking for one part", "Answer"], rows: [["Dictionary", "{'tea': 2, 'coffee': 3, 'cake': 4}", "prices['cake']", "4"], ["List", "['tea', 'cake', 'tea']", "order[0]", "'tea'"], ["String", "'two teas please'", "message.split()", "['two', 'teas', 'please']"]] },
        then: "Notice the counting: the first item of a list is at place 0, not place 1. The dictionary does not count at all. You ask for 'cake' by name and get its price, wherever it sits.",
      },
      words: [
        { term: "Index", means: "the place number of an item, counting from 0. The last item is also at index −1." },
        { term: "Slice", means: "part of a list or string, written list[start:stop:step]. The stop place is left out." },
        { term: "Key and value", means: "the name you look up in a dictionary, and what is stored under it." },
        { term: "Mutable", means: "changeable after it is made. Lists and dictionaries are; strings are not." },
      ],
    },
    intuition: ["A list is a shopping list: you point at the third line. A dictionary is a row of labelled pigeonholes: you go straight to 'cake'. A string is a sentence on a strip of paper: you can cut a copy into words, but not rub out a letter."],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "places", items: [{ t: "0" }, { t: "1" }, { t: "2" }, { t: "3" }, { t: "4" }, { t: "5" }] }, { name: "values", items: [{ t: "10", tone: "pos" }, { t: "20", tone: "pos" }, { t: "30" }, { t: "40" }, { t: "50" }, { t: "60" }] }] }, say: "The list [10, 20, 30, 40, 50, 60] and the place of each value. Counting starts at 0, so 30 is at place 2." },
      { d: { kind: "flow", nodes: [{ t: "'cake'", s: "the key" }, { t: "prices", s: "the dictionary", tone: "neg" }, { t: "4", s: "the value", tone: "pos" }, { t: "the bill", tone: "goal" }] }, say: "A dictionary lookup goes by name, not by place. The key 'cake' leads straight to its price." },
    ],
    bench: "Three tabs: slice the list [10, 20, 30, 40, 50, 60], look a price up by name, or count the words in a sentence.",
    experiments: [
      { try: "Slice from place 1 to place 5, taking every second item.", set: { tab: "slice", start: 1, stop: 5, step: 2, key: "tea" }, see: "The result is [20, 40] and “Items in the result” is 2. Places 1 and 3 are taken; place 5 is the stop, so it is never included." },
      { try: "Take every second item of the whole list.", set: { tab: "slice", start: 0, stop: 6, step: 2, key: "tea" }, see: "The result is [10, 30, 50], with 3 items. A step of 2 skips one item each time, and a stop of 6 runs past the end without harm." },
      { try: "Look up the price of cake.", set: { tab: "lookup", start: 0, stop: 3, step: 1, key: "cake" }, see: "The price shown is 4, the value stored under the key 'cake'. You asked by name, so it does not matter where cake sits in the dictionary." },
      { try: "Count the words in the sentence.", set: { tab: "words", start: 0, stop: 3, step: 1, key: "tea" }, see: "Seven words go in, five entries come out. 'the' appears 3 times and 'cat' twice: a repeated word raises its count instead of getting a second row." },
    ],
    hood: [
      "**1. Make the container.** Square brackets for a list, curly brackets with colons for a dictionary, quotes for a string.",
      "**2. Take one part out.** A place number for a list or string, a key for a dictionary. Both use square brackets.",
      "**3. Take many parts out.** A slice copies a run of items; `split()` cuts a string into words.",
      "**4. Change and measure it.** `order.append('cake')` adds to a list and `len(order)` counts items. Strings cannot be changed: `message.lower()` makes a new one.",
    ],
    maths: [
      { say: "Places in a list of $n$ items run from $0$ to $n-1$:", tex: "\\text{last place} = n - 1", where: [["n", "how many items there are, given by len()"]] },
      { say: "A slice takes places $\\text{start}, \\text{start}+\\text{step}, \\dots$ while they stay below $\\text{stop}$:", tex: "\\text{items} = \\left\\lceil \\frac{\\text{stop} - \\text{start}}{\\text{step}} \\right\\rceil", where: [["\\lceil x \\rceil", "x rounded up to a whole number"]] },
      { say: "For the bench slice [1:5:2]:", tex: "\\left\\lceil \\frac{5 - 1}{2} \\right\\rceil = 2 \\text{ items: places } 1 \\text{ and } 3" },
      { say: "Counting words adds one to the count of each word seen:", tex: "\\text{count}[w] \\leftarrow \\text{count}[w] + 1", where: [["w", "one word of the sentence"], ["\\leftarrow", "the new value replaces the old"]] },
    ],
    code: "prices = {'tea': 2, 'coffee': 3, 'cake': 4}\norder = ['tea', 'cake', 'tea']\nmessage = 'Two teas please'\n\nprices['cake']          # 4, looked up by name\norder[0]                # 'tea', the first item\norder[-1]               # 'tea', the last item\norder[0:2]              # ['tea', 'cake'], stop left out\nmessage.lower().split() # ['two', 'teas', 'please']\n\nbill = sum(prices[item] for item in order)   # 2 + 4 + 2 = 8\nprint(f'The bill is {bill} pounds')",
    detail: {
      use: ["A list when order matters or items repeat.", "A dictionary when each value has a name: prices, settings, counts.", "A string for text, before you split it."],
      avoid: ["A list you keep searching by name. That is a dictionary's job.", "Numbers stored as strings, such as '42'. Convert with int() first."],
      mistakes: [
        { see: "IndexError: list index out of range.", fix: "You asked for a place that does not exist, often len(order) instead of len(order) − 1." },
        { see: "KeyError: 'muffin'.", fix: "That key is not in the dictionary. Check the spelling, or use prices.get('muffin', 0) for a spare value." },
        { see: "The string did not change after message.lower().", fix: "Strings are not changed in place. Keep the result: message = message.lower()." },
      ],
      compare: { head: ["Python here", "JavaScript on this site", "Watch out"], rows: [["order.append('cake')", "order.push('cake')", "Same idea, other name"], ["len(order)", "order.length", "No brackets in JavaScript"], ["prices['cake']", "prices.cake or prices['cake']", "A JavaScript object is close to a dictionary"], ["message.lower()", "message.toLowerCase()", "Both give back a new string"], ["print(x)", "console.log(x)", "Code you run on this site is JavaScript"]] },
    },
    practice: ["Almost every AI program starts with these three: text is split into words, word counts live in dictionaries, and table rows are lists. When data seems lost, print the container and its length first."],
    quiz: [
      { q: "What is [10, 20, 30, 40][1:3]?", options: ["[10, 20, 30]", "[20, 30]", "[20, 30, 40]"], answer: 1, why: "Places 1 and 2 are taken. The stop place, 3, is left out, so 40 is not included." },
      { q: "prices = {'tea': 2}. What does prices['coffee'] do?", options: ["It stops with a KeyError", "It gives 0 for the missing drink", "It gives None for the missing drink"], answer: 0, why: "A missing key is an error in Python. Use prices.get('coffee', 0) when a spare value is what you want." },
      { q: "Which of these can be changed in place?", options: ["A string", "A number", "A list"], answer: 2, why: "Lists and dictionaries are mutable. Strings are not: lower() returns a new string." },
    ],
    deeper: [
      "**Tuples and sets.** A tuple is a list that cannot be changed, for fixed facts such as a map place. A set keeps each value once, removing duplicates.",
      "**Why dictionaries are fast.** A key is turned into a number that points straight to its pigeonhole, so one lookup among a million entries takes about as long as among ten.",
    ],
  },
  {
    slug: "numpy-arrays", title: "NumPy arrays", chapter: "Numbers and tables", minutes: 11, also: ["numpy", "array", "ndarray", "vectorised", "broadcasting", "shape", "axis", "elementwise", "np.array"],
    summary: "Tables of numbers that you can add, multiply and filter in one line.",
    idea: {
      what: "NumPy arrays are tables of numbers that behave like single values in arithmetic. Add a number to an array and every entry grows. Multiply two arrays and matching entries are multiplied. One short line does the work of a loop.",
      problem: "A photo or a model's weights may hold a million numbers. A Python loop visiting each one is slow and long. NumPy keeps them in a tight block and does the arithmetic in fast, compiled code.",
      example: {
        say: "A grid of readings is [[1, 2, 3], [4, 5, 6], [7, 8, 9]]. Its shape is (3, 3): three rows and three columns. Adding 1, doubling, and testing which entries are large are each one line.",
        table: { head: ["Line of code", "What happens to each entry", "Sum of the result"], rows: [["grid + 1", "every entry grows by 1", "45 + 9 = 54"], ["grid * 2", "every entry doubles", "45 × 2 = 90"], ["grid > 5", "entries above 5 become true, the rest false", "4 entries pass"]] },
        then: "No loop was written, yet all nine entries were treated. Writing the operation once, for the whole array, is called vectorising. It is the normal way to work with numbers in AI.",
      },
      words: [
        { term: "Array", means: "NumPy's table of numbers, all of the same kind, such as whole numbers or decimals." },
        { term: "Shape", means: "the size along each side, written (rows, columns). A row of 3 has shape (3,)." },
        { term: "Vectorised", means: "written as one operation on the whole array instead of a loop over entries." },
        { term: "Broadcasting", means: "a single number or small array is stretched to fit a bigger one, as in grid + 1." },
        { term: "Axis", means: "a direction to calculate along: axis 0 down the rows, axis 1 across the columns." },
      ],
    },
    intuition: ["A spreadsheet is the everyday picture: fill a formula across the sheet and every cell updates. A NumPy line is that filled formula. A loop is walking cell to cell with a pocket calculator."],
    picture: [
      { d: { kind: "grids", items: [{ m: [[1, 2, 3], [4, 5, 6], [7, 8, 9]], name: "grid" }, "+ 1 =", { m: [[2, 3, 4], [5, 6, 7], [8, 9, 10]], name: "grid + 1" }] }, say: "Adding 1 to the whole grid adds 1 to every entry. The shape does not change." },
      { d: { kind: "bars", items: [{ t: "Sum before", v: 45, note: "45", tone: "plain" }, { t: "After grid + 1", v: 54, note: "54", tone: "pos" }, { t: "After grid * 2", v: 90, note: "90", tone: "goal" }] }, say: "Nine entries each growing by 1 lift the sum by 9. Doubling every entry doubles the sum." },
    ],
    bench: "A 3 × 3 grid. Choose an operation and an amount, and switch between doing it to the whole grid at once and looping entry by entry.",
    experiments: [
      { try: "Multiply the whole grid by 2 in one go.", set: { op: "multiply", amount: 2, whole: true }, see: "Every entry doubles, so the grid runs from 2 to 18 and “Sum” is 90, twice the starting 45. “Lines of code” is 1: one line did all nine entries." },
      { try: "Add 3 with a loop instead of the whole grid.", set: { op: "add", amount: 3, whole: false }, see: "Each entry still grows by 3 and the sum is 72. But “Lines of code” is 4: the loops must walk rows and columns and place each answer." },
      { try: "Test which entries are more than 5.", set: { op: "threshold", amount: 5, whole: true }, see: "Each entry becomes 1 if it is more than 5 and 0 if not, so only 6, 7, 8 and 9 give a 1. The sum is therefore 4: the count of entries that passed." },
      { try: "Add 1 entry by entry with a loop.", set: { op: "add", amount: 1, whole: false }, see: "The sum is 54, as with the whole grid at once, but “Lines of code” is 4 instead of 1. Same result, more writing." },
    ],
    hood: [
      "**1. Bring NumPy in** with `import numpy as np`, the name nearly every program uses.",
      "**2. Make an array** from a list of lists. NumPy checks the rows match and picks one kind of number.",
      "**3. Calculate on the whole array.** `grid + 1` and `grid > 5` each produce a new array of the same shape; the original is untouched.",
      "**4. Pick out and boil down.** `grid[grid > 5]` keeps entries that pass a test. `grid.sum()` and `grid.mean()` give one number; `axis=0` gives one per column.",
    ],
    maths: [
      { say: "Adding a single number $c$ to every entry:", tex: "b_{ij} = a_{ij} + c", where: [["a_{ij}", "the entry in row i, column j"], ["c", "the same number for every entry"]] },
      { say: "Adding $c$ to all $n$ entries lifts the sum by $n \\cdot c$:", tex: "\\text{new sum} = \\sum_{i,j} a_{ij} + n \\cdot c", where: [["\\sum_{i,j}", "add over all rows and columns"], ["n", "how many entries: 9 on the bench"]] },
      { say: "A threshold test gives 1 or 0 for each entry:", tex: "m_{ij} = \\begin{cases} 1 & a_{ij} > t \\\\ 0 & \\text{otherwise} \\end{cases}", where: [["t", "the threshold"], ["m_{ij}", "1 where the entry passes, 0 where it does not"]] },
      { say: "Multiplying matching entries is not matrix multiplication:", tex: "(A * B)_{ij} = a_{ij} b_{ij}, \\qquad (A @ B)_{ij} = \\sum_k a_{ik} b_{kj}", where: [["*", "entry by entry"], ["@", "rows times columns"]] },
    ],
    code: "import numpy as np\n\ngrid = np.array([[1, 2, 3], [4, 5, 6], [7, 8, 9]])\n\ngrid.shape          # (3, 3)\ngrid + 1            # every entry grows by 1\ngrid.sum()          # 45\ngrid[grid > 5]      # array([6, 7, 8, 9])\ngrid.sum(axis=0)    # array([12, 15, 18]), one per column\n\n[1, 2] + [3, 4]     # plain lists join: [1, 2, 3, 4]\nnp.array([1, 2]) + np.array([3, 4])   # array([4, 6])",
    detail: {
      use: ["Numbers in rows and columns: measurements, photos, weights.", "The same calculation on many entries.", "Filtering and summarising: thresholds, column sums, averages."],
      avoid: ["Mixed data, such as names next to prices.", "A handful of numbers. Plain Python is clearer."],
      mistakes: [
        { see: "ValueError: operands could not be broadcast together.", fix: "The shapes do not fit. Print both shapes; a row of 3 fits a grid of 3 columns, not one of 4." },
        { see: "Whole numbers where you expected decimals.", fix: "The array was made from whole numbers and keeps that kind. Use dtype=float when you make it." },
        { see: "grid * other gives a grid, not a matrix product.", fix: "In NumPy, * works entry by entry. Use @ for rows times columns." },
      ],
      compare: { head: ["Python with NumPy", "JavaScript on this site", "Watch out"], rows: [["grid + 1", "grid.map(row => row.map(x => x + 1))", "JavaScript has no NumPy; you map over entries"], ["grid.shape", "[grid.length, grid[0].length]", "Counted by hand from the nested lists"], ["grid.sum()", "grid.flat().reduce((a, b) => a + b, 0)", "A fold instead of a ready-made sum"], ["grid[grid > 5]", "grid.flat().filter(x => x > 5)", "Filtering is the closest JavaScript cousin"]] },
    },
    practice: ["Data for AI is usually an array: one row per example, one column per measurement. Normalising a column or keeping rows that pass a test are single lines. Follow the shape of each array."],
    quiz: [
      { q: "grid holds [[1, 2], [3, 4]]. What is (grid + 10).sum()?", options: ["20", "30", "50"], answer: 2, why: "The sum starts at 10 and each of the 4 entries grows by 10, so 10 + 40 = 50." },
      { q: "What does np.array([1, 2]) + np.array([3, 4]) give?", options: ["[1, 2, 3, 4], joined end to end", "array([4, 6])", "An error, since shapes differ"], answer: 1, why: "Arrays add entry by entry. Plain Python lists would join into [1, 2, 3, 4] instead." },
      { q: "Which line keeps only the entries above 5?", options: ["grid[grid > 5]", "grid > 5", "grid.sum(axis=0)"], answer: 0, why: "grid > 5 alone gives true and false values. Putting that test in brackets keeps the entries that pass." },
    ],
    deeper: [
      "**Why it is fast.** An array holds numbers side by side in one block, so the processor fetches many at once. On a million entries the gap can be a hundredfold.",
      "**Views, not copies.** Slicing often gives a view onto the same block, so changing the slice changes the original. Use .copy() when they must lead separate lives.",
    ],
  },
  {
    slug: "debugging", title: "Debugging", chapter: "Real programs", minutes: 10, also: ["bug", "error", "traceback", "off by one", "print debugging", "assert", "breakpoint", "NameError"],
    summary: "Find why a program gives the wrong answer, step by step.",
    idea: {
      what: "Debugging is finding and fixing the cause of a program's wrong behaviour. You compare what the program should do with what it does, narrow down where the two part company, change one thing, and check again.",
      problem: "Programs rarely fail loudly. More often they give a slightly wrong number: a total one item short, a name used twice, a return too soon. Changing lines at random makes things worse; a calm method finds the fault faster.",
      example: {
        say: "A loop should add the prices [2, 3, 4] and print 9. It prints 5. Inspect the input, the middle and the output in turn, and the fault shows itself.",
        table: { head: ["Stage", "What you inspect", "What you see", "Verdict"], rows: [["Input", "the list handed in", "[2, 3, 4]", "correct"], ["Middle", "the running total", "2, then 5, then it stops", "the last price is never added"], ["Output", "the value printed", "5 instead of 9", "wrong, as expected"]] },
        then: "The loop stopped one step too early: an off-by-one error, the commonest bug of all. The input was fine and the adding was fine. Only the count of steps was wrong, and inspecting the middle proved it.",
      },
      words: [
        { term: "Bug", means: "a mistake in the program. The wrong answer is only its symptom." },
        { term: "Traceback", means: "Python's report when a program stops, ending with the error and its line." },
        { term: "Off by one", means: "a loop or index that stops one step early or runs one step too far." },
        { term: "Assert", means: "a check in the code that stops the program if something you believe is false." },
      ],
    },
    intuition: ["A plumber checks the water at the tap, then at each joint before it, until good flow turns bad. Inspecting input, middle and output is the same walk: the fault lies between the last good place and the first bad one."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Input", s: "is it what you think?" }, { t: "Middle", s: "where it first goes wrong", tone: "neg" }, { t: "Output", s: "wrong answer or error", tone: "pos" }, { t: "Fix one thing", s: "then run it again", tone: "goal" }], back: "still wrong? inspect again" }, say: "Walk from input to output until good values turn bad. The fault is in that step, not everywhere." },
      { d: { kind: "bars", items: [{ t: "Expected total", v: 9, note: "9", tone: "goal" }, { t: "Got, off by one", v: 5, note: "5", tone: "neg" }, { t: "Missing last price", v: 4, note: "4", tone: "plain" }] }, say: "The gap between expected and got is itself a clue. Here it is exactly the last price, 4." },
    ],
    bench: "A small program with one chosen bug. Inspect its input, middle or output, then switch the fix on and watch the answer.",
    experiments: [
      { try: "With the loop-stops-early bug, inspect the middle instead of the output.", set: { bug: "off-by-one", inspect: "middle", fixed: false }, see: "“Clues shown” is 2: i takes only the values 0 and 1, and the running total goes 2, then 5, then stops. The last price is never visited, and “Answer” is 5, not 9." },
      { try: "Choose the wrong-name bug and inspect the middle.", set: { bug: "wrong-variable", inspect: "middle", fixed: false }, see: "The addition is 3 + 3: apples is used twice and oranges is never used. “Answer” is 6 instead of 8." },
      { try: "Choose the total-overwritten bug and inspect the middle.", set: { bug: "not-updated", inspect: "middle", fixed: false }, see: "The total goes 4, then 5, then 6: each score replaces the one before. “Answer” is 6, just the last score, not 15." },
      { try: "Choose the return-too-soon bug, inspect the output, and switch the fix on.", set: { bug: "early-return", inspect: "output", fixed: true }, see: "“Answer” is 9, matching 2 + 3 + 4. The return now sits outside the loop, so all three prices are added first." },
    ],
    hood: [
      "**1. Make it happen again.** Note the exact failing input; a bug you cannot reproduce cannot be proved fixed.",
      "**2. Read any error from the bottom.** The last traceback line says what went wrong. Many bugs stop nothing: they just give a wrong number.",
      "**3. Inspect in order.** Print input, middle values, then output. Look where reality first disagrees with expectation.",
      "**4. Shrink, change one thing, retest.** Use the smallest failing input, then rerun cases that used to work too.",
    ],
    maths: [
      { say: "The gap between expected and got is evidence:", tex: "\\text{gap} = \\text{expected} - \\text{got}", where: [["\\text{gap}", "9 − 5 = 4 in the example: exactly the missing price"]] },
      { say: "A loop over $n$ items, at places $0$ to $n-1$, must run $n$ times:", tex: "\\text{steps} = (n - 1) - 0 + 1 = n", where: [["n", "how many items there are"]] },
      { say: "Halving the search each time finds a fault among $n$ lines in about:", tex: "\\log_2 n \\text{ inspections}", where: [["\\log_2 n", "for 1,000 lines, about 10 inspections"]] },
    ],
    code: "def total(prices):\n    result = 0\n    for i in range(len(prices) - 1):   # bug: stops one early\n        result = result + prices[i]\n    return result\n\nprint(total([2, 3, 4]))   # 5, but 9 was expected\n\ndef total_fixed(prices):\n    result = 0\n    for price in prices:               # no counting, no off by one\n        result = result + price\n    return result\n\nassert total_fixed([2, 3, 4]) == 9\nassert total_fixed([]) == 0",
    detail: {
      use: ["Print statements, to see values in the order reached.", "Asserts for things that must always hold.", "A debugger with breakpoints when printing would flood the screen."],
      avoid: ["Changing several lines at once. If it then works, you do not know why.", "Catching every error with a bare try and except. It hides the traceback, your best clue."],
      mistakes: [
        { see: "The answer is exactly one item short.", fix: "An off-by-one loop. range(len(prices)) already stops before the length; subtracting 1 drops the last item." },
        { see: "A name is set up and never used.", fix: "Probably the wrong name was used in its place, such as apples + apples. Check each name in the calculation." },
        { see: "Only the first or last item seems to count.", fix: "A return inside the loop leaves on the first turn; total = point overwrites instead of adding. Inspect the middle values." },
      ],
      compare: { head: ["Python here", "JavaScript on this site", "Watch out"], rows: [["print(x)", "console.log(x)", "Your main inspecting tool in both"], ["NameError", "ReferenceError", "Same fault, other name in the message"], ["Indentation shows blocks", "Curly brackets show blocks", "A misplaced bracket is the early-return cousin"], ["returns None", "returns undefined", "Both mean the return was forgotten"], ["True and False", "true and false", "Capital letters differ; the idea does not"]] },
    },
    practice: ["Keep the failing input as a test, even a one-line assert. AI code needs this: a silent off-by-one still gives a plausible number. Expected, got, inspect, one change, retest."],
    quiz: [
      { q: "A total comes out exactly one item short. What do you suspect first?", options: ["An off-by-one loop that stops early", "The computer is too slow to finish", "The list is too long to count fully"], answer: 0, why: "A gap equal to the missing item points at the counting. Inspect the middle values to confirm where the steps stop." },
      { q: "A function returns only the first price. What is the likely cause?", options: ["The list was empty from the start", "print used the value up completely", "The return sits inside the loop"], answer: 2, why: "An indented return ends the function on the first turn of the loop. Move it out, level with the for." },
      { q: "What is the best first move with a long traceback?", options: ["Change the line it names and rerun it", "Read the last line: what went wrong", "Delete the function and start again"], answer: 1, why: "The last line names the error. The lines above it show the path the program took to get there." },
    ],
    deeper: [
      "**Tests that stay.** Kept asserts grow into a test suite; pytest runs hundreds of checks in seconds. Write the test from the bug you just fixed.",
      "**Debugging models.** The same walk applies: data in, shapes and values in the middle, predictions out. Most “bad model” reports are a wrong name or an off-by-one in the data.",
    ],
  },
];

export const [LISTS_LESSON, NUMPY_LESSON, DEBUGGING_LESSON] = DATA_AND_FIXING;
