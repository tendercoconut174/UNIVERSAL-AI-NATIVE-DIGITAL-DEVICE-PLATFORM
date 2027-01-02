import type { Lesson } from "../../../types.ts";

const chapter = "Finding the best settings (optimization)";

export const SETTINGS: Lesson[] = [
  {
    slug: "optimization", title: "Optimization", chapter, minutes: 11, also: ["local minimum", "global minimum", "convex", "cost function", "objective", "convexity", "grid search", "bayesian optimization", "random search"],
    summary: "Find the settings that give the lowest cost, step by step.",
    idea: {
      what: "Optimization is the search for the settings that make a result as good as possible. You write down how bad a choice is as a single number, the **cost**, and then change the settings until that number is as small as it gets.",
      problem: "A van has to visit 30 customers. A model has a million weights. A cake needs the right oven temperature. In all three cases there are far too many choices to try them all. You need a way to get from a poor choice to a better one, again and again.",
      example: {
        say: "The cost is (x − 3)², so the best x is 3. Pretend that you do not know this. Start at x = 0. The slope at any x is 2 × (x − 3). In each round, go against the slope by 0.25 times its size.",
        table: { head: ["Round", "x", "Cost", "Slope", "New x"], rows: [["1", "0", "9", "−6", "0 + 1.5 = 1.5"], ["2", "1.5", "2.25", "−3", "1.5 + 0.75 = 2.25"], ["3", "2.25", "0.56", "−1.5", "2.25 + 0.375 = 2.63"], ["4", "2.63", "0.14", "−0.75", "2.81"]] },
        then: "The cost falls from 9 to 0.14 in three steps, and x closes in on 3. Nobody solved an equation. This is gradient descent, and it works the same way with a million settings.",
      },
      words: [
        { term: "Cost function", means: "the rule that turns a choice into one number that says how bad it is. Also called loss or objective." },
        { term: "Global minimum", means: "the lowest point of all." },
        { term: "Local minimum", means: "lower than everything nearby, but not the lowest." },
        { term: "Convex", means: "shaped like a bowl, with one lowest level. Any way down leads there." },
      ],
    },
    intuition: ["You look for the lowest point of a landscape in the dark. You cannot see the valley. You can only feel the slope under your feet and take a step down. In a bowl this always works. In the mountains you may end up in a small dip, with the real valley behind the next ridge."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Settings" }, { t: "How bad is it?", s: "one number: the cost", tone: "neg" }, { t: "Which way is down?", s: "the slope" }, { t: "Take a small step", tone: "goal" }], back: "and round again" }, say: "This loop is all of training. The rest of the course fills in the boxes." },
      { d: { kind: "curve", x: [-3, 3], y: [0, 3], lines: [{ f: (x) => 0.3 * x * x + 0.2, name: "convex: one bottom", tone: "goal" }, { f: (x) => 0.12 * x * x + 0.7 * Math.sin(2.4 * x) + 1.1, name: "not convex: several", tone: "pos" }] }, say: "On a convex curve, any way down leads to the lowest level. Neural networks are not convex." },
    ],
    bench: "Drag the ball to a starting place, then let it roll. The dashed lime line marks the true lowest point.",
    experiments: [
      { try: "Start on the right side of the bumpy landscape.", set: { hill: "bumpy", start: 3.2, lr: 0.15, push: 0, playing: true }, see: "It stops in the first dip. That is a local minimum: lower than everything nearby, but not the lowest." },
      { try: "Give the ball momentum from the same start.", set: { hill: "bumpy", start: 3.2, lr: 0.05, push: 0.9, playing: true }, see: "It now carries speed through small dips and gets further. No guarantee, but a real help." },
      { try: "Start far out on the plateau.", set: { hill: "plateau", start: -2.6, lr: 0.15, push: 0, playing: true }, see: "It barely moves. The valley exists, but the ground here gives no hint of it. Flat regions cause more trouble in deep networks than false valleys do." },
    ],
    hood: [
      "**1. Choose the cost.** This is the most important step. The computer will make exactly this number small, and nothing else.",
      "**2. Choose a start.** For networks: small random numbers.",
      "**3. Find the slope** for every setting at once, the gradient.",
      "**4. Take a step** against it. The size of the step is the learning rate.",
      "**5. Repeat** until the cost no longer falls.",
      "**No slope available?** For choices such as the number of layers, try values. Random search beats a regular grid, since usually only a few settings matter. Bayesian optimization picks the next try from what the earlier ones have shown.",
      "**With millions of settings**, false valleys are less of a problem than the picture suggests. To be trapped, the ground would have to rise in every direction at once, and that is unlikely.",
    ],
    maths: [
      { say: "We want the settings that make the cost smallest:", tex: "w^* = \\arg\\min_w\\, L(w)", where: [["w", "the settings, for example the weights of a model"], ["L(w)", "the cost of these settings"], ["w^*", "the best settings"]] },
      { say: "At a smooth bottom, the slope is zero and the curve bends upwards:", tex: "L'(w^*) = 0, \\qquad L''(w^*) > 0" },
      { say: "Rarely can we solve that directly. So we step downhill again and again:", tex: "w \\leftarrow w - \\eta\\, L'(w)", where: [["\\eta", "the learning rate (eta): how long a step is"], ["\\leftarrow", "“becomes”"]] },
      { say: "A function is convex if the straight line between any two of its points never lies below it:", tex: "f\\big(t\\,a+(1-t)\\,b\\big) \\le t\\,f(a) + (1-t)\\,f(b), \\qquad 0\\le t\\le1" },
    ],
    code: "def cost(x):  return (x - 3) ** 2\ndef slope(x): return 2 * (x - 3)\n\nx = 0.0\nfor step in range(20):\n    x = x - 0.25 * slope(x)\nprint(x, cost(x))            # 2.999997  about 0\n\n# From a library, for small problems\nfrom scipy.optimize import minimize\nminimize(lambda x: (x[0] - 3) ** 2, x0=[0.0]).x      # [3.]",
    detail: {
      use: ["You can say in one number how good a choice is.", "There are too many choices to try them all.", "Small changes of the settings give small changes of the cost."],
      avoid: ["There are only a few choices. Try all of them.", "You cannot agree on what “good” means. No program can settle that for you."],
      mistakes: [
        { see: "The cost gets lower, but the result gets worse.", fix: "The number does not measure what you want. If you optimise for clicks, you get clickbait. Change the cost." },
        { see: "The cost jumps up and down or explodes.", fix: "The steps are too long. Divide the learning rate by 10." },
        { see: "Every run ends somewhere else.", fix: "There are several valleys. Start a few times and keep the best." },
      ],
    },
    practice: ["Timetables, investment portfolios, aircraft wings and ad auctions are all optimization problems. The craft is usually in choosing the number to make small, and hardly ever in the search itself."],
    quiz: [
      { q: "What can a step downhill tell you about the lowest point overall?", options: ["Exactly where the bottom is", "Only which way is down here", "How far away the bottom is"], answer: 1, why: "The slope is local knowledge. That is its weakness, and also why it is so cheap." },
      { q: "On a convex cost, two people start in different places and both walk downhill carefully. They…", options: ["may end up at different heights", "reach the same lowest cost", "meet exactly halfway between starts"], answer: 1, why: "A convex curve has a single lowest level, wherever you begin." },
    ],
    deeper: ["**Is the lowest point the best?** Not always. Bottoms found in wide, flat valleys tend to work better on new data than sharp narrow ones, because a small shift in the data does not throw you up the wall. The noise of training on small batches seems to help find the wide ones."],
  },
  {
    slug: "constrained-optimization", title: "Constraints and Lagrange multipliers", chapter, minutes: 10, also: ["lagrange multiplier", "constraint", "penalty", "shadow price", "constrained optimization", "kkt", "budget"],
    summary: "Find the best choice when you have a limit, such as a budget.",
    idea: {
      what: "A constraint is a rule that your choice must obey, such as “spend at most 4 million”. A **Lagrange multiplier** turns this rule into a price: every unit you spend costs a little extra. With the right price, you keep to the rule by yourself.",
      problem: "You would love to spend 4 million on adverts and 3 on quality, 7 together. You have only 4. Which part should you cut, and by how much? Cutting everything from one side is hardly the best. The multiplier finds the fairest cut.",
      example: {
        say: "The cost is how far you are from your wish: (x − 4)² + (y − 3)². Now every million also costs a price λ. The best choice for a given price is x = 4 − λ/2 and y = 3 − λ/2. Try some prices.",
        table: { head: ["Price λ", "Adverts x", "Quality y", "Spent", "Cost"], rows: [["0", "4", "3", "7", "0"], ["1", "3.5", "2.5", "6", "0.5"], ["2", "3", "2", "5", "2"], ["3", "2.5", "1.5", "4", "4.5"]] },
        then: "At a price of 3 you spend exactly 4 million: 2.5 on adverts and 1.5 on quality. Both were cut by the same amount. The price also tells you something useful: one more million of budget would lower the cost at a rate of 3.",
      },
      words: [
        { term: "Constraint", means: "a rule that must hold, such as x + y ≤ 4." },
        { term: "Feasible", means: "a choice that obeys all rules." },
        { term: "Lagrange multiplier", means: "the price for using up one unit of what is limited. Written λ (lambda)." },
        { term: "Shadow price", means: "another name for it: how much a slightly looser rule would be worth to you." },
      ],
    },
    intuition: ["A city wants fewer cars in the centre. It can forbid every car above a certain number, or it can charge a fee. Raise the fee until just the right number of cars drives in. Those who need it most still come. The fee is the Lagrange multiplier: a price that does the work of a rule."],
    picture: [{ d: { kind: "flow", nodes: [{ t: "Cost", s: "what you want small", tone: "pos" }, { t: "+ λ × use", s: "the price of what is limited", tone: "neg" }, { t: "Lowest point", s: "without any rule" }, { t: "Rule is kept", s: "if λ is right", tone: "goal" }] }, say: "A problem with a rule becomes a problem without one, plus a price that has to be found." }],
    bench: "Circles of equal cost around your wish, and the budget as a blue line. Below the line you can pay. The lime ring marks the best choice within the budget.",
    experiments: [
      { try: "Set the price to zero.", set: { budget: 4, price: 0 }, see: "You take your wish, spend 7 and are 3 over the budget. Without a price, nothing holds you back." },
      { try: "Raise the price to 3.", set: { budget: 4, price: 3 }, see: "The orange dot slides to the line and lands in the lime ring. There, a circle just touches the budget line. Any smaller circle does not reach it." },
      { try: "Go on to 5.", set: { budget: 4, price: 5 }, see: "You spend only 2, and half of the budget stays unused. The cost rises to 12.5 for nothing. The price was too high." },
      { try: "Make the budget 7.", set: { budget: 7, price: 0 }, see: "Now your wish fits, and the right price is 0. A rule that does not bother you costs nothing." },
    ],
    hood: [
      "**1. Write the rule** as “use minus limit is at most zero”.",
      "**2. Add it to the cost**, multiplied by a price λ that is not negative.",
      "**3. Find the lowest point** of the sum for a fixed λ, with the usual methods.",
      "**4. Adjust λ.** Too much used: raise it. Something left over: lower it. Repeat until the rule is just kept.",
      "**Another way** is to ignore the rule, take a step downhill, and then move back to the nearest allowed point. This is called projection, and it is handy for simple limits such as “no value above 1”.",
    ],
    maths: [
      { say: "The problem with a rule:", tex: "\\min_{\\mathbf{x}} f(\\mathbf{x}) \\quad\\text{so that}\\quad g(\\mathbf{x}) \\le 0", where: [["f", "the cost"], ["g", "how far the rule is broken. In the example, $x+y-4$"]] },
      { say: "The same problem with a price. This sum is called the Lagrangian:", tex: "\\mathcal{L}(\\mathbf{x},\\lambda) = f(\\mathbf{x}) + \\lambda\\,g(\\mathbf{x}), \\qquad \\lambda \\ge 0", where: [["\\lambda", "the Lagrange multiplier"]] },
      { say: "At the best point the two gradients pull in exactly opposite directions:", tex: "\\nabla f(\\mathbf{x}) = -\\lambda\\,\\nabla g(\\mathbf{x})" },
      { say: "In the example, $2(x-4) = -\\lambda$ and $2(y-3) = -\\lambda$ with $x+y=4$:", tex: "\\lambda = 3, \\qquad x = 2.5, \\quad y = 1.5" },
    ],
    code: "from scipy.optimize import minimize\n\ncost = lambda v: (v[0] - 4) ** 2 + (v[1] - 3) ** 2\nbudget = {\"type\": \"ineq\", \"fun\": lambda v: 4 - v[0] - v[1]}   # must be >= 0\nminimize(cost, x0=[0, 0], constraints=[budget]).x           # [2.5 1.5]\n\n# By hand: raise the price while too much is spent\nprice = 0.0\nfor _ in range(200):\n    x, y = 4 - price / 2, 3 - price / 2\n    price = max(0.0, price + 0.1 * (x + y - 4))\nprint(price, x, y)                                          # 3.0 2.5 1.5",
    detail: {
      use: ["Money, time, weight or energy is limited.", "Two goals compete, and you want to fix one and improve the other.", "You want to know what a looser limit would be worth."],
      avoid: ["The rule never bothers you. Then drop it.", "You do not mind breaking the rule a little. Add a fixed penalty and do not search for the exact price."],
      mistakes: [
        { see: "The rule is still broken after training.", fix: "The price is too low or is not adjusted. Raise it while the rule is broken." },
        { see: "Price and result swing back and forth.", fix: "The price is changed too quickly. Use smaller steps for it than for the settings." },
        { see: "The program finds no solution at all.", fix: "The rules may contradict each other. Remove them one at a time to find the culprit." },
      ],
    },
    practice: ["Power companies plan which plants run each hour in this way, and the multiplier is the price of electricity. In machine learning, the penalty for large weights (regularization) is a Lagrange multiplier for the rule “the weights must not be too large”. Support vector machines are solved with one multiplier per example."],
    quiz: [
      { q: "The multiplier of your budget is 0. What does that say?", options: ["The budget does not hold you back", "You have no money left to spend", "The solution must be wrong"], answer: 0, why: "More money would not improve the result, so one unit of it is worth nothing to you." },
      { q: "You raise the price λ for spending. What happens to the amount spent?", options: ["It goes up as spending gets dearer", "It goes down or stays", "It stays exactly where it was"], answer: 1, why: "Spending gets more expensive, so the best choice uses less of it." },
    ],
    deeper: ["**The full rules of the game.** For “at most” rules, a best point must satisfy the four KKT conditions: the gradients balance, the rule holds, the price is not negative, and either the price or the slack is zero. The last one says that you never pay for something of which you have more than enough."],
  },
  {
    slug: "numerical-computation", title: "Rounding errors and number formats", chapter, minutes: 12, also: ["floating point", "overflow", "underflow", "nan", "fp16", "bfloat16", "mixed precision", "numerical computation", "log-sum-exp", "numerical stability", "epsilon"],
    summary: "Why computers round numbers, and how that breaks correct formulas.",
    idea: {
      what: "Rounding errors are small mistakes, and the reason is simple: a computer stores only a limited number of digits. The **number format** decides how many digits there are and how large a number may be. Both limits can turn a correct formula into nonsense.",
      problem: "You train a model all night. In the morning, the error shows “NaN”, which means “not a number”, and everything is lost. The formula was right. Somewhere a number became too large for its format, and every calculation after it was spoiled.",
      example: {
        say: "Imagine a computer that keeps only 4 digits of each number. Subtract two numbers that are almost equal.",
        table: { head: ["", "Exact", "Stored with 4 digits"], rows: [["First number", "1.23456", "1.235"], ["Second number", "1.23412", "1.234"], ["Difference", "0.00044", "0.001"]] },
        then: "Each number was stored with an error below 0.1%. The difference is off by more than double. The equal digits at the front cancelled out, and what was left is mostly rounding. A real computer keeps more digits, but the same thing happens.",
      },
      words: [
        { term: "Floating point", means: "how computers store numbers: some digits plus a power that says where the point is, like 1.235 × 10⁴." },
        { term: "Precision", means: "how many digits are kept: about 3 with 16 bits, 7 with 32 and 16 with 64." },
        { term: "Overflow", means: "a number is too large for the format and becomes “infinity”." },
        { term: "NaN", means: "“not a number”: the result of infinity ÷ infinity or 0 ÷ 0. It spreads to everything it touches." },
      ],
    },
    intuition: ["Weigh a ship with and without its captain to find out how heavy the captain is. The scale is excellent and is off by only 0.001%. But for a ship of 10,000 tonnes, that is 100 kilograms. The small difference between two large numbers is lost in their errors."],
    picture: [
      { d: { kind: "bars", items: [{ t: "16 bits", v: 3.3, note: "about 3 digits", tone: "pos" }, { t: "32 bits", v: 7.2, note: "about 7 digits" }, { t: "64 bits", v: 16, note: "about 16 digits", tone: "neg" }] }, say: "How many decimal digits each format keeps. Fewer bits mean less memory and faster training, and less room for mistakes." },
    ],
    bench: "Two everyday calculations, done with real rounding in three number formats.",
    experiments: [
      { try: "Measure the slope of a sine curve in 32 bits with a tiny step.", set: { mode: "slope", bits: 32, log: -7.5 }, see: "The step disappears: 1 + h is stored as exactly 1. The measured slope is 0 instead of 0.54." },
      { try: "Use the best step for 32 bits.", set: { mode: "slope", bits: 32, log: -3.5 }, see: "The bottom of the valley. The error is about one ten-thousandth. A smaller step would be better on paper and worse in the machine." },
      { try: "Now turn scores into shares (softmax) in 16 bits.", set: { mode: "softmax", bits: 16, scale: 3, shift: false }, see: "Softmax raises e to the power of each score. e to the power of 15 is above 65,504, the largest number 16 bits can hold. It becomes infinity, infinity divided by infinity is NaN, and the answer is gone." },
      { try: "Subtract the largest score first.", set: { mode: "softmax", bits: 16, scale: 3, shift: true }, see: "The same format now gives the right shares. The formula is mathematically identical. Only the order of the work has changed." },
    ],
    hood: [
      "**1. A format has two parts.** Some bits hold the digits, others the power. More bits for the power allow larger numbers, and more bits for the digits allow finer ones.",
      "**2. After every operation** the result is rounded to the nearest number that the format can hold.",
      "**3. Danger: equal numbers.** Subtracting nearly equal numbers cancels the good digits.",
      "**4. Danger: large powers.** Exponentials overflow quickly. Subtract the largest value first, or work with logarithms.",
      "**5. Danger: tiny additions.** In 16 bits, adding 0.0004 to 1 changes nothing. If updates get that small, training silently stops. **Mixed precision** therefore does the heavy multiplications in 16 bits and keeps a 32-bit copy of the weights for the updates.",
    ],
    maths: [
      { say: "A stored number is off by at most a fixed share:", tex: "\\text{stored}(x) = x\\,(1+\\delta), \\qquad |\\delta| \\le \\varepsilon", where: [["\\varepsilon", "the precision: about $5\\cdot10^{-4}$, $6\\cdot10^{-8}$ and $10^{-16}$ for 16, 32 and 64 bits"], ["\\delta", "the rounding error as a share of $x$"]] },
      { say: "Measure a slope with a step $h$. One error comes from the bend of the curve, the other from rounding:", tex: "\\text{error} \\approx \\underbrace{\\tfrac{h}{2}\\,|f''(x)|}_{\\text{bending}} + \\underbrace{\\frac{2\\varepsilon}{h}}_{\\text{rounding}}" },
      { say: "One shrinks with $h$ and the other grows, so there is a best step in between:", tex: "h_{\\text{best}} \\approx \\sqrt{\\varepsilon}" },
      { say: "Softmax does not change if you subtract the same number from all scores. Subtract the largest, and nothing can overflow:", tex: "\\frac{e^{z_i}}{\\sum_j e^{z_j}} = \\frac{e^{z_i-\\max z}}{\\sum_j e^{z_j-\\max z}}", where: [["z_i", "the scores"]] },
    ],
    code: "import numpy as np\n\n0.1 + 0.2 == 0.3                # False: 0.30000000000000004\nabs(0.1 + 0.2 - 0.3) < 1e-9     # True: compare like this\n\nnp.exp(np.float16(15))          # inf\n\ndef softmax(z):\n    z = z - z.max()             # the whole trick\n    e = np.exp(z)\n    return e / e.sum()\n\ntotal = np.log1p(1e-20)         # 1e-20, where np.log(1 + 1e-20) gives 0",
    detail: {
      use: ["16 bits: training and running large models, when memory and speed count.", "32 bits: the safe standard for nearly everything in machine learning.", "64 bits: science, money with many steps, and checking slopes."],
      avoid: ["16 bits for sums over many values or for the master copy of the weights.", "Floating point for amounts of money. Count in whole cents or use decimal numbers."],
      mistakes: [
        { see: "The loss suddenly shows NaN.", fix: "Look for an exponential of a large number, a logarithm of 0 or a division by 0. Most libraries have a mode that stops at the first NaN." },
        { see: "Two numbers that should be equal are not.", fix: "Never compare with ==. Check whether the difference is smaller than a tiny limit." },
        { see: "The same program gives slightly different results on another chip.", fix: "Sums were done in another order, and each order rounds differently. Differences in the last digits are normal." },
      ],
      compare: { head: ["Format", "Digits", "Largest number"], rows: [["float16", "about 3", "65,504"], ["bfloat16", "2 to 3", "about 10³⁸"], ["float32", "about 7", "about 10³⁸"], ["float64", "about 16", "about 10³⁰⁸"]] },
    },
    practice: ["Large models are trained in **bfloat16**. It has the range of 32 bits but only 2 to 3 digits, which suits deep learning: overflow is rarely a problem, and a little rounding acts like harmless noise. In 1996 the first Ariane 5 rocket was lost because a number was too large for its 16-bit format."],
    quiz: [
      { q: "You make the step for a numerical slope a million times smaller. The answer gets worse. Why?", options: ["The curve bends too much over such a tiny step", "Their difference is mostly rounding error", "The slope itself becomes exactly zero"], answer: 1, why: "Subtracting nearly equal numbers cancels the correct digits and leaves the rounding error, which is then divided by a tiny h." },
      { q: "Why does subtracting the largest score not change softmax?", options: ["The same factor cancels above and below", "It does change it, but only slightly", "The largest score becomes exactly one"], answer: 0, why: "Every exponential is divided by the same number, so it cancels." },
    ],
    deeper: ["**Checking slopes.** Differentiation by backpropagation has no step size at all, so it avoids the valley on the bench. Numerical slopes remain useful as a check: work in 64 bits, use $(f(x+h)-f(x-h))/2h$, whose bending error shrinks with $h^2$, and compare with what backpropagation says. Every hand-written gradient on this site is tested that way."],
  },
];
