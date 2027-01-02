import type { Lesson } from "../../../types.ts";

const chapter = "Chips for AI";

export const CHIPS: Lesson[] = [
  {
    slug: "ai-chips", title: "Systolic arrays (AI chips)", chapter, minutes: 13, also: ["how ai chips work", "tpu", "npu", "hardware", "accelerator", "dataflow", "neural engine", "asic", "hardware-aware"],
    summary: "The grid of multipliers inside an AI chip, in which numbers are handed on and not fetched again.",
    idea: {
      what: "Systolic arrays are grids of small multipliers that hand numbers on to their neighbours. Many AI chips are built around one.",
      problem: "A network consists mostly of multiplications. An ordinary processor fetches two numbers from memory for each of them. The fetching takes far more time and energy than the multiplying.",
      example: {
        say: "A grid of 2 × 2 cells holds the weights. The row (1, 2) goes in from the left. Each cell multiplies and adds to the total from above.",
        table: { head: ["", "Column 1", "Column 2"], rows: [["Weights, line 1", "2", "0"], ["Weights, line 2", "1", "3"], ["1 × line 1", "2", "0"], ["+ 2 × line 2", "2 + 2 = 4", "0 + 6 = 6"]] },
        then: "Below come out 4 and 6. Four multiplications needed only two numbers from memory. In a grid of 256 × 256, each number is used 256 times on its way.",
      },
      words: [
        { term: "Cell", means: "a multiplier with one stored weight." },
        { term: "Tick", means: "one beat of the clock. In each, every number moves on by one cell." },
        { term: "Batch", means: "several inputs that are worked on one after the other in the same grid." },
        { term: "TPU, NPU", means: "names for chips or parts of chips that are built for neural networks." },
      ],
    },
    intuition: [
      "Imagine a bucket chain. Nobody runs to the well with an own bucket. Each person takes one from the left and hands it on to the right. The water moves, the people stand still.",
      "The heart of many AI chips works like this. Numbers are fetched from memory once and then handed from multiplier to multiplier. Such a grid is called a **systolic array**, because the data pulses through it like blood.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[1, 2], [3, 4]], name: "X marches in from the left" }, "·", { m: [[2, 0], [1, 3]], name: "W sits in the cells" }, "=", { m: [[4, 6], [10, 12]], name: "totals leave below" }] }, say: "The weights stay in place, so they need to be loaded only once for a whole batch." },
      { d: { kind: "bars", items: [{ t: "multiply 8-bit", v: 0.03, tone: "goal", note: "0.2 pJ" }, { t: "read from a small store on the chip", v: 0.12, note: "about 10 pJ" }, { t: "read from main memory", v: 1, tone: "pos", note: "640 pJ or more" }] }, say: "Energy for a single operation, as measured for an older chip generation. The bars are not to scale: the last is thousands of times the first. **Fetching** is what costs." },
    ],
    bench: "A grid of multipliers with one weight each. The rows of X enter from the left. Each row has its own colour, and the finished product collects on the right.",
    experiments: [
      { try: "Step through a small product.", set: { size: 3, rows: 4, seed: 1, playing: true }, see: "The rows enter slanted, one tick later per line. So each number arrives exactly when the matching total passes by. No cell ever asks the memory for anything." },
      { try: "A batch with a single row.", set: { size: 6, rows: 1, seed: 1, playing: true }, see: "Twelve ticks for one row, and only 8% of the cells are busy on average. The grid is big and mostly waits. That is what happens when a chatbot serves a single person." },
      { try: "A batch of 40 rows.", set: { size: 6, rows: 40, seed: 1, playing: true }, see: "Now it is busy 78% of the time. 1,440 multiplications take 51 ticks. This is why servers collect requests into batches." },
    ],
    hood: [
      "**1. Load the weights** into the cells, one each. They stay there.",
      "**2. Send the inputs in from the left**, each line one tick later than the line above.",
      "**3. In every tick, each cell** multiplies its weight by the number from the left, and adds the total from above.",
      "**4. It hands both on**: the number to the right, the total downwards.",
      "**5. Collect the totals below.** They are the finished product.",
      "**6. If the matrix is larger than the grid**, cut it into tiles. If it is smaller, some cells stay idle.",
      "**About the bench.** What you see is the real calculation, and the result is the true product. A real chip also has to load the weights, apply the activation function and store results.",
    ],
    maths: [
      { say: "Each cell takes a number $x$ from its left and a running total $s$ from above. It passes both on:", tex: "s_{\\text{down}} = s_{\\text{above}} + w\\,x, \\qquad x_{\\text{right}} = x", where: [["w", "the weight that the cell keeps"], ["s", "the running total. In the example it goes from 2 to 4 in the first column"]] },
      { say: "For a grid of side $n$ and a batch of $k$ rows, the last total leaves after:", tex: "k + 2n - 1 \\text{ ticks}", where: [["n", "the side of the grid"], ["k", "the rows in the batch. With $n = 6$ and $k = 1$ that is 12 ticks"]] },
      { say: "So the share of busy cells grows with the batch:", tex: "\\frac{k\\,n^2}{(k+2n-1)\\,n^2} = \\frac{k}{k+2n-1}", where: [["\\frac{k}{k+2n-1}", "for $k = 40$ and $n = 6$ it is 40 / 51 = 78%"]] },
    ],
    code: "from math import ceil\n\n# choose shapes that fill the hardware\nGRID = 128\n\ndef busy(rows, cols, batch):\n    tiles = ceil(rows / GRID) * ceil(cols / GRID)\n    ticks = tiles * (batch + 2 * GRID - 1)\n    return rows * cols * batch / (ticks * GRID * GRID)\n\nprint(busy(128, 128, 512))   # 0.67\nprint(busy(129, 128, 512))   # 0.34, one row too many",
    detail: {
      use: ["Large matrix products with many inputs at once: the main work of every network.", "Numbers with 8 or 16 bits. The cells are smaller, so more of them fit.", "To judge a chip: ask for the size of its grid, and not only for its peak speed."],
      avoid: ["Work with many decisions and jumps. An ordinary processor is better at that.", "Weights with zeros in random places. A zero occupies its cell like any other number."],
      mistakes: [
        { see: "One more input, and the layer takes twice as long.", fix: "It no longer fits into the grid. Use sizes that are multiples of 64 or 128." },
        { see: "The chip is only 8% busy.", fix: "The batch is too small. Collect requests." },
        { see: "The model runs slower on the special chip than on the processor.", fix: "One operation is not supported, and the data travels back and forth. Look at the log, and replace that operation." },
      ],
      compare: { head: ["", "Processor", "GPU", "Systolic array"], rows: [["Good at", "decisions", "many equal jobs", "matrix products"], ["Flexible", "very", "fairly", "little"], ["Energy per product", "high", "medium", "low"]] },
    },
    practice: [
      "Google's first TPU had a grid of 256 × 256 cells for 8-bit numbers. Phones and laptops contain smaller relatives, often called **NPU** or neural engine. A GPU is more flexible: thousands of small cores, with special units for matrix products inside.",
      "For your own model this means: use layer sizes that are multiples of 64 or 128, collect requests into batches, and use 8-bit numbers where you can. A small multiplier needs less space and energy, so more of them fit on the chip. And check which operations the target chip supports. A single one that it does not know can send the data back and forth to the main processor and cost more than all the rest.",
    ],
    quiz: [
      { q: "Why does each line of X enter one tick later than the line above?", options: ["So that it meets the running total that comes down the grid", "To save memory, since staggered lines need smaller buffers", "Because the memory can only deliver one line per tick in total"], answer: 0, why: "The total needs one tick per line on its way down. The delay keeps both in step." },
      { q: "A layer has 129 inputs and the grid 128 lines. What happens?", options: ["Almost nothing changes; one extra input is a rounding error", "It needs a second tile that is nearly empty, costing as much time", "The last input is dropped, so the layer loses a little accuracy"], answer: 1, why: "The second tile takes as long as the first. Trimming one input could nearly double the speed." },
    ],
    deeper: ["There are other ways to let data flow: the totals can stay in place while weights and inputs move, or the inputs can stay. Which one fetches least depends on the shapes. **Sparse** weights are hard for such a grid, since a zero still occupies a cell for a tick. That is why removing whole rows or units speeds up a model and scattered zeros often do not."],
  },
  {
    slug: "roofline-model", title: "Roofline model", chapter, minutes: 12, also: ["memory bandwidth", "memory wall", "compute bound", "memory bound", "arithmetic intensity", "operational intensity", "performance", "flops", "utilization"],
    summary: "A picture that shows whether a program is held up by the memory or by the calculating.",
    idea: {
      what: "The roofline model is a simple picture that says how fast a program can run on a chip, and what limits it: the calculating or the memory.",
      problem: "You rent a chip with twice as many multipliers, and your chatbot is not one bit faster. The multipliers were never the problem. They were waiting for numbers from the memory.",
      example: {
        say: "A chip can do 1,000 trillion calculations per second and fetch 3 trillion bytes. How fast is each job?",
        table: { head: ["Job", "Calculations per byte", "Memory allows", "Speed"], rows: [["one user", "2", "2 × 3 = 6", "6"], ["64 users", "128", "384", "384"], ["512 users", "1,024", "3,072", "1,000"]] },
        then: "All speeds are in trillions per second. With one user the chip runs at 6 of 1,000, which is 0.6%. Only in the last row is the chip itself the limit.",
      },
      words: [
        { term: "Bandwidth", means: "how many bytes the memory delivers per second." },
        { term: "Peak", means: "how many calculations per second the chip could do at best." },
        { term: "Intensity", means: "how many calculations a program does with each byte that it fetches." },
        { term: "Memory bound", means: "limited by the memory. The opposite is compute bound." },
      ],
    },
    intuition: ["A kitchen has ten cooks and one person who carries in the vegetables. If every carrot is only cut once, nine cooks stand around. More cooks are of no use.", "It gets better if more is done with each carrot, or if a second carrier comes. When all ten cooks are busy, and only then, an eleventh is worth the money."],
    picture: [
      { d: { kind: "curve", x: [0, 700], y: [0, 1200], xName: "calculations per byte", yName: "trillions per second", lines: [{ f: (x) => Math.min(1000, 3 * x), tone: "pos", name: "the roof" }], dots: [{ x: 128, y: 384, tone: "goal", name: "64 users" }] }, say: "On the left the roof slopes: the memory decides. On the right it is flat: the multipliers decide. A program can never be above the roof." },
      { d: { kind: "flow", nodes: [{ t: "Memory", s: "3 TB per second", tone: "neg" }, { t: "The road", s: "all numbers go through here", tone: "pos" }, { t: "Multipliers", s: "1,000 trillion per second", tone: "goal" }] }, say: "The two numbers in every data sheet. Divide the second by the first: 333. A program needs at least that many calculations per byte to fill the chip." },
    ],
    bench: "A chip with its roof. The axes go up in steps of 100, so that small and large jobs fit into one picture. The orange point is your job.",
    experiments: [
      { try: "A language model writes for one user.", set: { job: "word", batch: 1, peak: 1000, road: 3 }, see: "0.6% of the chip is in use. For each new word all weights have to come from memory, and each is used only once." },
      { try: "Double the multipliers.", set: { job: "word", batch: 1, peak: 2000, road: 3 }, see: "The speed stays at 6 trillion. You have raised the flat part of the roof, but your point is under the slope." },
      { try: "Double the memory instead.", set: { job: "word", batch: 1, peak: 1000, road: 6 }, see: "Twice as fast. This is why the makers of AI chips advertise their memory." },
      { try: "Serve 64 users at once.", set: { job: "word", batch: 64, peak: 1000, road: 3 }, see: "The point moves to the right and climbs to 38%. Each weight is fetched once and used 64 times. The same chip does 64 times the work." },
      { try: "Let it read a prompt of 500 words, for one user.", set: { job: "read", batch: 1, peak: 1000, road: 3 }, see: "The chip is full. All 500 words use the same weights at the same time. That is why models read so much faster than they write." },
    ],
    hood: [
      "**1. Look up two numbers of the chip**: peak calculations per second, and bytes per second from memory.",
      "**2. Divide them.** This is the corner of the roof.",
      "**3. Count for your program** how many calculations it does, and how many bytes it has to fetch.",
      "**4. Divide these too.** This is its intensity.",
      "**5. Compare.** Left of the corner the memory is the limit, right of it the chip.",
      "**6. Act on it.** On the left: larger batches, smaller numbers, better use of the fast store on the chip. On the right: fewer calculations or more chips.",
      "**About the bench.** Weights with 8 bits take one byte, and each is used for one multiplication and one addition per word. The memory for the conversation is left out, so real servers do a little worse.",
    ],
    maths: [
      { say: "The roof:", tex: "P = \\min(\\,P_{\\text{peak}},\\; I \\cdot B\\,)", where: [["P_{\\text{peak}}", "the best the chip can do, here 1,000 trillion per second"], ["I", "calculations per byte, for one user 2"], ["B", "bytes per second from memory, here 3 trillion. So $\\min(1000, 2 \\cdot 3) = 6$"]] },
      { say: "How many users fill the chip?", tex: "\\text{users} = \\frac{P_{\\text{peak}}}{2\\,B}", where: [["2", "calculations per weight and user. Here 1,000 / 6 = 167 users"]] },
    ],
    code: `def roofline(calculations, bytes_moved, peak, bandwidth):
    intensity = calculations / bytes_moved
    speed = min(peak, intensity * bandwidth)
    limit = "chip" if speed == peak else "memory"
    return intensity, speed, limit

PEAK, BANDWIDTH = 1000e12, 3e12
weights = 8e9                                   # a model with 8 billion weights of 1 byte
for users in (1, 64, 512):
    work = 2 * weights * users                  # one word for every user
    intensity, speed, limit = roofline(work, weights, PEAK, BANDWIDTH)
    print(f"{users:4} users: {speed / 1e12:6.0f} trillion/s, limit: {limit}, "
          f"{work / speed * 1000:.1f} ms per word")`,
    detail: {
      use: ["Before you buy or rent hardware.", "Before you make a program faster: first find out what holds it up.", "To explain why a chip runs at 5% of the speed in its brochure."],
      avoid: ["For programs that wait for a disk, a network or a user.", "For an exact forecast. The roof is an upper limit, and most programs stay below it."],
      mistakes: [
        { see: "“The GPU is 100% busy”, says the monitor.", fix: "It only says that something was running. Measure calculations per second, and compare with the peak." },
        { see: "Smaller numbers make the model faster, although the multipliers were idle.", fix: "That is no mistake. With 4 bits instead of 8, half as many bytes have to come from memory." },
        { see: "The point is far below the roof.", fix: "Something else is in the way: small pieces, waiting for other chips, a slow start." },
      ],
      compare: { head: ["", "Under the slope", "Under the flat roof"], rows: [["Limit", "memory", "multipliers"], ["Helps", "larger batches, fewer bits", "fewer calculations"], ["Typical", "writing word by word", "reading, training"]] },
    },
    practice: ["Chips for AI carry their memory in stacks right beside the calculating part (HBM). It is one of the most expensive parts, and the roofline shows why people pay for it.", "Servers for chatbots often split the work: some chips read the prompts, others write the answers, since the two jobs lie under different parts of the roof."],
    quiz: [
      { q: "Your program runs under the slope. What makes it faster?", options: ["A chip with more multipliers, so more sums run in parallel", "A memory that delivers more bytes per second to the chip", "Both equally, since slope and ceiling rise together always"], answer: 1, why: "The multipliers are already waiting." },
      { q: "Why does a batch of 64 users help so much?", options: ["Each weight is fetched once and then used 64 times over", "The users have to wait longer, which hides the memory delay", "Batches let the chip skip weights that nobody needs today"], answer: 0, why: "The calculations grow by 64, and the bytes for the weights stay the same." },
    ],
    deeper: ["A chip has several memories: a small and fast one on the chip and a large and slow one beside it. Each gets its own roof. A program that keeps its numbers in the fast store moves to a higher roof.", "Over the last twenty years, calculating has become faster much more quickly than memory has. The gap is called the **memory wall**, and it pushes programs further and further under the slope."],
  },
];
