import type { Lesson } from "../../../types.ts";

const chapter = "Numbers and tables";

export const NUMBERS_AND_TABLES: Lesson[] = [
  {
    slug: "shapes-and-broadcasting", title: "Shapes and broadcasting", chapter, minutes: 11, also: ["shape", "axis", "reshape", "broadcasting", "ndarray shape", "sum axis", "broadcast error"],
    summary: "Reading an array’s shape, reshaping it, and knowing when a small array stretches to fit a big one.",
    idea: {
      what: "An array’s shape is its size along each side, written as a tuple: a grid of 2 rows and 3 columns has shape (2, 3). Broadcasting is NumPy’s rule for combining different shapes: a side of size 1 is stretched — repeated — to match the other, then matching entries combine.",
      problem: "Most early AI errors are shape errors: a row of prices added to a week of orders, a column that will not fit. Reading shapes fluently turns a cryptic error into a one-line fix.",
      example: {
        say: "Takings for 2 tables across 3 sittings have shape (2, 3). A service charge per sitting is one row, [1, 2, 3], shape (1, 3), stretched down over both tables when added.",
        table: { head: ["a", "b", "Fits?", "Result shape"], rows: [["(2, 3)", "(1, 3)", "yes: b’s row stretches down", "(2, 3)"], ["(3, 3)", "(3, 1)", "yes: b’s column stretches across", "(3, 3)"], ["(2, 3)", "(2, 4)", "no: 3 against 4, neither is 1", "error"], ["(3, 1)", "(1, 4)", "yes: both stretch", "(3, 4)"]] },
        then: "Compare shapes from the right. Each pair must match, or one must be 1; the result takes the larger size each side. Otherwise NumPy stops with a broadcasting error rather than guessing.",
      },
      words: [
        { term: "Shape", means: "the size along each side, such as (2, 3) for 2 rows and 3 columns. A flat row of 3 has shape (3,)." },
        { term: "Axis", means: "one direction of the grid. Axis 0 runs down the rows, axis 1 across the columns." },
        { term: "Broadcasting", means: "stretching a side of size 1 to match the other array, so the entries can pair up." },
        { term: "Reshape", means: "dealing the same entries into a new shape, such as 6 entries as (2, 3) or (3, 2). The count must stay the same." },
        { term: "Trailing side", means: "the rightmost size in a shape. Broadcasting compares shapes from the trailing side leftwards." },
      ],
    },
    intuition: ["A rubber stamp one row tall, pressed down a page: the same charges land on every table’s line. A stamp the wrong width cannot stretch, and NumPy says so instead of smudging. Reshaping deals the same cards into rows of a different length."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "(2, 3) and (1, 3)", s: "compare from the right" }, { t: "3 matches 3", s: "columns pair up", tone: "pos" }, { t: "2 against 1", s: "the 1 stretches", tone: "neg" }, { t: "result (2, 3)", tone: "goal" }] }, say: "Broadcasting from the right: match, or stretch a 1. Anything else errors." },
      { d: { kind: "tokens", rows: [{ name: "6 entries as (2, 3)", items: [{ t: "11 12 13", tone: "pos" }, { t: "21 22 23", tone: "pos" }] }, { name: "the same 6 as (3, 2)", items: [{ t: "11 12", tone: "goal" }, { t: "13 21", tone: "goal" }, { t: "22 23", tone: "goal" }] }] }, say: "Reshape deals entries row by row. Nothing is lost, but neighbours change." },
    ],
    bench: "Two grids, a and b, with sliders for each one’s rows and columns. Adding them shows the stretched result or a plain-English error; the result can be summed along either axis.",
    experiments: [
      { try: "Set a to 3 rows by 4 columns and b to 1 row by 4 columns, summing everything.", set: { aRows: 3, aCols: 4, bRows: 1, bCols: 4, sumAlong: "all" }, see: "“Result shape” reads (3, 4) and “Sum” reads 300. b is the single row [1, 2, 3, 4], stretched down over all three rows of a." },
      { try: "Set a to 3 by 3 and b to 3 rows by 1 column, summing everything.", set: { aRows: 3, aCols: 3, bRows: 3, bCols: 1, sumAlong: "all" }, see: "“Result shape” reads (3, 3) and “Sum” reads 216. b is a column, [1, 2, 3] downwards, stretched across every column, so each row grows by a different amount." },
      { try: "Set a to 2 by 3 and b to 2 by 4, summing everything.", set: { aRows: 2, aCols: 3, bRows: 2, bCols: 4, sumAlong: "all" }, see: "“Result shape” reads “error”. Rows match, 2 against 2, but columns are 3 against 4 and neither is 1, so neither can stretch. NumPy refuses rather than pairing entries wrongly." },
      { try: "Set a to 2 by 3, b to 1 by 3, and sum along axis 0.", set: { aRows: 2, aCols: 3, bRows: 1, bCols: 3, sumAlong: "axis0" }, see: "“Sum” reads [34, 38, 42]: one total per column: axis 0 collapses the rows away. Axis 1 would give [42, 72], one per row." },
    ],
    hood: [
      "**1. Read the shape first.** `a.shape` gives the tuple. On failure, print both shapes before touching the arithmetic.",
      "**2. Compare from the right.** Pair trailing sides, then move left. A missing side counts as 1, so a flat row (3,) fits a grid of 3 columns.",
      "**3. Stretch the 1s.** A side of size 1 is repeated to match, without really copying, so it costs almost nothing.",
      "**4. Reshape keeps the count.** `a.reshape(3, 2)` needs as many entries as `a`. One side may be `-1`: “work it out”.",
      "**5. Sum along an axis to collapse it.** `sum(axis=0)` leaves one per column, `sum(axis=1)` one per row, `sum()` one number.",
    ],
    maths: [
      { say: "Two shapes broadcast when every paired side matches or is 1:", tex: "(2, 3) \\text{ with } (1, 3) \\;\\longrightarrow\\; (2, 3)", where: [["(2, 3)", "2 rows, 3 columns"], ["\\longrightarrow", "the result takes the larger side each time"]] },
      { say: "Adding a stretched row adds the same charge down each column:", tex: "r_{ij} = a_{ij} + b_j", where: [["a_{ij}", "the entry in row i, column j"], ["b_j", "the charge for column j, used in every row"]] },
      { say: "Summing along axis 0 keeps the columns and collapses the rows:", tex: "s_j = \\sum_i r_{ij} \\qquad \\text{one total per column } j", where: [["\\sum_i", "add down all the rows"]] },
    ],
    code: "import numpy as np\n\na = np.array([[11, 12, 13], [21, 22, 23]])\nb = np.array([[1, 2, 3]])\n\na.shape            # (2, 3)\nb.shape            # (1, 3)\n(a + b).shape      # (2, 3): b's row stretched down\na + b              # [[12, 14, 16], [22, 24, 26]]\n(a + b).sum()          # 114\n(a + b).sum(axis=0)    # [34, 38, 42], one per column\n(a + b).sum(axis=1)    # [42, 72], one per row\n\na.reshape(3, 2).shape  # (3, 2): the same 6 entries\na.reshape(-1).shape    # (6,): flattened into one row\n# a + np.ones((2, 4))  # error: 3 against 4, neither is 1",
    detail: {
      use: ["Add a per-column charge or per-row adjustment, without a loop or copying it out by hand.", "Centre data: `a - a.mean(axis=0)` broadcasts each column’s mean down.", "Reshape when the next step wants another layout, such as flattening a picture into one row."],
      avoid: ["Relying on an unintended stretch. A (3, 1) added to a (1, 3) quietly makes a (3, 3) grid.", "Reshaping to a count that does not match. Six entries will not deal into (4, 2), and NumPy will stop you."],
      mistakes: [
        { see: "ValueError: operands could not be broadcast together with shapes (2,3) (2,4).", fix: "Compare from the right: 3 against 4, neither 1. Print both shapes to see which is the wrong width." },
        { see: "The result is a grid where a row was expected.", fix: "A column met a row and both stretched. (3, 1) is a column; (3,) is a flat row. They behave differently." },
        { see: "Sums come back the wrong length.", fix: "The axis named disappears. axis=0 leaves columns, axis=1 leaves rows. Count what remains." },
      ],
      compare: { head: ["Python", "On this site (JavaScript)", "Note"], rows: [["a.shape", "[a.length, a[0].length]", "Counted by hand from nested lists."], ["a + b, b stretched", "a.map(row => row.map((v, j) => v + b[0][j]))", "No broadcasting; index the row yourself."], ["a.reshape(3, 2)", "deal a.flat() into rows of 2", "No reshape; the count must still match."], ["a.sum(axis=0)", "a[0].map((_, j) => a.reduce((s, r) => s + r[j], 0))", "One total per column."], ["a.sum(axis=1)", "a.map(row => row.reduce((s, v) => s + v, 0))", "One total per row."], ["np.ones((2, 4))", "Array.from({length: 2}, () => Array(4).fill(1))", "Making a grid of a given shape."], ["broadcasting error", "no error; undefined or NaN", "Silent pairing hides shape bugs."]] },
    },
    practice: ["Predict before touching the bench: (3, 1) added to (1, 4) — result shape, or error? Then (2, 3) with (2, 4), and (4, 3) with (3,). For those that fit, say which side stretches and what `sum(axis=0)` leaves."],
    quiz: [
      { q: "What is the result shape of adding an array of shape (4, 1) to one of shape (1, 5)?", options: ["(4, 5), after both arrays stretch", "(1, 5), the wider of the two shapes", "An error: the shapes differ"], answer: 0, why: "Both stretch: column across 5, row down 4, giving (4, 5)." },
      { q: "Which pair cannot be broadcast together?", options: ["(2, 3) and (3,)", "(2, 3) and (2, 4)", "(2, 3) and (1, 3)"], answer: 1, why: "From the right, 3 against 4: not equal, neither 1. The others stretch a 1 or a missing side." },
      { q: "a has shape (5, 3). What shape does a.sum(axis=1) have?", options: ["(3,)", "(5, 3)", "(5,)"], answer: 2, why: "Summing along axis 1 collapses the columns, leaving one total for each of the 5 rows." },
    ],
    deeper: [
      "**The missing-side rule.** A shape (3,) counts as (1, 3) against a grid, so a flat row of charges fits. But (3, 1) is a genuine column, stretching the other way. Much shape confusion is this one comma.",
      "**Broadcasting is not copying.** The stretched side is reread, not duplicated, so adding one row to a million-row grid stays cheap. The result is a full new array.",
    ],
  },
  {
    slug: "plotting", title: "Plotting", chapter, minutes: 11, also: ["scatter plot", "line chart", "histogram", "matplotlib", "axis", "bins", "truncated axis", "misleading chart"],
    summary: "Scatter, line and histogram plots, and how an axis can make the same numbers tell different stories.",
    idea: {
      what: "Plotting is turning numbers into positions. A scatter plot puts one dot per observation, a line chart joins the dots in order, and a histogram counts values per bin. Where an axis starts decides how big a change looks.",
      problem: "Before fitting any model, you look at the data. A plot shows trend, spread and wild values at a glance — but a careless axis can make a gentle rise look like a boom.",
      example: {
        say: "The café sold 42 cups on day 1 and 60 on day 14, climbing gently in between. Plot those same fourteen days two ways: with the cups axis starting at nought, and starting at 40.",
        table: { head: ["Axis starts at", "Rise fills", "Story it tells", "Honest?"], rows: [["0", "29% of the height", "a gentle climb", "yes"], ["20", "43% of the height", "a clear climb", "mostly"], ["40", "82% of the height", "sales have exploded", "no: 42 to 60 is up by less than half"]] },
        then: "Not one cup changed; only the axis bottom moved. Cutting an axis is truncation: sometimes fair for scatter, if labelled, but for bars nearly always a lie, because bar length is the message.",
      },
      words: [
        { term: "Scatter plot", means: "one dot per observation, placed by two numbers: here, the day and the cups sold." },
        { term: "Line chart", means: "the same dots joined in order, good for showing change over time." },
        { term: "Histogram", means: "a count of values per bin. It shows the shape of a spread, not the order of days." },
        { term: "Bin", means: "one interval of a histogram, such as 42 to 48 cups. Wider bins smooth; narrower bins jump about." },
        { term: "Truncated axis", means: "an axis that starts above nought, cutting away the bottom of the picture and exaggerating change." },
      ],
    },
    intuition: ["A plot is a window onto the numbers; starting the axis at 40 zooms it until a step looks like a cliff. A histogram sorts days into labelled boxes and counts each: box width decides between a smooth pile and a row of spikes."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Fourteen days", s: "42 up to 60 cups" }, { t: "Scatter or line", s: "order and trend", tone: "pos" }, { t: "Histogram", s: "spread, order lost", tone: "neg" }, { t: "Check the axes", s: "where do they start?", tone: "goal" }] }, say: "One set of numbers, three questions: where, in what order, and how spread out. The axes decide how big it all looks." },
      { d: { kind: "tokens", rows: [{ name: "3 bins: counts", items: [{ t: "4 days", tone: "pos" }, { t: "5 days", tone: "pos" }, { t: "5 days", tone: "pos" }] }, { name: "6 bins: counts", items: [{ t: "2", tone: "neg" }, { t: "2", tone: "neg" }, { t: "2", tone: "neg" }, { t: "3", tone: "goal" }, { t: "2", tone: "neg" }, { t: "3", tone: "goal" }] }] }, say: "The same fourteen days in 3 bins look even; in 6 bins two bins stand out as peaks of just 3 days." },
    ],
    bench: "Fourteen days of cups sold, as scatter, line or histogram. Sliders move the vertical axis start and the bin count; the readout shows how the story changes.",
    experiments: [
      { try: "Choose the line chart, with the axis starting at 0 and 4 bins.", set: { mode: "line", axisStart: 0, bins: 4 }, see: "“Rise fills” reads 29% of the height. The line climbs 42 to 60, but from nought it is a gentle slope: up 18 cups, under half as much again." },
      { try: "Choose the scatter plot and move the axis start up to 40, keeping 4 bins.", set: { mode: "scatter", axisStart: 40, bins: 4 }, see: "“Rise fills” now reads 82% of the height. The dots are unmoved relative to each other, but with everything below 40 cut away, the climb looks dramatic: a truncated axis." },
      { try: "Choose the histogram, axis start 0, with 3 bins.", set: { mode: "histogram", axisStart: 0, bins: 3 }, see: "“Fullest bin” reads 5 days, and the counts are 4, 5, 5. In three wide bins of 6 cups, days look evenly spread." },
      { try: "Keep the histogram and raise the bins to 6.", set: { mode: "histogram", axisStart: 0, bins: 6 }, see: "“Fullest bin” reads 3 days, and the counts are 2, 2, 2, 3, 2, 3. Narrower bins invent two small peaks, each one extra day. Bin count alone can create a pattern." },
    ],
    hood: [
      "**1. Pick the plot for the question.** Scatter for two numbers per observation, line for change in order, histogram for one number’s spread.",
      "**2. Label both axes**, with units. “Cups sold” and “Day” turn a picture into evidence.",
      "**3. Start bar axes at nought.** Bar length carries the message, so a cut axis stretches differences. Scatter axes may start higher, if the start is plain to see.",
      "**4. Choose bins deliberately.** Try a few counts; a peak at only one count is probably the bins, not the data.",
      "**5. Read the numbers back off.** Lowest, highest, how many points: check the picture against them.",
    ],
    maths: [
      { say: "How much of the height a rise fills, when the axis runs from $s$ to the top $T$:", tex: "\\text{rise fills} = \\frac{60 - 42}{T - s}", where: [["s", "where the axis starts: 0, or a misleading 40"], ["T", "the top of the axis, 62 on the bench"]] },
      { say: "From nought, and from 40, the same 18-cup rise fills:", tex: "\\frac{18}{62} \\approx 29\\% \\qquad \\frac{18}{22} \\approx 82\\%" },
      { say: "Histogram bins split the range evenly; each day lands in exactly one:", tex: "\\text{bin width} = \\frac{60 - 42}{\\text{bins}}", where: [["\\text{bins}", "3 bins give width 6; 6 bins give width 3"]] },
    ],
    code: "import matplotlib.pyplot as plt\n\ndays = list(range(1, 15))\ncups = [42, 45, 44, 47, 50, 49, 52, 51, 54, 53, 56, 58, 57, 60]\n\nplt.scatter(days, cups)          # one dot per day\nplt.plot(days, cups)             # the same dots, joined\nplt.xlabel(\"Day\")\nplt.ylabel(\"Cups sold\")\nplt.ylim(0, 62)                  # honest axis: start at nought\nplt.savefig(\"cups.png\")\n\nplt.figure()\nplt.hist(cups, bins=3)           # counts 4, 5, 5\nplt.xlabel(\"Cups sold in a day\")\nplt.ylabel(\"Days\")\nplt.savefig(\"cups_hist.png\")",
    detail: {
      use: ["Scatter when each observation has two numbers that may move together.", "Line when the order matters, above all over time.", "Histogram for one column’s spread, before summarising it with a mean."],
      avoid: ["Bars on a truncated axis. A bar twice as tall must mean twice as much.", "Joining scatter dots when there is no order between them; the line invents a journey."],
      mistakes: [
        { see: "A chart shows sales “doubling”, but the labels read 42 and 60.", fix: "The axis is truncated. Compare the numbers, not the heights." },
        { see: "A histogram has dramatic peaks that vanish when redrawn.", fix: "Too many narrow bins for fourteen values. Try fewer; do the peaks survive?" },
        { see: "The line chart zigzags wildly between neighbouring days.", fix: "That may be the data. Check the values before smoothing anything away." },
      ],
      compare: { head: ["Python", "On this site (JavaScript)", "Note"], rows: [["plt.scatter(days, cups)", "a Dot per day inside a Plot", "The bench draws dots the same way, by hand."], ["plt.plot(days, cups)", "a Curve through the points", "Joining in order, as matplotlib does."], ["plt.hist(cups, bins=3)", "count into bins, then a Bar each", "No histogram built in; the counting is yours."], ["plt.ylim(0, 62)", "y={[0, 62]} on the Plot", "Where the axis starts is a choice in both."], ["plt.xlabel(\"Day\")", "xLabel=\"Day\"", "Labels are part of the plot, not an afterthought."], ["plt.savefig(\"cups.png\")", "the page itself is the picture", "Matplotlib writes a file; the bench is already on screen."], ["import matplotlib.pyplot as plt", "import { Plot, Dot, Bar } from \"./kit\"", "A library either way; the honesty is up to you."]] },
    },
    practice: ["A rival posts monthly takings of £10,200 against your £9,800, axis starting at £9,600, so their bar looks three times yours. Work out the true percentage difference, and say where the axis should start, and why bars demand it."],
    quiz: [
      { q: "A bar chart shows two bars, one twice as tall as the other, labelled 42 and 60. What is wrong?", options: ["Nothing; 60 is twice as much as 42", "The axis does not start at nought, so bars lie", "Bars cannot show cups sold over time"], answer: 1, why: "60 is up by less than half from 42. The axis starts near 40, cutting the bars so visible lengths exaggerate the difference." },
      { q: "You have one number per day and want to see how spread out the days are. Which plot?", options: ["A line chart", "A scatter plot", "A histogram"], answer: 2, why: "A histogram counts days per bin, showing the spread. Line and scatter keep the order of days, which is a different question." },
      { q: "Fourteen values in 6 bins show two sharp peaks. The first thing to check is…", options: ["whether the peaks survive with wider bins", "whether the café was shut on those days", "the colour chosen for the bars in the plot"], answer: 0, why: "With so few values, narrow bins hold two or three days each, so one extra day looks like a peak. A real pattern survives a change of bin count." },
    ],
    deeper: [
      "**When truncation is fair.** Temperatures or share prices may start above nought to show the variation that matters, if the start is labelled and no bars are involved. The sin is hiding it.",
      "**Bins are a model too.** A histogram claims the data is smooth at the chosen width. A rule of thumb is the square root of the count — near 4 bins for fourteen days — but trying two or three choices beats any rule.",
    ],
  },
  {
    slug: "tables-with-pandas", title: "Tables with pandas", chapter, minutes: 12, also: ["pandas", "DataFrame", "CSV", "read_csv", "groupby", "filter", "missing values", "NaN", "column"],
    summary: "Reading a CSV into a table, filtering rows, grouping by a column, and handling missing values.",
    idea: {
      what: "pandas is Python’s library for tables. A DataFrame is a table with named columns and one row per observation. Read a CSV into it, filter rows, group by a column to summarise each group — spreadsheet work, written as rerunnable code.",
      problem: "Café records arrive as a CSV export: twelve rows of days, drinks, cups and takings. Questions such as “what does coffee take on an average day?” need filtering and grouping, and one day’s takings were never written down at all.",
      example: {
        say: "Each drink has four rows, Monday to Thursday. Grouping by drink and taking means gives one row per drink. Coffee’s takings are 49, 58, 67 and 78 pounds.",
        table: { head: ["Drink", "Rows", "Mean cups", "Mean takings (£)"], rows: [["tea", "4", "11", "23"], ["coffee", "4", "20.5", "63"], ["cake", "4", "6", "19"]] },
        then: "Coffee’s mean is (49 + 58 + 67 + 78) ÷ 4 = 63. Group-by did that for each drink, and for cups too, in one line: twelve rows became three.",
      },
      words: [
        { term: "CSV", means: "a plain-text table: one row per line, commas between columns, usually a header line of names first." },
        { term: "DataFrame", means: "pandas’ table: named columns, each of one kind of value, with rows beneath." },
        { term: "Column", means: "one named field down the table, such as takings. Selecting it gives every value in it." },
        { term: "Filter", means: "keeping only rows where a test is true, such as drink equals “coffee”." },
        { term: "Group-by", means: "splitting rows into piles by a column’s value, then summarising each pile: mean, sum, count." },
        { term: "Missing value", means: "a cell with nothing recorded, shown as NaN. It is not nought, and pandas skips it in means." },
      ],
    },
    intuition: ["A DataFrame is a spreadsheet that remembers its workings. A filter is highlighting the coffee rows; group-by is sorting the receipts into three piles — tea, coffee, cake — and averaging each pile. A missing value is a blank on the receipt: not a free coffee, just unknown, and averaging must not pretend it was nought."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "orders.csv", s: "12 rows of text" }, { t: "read_csv", s: "a DataFrame", tone: "pos" }, { t: "filter or groupby", s: "the question, as code", tone: "neg" }, { t: "a smaller table", s: "the answer", tone: "goal" }] }, say: "Every pandas job is the same shape: read the table in, ask the question, get a smaller table back." },
      { d: { kind: "tokens", rows: [{ name: "12 rows, grouped by drink", items: [{ t: "tea: 4 rows", tone: "pos" }, { t: "coffee: 4 rows", tone: "neg" }, { t: "cake: 4 rows", tone: "goal" }] }, { name: "mean takings", items: [{ t: "tea £23", tone: "pos" }, { t: "coffee £63", tone: "neg" }, { t: "cake £19", tone: "goal" }] }] }, say: "One pile per drink, summarised: twelve rows in, three out." },
    ],
    bench: "The café’s twelve-row table. Choose the whole table, a filter keeping coffee only, or group-by-drink means, and switch on a missing value for Thursday’s coffee takings.",
    experiments: [
      { try: "Filter to coffee only, with nothing missing.", set: { view: "coffee", missing: false }, see: "“Rows in result” reads 4 and “Coffee mean takings” reads £63. The filter kept the four coffee rows and dropped the other eight; 49, 58, 67 and 78 average 63." },
      { try: "Group by drink, with nothing missing.", set: { view: "group", missing: false }, see: "“Rows in result” reads 3, one per drink. Mean takings are tea £23, coffee £63 and cake £19, and mean cups 11, 20.5 and 6. Each mean is over that drink’s four rows only." },
      { try: "Keep grouping by drink, and switch the missing value on.", set: { view: "group", missing: true }, see: "“Rows in result” still reads 3 and “Missing values” reads 1, but “Coffee mean takings” falls to £58. Thursday’s 78 is gone, so the mean is (49 + 58 + 67) ÷ 3 = 174 ÷ 3. Tea and cake are unchanged." },
      { try: "Filter to coffee only, with the missing value still on.", set: { view: "coffee", missing: true }, see: "“Rows in result” reads 4, not 3: the Thursday row still exists, only its takings cell is NaN. The mean over the three recorded values is £58, and nothing in the result warns you a day was skipped." },
    ],
    hood: [
      "**1. Read the CSV in.** `pd.read_csv(\"orders.csv\")` uses the header line as column names and guesses each column’s kind: text for drink, numbers for cups and takings.",
      "**2. Look before you calculate.** `orders.head()`, `orders.shape` and `orders.isna().sum()` show the first rows, the size — (12, 4) here — and where the gaps are.",
      "**3. Filter with a test.** `orders[orders[\"drink\"] == \"coffee\"]` builds a true-or-false column, then keeps the rows where it is true.",
      "**4. Group, then summarise.** `groupby(\"drink\")` makes the piles; `.mean()` summarises each. The grouping column becomes the new table’s row labels.",
      "**5. Missing values are skipped, not zeroed.** Means and sums ignore NaN. That is usually right, but the count behind a mean can quietly shrink, so check it with `.count()`.",
    ],
    maths: [
      { say: "A group mean is the group’s total over the values actually recorded:", tex: "\\bar{x}_{\\text{coffee}} = \\frac{49 + 58 + 67 + 78}{4} = \\frac{252}{4} = 63", where: [["\\bar{x}", "the mean, read “x bar”"], ["4", "the values averaged — it drops to 3 when one is missing"]] },
      { say: "With Thursday missing, the same mean over three values:", tex: "\\frac{49 + 58 + 67}{3} = \\frac{174}{3} = 58 \\qquad \\text{not } \\frac{174}{4} = 43.5" },
      { say: "The overall mean takings, all twelve rows present, is a check on the groups:", tex: "\\frac{92 + 252 + 76}{12} = \\frac{420}{12} = 35", where: [["92, 252, 76", "the takings totals for tea, coffee and cake"]] },
    ],
    code: "import io\nimport pandas as pd\n\ncsv = \"\"\"day,drink,cups,takings\nMon,tea,8,17\nTue,tea,10,21\nWed,tea,12,25\nThu,tea,14,29\nMon,coffee,16,49\nTue,coffee,19,58\nWed,coffee,22,67\nThu,coffee,25,78\nMon,cake,3,10\nTue,cake,5,16\nWed,cake,7,22\nThu,cake,9,28\"\"\"\norders = pd.read_csv(io.StringIO(csv))\n# in real work: orders = pd.read_csv(\"orders.csv\")\n\norders.shape                       # (12, 4)\ncoffee = orders[orders[\"drink\"] == \"coffee\"]\ncoffee[\"takings\"].mean()          # 63.0\norders.groupby(\"drink\")[[\"cups\", \"takings\"]].mean()\n#          cups  takings\n# cake      6.0     19.0\n# coffee   20.5     63.0\n# tea      11.0     23.0\n\norders.loc[7, \"takings\"] = None    # Thursday coffee, unrecorded\norders[\"takings\"].isna().sum()    # 1 missing value\norders.groupby(\"drink\")[\"takings\"].mean()   # coffee now 58.0\norders.groupby(\"drink\")[\"takings\"].count()  # coffee: 3, not 4",
    detail: {
      use: ["Any table with named columns: orders, measurements, one row per example for a model.", "Filter then group, in that order, to answer “average takings for coffee on weekdays” in two readable steps.", "Check `isna().sum()` on arrival, before any mean is quoted to anyone."],
      avoid: ["Treating a missing value as nought to make the sums work. It drags every mean down and invents a free day.", "Editing the original table when you meant to make a filtered copy; keep each step in its own name."],
      mistakes: [
        { see: "KeyError: 'Takings'.", fix: "Column names are exact, capitals included. Print `orders.columns` and copy the spelling from there." },
        { see: "A mean is lower than expected and one group looks short.", fix: "Missing values were skipped. Compare `.count()` with the rows you thought each group had." },
        { see: "The filter returns no rows.", fix: "The test never came out true: check the values actually in the column, such as “Coffee” against “coffee”, with `orders[\"drink\"].unique()`." },
      ],
      compare: { head: ["Python", "On this site (JavaScript)", "Note"], rows: [["pd.read_csv(\"orders.csv\")", "split the text on lines, then commas", "No CSV reader built in; the bench’s table is written out."], ["orders[orders[\"drink\"] == \"coffee\"]", "rows.filter(r => r.drink === \"coffee\")", "The same filter, as a function per row."], ["orders.groupby(\"drink\")", "build an object of arrays by drink", "Grouping is manual in JavaScript."], ["[\"takings\"].mean()", "sum the values, divide by their count", "Skipping missing values is your job too."], ["NaN for missing", "null in the bench’s rows", "Both mean “nothing recorded”, spelt differently."], ["orders.shape is (12, 4)", "rows.length is 12", "JavaScript counts rows; columns are just keys."], ["orders.head()", "rows.slice(0, 5)", "A first look at the table, either way."]] },
    },
    practice: ["By hand first: tea’s takings are 17, 21, 25 and 29. Work out the group mean, then cake’s from 10, 16, 22 and 28. Then say what happens to each mean if its largest value goes missing, and check your answers against the bench’s group view."],
    quiz: [
      { q: "Coffee’s takings are 49, 58, 67 and 78. What is the group mean?", options: ["£63", "£58", "£252"], answer: 0, why: "The total is 252 over 4 recorded values, and 252 ÷ 4 = 63. £252 is the sum, not the mean." },
      { q: "Thursday’s coffee takings go missing. pandas reports coffee’s mean takings as…", options: ["£43.50, counting the gap as nought", "£63, unchanged by the missing day", "£58, over the three recorded values"], answer: 2, why: "Missing values are skipped: (49 + 58 + 67) ÷ 3 = 58. Counting the gap as nought would give 174 ÷ 4 = 43.50, which pandas does not do." },
      { q: "What does orders[orders[\"drink\"] == \"coffee\"] return?", options: ["The coffee column, without the other columns", "The four coffee rows, all columns kept", "True or false for the whole table at once"], answer: 1, why: "The test makes a true-or-false value per row, and putting it in brackets keeps the rows where it is true, with every column still attached." },
    ],
    deeper: [
      "**Why skipping is a choice.** A mean over recorded values assumes the missing day was typical. If Thursday was missing because the till broke on the busiest day, £58 understates coffee. The count beside every mean is the honest companion.",
      "**Tables become arrays.** `orders[[\"cups\", \"takings\"]].to_numpy()` hands the numbers to NumPy as a grid, shape (12, 2) — where the previous lesson’s shapes take over. Most AI data makes exactly this journey.",
    ],
  },
];
