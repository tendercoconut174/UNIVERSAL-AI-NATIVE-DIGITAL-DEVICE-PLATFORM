import type { Lesson } from "../../../types.ts";

const chapter = "First programs";

export const FIRST_PROGRAMS: Lesson[] = [
  {
    slug: "values-and-variables", title: "Values and variables", chapter, minutes: 11, also: ["assignment", "variable", "value", "aliasing", "mutable", "list copy", "data types"],
    summary: "Names that point to values, and why changing a name does not change what was worked out before.",
    idea: {
      what: "A variable is a name that points to a value, such as the number 4, the text “flat white”, or a list of orders. Writing `price = 4` makes the name `price` point to 4. It is not an equation that stays true for ever: a later line can point the same name elsewhere.",
      problem: "A café till must remember a coffee’s price, how many were ordered, and the total. Without names, nobody can tell which 4 is the price and which is the number of cups.",
      example: {
        say: "A coffee costs 4 pounds and a table orders 3. The program runs from the top down, one line at a time. Watch `total` when the price changes afterwards.",
        table: { head: ["Line", "price", "count", "total"], rows: [["price = 4", "4", "—", "—"], ["count = 3", "4", "3", "—"], ["total = price * count", "4", "3", "12"], ["price = 5", "5", "3", "12"], ["count = count + 1", "5", "4", "12"]] },
        then: "The total stays 12: it was worked out from the old price and stored as its own value. Nothing recalculates it when `price` changes. And `count = count + 1` reads the old count, adds one, and points the name at 4.",
      },
      words: [
        { term: "Value", means: "the thing itself: a number, text, true or false, or a list." },
        { term: "Variable", means: "a name that points to a value, and can be pointed elsewhere later." },
        { term: "Assignment", means: "an `=` line. The right-hand side is worked out first, then the name is pointed at it." },
        { term: "Type", means: "the kind of a value: `int`, `float`, `str`, `bool` or `list`, for example." },
        { term: "Alias", means: "a second name for the same list, so a change through one name is seen through the other." },
      ],
    },
    intuition: ["Names are sticky labels. `price = 5` peels the label off 4 and sticks it on 5; anything worked out from the 4 is untouched. A list is a tray: two labels can sit on one tray, and a cup put on it shows under either label."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "price = 4" }, { t: "total = price * count", s: "total is 12", tone: "neg" }, { t: "price = 5", s: "the label moves" }, { t: "total", s: "still 12", tone: "goal" }] }, say: "Assignment stores the result of the moment. Later changes do not reach back into it." },
      { d: { kind: "tokens", rows: [{ name: "ys = xs, then ys.append(3)", items: [{ t: "xs: [1, 2, 3]", tone: "neg" }, { t: "ys: [1, 2, 3]", tone: "neg" }] }, { name: "ys = xs.copy(), then ys.append(3)", items: [{ t: "xs: [1, 2]", tone: "pos" }, { t: "ys: [1, 2, 3]", tone: "goal" }] }] }, say: "Sharing a list and copying one look alike on the page. They behave very differently." },
    ],
    bench: "A short café program, run one line at a time with the step slider. The alias switch makes `ys` the same list as `xs`, or a copy of it.",
    experiments: [
      { try: "Set step to 4, so four lines have run and the price has just changed to 5.", set: { step: 4, alias: false }, see: "The names show `price = 5`, but the total readout is still 12, not 15. The total was stored when the price was 4, and moving the name `price` does not redo the sum." },
      { try: "Set step to 5, so `count = count + 1` has run too.", set: { step: 5, alias: false }, see: "The count is now 4, yet the total is still 12. A fresh total would need another `total = price * count` line, which would give 20." },
      { try: "Run all six lines with alias on, so the last line is `xs = [1, 2]; ys = xs; ys.append(3)`.", set: { step: 6, alias: true }, see: "“Items in xs” reads 3, although nothing was appended to `xs` by name. Both names point at one list, so appending through `ys` changes what `xs` shows." },
      { try: "Keep step at 6 and switch alias off, so the last line uses `ys = xs.copy()`.", set: { step: 6, alias: false }, see: "Now “Items in xs” reads 2, while `ys` holds [1, 2, 3]. The copy is a separate list. One word, `.copy()`, is the whole difference." },
    ],
    hood: [
      "**1. Work out the right-hand side.** In `total = price * count`, Python looks up both names and multiplies, giving 12.",
      "**2. Point the name at the result.** Only then does `total` mean 12 — which is why `count = count + 1` reads the old count before the name moves.",
      "**3. Rebinding is not editing.** `price = 5` moves a label. Numbers and text cannot be edited in place, so nothing else changes.",
      "**4. Lists can be edited.** `ys.append(3)` changes the list itself, and every name for it sees the change: the aliasing trap.",
      "**5. Copy when you need your own.** `xs.copy()` builds a new list with the same items, which you may edit safely.",
    ],
    maths: [
      { say: "Assignment is a step in time, not a lasting equation:", tex: "\\text{total} = \\text{price} \\times \\text{count} = 4 \\times 3 = 12", where: [["\\text{price}", "the value the name points to at that moment"], ["\\text{total}", "a separate value, stored once the sum is done"]] },
      { say: "Afterwards the price can change without touching the total:", tex: "\\text{price} \\leftarrow 5 \\qquad \\text{total} = 12 \\text{ still}" },
      { say: "Updating a count uses the old value to make the new one:", tex: "\\text{count}_{\\text{new}} = \\text{count}_{\\text{old}} + 1 = 3 + 1 = 4", where: [["\\text{count}_{\\text{old}}", "what the name pointed to before the line ran"]] },
    ],
    code: "price = 4\ncount = 3\ntotal = price * count   # 12\nprice = 5\ncount = count + 1\nprint(price, count, total)   # 5 4 12\n\nname = \"flat white\"\nlarge = True\nnothing_yet = None\n\nxs = [1, 2]\nys = xs            # the same list, a second name\nys.append(3)\nprint(xs)          # [1, 2, 3]\nzs = xs.copy()     # a separate list\nzs.append(4)\nprint(xs, zs, len(xs))   # [1, 2, 3] [1, 2, 3, 4] 3",
    detail: {
      use: ["Name every number that means something, so the next reader knows which 4 is the price.", "Use `count += 1`, the short form of `count = count + 1`, for a growing tally.", "Copy a list before changing it, if the original is still needed as it was."],
      avoid: ["Reusing one name for two things. The label moves and the old meaning is gone.", "Expecting a stored total to follow its ingredients. Work it out again, or make it a function (third lesson)."],
      mistakes: [
        { see: "The total is wrong after the price changes.", fix: "It was stored earlier. Add a fresh `total = price * count` after the change." },
        { see: "A list grows although you only appended to its “copy”.", fix: "`ys = xs` shares one list. Write `ys = xs.copy()` for your own." },
        { see: "Python says a name is not defined.", fix: "It was read before any line gave it a value, or spelt differently. Names are exact, capitals included." },
      ],
      compare: { head: ["Python", "On this site (JavaScript)", "Note"], rows: [["price = 4", "let price = 4;", "`let` declares a name; `const` if it will not move."], ["count += 1", "count += 1;", "The same, apart from the semicolon."], ["True, False, None", "true, false, null", "Capitals differ; “nothing” has another name."], ["xs.append(3)", "xs.push(3);", "Both edit the shared list in place."], ["ys = xs.copy()", "let ys = [...xs];", "Both make a separate list."], ["len(xs)", "xs.length", "A function in Python, a property in JavaScript."], ["print(total)", "return total;", "The runner checks returned values."]] },
    },
    practice: ["Predict on paper, before running anything: `a = 2`, `b = a`, `a = 9`, then print `b`. Then the list version: `a = [2]`, `b = a`, `b.append(9)`, then print `a`. The answers differ, and saying why, in one sentence each, is the whole lesson."],
    quiz: [
      { q: "`price = 4`, `count = 3`, `total = price * count`, then `price = 5`. What is `total`?", options: ["15", "20", "12"], answer: 2, why: "The total was worked out and stored as 12. Moving `price` to 5 does not redo the sum." },
      { q: "`xs = [1, 2]`, `ys = xs`, `ys.append(3)`. How many items has `xs`?", options: ["3 items, since both names share it", "2 items, since ys is a copy", "An error when appending to ys"], answer: 0, why: "`ys = xs` gives one list two names. Appending through either name changes that list." },
      { q: "What does `count = count + 1` do?", options: ["States an impossible equation to solve", "Reads the old count, adds one, rebinds the name", "Adds one to every number in the program"], answer: 1, why: "The right-hand side is worked out first, using the old value. Then the name moves." },
    ],
    deeper: [
      "**Names, not boxes.** A variable is often drawn as a box holding a value, which fails when two names share one list. Labels survive: assignment moves them, `append` edits the thing. `id(xs) == id(ys)` exactly when they are aliases.",
      "**Shallow copies.** `xs.copy()` copies the outer list only; inner lists, one per café table say, stay shared. Copying every level needs `copy.deepcopy`.",
    ],
  },
  {
    slug: "choices-and-loops", title: "Choices and loops", chapter, minutes: 12, also: ["if statement", "elif", "for loop", "while loop", "range", "condition", "iteration", "off by one"],
    summary: "Deciding what to do with if, and doing it again with for and while, without going one too far.",
    idea: {
      what: "A choice is a place where the program picks what to do next by testing a condition, written with `if`, `elif` and `else`. A loop is a block of lines that runs again and again: once for each value in a list or a range, or while a condition stays true.",
      problem: "Straight-down code prices one coffee. Real work needs decisions — a free cake once a table has spent enough — and repetition, such as adding up the day’s orders without writing one line two hundred times.",
      example: {
        say: "Orders of 4, 7 and 3 pounds arrive. The loop takes each in turn, keeping a running total, and after each a choice asks whether the table has earned a free cake (a total of at least 10).",
        table: { head: ["Order", "Running total", "total >= 10?", "What happens"], rows: [["4", "0 + 4 = 4", "false", "nothing yet"], ["7", "4 + 7 = 11", "true", "free cake"], ["3", "11 + 3 = 14", "true", "already given"]] },
        then: "The same two lines did all the work: add the order, then test the total. With three hundred orders the program would not grow. Note `>=`, “at least”: a total of exactly 10 would earn the cake too.",
      },
      words: [
        { term: "Condition", means: "a test that comes out true or false, such as `total >= 10`." },
        { term: "Branch", means: "one path of a choice: the `if` part, an `elif` part, or the `else` part." },
        { term: "Iteration", means: "one turn round a loop, handling one value." },
        { term: "Accumulator", means: "a variable gathering a result turn by turn, such as a running total. It starts at 0." },
        { term: "Off by one", means: "running one turn too many or too few, the classic loop mistake." },
      ],
    },
    intuition: ["A choice is a signpost: read the condition, take one road. A loop is a round of the tables with a tray: each table once, the same small job, a tally on your pad. Forget to start the tally at nought and you begin with yesterday’s takings."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Take the next value" }, { t: "Run the indented lines", s: "the loop body", tone: "neg" }, { t: "Any values left?", s: "yes: go round again", tone: "pos" }, { t: "Carry on below", tone: "goal" }], back: "again, while values remain" }, say: "A loop is a few lines with a road back to the top, and a way out." },
      { d: { kind: "tokens", rows: [{ name: "range(0, 5, 2)", items: [{ t: "0", tone: "pos" }, { t: "2", tone: "pos" }, { t: "4", tone: "pos" }, { t: "5, the stop, is never included", tone: "neg" }] }] }, say: "The stop value is a fence, not a destination. The loop stops before reaching it." },
    ],
    bench: "One loop, `for i in range(start, stop, step)`, adding each value to a total. The off-by-one switch adds 1 to the stop.",
    experiments: [
      { try: "Set start 0, stop 5, step 2, off-by-one off.", set: { start: 0, stop: 5, step: 2, offByOne: false }, see: "“Times round the loop” reads 3, for i = 0, 2 and 4, and the sum is 6. The next value, 6, is past the stop, and 5 itself is never used." },
      { try: "Set start 1, stop 6, step 1.", set: { start: 1, stop: 6, step: 1, offByOne: false }, see: "The loop runs 5 times, for 1 to 5; the sum is 15. The stop, 6, is never visited." },
      { try: "Set start 0, stop 5, step 1, and switch off-by-one on.", set: { start: 0, stop: 5, step: 1, offByOne: true }, see: "“Times round the loop” reads 6, the sum 15 not 10: i now reaches 5. One extra turn — the off-by-one mistake, made visible." },
      { try: "Set start and stop both to 5, step 1, off-by-one off.", set: { start: 5, stop: 5, step: 1, offByOne: false }, see: "The loop runs 0 times, sum 0: the first value is already at the stop. An empty loop is legal, and often right." },
    ],
    hood: [
      "**1. Test the condition.** Exactly one branch runs: the first whose test is true, else the `else` branch.",
      "**2. Indentation marks the block.** Lines indented under an `if` or `for` belong to it. A line back at the margin has left the loop.",
      "**3. The loop hands over values.** `for order in orders:` points `order` at each item. `range(5)` gives 0, 1, 2, 3, 4, stopping before 5.",
      "**4. Accumulate, then report.** Start the total at 0 before the loop, add inside it, use it after. Printing inside shows every step; after, the answer.",
      "**5. A `while` loop needs an exit**, or it runs for ever. `break` leaves at once; `continue` skips a turn.",
    ],
    maths: [
      { say: "How many values `range(start, stop, step)` gives, for a positive step:", tex: "\\text{turns} = \\left\\lceil \\frac{\\text{stop} - \\text{start}}{\\text{step}} \\right\\rceil", where: [["\\lceil \\cdot \\rceil", "round up to a whole number"], ["\\text{stop}", "never included — the part most people miss"]] },
      { say: "For start 0, stop 5, step 2:", tex: "\\left\\lceil \\frac{5 - 0}{2} \\right\\rceil = \\lceil 2.5 \\rceil = 3 \\qquad \\text{the values } 0, 2, 4" },
      { say: "Adding the values of `range(n)` can be checked by hand:", tex: "0 + 1 + \\dots + (n-1) = \\frac{n(n-1)}{2}", where: [["n", "how many values the range gives"]] },
    ],
    code: "orders = [4, 7, 3]\ntotal = 0\nfor order in orders:\n    total += order\n    if total >= 10:\n        print(\"free cake\", total)\n    elif total >= 5:\n        print(\"nearly there\", total)\n    else:\n        print(\"keep going\", total)\n\nfor i in range(0, 5, 2):\n    print(i)          # 0, then 2, then 4\n\nmilk = 3\nwhile milk > 0:\n    print(\"make a coffee\")\n    milk -= 1         # without this, the loop never ends",
    detail: {
      use: ["Use `for` when you have the values: a list of orders, a range of table numbers.", "Use `while` when the number of turns is unknown, such as serving until the milk runs out.", "Use `elif` for a ladder of cases, tested from the top, when only one should run."],
      avoid: ["A `while` loop whose condition nothing inside can change. It runs until stopped.", "Testing a decimal for exact equality, as in `if total == 0.3:`. Decimals are approximate; ask if it is close enough."],
      mistakes: [
        { see: "The loop runs one turn too many, past the end of a list.", fix: "The stop is already excluded. `range(len(orders))` gives the right places; `+ 1` is the bench’s off-by-one error." },
        { see: "Only the last order seems to count.", fix: "The total was reset inside the loop, or the adding line is not indented into it." },
        { see: "`if total = 10:` is refused.", fix: "One `=` assigns. Comparing takes two: `if total == 10:`. Python stops you rather than guessing." },
      ],
      compare: { head: ["Python", "On this site (JavaScript)", "Note"], rows: [["if total >= 10:", "if (total >= 10) {", "Brackets and braces in JavaScript; a colon and indentation in Python."], ["elif total >= 5:", "} else if (total >= 5) {", "The same ladder, spelt out."], ["for i in range(5):", "for (let i = 0; i < 5; i++) {", "No `range` in the runner. `i < 5` excludes the stop too."], ["for order in orders:", "for (const order of orders) {", "Both hand over each item in turn."], ["while milk > 0:", "while (milk > 0) {", "The same idea, with brackets and braces."], ["a and b, a or b, not a", "a && b, a || b, !a", "Words in Python, symbols in JavaScript."], ["True", "true", "Capitals again."]] },
    },
    practice: ["Run the café loop on paper for orders [2, 2, 2, 2, 2], free cake at a total of at least 10. Which order earns it? What changes with `>` instead of `>=`? Then list `range(3, 20, 4)` and check its count by the ceiling formula."],
    quiz: [
      { q: "How many times does `for i in range(2, 9, 3):` run, and with which values?", options: ["3 times: 2, 5, 8", "2 times: 2, 5", "4 times: 2, 5, 8, 9"], answer: 0, why: "Start at 2, add 3 each turn: 2, 5, 8. The next, 11, is past the stop, and 9 is never included." },
      { q: "A total lands exactly on 10 and the test is `if total > 10:`. What happens?", options: ["The branch runs, since 10 is enough", "Python reports an error at the test", "The branch does not run; “at least” needs `>=`"], answer: 2, why: "`>` means strictly greater, so 10 fails. Boundary values are where choices go wrong." },
      { q: "Which loop best adds up a known list of orders?", options: ["`while True:` and hope", "`for order in orders:`", "Neither; lists cannot be looped over"], answer: 1, why: "A `for` loop runs once per order and cannot run for ever. Save `while` for unknown numbers of turns." },
    ],
    deeper: [
      "**Comprehensions.** `[order * 2 for order in orders]` doubles every order: the same loop in a shorter coat, and AI code is full of it. Plain loops stay clearer when several things happen per turn.",
      "**Numbering as you go.** `for place, order in enumerate(orders):` gives each position, from 0, with the item — no counter of your own to update, or to get off by one.",
    ],
  },
  {
    slug: "functions", title: "Functions", chapter, minutes: 11, also: ["def", "parameter", "argument", "return value", "call stack", "scope", "side effect", "nested calls"],
    summary: "Named pieces of program that take values in, hand a result back, and keep their workings to themselves.",
    idea: {
      what: "A function is a named piece of program that takes values in and hands a result back. You define it once with `def`, then call it wherever you need it, and each call runs the same lines on the values you pass in. A call can sit inside another call, so the inner result becomes the outer call’s input.",
      problem: "The café prices every bill alike: items times price, plus a tip. Copied everywhere, that rule must be fixed in five places when it changes. A function keeps it in one place: `bill`.",
      example: {
        say: "`bill(price, count)` returns `price * count` with a tenth added as a tip. Each call gets its own values and hands back its own answer.",
        table: { head: ["Call", "price", "count", "Returned"], rows: [["bill(4, 3)", "4", "3", "12 + 1.2 = 13.2"], ["bill(5, 2)", "5", "2", "10 + 1.0 = 11.0"], ["bill(bill(4, 3), 1)", "13.2", "1", "13.2 + 1.32 = 14.52"]] },
        then: "The third call is nested: the inner `bill(4, 3)` runs first and returns 13.2, and only then does the outer call run, with 13.2 as its price. Calls finish from the inside out, and only the returned value crosses the counter.",
      },
      words: [
        { term: "Parameter", means: "a name in the definition, such as `price`, waiting for a value." },
        { term: "Argument", means: "the value passed in a call, such as the 4 in `bill(4, 3)`." },
        { term: "Return value", means: "the result handed back by `return`. No `return` means `None` comes back." },
        { term: "Local variable", means: "a name existing only inside one call. Two calls have separate locals." },
        { term: "Side effect", means: "a change beyond the return value, such as appending to a list it was handed." },
        { term: "Call stack", means: "the pile of calls waiting for inner calls to finish, each keeping its own locals." },
      ],
    },
    intuition: ["A function is a recipe card handed to the kitchen: the ticket says what goes in, a tray comes back with the result, and the kitchen’s notes are thrown away — hence local variables vanish. But hand over the café’s own shopping list, and writing on it survives the tray’s return."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "bill(4, 3)", s: "the call, with arguments" }, { t: "price = 4, count = 3", s: "parameters get values", tone: "neg" }, { t: "return 13.2", s: "the result crosses back", tone: "pos" }, { t: "total = 13.2", s: "the caller carries on", tone: "goal" }] }, say: "Values go in as arguments, one value comes back, and the caller continues from the calling line." },
      { d: { kind: "tokens", rows: [{ name: "Three calls deep", items: [{ t: "outer waits", tone: "plain" }, { t: "middle waits", tone: "neg" }, { t: "inner runs", tone: "goal" }] }] }, say: "Each waiting call keeps its own local variables. The innermost finishes first, then the pile unwinds." },
    ],
    bench: "Three functions: `inner` doubles its number, `middle` calls `inner` and adds 1, `outer` calls `middle` and multiplies by 10. Depth sets how many calls deep you go, and the mutating switch makes `add` change the basket it is given.",
    experiments: [
      { try: "Set x to 3, depth to 1 and mutating off, so only `inner` runs.", set: { x: 3, depth: 1, mutating: false }, see: "“Result” reads 6, because `inner` doubles 3, and “Items in the original list” reads 2. With mutating off, `add` returns a new list [1, 2, 3] and leaves the basket [1, 2] alone." },
      { try: "Keep x at 3 and mutating off, and raise depth to 3, so `outer` runs.", set: { x: 3, depth: 3, mutating: false }, see: "“Result” reads 70, inside out: `inner` returns 6, `middle` makes 7, `outer` makes 70. Three frames were open at once; the original list still has 2 items." },
      { try: "Set x to 3, depth to 2, and switch mutating on.", set: { x: 3, depth: 2, mutating: true }, see: "“Result” still reads 7, but “Items in the original list” now reads 3: `add` appended to the caller’s basket. The aliasing lesson, one level up." },
      { try: "Set x to 6, depth to 2 and mutating off.", set: { x: 6, depth: 2, mutating: false }, see: "“Result” reads 13: `inner` doubles 6 to 12 and `middle` adds 1. The original list is back to 2 items, because `add` once more returns a new list rather than editing the basket." },
    ],
    hood: [
      "**1. Defining is not running.** The `def` block registers the recipe. Its lines run only when a call arrives.",
      "**2. Arguments fill parameters.** In `bill(4, 3)`, `price` points at 4, `count` at 3. Both are local to the call.",
      "**3. `return` ends the call.** Its value replaces the call in the caller’s line; locals are discarded. Printing is not returning.",
      "**4. Nested calls stack up.** The outer call pauses while the inner runs with its own locals, then resumes. Depth is how tall that pile grows.",
      "**5. Lists are handed over, not copied.** Appending to a list argument edits the caller’s list. Returning `xs + [item]` keeps it untouched.",
    ],
    maths: [
      { say: "The café bill, with a tip of a tenth:", tex: "\\text{bill}(\\text{price}, \\text{count}) = 1.1 \\times \\text{price} \\times \\text{count}", where: [["\\text{price}, \\text{count}", "the parameters, waiting for values"], ["1.1", "the bill plus a tenth for the tip"]] },
      { say: "Nesting is composition: the inner result becomes the outer input.", tex: "f(f(x)) \\qquad \\text{at depth } d: \\qquad f^{\\,d}(x)", where: [["f(x)", "one call, with $x$ as its argument"], ["d", "how many calls deep — the bench’s depth"]] },
      { say: "On the bench, depth 3 with x = 3 is three different functions composed:", tex: "\\text{outer}(3) = 10 \\times (2 \\times 3 + 1) = 70" },
    ],
    code: "def bill(price, count, tip=0.1):\n    total = price * count\n    return total + total * tip\n\nprint(bill(4, 3))            # 13.2\nprint(bill(4, 3, tip=0))     # 12, no tip\nprint(bill(bill(4, 3), 1))   # 14.52, inner call first\n\ndef add_cake(order):\n    order.append(\"cake\")     # edits the caller's list\n\ndef with_cake(order):\n    return order + [\"cake\"]  # a new list\n\norder = [\"coffee\"]\nadd_cake(order)\nprint(order)                 # ['coffee', 'cake']\nprint(with_cake(order))      # ['coffee', 'cake', 'cake']\nprint(order)                 # ['coffee', 'cake'], unchanged",
    detail: {
      use: ["Wrap any rule you would otherwise copy, and call it by name.", "Return a new list rather than editing the argument, if the caller still needs the original.", "Give a parameter a default, as with `tip=0.1`, for the common case."],
      avoid: ["A function that returns a result and quietly edits its arguments. Pick one way of communicating.", "Using a name from outside instead of taking it as a parameter. Hidden inputs cannot be tested."],
      mistakes: [
        { see: "The result is `None` where a number was expected.", fix: "The function printed its answer, or forgot `return`. Only `return` hands a value to the caller." },
        { see: "A list comes back from a function longer than it went in.", fix: "It appended to the caller’s list. Copy first, or build and return a new list." },
        { see: "A name inside the function has the wrong value, or none.", fix: "Locals belong to the call. Pass needs in as arguments; return what the caller needs." },
      ],
      compare: { head: ["Python", "On this site (JavaScript)", "Note"], rows: [["def bill(price, count):", "function bill(price, count) {", "The runner gives you the `function` line."], ["return total", "return total;", "The same word, and the returned value is what the runner checks."], ["print(bill(4, 3))", "return bill(4, 3);", "Printing is for people. In the runner, return your answer."], ["tip=0.1 as a default", "tip = 0.1 as a default", "Defaults work alike in both."], ["order.append(\"cake\")", "order.push(\"cake\");", "Both edit the caller’s list."], ["return order + [\"cake\"]", "return [...order, \"cake\"];", "Both hand back a new list."], ["bill_total", "billTotal", "Underscores in Python, capitals in JavaScript."]] },
    },
    practice: ["Write `change(paid, price)` on paper, then predict it nested inside itself. Write two ways to add a cake to an order — appending, and returning a new list — and say which you would trust if yesterday’s orders must stay on record."],
    quiz: [
      { q: "A function ends with `print(total)` and no `return`. The caller writes `x = bill(4, 3)`. What is `x`?", options: ["`None`, since nothing is returned", "13.2, the printed total itself", "The printed text, as a string"], answer: 0, why: "Printing shows a value to a person but hands nothing back. Without `return`, Python returns `None`." },
      { q: "`order = [“coffee”]`, and a function appends “cake” to the list it was passed. The caller’s list is now…", options: ["Still [“coffee”]; functions work on copies", "Empty; the function clears the list", "[“coffee”, “cake”]; the same list was edited"], answer: 2, why: "Lists are handed over, not copied. Appending inside edits the one list both names point to." },
      { q: "In `bill(bill(4, 3), 1)`, which call runs first?", options: ["The outer call, because it is written first", "The inner call; its result feeds the outer", "Both at once, in parallel threads"], answer: 1, why: "The outer call needs its price, which is the inner call’s return value. Nested calls finish inside out." },
    ],
    deeper: [
      "**Recursion is nesting with a name.** A function may call itself, each call waiting for a smaller one, until a stopping case returns. The bench’s depth is that pile, made visible.",
      "**Functions are values too.** One can be passed as an argument, stored in a list, or returned. That is how libraries accept your own scoring rule.",
    ],
  },
];
