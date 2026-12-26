import type { Lesson } from "../types.ts";

export const foundations: Lesson[] = [
  {
    slug: "vectors", title: "Vectors", minutes: 12, also: ["linear algebra", "dot product", "projection", "cosine similarity", "norm"],
    summary: "Turn anything into an arrow, then measure how much two arrows agree.",
    intuition: [
      "A vector is a list of numbers. A song could be [fast, loud, sad]. A house could be [rooms, area, age]. Once something is a list of numbers, you can draw it as an arrow and treat it as a place in space.",
      "That is the trick underneath all of AI: **turn things into arrows, and similar things point the same way**. The rest is arithmetic on arrows.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[3], [1]], name: "a" }, "·", { m: [[1], [3]], name: "b" }, "=", "3×1 + 1×3 = 6"] }, say: "The **dot product** pairs the numbers up, multiplies each pair and adds the results. It is one number that says how much two lists agree." },
      { d: { kind: "bars", items: [{ t: "Same direction", v: 1, note: "+1", tone: "pos" }, { t: "Right angles", v: 0, note: "0", tone: "plain" }, { t: "Opposite", v: -1, note: "−1", tone: "neg" }] }, say: "For arrows of length one, the dot product runs from +1 (the same) through 0 (unrelated) to −1 (opposite)." },
    ],
    maths: [
      { say: "A vector with $n$ numbers:", tex: "\\mathbf{a} = [a_1, a_2, \\dots, a_n]" },
      { say: "Its length comes from Pythagoras, in as many directions as you like:", tex: "\\lVert \\mathbf{a} \\rVert = \\sqrt{a_1^2 + a_2^2 + \\dots + a_n^2}" },
      { say: "The dot product has two faces. One is arithmetic, the other is geometry, and they always give the same number:", tex: "\\mathbf{a}\\cdot\\mathbf{b} = \\sum_i a_i b_i = \\lVert\\mathbf{a}\\rVert\\,\\lVert\\mathbf{b}\\rVert\\cos\\theta" },
    ],
    bench: "Drag the tips of the two arrows.",
    experiments: [
      { try: "Swing b until the dot product is zero. What is special about the angle?", set: { ax: 3, ay: 1, bx: -1, by: 3, show: "dot" }, see: "It is a right angle, whatever the lengths are. A dot product of zero means the two have nothing to say about each other." },
      { try: "Make b twice as long without turning it.", set: { ax: 3, ay: 1, bx: 2, by: 4, show: "dot" }, see: "The dot product doubles, but the angle does not move. When only direction matters, people divide by the lengths. That is **cosine similarity**." },
      { try: "Switch to adding, and put b exactly opposite a.", set: { ax: 3, ay: 1, bx: -3, by: -1, show: "sum" }, see: "They cancel and the sum is nothing at all." },
    ],
    hood: [
      "A processor multiplies the pairs all at once and then adds them up. Graphics chips have thousands of units built for exactly this “multiply, then add”. Most of the electricity spent on AI goes into dot products.",
    ],
    code: "import numpy as np\n\na = np.array([3.0, 1.0])\nb = np.array([1.0, 3.0])\n\na @ b                      # 6.0\nnp.linalg.norm(a)          # 3.16\na @ b / (np.linalg.norm(a) * np.linalg.norm(b))   # 0.6, the cosine",
    practice: ["A music app stores each song and each listener as a vector of a few hundred numbers. To recommend something, it takes the dot product of you with every song and plays the largest. Search engines and face recognition work the same way."],
    quiz: [
      { q: "What is $[2, 0, 1] \\cdot [1, 5, -2]$?", options: ["0", "4", "9"], answer: 0, why: "2×1 + 0×5 + 1×(−2) = 0. These two are at right angles, although you could not see that from the numbers." },
      { q: "Two word vectors have a cosine of 0.95. What does that suggest?", options: ["One is 95% as long as the other", "The words are used in similar ways", "The words share 95% of their letters"], answer: 1, why: "Cosine compares direction only. Nearly the same direction means the model treats the words nearly alike." },
    ],
    deeper: ["In high dimensions, two random arrows are almost always close to right angles. With 1,000 dimensions their cosine is typically within about 0.03 of zero. So there is room for a huge number of nearly unrelated directions, which is why a model can keep far more concepts apart than it has dimensions."],
  },
  {
    slug: "matrices", title: "Matrices", minutes: 14, needs: ["vectors"], also: ["matrix multiplication", "linear transformation", "determinant", "rank"],
    summary: "A matrix is a machine that moves space. Bend a grid with one and see what multiplying means.",
    intuition: [
      "Imagine a rubber sheet with a grid drawn on it. You may stretch it, turn it, slant it or flip it, as long as straight lines stay straight and the centre stays put. Every such move is a **matrix**.",
      "To describe the move, you only need to say where two arrows land: one step right and one step up. Every other point follows from those two.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[1, 0.5], [0, 1]], name: "matrix" }, "×", { m: [[2], [2]], name: "point" }, "=", { m: [[3], [2]], name: "where it lands" }] }, say: "Each number of the result is a dot product: one **row** of the matrix with the point." },
      { d: { kind: "flow", nodes: [{ t: "point" }, { t: "B moves it", tone: "neg" }, { t: "A moves it again", tone: "pos" }, { t: "AB does both at once", tone: "goal" }] }, say: "Multiplying two matrices gives one matrix that does both moves, the right-hand one first." },
    ],
    maths: [
      { say: "The columns are where the basic arrows land, so a matrix times a vector is a mix of its columns:", tex: "\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}\\begin{bmatrix} x \\\\ y \\end{bmatrix} = x\\begin{bmatrix} a \\\\ c \\end{bmatrix} + y\\begin{bmatrix} b \\\\ d \\end{bmatrix}" },
      { say: "In general, entry $i,j$ of a product is row $i$ of the first with column $j$ of the second:", tex: "(AB)_{ij} = \\sum_k A_{ik}B_{kj}" },
      { say: "So the inner sizes must match, and the outer sizes remain:", tex: "(m\\times \\mathbf{n})(\\mathbf{n}\\times p) = (m\\times p)" },
    ],
    bench: "Drag the orange and blue arrows. They are the two columns of the matrix.",
    experiments: [
      { try: "Turn everything by 45°, then apply it twice.", set: { a: 0.71, b: -0.71, c: 0.71, d: 0.71, twice: true }, see: "Two turns of 45° make one of 90°. Multiplying the matrix by itself did that, with no angles involved." },
      { try: "Squash the plane flat.", set: { a: 1, b: 0.5, c: 0.5, d: 0.25, twice: false }, see: "The second column is half the first, so both arrows lie on one line. Area is zero and the information is gone for good. The matrix has **rank 1**." },
      { try: "Flip it, then flip it again.", set: { a: -1, b: 0, c: 0, d: 1, twice: true }, see: "You are back where you started. Some matrices undo themselves." },
    ],
    hood: [
      "A layer of a neural network is a matrix. Its rows are patterns, and multiplying by an input takes the dot product with every pattern at once.",
      "Multiplying two $n \\times n$ matrices takes about $n^3$ multiplications. They do not depend on each other, so they can all run side by side. That is why graphics chips suit AI.",
    ],
    code: "M = np.array([[1, 0.5],\n              [0, 1.0]])\npoints = np.random.randn(2, 1000)   # a thousand points at once\n\nmoved = M @ points                  # shape (2, 2) @ (2, 1000) -> (2, 1000)",
    practice: ["A photo filter that turns colour into grey is a matrix: three rows, each a mix of red, green and blue. Games use matrices to place every object on screen. In a large language model, nearly all of the billions of parameters are entries of matrices."],
    quiz: [
      { q: "A is 3×4 and B is 4×2. What size is AB?", options: ["4×4", "3×2", "They cannot be multiplied"], answer: 1, why: "The 4s match and disappear. What is left is 3×2." },
      { q: "Is AB the same as BA?", options: ["Always", "Usually not"], answer: 1, why: "Turning and then stretching is not the same as stretching and then turning. Order matters." },
    ],
    deeper: ["A matrix always moves **along** certain directions without turning them. Those are its eigenvectors, and how much it stretches them are the eigenvalues. Apply a matrix fifty times and any eigenvalue above 1 explodes while any below 1 dies out. Remember this when you reach recurrent networks, where it causes real trouble."],
  },
  {
    slug: "derivatives", title: "Derivatives", minutes: 10, also: ["slope", "tangent", "calculus", "rate of change"],
    summary: "Slide two points together on a curve and catch the moment a ratio becomes a slope.",
    intuition: [
      "You turn the tap a little. How much hotter does the water get? That ratio, **change out for change in**, is a derivative.",
      "Learning needs exactly this question. If I nudge this number inside the model a little, does the mistake get bigger or smaller, and how fast?",
    ],
    picture: [
      { d: { kind: "curve", x: [-0.3, 3], y: [-0.5, 4.5], lines: [{ f: (x) => (x * x) / 2, name: "the curve" }, { f: (x) => 2 * x - 2, name: "its slope at x = 2", tone: "goal" }], dots: [{ x: 2, y: 2, tone: "goal", name: "slope 2" }] }, say: "Zoom in far enough on a smooth curve and it looks straight. The derivative is the slope of that straight piece." },
      { d: { kind: "bars", items: [{ t: "Positive", v: 1, note: "more in, more out", tone: "pos" }, { t: "Zero", v: 0, note: "flat: a top or a bottom", tone: "plain" }, { t: "Negative", v: 1, note: "more in, less out", tone: "neg" }] }, say: "The sign alone already tells you which way to turn the tap." },
    ],
    maths: [
      { say: "Take a step $h$, and compare the change in height with the step:", tex: "\\frac{f(x+h)-f(x)}{h}" },
      { say: "Let the step shrink towards nothing:", tex: "f'(x) = \\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}" },
      { say: "Try it on $\\tfrac12x^2$. The $h$ left over vanishes and a clean rule remains:", tex: "\\frac{\\tfrac12(x+h)^2-\\tfrac12x^2}{h} = x + \\tfrac{h}{2} \\;\\longrightarrow\\; x" },
    ],
    bench: "Shrink the step and drag the point along the curve.",
    experiments: [
      { try: "Start with a wide step, then take it down to 0.001.", set: { fn: "square", x: 1.5, h: 0.001 }, see: "The ratio settles at 1.500, exactly $x$, as the formula promised." },
      { try: "On the wave, find a place where the slope is zero.", set: { fn: "wave", x: 1.57, h: 0.01 }, see: "It is zero at every top and every bottom. A zero slope tells you the ground is flat, not whether you are high or low." },
      { try: "Stand exactly on the corner of max(0, x).", set: { fn: "corner", x: 0, h: 0.5 }, see: "From the left the slope is 0, from the right it is 1, and at the corner there is no answer. This is ReLU, the most used function in deep learning. In practice libraries call the slope there 0 and carry on." },
    ],
    hood: ["Computers do not take limits. They either use a small step, which is easy but slow and slightly off, or they apply exact rules to each operation. The second is **automatic differentiation**, and it is what PyTorch and JAX do."],
    code: "def slope(f, x, h=1e-5):\n    return (f(x + h) - f(x - h)) / (2 * h)   # looking both ways is more accurate\n\nslope(lambda x: x**2 / 2, 1.5)   # 1.5000000000",
    practice: ["Your phone's map turns position into speed by taking a derivative. A bank asks how much a loan book loses if interest rates rise by one percent: that is a derivative too."],
    quiz: [
      { q: "The slope of the error with respect to a weight is −3. What should you do with the weight to reduce the error?", options: ["Increase it", "Decrease it", "Leave it alone"], answer: 0, why: "Negative slope means more weight, less error. So turn it up." },
      { q: "Why not choose h = 0.0000000000000001 to get a perfect slope?", options: ["It would take too long", "The computer rounds the two heights to the same number"], answer: 1, why: "Computers keep about 16 digits. When h is that small, the difference drowns in rounding and the answer is rubbish." },
    ],
    deeper: ["The derivative is itself a function, so it has its own derivative: the **curvature**. Curvature tells you how soon the slope will change, and so how long a step you can safely take. Methods that use it need fewer steps, but with a billion weights the table of curvatures has a billion squared entries, so nobody can store it. Adam, which you will meet later, is a cheap stand-in."],
  },
  {
    slug: "gradients", title: "Gradients", minutes: 12, needs: ["derivatives", "vectors"], also: ["partial derivatives", "gradient vector", "saddle point", "contour"],
    summary: "Stand on a hillside, measure the slope two ways, and combine them into an arrow that points straight up.",
    intuition: [
      "You are on a foggy hillside and can only feel the ground under your feet. Test the slope going east. Test it going north. Those two numbers tell you which way is steepest, even in between.",
      "A model has millions of numbers to adjust, so it stands on a landscape with millions of directions. The recipe does not change: one slope per direction, collected in a list. That list is the **gradient**.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Hold $w_2$ still", s: "slope along $w_1$", tone: "pos" }, { t: "Hold $w_1$ still", s: "slope along $w_2$", tone: "neg" }, { t: "Put them in a list", s: "the gradient", tone: "goal" }] }, say: "A **partial derivative** is an ordinary derivative taken while everything else is held still." },
      { d: { kind: "grids", items: ["gradient =", { m: [[0.3], [1.9]], rows: ["w₁", "w₂"] }, "so step", { m: [[-0.3], [-1.9]] }] }, say: "The gradient points uphill. To reduce a mistake, walk the other way." },
    ],
    maths: [
      { say: "The partial derivative nudges one input only:", tex: "\\frac{\\partial f}{\\partial w_1} = \\lim_{h\\to0}\\frac{f(w_1+h,\\,w_2)-f(w_1,\\,w_2)}{h}" },
      { say: "The gradient collects them:", tex: "\\nabla f = \\left[\\frac{\\partial f}{\\partial w_1},\\ \\frac{\\partial f}{\\partial w_2}\\right]" },
      { say: "For a small step $\\mathbf{d}$, the height changes by a dot product. It is largest when $\\mathbf{d}$ points along the gradient, which is why the gradient is the steepest way up:", tex: "f(\\mathbf{w}+\\mathbf{d}) \\approx f(\\mathbf{w}) + \\nabla f\\cdot\\mathbf{d}" },
    ],
    bench: "Drag the lime dot over the landscape. Orange ground is low, blue is high.",
    experiments: [
      { try: "In the long valley, stand on its side.", set: { surf: "valley", x: 2.4, y: 1 }, see: "The arrow points almost straight across the valley and hardly along it, although the lowest point lies far along. The steepest way is not the way to the bottom. This slows real training down a lot." },
      { try: "Find the flat spot in the middle of the saddle.", set: { surf: "saddle", x: 0, y: 0 }, see: "Both slopes are zero, yet you can still go down along $w_2$. With millions of directions, flat spots are far more often saddles than true bottoms." },
      { try: "Walk around the round bowl.", set: { surf: "bowl", x: -1.8, y: 1.4 }, see: "Here the arrow always points directly away from the lowest point. Easy, and rare." },
    ],
    hood: ["You could measure each slope with a small nudge, but a model with a billion weights would need a billion runs for one gradient. **Backpropagation** gets all of them for about the price of two or three runs. That one saving is what makes deep learning possible."],
    code: "import torch\n\nw = torch.tensor([2.4, 1.0], requires_grad=True)\nheight = 0.08 * w[0]**2 + 0.75 * w[1]**2\nheight.backward()\nw.grad          # tensor([0.3840, 1.5000])",
    practice: ["Weather models, bridge designs and delivery routes are all tuned by gradients: compute how the cost changes with every setting at once, then move all of them a little."],
    quiz: [
      { q: "The gradient at your position is [0, 0]. Where are you?", options: ["Certainly at the lowest point", "Somewhere flat: a bottom, a top or a saddle"], answer: 1, why: "Zero slope only means flat. What kind of flat depends on how the ground curves." },
      { q: "A model has 7 billion weights. How many numbers are in its gradient?", options: ["One", "2", "7 billion"], answer: 2, why: "One slope for each weight. That is also why training needs so much more memory than using a model." },
    ],
    deeper: ["The gradient is always at right angles to the contour lines. Along a contour the height does not change, so the dot product of the gradient with that direction must be zero. Look at the bench again: the white arrow crosses the colour bands squarely every time."],
  },
  {
    slug: "chain-rule", title: "The chain rule", minutes: 10, needs: ["derivatives"], also: ["composition", "backprop maths"],
    summary: "Nudge the start of a chain and follow the nudge to the end.",
    intuition: [
      "Three gears in a row. The first turns the second twice as fast, and the second turns the third three times as fast. Turn the first once and the third turns six times. **Rates along a chain multiply.**",
      "A deep network is a long chain of simple steps. This rule is how a mistake at the very end can tell a number at the very beginning what to do.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "$x$" }, { t: "$u$", s: "moves 2× as much", tone: "neg" }, { t: "$y$", s: "moves 3× as much as $u$", tone: "pos" }, { t: "6× in total", tone: "goal" }] }, say: "Each link only knows its own rate. Nobody needs to see the whole chain." },
    ],
    maths: [
      { say: "If $y$ depends on $u$, and $u$ depends on $x$:", tex: "\\frac{dy}{dx} = \\frac{dy}{du}\\cdot\\frac{du}{dx}" },
      { say: "For example $y = (2x-1)^2$, with $u = 2x-1$:", tex: "\\frac{dy}{dx} = 2u \\cdot 2 = 4(2x-1)" },
      { say: "If $x$ reaches $y$ by several routes, multiply along each route and add the routes up:", tex: "\\frac{dy}{dx} = \\sum_{\\text{routes } i}\\frac{\\partial y}{\\partial u_i}\\,\\frac{du_i}{dx}" },
    ],
    bench: "Nudge x and watch the change travel. The coloured bars show how big it is at each stop.",
    experiments: [
      { try: "Compare the multiplied rates with what was measured, then make the nudge tiny.", set: { x: 1, k: 2, outer: "square", dx: 0.01 }, see: "They agree. With a big nudge they differ slightly, because the second rate itself changes along the way." },
      { try: "Put x at 0.5 with the square.", set: { x: 0.5, k: 2, outer: "square", dx: 0.05 }, see: "Now $u = 0$, where a square is flat. Its rate is 0, and zero times anything is zero. The first link gets no message at all." },
      { try: "Make the first link negative.", set: { x: 1, k: -2, outer: "exp", dx: 0.1 }, see: "The direction flips once and stays flipped. Two negative links would flip it back." },
    ],
    hood: ["There are two ways to multiply a long chain. From the front you follow one input to all outputs. From the back you follow one output to all inputs. A network has millions of inputs to adjust (its weights) and one output that matters (the error), so working **backwards** is millions of times cheaper."],
    code: "x = 1.0\nu = 2 * x - 1        # local rate: 2\ny = u ** 2           # local rate: 2 * u\n\ndy_du = 2 * u\ndu_dx = 2\ndy_dx = dy_du * du_dx   # 4.0",
    practice: ["Exchange rates work this way: rupees to dollars to yen. So does a price rise in fuel that passes into transport and then into food."],
    quiz: [
      { q: "Ten links each have a rate of 0.5. What reaches the start?", options: ["About 5", "About 0.5", "About 0.001"], answer: 2, why: "0.5 multiplied by itself ten times is about 0.001. This is the **vanishing gradient** problem." },
      { q: "And if each rate were 2?", options: ["About 20", "About 1,000"], answer: 1, why: "2¹⁰ = 1,024. That is the opposite trouble, exploding gradients. Good designs keep the rates near 1." },
    ],
    deeper: ["For functions with many inputs and outputs, each link's rate is a matrix, the Jacobian, and the chain rule becomes matrix multiplication. Nobody builds those matrices in practice. A library only needs each operation to say “given the slope at my output, here is the slope at my input”: a vector–Jacobian product."],
  },
  {
    slug: "probability", title: "Probability", minutes: 12, also: ["statistics", "bayes theorem", "conditional probability", "base rate"],
    summary: "Test 1,000 people for a rare illness and find out why a positive result often means nothing.",
    intuition: [
      "Probability is counting with imagination. “A 1% chance” means: picture 100 worlds, and it happens in one of them.",
      "The useful question is usually a conditional one. Not “how likely is it?” but “how likely is it **now that I have seen this**?” New evidence rules some of the worlds out, and you count again among those that are left.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "What you believed", s: "1% are ill" }, { t: "Evidence", s: "the test says ill", tone: "neg" }, { t: "What you believe now", s: "9%, not 90%", tone: "goal" }] }, say: "Evidence moves a belief. It does not replace it. If something was rare to begin with, one hint is not enough." },
      { d: { kind: "bars", items: [{ t: "Ill and flagged", v: 9, tone: "pos" }, { t: "Healthy but flagged", v: 89, tone: "neg" }] }, say: "Among 1,000 people, 9 of the flagged are ill and 89 are not." },
    ],
    maths: [
      { say: "The probability of A **given** B keeps only the worlds where B happened:", tex: "P(A\\mid B) = \\frac{P(A \\text{ and } B)}{P(B)}" },
      { say: "Bayes' rule turns the question around:", tex: "P(\\text{ill}\\mid\\text{flagged}) = \\frac{P(\\text{flagged}\\mid\\text{ill})\\,P(\\text{ill})}{P(\\text{flagged})}" },
      { say: "With the numbers on the bench:", tex: "\\frac{0.9 \\times 0.01}{0.9\\times0.01 + 0.09\\times0.99} \\approx 0.09" },
    ],
    bench: "Each dot is a person. A lime ring means the test says “ill”.",
    experiments: [
      { try: "Leave the test alone and make the illness common.", set: { base: 30, hit: 90, alarm: 9 }, see: "The same test now deserves trust: about 8 in 10 of those flagged are ill. The test did not improve. The starting point changed." },
      { try: "Go back to rare, and make the test catch everyone.", set: { base: 1, hit: 100, alarm: 9 }, see: "It hardly helps. The trouble is not missed patients but healthy people flagged by mistake." },
      { try: "Now cut false alarms to 1%.", set: { base: 1, hit: 90, alarm: 1 }, see: "This helps a great deal. For rare things, avoiding false alarms matters most." },
    ],
    hood: ["Models output probabilities, and long products of probabilities get so small that a computer rounds them to zero. So everything is done with **logarithms**, which turn multiplying into adding. When you see “log-likelihood” or “log-probs”, that is the reason."],
    code: "prior, hit, false_alarm = 0.01, 0.90, 0.09\n\nflagged = hit * prior + false_alarm * (1 - prior)\nposterior = hit * prior / flagged      # 0.092",
    practice: ["Spam filters, fraud alerts and airport scanners all look for rare things in a huge crowd. A fraud model that is “99% accurate” may still be wrong about most of the payments it blocks."],
    quiz: [
      { q: "A detector catches 99% of fraud and wrongly flags 1% of honest payments. 1 payment in 1,000 is fraud. Of the flagged payments, roughly how many are fraud?", options: ["99%", "50%", "9%"], answer: 2, why: "In 100,000 payments, 99 frauds are caught and 999 honest ones are flagged. 99 out of 1,098 is about 9%." },
      { q: "“P(flagged | ill)” and “P(ill | flagged)” are…", options: ["the same thing", "different questions with different answers"], answer: 1, why: "Nearly all cats are animals, but few animals are cats. Mixing these up is one of the most common mistakes in statistics." },
    ],
    deeper: ["Learning itself can be seen this way. Training by minimising the usual losses is the same as finding the weights under which your data was most probable. That is **maximum likelihood**. Adding a belief that weights are probably small gives you regularization, which you will meet in the next level."],
  },
  {
    slug: "distributions", title: "Distributions", minutes: 12, needs: ["probability"], also: ["normal distribution", "gaussian", "central limit theorem", "mean", "variance", "standard deviation", "statistics"],
    summary: "Roll dice thousands of times and watch a bell curve appear out of nothing.",
    intuition: [
      "One roll of a die tells you nothing. A thousand rolls have a shape. A **distribution** is that shape: every possible value, and how often it turns up.",
      "Two numbers describe most of it. The **mean** is where it balances. The **standard deviation** is how far a typical value lies from the mean.",
    ],
    picture: [
      { d: { kind: "curve", x: [-4, 4], y: [0, 0.85], lines: [{ f: (x) => 0.4 * Math.exp((-x * x) / 2), name: "spread 1", tone: "pos" }, { f: (x) => 0.8 * Math.exp(-2 * x * x), name: "spread ½", tone: "neg" }] }, say: "The **normal** distribution, or bell curve. About 68% of values lie within one standard deviation of the mean, and about 95% within two." },
    ],
    maths: [
      { say: "The mean of $n$ values, and the standard deviation around it:", tex: "\\mu = \\frac1n\\sum_i x_i \\qquad \\sigma = \\sqrt{\\frac1n\\sum_i (x_i-\\mu)^2}" },
      { say: "The bell curve is completely described by those two numbers:", tex: "p(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}}\\,e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}" },
      { say: "Average $n$ independent draws and the spread shrinks with the square root of $n$:", tex: "\\sigma_{\\text{average}} = \\frac{\\sigma}{\\sqrt{n}}" },
    ],
    bench: "Draw samples and see their shape build up. Then average several draws at a time.",
    experiments: [
      { try: "Draw single rolls of a die.", set: { src: "dice", n: 1, playing: true }, see: "The bars level out at six equal heights. No bell anywhere." },
      { try: "Now average 12 rolls each time.", set: { src: "dice", n: 12, playing: true }, see: "A bell. This is the **central limit theorem**: averages of almost anything come out bell-shaped." },
      { try: "Use the most un-bell-like source there is, only 1s and 6s, and average 30.", set: { src: "coin", n: 30, playing: true }, see: "Still a bell. That is why bell curves turn up all over nature: many small effects added together." },
    ],
    hood: ["Because spread shrinks with $\\sqrt n$, precision is expensive: four times the data only halves the error. The same rule explains why training on small random batches works at all. A batch of 64 gives a rough but honest estimate of the full gradient."],
    code: "rolls = np.random.randint(1, 7, size=(10_000, 12))\naverages = rolls.mean(axis=1)\n\naverages.mean()   # about 3.5\naverages.std()    # about 0.49, which is 1.708 / sqrt(12)",
    practice: ["An opinion poll of 1,000 people has an error of about 3 points for this reason, and it hardly matters whether the country has five million people or five hundred million. In deep learning, starting weights are drawn from a normal distribution whose spread is chosen with care."],
    quiz: [
      { q: "You want your estimate to be 10 times more precise. How much more data do you need?", options: ["10 times", "100 times"], answer: 1, why: "Error shrinks with the square root, so 10 times better costs 10² = 100 times the data." },
      { q: "Exam scores have mean 60 and standard deviation 10. Roughly how many people score above 80?", options: ["About 2%", "About 16%", "About 32%"], answer: 0, why: "80 is two standard deviations up. About 5% lie outside two, half of them above." },
    ],
    deeper: ["Not everything averages out nicely. Wealth, city sizes and word frequencies have **heavy tails**: a few enormous values dominate the mean. In text, a handful of words makes up half of everything written, and most words are rare. This shapes tokenizers, and it is why models struggle with rare facts."],
  },
  {
    slug: "information-theory", title: "Information theory", minutes: 14, needs: ["probability"], also: ["entropy", "cross-entropy", "kl divergence", "bits", "surprise", "perplexity", "mutual information"],
    summary: "Measure surprise in bits, and see what a wrong belief costs.",
    intuition: [
      "“The sun rose this morning” tells you nothing. “It snowed in Chennai” tells you a lot. Rare events carry more information, and we can measure how much. One **bit** is the surprise of a fair coin toss.",
      "The average surprise of a source is its **entropy**. It is the uncertainty that is really there. If you hold a wrong belief about the source, you are surprised more often than necessary. That extra is what training a model tries to remove.",
    ],
    picture: [
      { d: { kind: "curve", x: [0.01, 1], y: [0, 7], xName: "chance", yName: "surprise in bits", lines: [{ f: (x) => -Math.log2(x), tone: "goal" }], dots: [{ x: 0.5, y: 1, name: "coin" }, { x: 0.125, y: 3, name: "1 in 8" }] }, say: "Half as likely means one bit more surprise. A certain event carries none." },
    ],
    maths: [
      { say: "The surprise of an event with chance $p$, in bits:", tex: "-\\log_2 p" },
      { say: "Entropy is the average surprise when your beliefs are right:", tex: "H(p) = -\\sum_i p_i \\log_2 p_i" },
      { say: "Cross-entropy is the average surprise when the world follows $p$ but you believe $q$:", tex: "H(p,q) = -\\sum_i p_i \\log_2 q_i" },
      { say: "The difference is the price of being wrong. It is called the **KL divergence**, and it is never negative:", tex: "D_{KL}(p\\,\\|\\,q) = H(p,q) - H(p) = \\sum_i p_i \\log_2\\frac{p_i}{q_i}" },
    ],
    bench: "The weather follows the orange shares. A forecaster believes the blue ones.",
    experiments: [
      { try: "Start with a forecaster who thinks all four are equally likely.", set: { p0: 8, p1: 4, p2: 3, p3: 1, q0: 4, q1: 4, q2: 4, q3: 4 }, see: "Every day costs exactly 2 bits, because each of four equal options does. The weather's own entropy is only 1.70 bits, so 0.30 bits a day are wasted." },
      { try: "Give the forecaster the right belief.", set: { p0: 8, p1: 4, p2: 3, p3: 1, q0: 8, q1: 4, q2: 3, q3: 1 }, see: "The extra cost is zero. The remaining 1.70 bits cannot be removed by anyone who sees only these shares." },
      { try: "Let the forecaster be sure that it never snows.", set: { p0: 8, p1: 4, p2: 3, p3: 1, q0: 8, q1: 4, q2: 4, q3: 0 }, see: "One snowy day is infinitely surprising. This is why language models never give any word a chance of exactly zero." },
      { try: "Make the weather certain: sun every day.", set: { p0: 16, p1: 0, p2: 0, p3: 0, q0: 8, q1: 4, q2: 3, q3: 1 }, see: "Entropy falls to zero, since there is nothing left to learn from a day. All of the forecaster's 1 bit is now waste." },
    ],
    hood: ["Classifiers and language models are trained with cross-entropy. $H(p)$ belongs to the data and does not depend on the model, so lowering the cross-entropy and lowering the KL divergence are the same thing. Libraries use the natural logarithm, which measures in **nats**. One nat is about 1.44 bits."],
    code: "p = np.array([8, 4, 3, 1]) / 16\nq = np.full(4, 0.25)\n\nentropy = -(p * np.log2(p)).sum()        # 1.70 bits\ncross   = -(p * np.log2(q)).sum()        # 2.00 bits\nkl      = cross - entropy                # 0.30 bits",
    practice: ["Language models are compared by **perplexity**, which is 2 to the power of the cross-entropy. A perplexity of 8 means the model is as unsure as if it chose among 8 equally likely words. Compression is the same idea: a file cannot be made smaller, on average, than its entropy."],
    quiz: [
      { q: "A model gives the right word a chance of 1 in 16. How large is its surprise?", options: ["4 bits", "16 bits", "1/16 bit"], answer: 0, why: "Halving four times gets you from 1 to 1/16, and each halving is one bit." },
      { q: "Can cross-entropy be lower than entropy?", options: ["Yes, with a very confident model", "No, never"], answer: 1, why: "The difference is the KL divergence, which is zero for a perfect belief and positive for any other." },
    ],
    deeper: ["KL divergence is not a distance: $D_{KL}(p\\,\\|\\,q)$ and $D_{KL}(q\\,\\|\\,p)$ differ. The first punishes $q$ for missing something that happens. The second punishes $q$ for inventing something that does not. Distillation, variational autoencoders and preference optimization each contain one of the two, and the choice shapes what the model does when it cannot get everything right."],
  },
  {
    slug: "optimization", title: "Optimization", minutes: 11, needs: ["derivatives"], also: ["local minimum", "global minimum", "convex", "cost function"],
    summary: "Let a ball look for the lowest point using only the slope beneath it, then trap it.",
    intuition: [
      "Nearly all of machine learning comes down to one sentence: **write down how bad things are as a single number, then change the settings to make that number small**.",
      "Finding the settings is like finding the lowest point of a landscape in the dark. You cannot see the valley. You can only feel the slope and take a step down.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Settings" }, { t: "How bad is it?", s: "one number: the cost", tone: "neg" }, { t: "Which way is down?", s: "the slope" }, { t: "Take a small step", tone: "goal" }], back: "and round again" }, say: "This loop is all of training. The rest of the course fills in the boxes." },
      { d: { kind: "curve", x: [-3, 3], y: [0, 3], lines: [{ f: (x) => 0.3 * x * x + 0.2, name: "convex: one bottom", tone: "goal" }, { f: (x) => 0.12 * x * x + 0.7 * Math.sin(2.4 * x) + 1.1, name: "not convex: several", tone: "pos" }] }, say: "On a **convex** curve, any way down leads to the one lowest point. Neural networks are not convex." },
    ],
    maths: [
      { say: "We want the settings that make the cost smallest:", tex: "w^* = \\arg\\min_w\\, L(w)" },
      { say: "At a smooth bottom the slope is zero and the curve bends upwards:", tex: "L'(w^*) = 0, \\qquad L''(w^*) > 0" },
      { say: "Rarely can we solve that directly. So we step downhill again and again, with step size $\\eta$:", tex: "w \\leftarrow w - \\eta\\, L'(w)" },
    ],
    bench: "Drag the ball to a starting place, then let it roll. The dashed lime line marks the true lowest point.",
    experiments: [
      { try: "Start on the right side of the bumpy landscape.", set: { hill: "bumpy", start: 3.2, lr: 0.15, push: 0, playing: true }, see: "It stops in the first dip. That is a **local minimum**: lower than everything nearby, but not the lowest." },
      { try: "Give the ball momentum from the same start.", set: { hill: "bumpy", start: 3.2, lr: 0.05, push: 0.9, playing: true }, see: "It now carries speed through small dips and gets further. No guarantee, but a real help." },
      { try: "Start far out on the plateau.", set: { hill: "plateau", start: -2.6, lr: 0.15, push: 0, playing: true }, see: "It barely moves. The valley exists, but the ground here gives no hint of it. Flat regions cause more trouble in deep networks than false valleys do." },
    ],
    hood: ["Real landscapes have millions of dimensions, and there intuition from a one-dimensional curve is too gloomy. To be trapped, you would need the ground to rise in **every** direction at once, which is unlikely. Large networks have a great many low places, nearly all about equally good."],
    code: "w = 3.2\nfor step in range(200):\n    w = w - 0.15 * slope(cost, w)",
    practice: ["Timetables, investment portfolios, aircraft wings and ad auctions are all optimization problems. The craft is usually in choosing the number to minimise. Optimise for clicks and you get clickbait."],
    quiz: [
      { q: "What can a step downhill tell you about the lowest point overall?", options: ["Exactly where it is", "Only which way is down from here"], answer: 1, why: "Slope is local knowledge. That is its weakness, and also why it is so cheap." },
      { q: "On a convex cost, two people start in different places and both walk downhill carefully. They…", options: ["may end up at different heights", "reach the same lowest cost"], answer: 1, why: "A convex curve has a single lowest level, wherever you begin." },
    ],
    deeper: ["Even where a perfect minimum exists, you might not want it. Minima found in **wide, flat** valleys tend to work better on new data than sharp narrow ones, because a small shift in the data does not throw you up the wall. The noise of training on small batches seems to help find the wide ones."],
  },
  {
    slug: "numerical-computation", title: "Numerical computation", minutes: 13, needs: ["derivatives", "optimization"], also: ["floating point", "overflow", "underflow", "nan", "fp16", "bfloat16", "mixed precision", "rounding error", "log-sum-exp"],
    summary: "See correct formulas give wrong answers, because computers round.",
    intuition: [
      "On paper, numbers have endless digits. A computer keeps about 3, 7 or 16 of them, depending on the format, and rounds away the rest. It also has a largest number. Beyond it there is only “infinity”.",
      "Most of the time this does no harm. It hurts when you subtract two nearly equal numbers, or raise e to a large power. Both happen all the time in machine learning.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "16 bits", v: 3.3, note: "about 3 digits", tone: "pos" }, { t: "32 bits", v: 7.2, note: "about 7 digits" }, { t: "64 bits", v: 16, note: "about 16 digits", tone: "neg" }] }, say: "How many decimal digits each format keeps. Fewer bits mean less memory and faster training, and less room for mistakes." },
    ],
    maths: [
      { say: "Measure a slope with a step $h$. There is an error because the curve bends, and one because each value is rounded by about $\\varepsilon$:", tex: "\\text{error} \\approx \\underbrace{\\tfrac{h}{2}\\,|f''(x)|}_{\\text{bending}} + \\underbrace{\\frac{2\\varepsilon}{h}}_{\\text{rounding}}" },
      { say: "One shrinks with $h$ and the other grows, so there is a best step in between:", tex: "h_{\\text{best}} \\approx \\sqrt{\\varepsilon}" },
      { say: "Softmax does not change if you subtract the same number from all scores. Subtract the largest, and nothing can overflow:", tex: "\\frac{e^{z_i}}{\\sum_j e^{z_j}} = \\frac{e^{z_i-\\max z}}{\\sum_j e^{z_j-\\max z}}" },
    ],
    bench: "Two everyday calculations, done with real rounding in three number formats.",
    experiments: [
      { try: "Measure the slope of a sine curve in 32 bits with a tiny step.", set: { mode: "slope", bits: 32, log: -7.5 }, see: "The step disappears: 1 + h is stored as exactly 1. The measured slope is 0 instead of 0.54." },
      { try: "Use the best step for 32 bits.", set: { mode: "slope", bits: 32, log: -3.5 }, see: "The bottom of the valley. The error is about one ten-thousandth. A smaller step would be better on paper and worse in the machine." },
      { try: "Now softmax in 16 bits with fairly small scores.", set: { mode: "softmax", bits: 16, scale: 3, shift: false }, see: "e to the power 15 is above 65,504, the largest number 16 bits can hold. It becomes infinity, infinity divided by infinity is NaN, and the answer is gone." },
      { try: "Subtract the largest score first.", set: { mode: "softmax", bits: 16, scale: 3, shift: true }, see: "The same format now gives the right shares. The formula is mathematically identical. Only the order of the work has changed." },
    ],
    hood: ["Rounding also hides small updates. In 16 bits, adding 0.0004 to 1 changes nothing. If a weight is near 1 and the updates are that small, training silently stops. **Mixed precision** training therefore does the heavy multiplications in 16 bits and keeps a 32-bit master copy of the weights to add the updates to."],
    code: "x = np.float16(15)\nnp.exp(x)                       # inf\n\ndef softmax(z):\n    z = z - z.max()             # the whole trick\n    e = np.exp(z)\n    return e / e.sum()",
    practice: ["Large models are trained in **bfloat16**. It has the range of 32 bits but only about 3 digits, which suits deep learning: overflow is rarely a problem, and a little rounding acts like harmless noise. When your loss suddenly shows NaN, look for an overflowing exponential, a logarithm of zero or a division by zero."],
    quiz: [
      { q: "You make the step for a numerical slope a million times smaller. The answer gets worse. Why?", options: ["The curve bends too much", "The two values are nearly equal, so their difference is mostly rounding"], answer: 1, why: "Subtracting nearly equal numbers cancels the correct digits and leaves the rounding error, which is then divided by a tiny h." },
      { q: "Why does subtracting the largest score not change softmax?", options: ["The same factor appears above and below the fraction", "It does change it, but only slightly"], answer: 0, why: "Every exponential is divided by the same number, so it cancels." },
    ],
    deeper: ["Differentiation by backpropagation has no step size at all, so it avoids the valley. Numerical slopes remain useful as a check: work in 64 bits, use $(f(x+h)-f(x-h))/2h$, whose bending error shrinks with $h^2$, and compare with what backpropagation says. Every hand-written gradient on this site is tested that way."],
  },
];
