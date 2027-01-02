import type { Lesson } from "../../../types.ts";

const chapter = "Slopes (calculus)";

export const SLOPES: Lesson[] = [
  {
    slug: "derivatives", title: "Derivatives", chapter, minutes: 11, also: ["slope", "tangent", "calculus", "rate of change", "power rule", "product rule", "differentiation", "limit"],
    summary: "How fast a result changes when you change its input a little.",
    idea: {
      what: "Derivatives tell you how strongly a result reacts to its input: a derivative is the change in the result divided by a tiny change in the input. On a drawn curve, it is the **slope** at one point.",
      problem: "You bake bread and change the oven by one degree. Does the bread get better or worse, and by how much? Training a model is the same question, asked for every number inside it: if I raise this number a little, does the error go up or down, and how fast?",
      example: {
        say: "The area of a square with side x is x². The side is 3, so the area is 9. Now make the side a little longer, and divide the extra area by the extra length. Then use a smaller and smaller step.",
        table: { head: ["Step", "New side", "New area", "Change ÷ step"], rows: [["1", "4", "16", "(16 − 9) ÷ 1 = 7"], ["0.1", "3.1", "9.61", "0.61 ÷ 0.1 = 6.1"], ["0.01", "3.01", "9.0601", "0.0601 ÷ 0.01 = 6.01"], ["0.001", "3.001", "9.006001", "6.001"]] },
        then: "The answers settle at 6. So at x = 3 the derivative of x² is 6: a tiny extra length gives six times as much extra area. The rule 2x gives this at once, since 2 × 3 = 6.",
      },
      words: [
        { term: "Function", means: "a rule that turns an input into an output, such as x → x²." },
        { term: "Slope", means: "how steep a line is: so many up for each one to the right." },
        { term: "Tangent", means: "the straight line that just touches a curve at one point and has the same slope." },
        { term: "Limit", means: "the value that the answers settle at when the step gets smaller and smaller." },
      ],
    },
    intuition: ["Your car's speedometer shows a derivative. The distance you have travelled is the result, time is the input, and the speed says how fast one changes with the other at this very moment. It is not the average of the whole trip."],
    picture: [
      { d: { kind: "curve", x: [-0.3, 3], y: [-0.5, 4.5], lines: [{ f: (x) => (x * x) / 2, name: "the curve" }, { f: (x) => 2 * x - 2, name: "its slope at x = 2", tone: "goal" }], dots: [{ x: 2, y: 2, tone: "goal", name: "slope 2" }] }, say: "Zoom in far enough on a smooth curve and it looks straight. The derivative is the slope of that straight piece." },
      { d: { kind: "bars", items: [{ t: "Positive", v: 1, note: "more in, more out", tone: "pos" }, { t: "Zero", v: 0, note: "flat: a top or a bottom", tone: "plain" }, { t: "Negative", v: 1, note: "more in, less out", tone: "neg" }] }, say: "The sign alone already tells you in which direction to change the input." },
    ],
    bench: "A curve and a straight line through two of its points. Shrink the step, and drag the point along the curve.",
    experiments: [
      { try: "Start with a wide step, then take it down to 0.001.", set: { fn: "square", x: 1.5, h: 0.001 }, see: "The ratio settles at 1.5. The rule for ½x² is simply x, and x is 1.5 here." },
      { try: "On the wave, find a place where the slope is zero.", set: { fn: "wave", x: 1.57, h: 0.01 }, see: "It is zero at every top and every bottom. A slope of zero tells you that the ground is flat, not whether you are high or low." },
      { try: "Stand exactly on the corner of max(0, x).", set: { fn: "corner", x: 0, h: 0.5 }, see: "From the left the slope is 0, from the right it is 1, and at the corner there is no answer. This function is ReLU, one of the most used in deep learning. In practice, libraries call the slope there 0 and carry on." },
    ],
    hood: [
      "**1. By a small step.** Work out the result at x and at x + h, subtract, and divide by h. It works for any function, but it is slow and slightly off.",
      "**2. By rules.** A few exact rules cover nearly every formula: powers, sums, products, and the chain rule from a later lesson.",
      "**3. By program.** Every calculation in a computer is a chain of simple steps. PyTorch and JAX know the rule for each step and combine them. This is called **automatic differentiation**. It is as exact as the rules and needs no work from you.",
    ],
    maths: [
      { say: "Compare the change in the result with the step:", tex: "\\frac{f(x+h)-f(x)}{h}", where: [["f(x)", "the result for the input $x$"], ["h", "the step"]] },
      { say: "Let the step shrink towards nothing:", tex: "f'(x) = \\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}", where: [["f'(x)", "the derivative, also written $\\frac{df}{dx}$"], ["\\lim_{h\\to 0}", "the value it settles at as $h$ goes to 0"]] },
      { say: "Try it on $x^2$. The leftover $h$ vanishes and a clean rule remains:", tex: "\\frac{(x+h)^2-x^2}{h} = \\frac{2xh+h^2}{h} = 2x + h \\;\\longrightarrow\\; 2x" },
      { say: "The rules you need in this course:", tex: "(x^n)' = n\\,x^{n-1}, \\quad (e^x)' = e^x, \\quad (\\ln x)' = \\tfrac1x, \\quad (f+g)' = f'+g', \\quad (f\\,g)' = f'g + f\\,g'" },
    ],
    code: "def slope(f, x, h=1e-5):\n    return (f(x + h) - f(x - h)) / (2 * h)   # looking both ways is more exact\n\nslope(lambda x: x**2, 3)      # 6.0000000\n\nimport torch\nx = torch.tensor(3.0, requires_grad=True)\ny = x ** 2\ny.backward()\nx.grad                        # tensor(6.)",
    detail: {
      use: ["You want to know which way to change an input to improve a result.", "You look for a top or a bottom: the slope is zero there.", "You need a rate: speed, growth, cost per extra piece."],
      avoid: ["The result jumps, such as “number of errors”. The slope is zero nearly everywhere and tells you nothing. Choose a smooth measure instead.", "The input comes in whole pieces only, such as the number of layers. Try values and compare."],
      mistakes: [
        { see: "The measured slope is 0 or rubbish for a very tiny step.", fix: "The computer rounds both results to the same number. Use a step of about 0.00001, not 0.0000000000000001." },
        { see: "You walk in the direction of the slope and the error grows.", fix: "The slope points uphill. To make something smaller, go against it." },
        { see: "Training stops with NaN at a certain input.", fix: "Some functions have no slope there, for example √x at 0. Add a tiny number under the root." },
      ],
    },
    practice: ["Your phone's map turns positions into speed by taking a derivative. A bank asks how much a loan book loses if interest rates rise by one percent, and that is a derivative too."],
    quiz: [
      { q: "The slope of the error with respect to a weight is −3. What should you do with the weight to reduce the error?", options: ["Increase it", "Decrease it", "Leave it alone"], answer: 0, why: "A negative slope means more weight, less error. So turn it up." },
      { q: "Why not choose h = 0.0000000000000001 to get a perfect slope?", options: ["It would take too long to compute", "Both results round to the same number", "The slope becomes infinite there"], answer: 1, why: "Computers keep about 16 digits. When h is that small, the difference drowns in rounding and the answer is rubbish." },
    ],
    deeper: ["**Close up, everything is a line.** Near a point, a smooth function is almost the same as its tangent: $f(x+h) \\approx f(x) + f'(x)\\,h$. Gradient descent relies on this and nothing else. The better guess that also uses the bend of the curve is the subject of the last lesson in this chapter."],
  },
  {
    slug: "gradients", title: "Gradients and partial derivatives", chapter, minutes: 12, also: ["partial derivatives", "gradient vector", "saddle point", "contour", "jacobian", "steepest ascent", "nabla"],
    summary: "The slope for every input at once, which shows how to make a result larger or smaller.",
    idea: {
      what: "Gradients collect slopes: the gradient of a function with several inputs is the list of its slopes, one for each input. Each slope in the list is called a **partial derivative**. As an arrow, the gradient points in the direction in which the result grows fastest.",
      problem: "The taste of a soup depends on salt, heat and time. You want to know what to change, and by how much. A model has the same problem with millions of numbers. The gradient answers it for all of them together.",
      example: {
        say: "The cost is f = x² + 3y, and we stand at x = 2, y = 1, where f = 7. Nudge one input at a time by 0.01 and leave the other alone.",
        table: { head: ["Nudge", "New cost", "Change ÷ 0.01", "By the rule"], rows: [["x to 2.01, y stays", "7.0401", "4.01", "2x = 4"], ["y to 1.01, x stays", "7.03", "3", "3"]] },
        then: "The gradient is [4, 3]. Both slopes are positive, so to lower the cost, make both inputs smaller, and x a little more than y. A small step against the gradient, to [1.96, 0.97], gives a cost of 6.75.",
      },
      words: [
        { term: "Partial derivative", means: "the slope for one input while all others are held still. Written with a round ∂." },
        { term: "Gradient", means: "all partial derivatives in one list, written ∇f." },
        { term: "Contour line", means: "a line on which the result has the same value, like a height line on a map." },
        { term: "Saddle point", means: "a flat place that goes up in one direction and down in another." },
      ],
    },
    intuition: ["You are on a foggy hillside and can only feel the ground under your feet. Test the slope going east. Test it going north. Those two numbers tell you which way is steepest, even in between. To get down to the valley, walk the opposite way."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Hold $w_2$ still", s: "slope along $w_1$", tone: "pos" }, { t: "Hold $w_1$ still", s: "slope along $w_2$", tone: "neg" }, { t: "Put them in a list", s: "the gradient", tone: "goal" }] }, say: "A partial derivative is an ordinary derivative, taken while everything else is held still." },
      { d: { kind: "grids", items: ["gradient =", { m: [[0.3], [1.9]], rows: ["w₁", "w₂"] }, "so step", { m: [[-0.3], [-1.9]] }] }, say: "The gradient points uphill. To reduce an error, walk the other way." },
    ],
    bench: "A landscape seen from above. Orange ground is low, blue is high. Drag the lime dot.",
    experiments: [
      { try: "Walk around in the round bowl.", set: { surf: "bowl", x: -1.8, y: 1.4 }, see: "Here the arrow always points directly away from the lowest point. That is easy, and rare." },
      { try: "In the long valley, stand on its side.", set: { surf: "valley", x: 2.4, y: 1 }, see: "The arrow points almost straight across the valley and hardly along it, although the lowest point lies far along. The steepest way is not the way to the bottom. This slows real training down a lot." },
      { try: "Find the flat place in the middle of the saddle.", set: { surf: "saddle", x: 0, y: 0 }, see: "Both slopes are zero, yet you can still go down along $w_2$. With millions of directions, flat places are far more often saddles than true bottoms." },
    ],
    hood: [
      "**1. Choose one input** and pretend that all others are fixed numbers.",
      "**2. Take the ordinary derivative** for this input.",
      "**3. Repeat for every input** and put the slopes into a list.",
      "**4. Use it.** A small step against the gradient lowers the result. That is one step of training.",
      "**The price.** Measuring each slope with a nudge needs one run per input. A model with a billion weights would need a billion runs for one gradient. **Backpropagation** gets all of them for about the price of two or three runs. That saving is what makes deep learning possible.",
    ],
    maths: [
      { say: "The partial derivative nudges one input only:", tex: "\\frac{\\partial f}{\\partial w_1} = \\lim_{h\\to0}\\frac{f(w_1+h,\\,w_2)-f(w_1,\\,w_2)}{h}", where: [["\\partial", "a round d: “the others are held still”"], ["w_1, w_2", "the inputs"]] },
      { say: "The gradient collects them:", tex: "\\nabla f = \\left[\\frac{\\partial f}{\\partial w_1},\\ \\frac{\\partial f}{\\partial w_2}\\right]", where: [["\\nabla f", "say “gradient of f”"]] },
      { say: "For a small step, the change in height is a dot product. It is largest when the step points along the gradient:", tex: "f(\\mathbf{w}+\\mathbf{d}) \\approx f(\\mathbf{w}) + \\nabla f\\cdot\\mathbf{d}", where: [["\\mathbf{w}", "where you stand"], ["\\mathbf{d}", "a small step"]] },
      { say: "In the example, with $f=x^2+3y$ at $(2,1)$:", tex: "\\nabla f = [2x,\\ 3] = [4,\\ 3], \\qquad \\lVert\\nabla f\\rVert = 5" },
    ],
    code: "import torch\n\nw = torch.tensor([2.0, 1.0], requires_grad=True)\ncost = w[0]**2 + 3 * w[1]\ncost.backward()\nw.grad                      # tensor([4., 3.])\n\nwith torch.no_grad():\n    w -= 0.01 * w.grad      # one small step downhill: [1.96, 0.97]",
    detail: {
      use: ["A result depends on several inputs and you want to improve it step by step.", "You want to know which inputs matter most right now. Large slopes matter most.", "You want to train any model that can be written as a smooth formula."],
      avoid: ["The result has jumps or the inputs are choices from a list. Use a search instead.", "You need to know what a large change does. The gradient only knows the ground close to you."],
      mistakes: [
        { see: "The gradient is zero and training stands still.", fix: "Flat is not the same as finished. It may be a saddle or a wide plain. Look at the error: if it is still high, start elsewhere or use momentum." },
        { see: "In PyTorch the gradients grow with every round.", fix: "They are added up until you clear them. Call optimizer.zero_grad() in each round." },
        { see: "One slope is a thousand times larger than another.", fix: "The inputs have different units. Bring them to the same scale, and the valley gets rounder." },
      ],
    },
    practice: ["Weather models, bridge designs and delivery routes are all tuned by gradients: compute how the cost changes with every setting at once, then move all of them a little."],
    quiz: [
      { q: "The gradient at your position is [0, 0]. Where are you?", options: ["Certainly at the lowest point in the whole landscape", "Somewhere flat: bottom, top or saddle", "At the highest point, without doubt"], answer: 1, why: "Zero slope only means flat. What kind of flat depends on how the ground curves." },
      { q: "A model has 7 billion weights. How many numbers are in its gradient?", options: ["One number for the whole model", "2 numbers, one for each end", "7 billion, one for each weight"], answer: 2, why: "One slope for each weight. That is also why training needs so much more memory than using a model." },
    ],
    deeper: [
      "**Always across the contour lines.** Along a contour line the height does not change, so the dot product of the gradient with that direction must be zero. On the bench, the white arrow crosses the colour bands at a right angle every time.",
      "**Jacobian.** If a function has several outputs, all its slopes form a table: one row per output, one column per input. Backpropagation multiplies a vector with such tables and never writes them out.",
    ],
  },
  {
    slug: "chain-rule", title: "The chain rule", chapter, minutes: 10, also: ["composition", "backprop maths", "local derivative", "vanishing gradient", "computational graph"],
    summary: "How to find the slope of a calculation that is made of several steps.",
    idea: {
      what: "The chain rule is a rule for calculations that happen in several steps: to get the slope of the whole, multiply the slopes of the steps. If the first step doubles a change and the second triples it, the whole multiplies it by 6.",
      problem: "A deep network has dozens of steps between a weight and the final error. How much is a weight in the first layer to blame for the error? You cannot see that directly. The chain rule carries the blame back, one step at a time.",
      example: {
        say: "First step: u = 2x − 1. Second step: y = u². We stand at x = 1, so u = 1 and y = 1. Now nudge x by 0.01 and follow the change.",
        table: { head: ["Step", "Before", "After", "Change", "Rate of this step"], rows: [["x", "1", "1.01", "0.01", "–"], ["u = 2x − 1", "1", "1.02", "0.02", "2"], ["y = u²", "1", "1.0404", "0.0404", "2u = 2"]] },
        then: "Rate times rate is 2 × 2 = 4. Measured, y changed by 0.0404 for a nudge of 0.01, which is about 4 times. The two agree, and nobody had to work out the whole formula first.",
      },
      words: [
        { term: "Inner step", means: "the calculation that comes first. Here u = 2x − 1." },
        { term: "Outer step", means: "the calculation that uses its result. Here y = u²." },
        { term: "Local rate", means: "the slope of one step alone, taken at the value that arrives there." },
      ],
    },
    intuition: ["Three gears in a row. The first turns the second twice as fast, and the second turns the third three times as fast. Turn the first once and the third turns six times. If one gear is stuck, with a rate of 0, nothing after it moves."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "$x$" }, { t: "$u$", s: "moves 2× as much", tone: "neg" }, { t: "$y$", s: "moves 3× as much as $u$", tone: "pos" }, { t: "6× in total", tone: "goal" }] }, say: "Each step only knows its own rate. Nobody needs to see the whole chain." },
    ],
    bench: "Nudge x and watch the change travel. The coloured bars show how big it is at each stop.",
    experiments: [
      { try: "Compare the multiplied rates with what was measured.", set: { x: 1, k: 2, outer: "square", dx: 0.01 }, see: "They agree: 4 and 4.04. With a bigger nudge they differ more, because the second rate itself changes along the way." },
      { try: "Put x at 0.5 with the square.", set: { x: 0.5, k: 2, outer: "square", dx: 0.05 }, see: "Now $u = 0$, where a square is flat. Its rate is 0, and zero times anything is zero. The first step gets no message at all." },
      { try: "Make the first rate negative.", set: { x: 1, k: -2, outer: "exp", dx: 0.1 }, see: "The direction flips: a larger x now gives a smaller y. A second negative rate would flip it back." },
    ],
    hood: [
      "**1. Go forward** and write down the value after every step.",
      "**2. Work out the local rate** of every step at the value that arrived there.",
      "**3. Go backward** from the result and multiply the rates one by one.",
      "**4. Where paths join, add.** If x reaches y by two routes, multiply along each route and add the results.",
      "**Why backwards?** From the front you follow one input to all outputs. From the back you follow one output to all inputs. A network has millions of inputs to adjust (its weights) and one output that matters (the error), so backwards is millions of times cheaper.",
    ],
    maths: [
      { say: "If $y$ depends on $u$, and $u$ depends on $x$:", tex: "\\frac{dy}{dx} = \\frac{dy}{du}\\cdot\\frac{du}{dx}", where: [["\\frac{du}{dx}", "how fast $u$ changes with $x$"], ["\\frac{dy}{du}", "how fast $y$ changes with $u$"]] },
      { say: "For $y = (2x-1)^2$, with $u = 2x-1$:", tex: "\\frac{dy}{dx} = 2u \\cdot 2 = 4(2x-1)" },
      { say: "If $x$ reaches $y$ by several routes, multiply along each route and add the routes up:", tex: "\\frac{dy}{dx} = \\sum_{i}\\frac{\\partial y}{\\partial u_i}\\,\\frac{du_i}{dx}", where: [["u_i", "the value in the middle of route $i$"]] },
    ],
    code: "x = 1.0\nu = 2 * x - 1        # local rate: 2\ny = u ** 2           # local rate: 2 * u\n\ndy_du = 2 * u\ndu_dx = 2\ndy_dx = dy_du * du_dx   # 4.0",
    detail: {
      use: ["A formula has a formula inside it, such as (2x − 1)² or e to the power of 3x.", "You want to know how an early step influences a late result.", "You look for the place where the learning signal gets lost in a network."],
      avoid: ["The two parts stand side by side and not inside each other. For a sum, add the slopes. For a product, use the product rule.", "You already use PyTorch or JAX. They apply the rule for you."],
      mistakes: [
        { see: "Your slope is off by a constant factor.", fix: "The inner slope was forgotten. The slope of (2x − 1)² is not 2(2x − 1): it must still be multiplied by 2." },
        { see: "The rate of the outer step is wrong.", fix: "It must be taken at u, the value that arrives there, and not at x." },
        { see: "The first layers of a deep network hardly learn.", fix: "Many rates below 1 were multiplied. Use ReLU, residual connections or normalisation, which keep the rates near 1." },
      ],
    },
    practice: ["Exchange rates work this way: rupees to dollars to yen. So does a price rise in fuel that passes into transport and then into food."],
    quiz: [
      { q: "Ten steps each have a rate of 0.5. What reaches the start?", options: ["About 5, adding the rates", "About 0.5 in total", "About 0.001 in total"], answer: 2, why: "0.5 multiplied by itself ten times is about 0.001. This is the **vanishing gradient** problem." },
      { q: "And if each rate were 2?", options: ["About 20 in total", "About 1,000 in total", "About 20,000 in total"], answer: 1, why: "2¹⁰ = 1,024. That is the opposite trouble, exploding gradients. Good designs keep the rates near 1." },
    ],
    deeper: ["**With many inputs and outputs**, the rate of each step is a table of slopes, and the chain rule becomes matrix multiplication. Nobody builds those tables in practice. A library only needs each step to say “given the slope at my output, here is the slope at my input”. This is called a vector–Jacobian product."],
  },
  {
    slug: "curvature", title: "Second derivative and curvature", chapter, minutes: 10, also: ["second derivative", "curvature", "taylor series", "newton's method", "hessian", "concave", "convex", "inflection point"],
    summary: "How fast the slope itself changes, and what that says about a safe step.",
    idea: {
      what: "The second derivative is the slope of the slope: it says how fast the steepness changes as you move along. This is also called **curvature**. If it is positive, the curve bends upwards like a cup. If it is negative, it bends downwards like a hill.",
      problem: "The slope tells you which way is down, but not how far you may go. On a gentle bowl you can take a long step. In a narrow one, the same step throws you up the other side. The curvature tells the two apart.",
      example: {
        say: "Two cost curves: a gentle one, ¼x², and a sharp one, 2x². We stand at x = 2 on both and look for the lowest point, which is at 0. Newton's rule says: step = slope ÷ second derivative.",
        table: { head: ["Curve", "Slope at x = 2", "Second derivative", "Step", "New x"], rows: [["¼x² (gentle)", "½ × 2 = 1", "0.5", "1 ÷ 0.5 = 2", "2 − 2 = 0"], ["2x² (sharp)", "4 × 2 = 8", "4", "8 ÷ 4 = 2", "2 − 2 = 0"]] },
        then: "The sharp curve has a slope eight times as large, and yet the right step is the same. The slope alone would have fooled you. Divided by the curvature, it leads straight to the bottom of both.",
      },
      words: [
        { term: "Second derivative", means: "the derivative of the derivative, written f″." },
        { term: "Curvature", means: "how strongly a curve bends. In this course, the same as the second derivative." },
        { term: "Parabola", means: "the curve of a formula with x². It is the simplest curve that bends." },
        { term: "Newton's method", means: "jump to the bottom of the parabola that fits the curve here, and repeat." },
      ],
    },
    intuition: ["Position, speed, acceleration. The speed is the slope of the position. Pressing the pedal changes the speed, and that change is the second derivative. With your eyes closed you feel no speed in a smooth train, but you do feel every change of it."],
    picture: [{ d: { kind: "curve", x: [-2, 2], y: [-2, 3], lines: [{ f: (x) => x * x, name: "f″ > 0: a cup", tone: "goal" }, { f: (x) => 1 - x * x, name: "f″ < 0: a hill", tone: "pos" }, { f: (x) => 0.7 * x, name: "f″ = 0: straight", tone: "neg", dash: true }] }, say: "At a flat place, the sign of the second derivative tells you whether you stand at a bottom or on a top." }],
    bench: "The white curve, its tangent in blue, and in lime the parabola that hugs the curve at your point. The orange dot is the bottom of the parabola.",
    experiments: [
      { try: "Take the sharp bowl and move the point around.", set: { fn: "sharp", x: 1.2 }, see: "The orange dot always sits at 0. A bowl of this kind is a parabola, so a single Newton step finds the bottom from anywhere." },
      { try: "On the wave, start at 0.9.", set: { fn: "wave", x: 0.9 }, see: "The second derivative is 0.93. The parabola fits only near your point, and its bottom is at −0.36. That is much closer to the real bottom at 0 than before. A few more jumps get there." },
      { try: "Go to x = 2.5 on the wave.", set: { fn: "wave", x: 2.5 }, see: "The curve bends downwards here, so the second derivative is −1.2. The parabola has a top and no bottom, and jumping there would lead you up. Newton's method needs a cup." },
    ],
    hood: [
      "**1. Take the derivative**, and then the derivative of the result.",
      "**2. Or measure it** with three points: the value on the left, minus twice the middle, plus the value on the right, divided by the squared step.",
      "**3. Read the sign.** Positive: cup. Negative: hill. Zero: straight for a moment.",
      "**4. Read the size.** The longest safe step of gradient descent is 2 divided by the curvature. Above that, it jumps higher with every step.",
      "**With many inputs** there is a second derivative for every pair of inputs. Together they form a square table, the **Hessian**. A billion weights would need a billion times a billion entries, so nobody stores it. Optimizers such as Adam use cheap stand-ins.",
    ],
    maths: [
      { say: "The derivative of the derivative:", tex: "f''(x) = \\frac{d}{dx}f'(x) \\approx \\frac{f(x+h)-2f(x)+f(x-h)}{h^2}", where: [["f''(x)", "say “f two dashes”: the second derivative"], ["h", "a small step"]] },
      { say: "The slope gives the best line, and the second derivative makes it the best parabola. This is the **Taylor** formula:", tex: "f(x+h) \\approx f(x) + f'(x)\\,h + \\tfrac12 f''(x)\\,h^2" },
      { say: "The bottom of that parabola is the step of Newton's method:", tex: "x_{\\text{new}} = x - \\frac{f'(x)}{f''(x)}" },
      { say: "For many inputs, the Hessian collects all second derivatives:", tex: "H_{ij} = \\frac{\\partial^2 f}{\\partial w_i\\,\\partial w_j}", where: [["H_{ij}", "how the slope along $w_i$ changes when $w_j$ changes"]] },
    ],
    code: "def bend(f, x, h=1e-3):\n    return (f(x + h) - 2 * f(x) + f(x - h)) / h**2\n\nbend(lambda x: 2 * x**2, 2.0)      # 4.0\n\n# Newton's method: the square root of 2 is where x² − 2 is zero\nx = 1.0\nfor _ in range(5):\n    x = x - (x**2 - 2) / (2 * x)\nprint(x)                           # 1.414213562373095",
    detail: {
      use: ["You want to know whether a flat place is a bottom, a top or a saddle.", "The problem has few inputs and you want to be done in a few steps.", "You want to understand why a learning rate is too large."],
      avoid: ["There are millions of inputs. The table of second derivatives does not fit into any memory.", "The curve has corners or a lot of noise. The second derivative is then useless or wild."],
      mistakes: [
        { see: "Newton's method runs away or climbs.", fix: "You started where the curve bends down. Take a few plain downhill steps first, or limit the step." },
        { see: "The second derivative is 0 and you call it a straight line.", fix: "It may be zero at one point only, where the bend changes its direction. Look at the points next to it." },
        { see: "The measured value jumps wildly.", fix: "Subtracting three nearly equal numbers loses many digits. Use a step of about 0.001 or exact rules." },
      ],
    },
    practice: ["Your phone notices a fall by the second derivative of its position, the acceleration. Libraries such as SciPy use curvature to fit models with up to a few thousand numbers in a handful of steps, where gradient descent would need thousands."],
    quiz: [
      { q: "At some point the slope is 0 and the second derivative is 3. Where are you?", options: ["At a bottom", "On a top", "On a saddle"], answer: 0, why: "Flat, and bending upwards on both sides: a bottom." },
      { q: "The curvature is 10. Which learning rate is too large for plain gradient descent?", options: ["0.05", "0.1", "0.3"], answer: 2, why: "The limit is 2 ÷ 10 = 0.2. With 0.1 you even land exactly at the bottom of a parabola." },
    ],
    deeper: ["**Saddles by numbers.** With many inputs, the eigenvalues of the Hessian are the curvatures along its main directions. All positive: a bottom. Some positive and some negative: a saddle. The ratio of the largest to the smallest says how long and narrow the valley is."],
  },
];
