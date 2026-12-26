import type { Lesson } from "../types.ts";

const sig = (z: number) => 1 / (1 + Math.exp(-z));

export const machineLearning: Lesson[] = [
  {
    slug: "what-is-machine-learning", title: "What is machine learning?", minutes: 9, also: ["features and labels", "examples", "model", "generalisation", "data quality"],
    summary: "Draw your own rule for spotting a ripe mango. Then let a program find one from examples, and compare.",
    intuition: [
      "How do you know a mango is ripe? You press it and look at it. Now write that down as an exact rule. It is surprisingly hard, and yet you can do it, because you have held a hundred mangoes.",
      "Ordinary programming writes the rule. **Machine learning shows examples and lets the program find the rule.** It pays off when examples are easy to collect and the rule is hard to say.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[0.8, 0.7], [0.2, 0.9], [0.1, 0.2]], rows: ["mango 1", "mango 2", "mango 3"], cols: ["soft", "red"], name: "features" }, "→", { m: [[1], [1], [0]], cols: ["ripe"], name: "labels" }] }, say: "**Features** are what you can measure. The **label** is what you want to know. Each row is one example." },
      { d: { kind: "flow", nodes: [{ t: "Examples", s: "features and labels" }, { t: "Learning", s: "adjust the rule to fit", tone: "neg" }, { t: "A model", s: "the rule, as numbers", tone: "goal" }, { t: "New mango", s: "features only", tone: "pos" }] }, say: "The aim is never to be right about the examples. We know those answers already. The aim is to be right about the next mango." },
    ],
    maths: [
      { say: "A model is a function with adjustable numbers $\\mathbf{w}$, its **parameters**. It turns features $\\mathbf{x}$ into a guess $\\hat y$:", tex: "\\hat{y} = f(\\mathbf{x};\\ \\mathbf{w})" },
      { say: "On the bench, the model is a straight line. Which side a mango falls on decides:", tex: "\\hat y = \\text{ripe} \\iff w_1\\,\\text{soft} + w_2\\,\\text{red} + b > 0" },
      { say: "Learning means choosing the $\\mathbf{w}$ with the fewest or smallest mistakes on the examples:", tex: "\\mathbf{w}^* = \\arg\\min_{\\mathbf{w}} \\sum_i \\text{mistake}\\big(f(\\mathbf{x}_i;\\mathbf{w}),\\,y_i\\big)" },
    ],
    bench: "Move the dashed line to split ripe from unripe. Then let the program learn its own.",
    experiments: [
      { try: "Do your best by hand, then press **Let it learn**.", set: { n: 30, wrong: 0, playing: true }, see: "The program does not see the picture as you do. It nudges three numbers to make fewer mistakes, about a hundred times." },
      { try: "Give it only four examples.", set: { n: 4, wrong: 0, playing: true }, see: "It does well, because these two crowds lie far apart. But look at how many different lines would split just four points. Which one it finds is mostly luck. Try 6 and 8 and watch the line jump." },
      { try: "Now label 40% of the examples wrongly.", set: { n: 120, wrong: 40, playing: true }, see: "It gets a good deal worse. Still, it scores better than the labels it was taught with, of which only 60% are right, because random mistakes partly cancel out. If someone always mislabelled the same kind of mango, the program would faithfully learn that mistake." },
    ],
    hood: ["Here the whole model is three numbers. GPT-3 has 175 billion. The recipe is the same: a function with adjustable numbers, a measure of how wrong it is, and small corrections. What changed is the size, the shape of the function and the amount of data."],
    code: "from sklearn.linear_model import LogisticRegression\n\nmodel = LogisticRegression()\nmodel.fit(features, labels)        # learn from examples\nmodel.predict([[0.7, 0.4]])        # judge a mango it has never seen",
    practice: ["Banks learn which payments look like fraud from past cases. Doctors' tools learn from labelled scans. In almost every real project, collecting and cleaning the examples takes far longer than the learning itself."],
    quiz: [
      { q: "You want to predict tomorrow's sales of ice cream. Which of these is the label?", options: ["The weather forecast", "The number sold", "The day of the week"], answer: 1, why: "The label is what you want to know. The other two are features you have in advance." },
      { q: "For which job is machine learning the wrong tool?", options: ["Recognising a cat in a photo", "Adding tax to an invoice", "Guessing the language of a sentence"], answer: 1, why: "Tax has an exact rule that someone can write down. A learned rule would only be a worse copy of it." },
    ],
    deeper: ["Why should a rule learned from past examples hold for new ones at all? Only because we assume both come from the same source. That assumption is easy to break: train on summer mangoes, use it in winter. When a model gets worse after launch, this **distribution shift** is the first thing to suspect."],
  },
  {
    slug: "supervised-unsupervised", title: "Supervised and unsupervised", minutes: 8, needs: ["what-is-machine-learning"], also: ["unsupervised learning", "supervised learning", "clustering", "self-supervised"],
    summary: "Hide the answers from the program and see what it can still discover, and what it cannot.",
    intuition: [
      "Give a child a box of photos with names on the back, and they learn who is who. That is **supervised** learning: the answers come with the questions.",
      "Now give them a box without names. They can still make piles of people who look alike. That is **unsupervised** learning. But they cannot tell you that one pile is “cousins”. You never said cousins mattered.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Supervised", s: "questions with answers", tone: "pos" }, { t: "learns to answer", tone: "goal" }] }, say: "Spam or not, tomorrow's price, which disease. You need labels, and labels cost money." },
      { d: { kind: "flow", nodes: [{ t: "Unsupervised", s: "questions only", tone: "neg" }, { t: "finds structure", s: "groups, directions, oddities", tone: "goal" }] }, say: "Customer groups, unusual transactions, themes in a pile of letters. Data is plentiful, but the result needs a human to say what it means." },
    ],
    maths: [
      { say: "Supervised learning models the answer, given the question:", tex: "p(y \\mid \\mathbf{x})" },
      { say: "Unsupervised learning models the data itself:", tex: "p(\\mathbf{x})" },
      { say: "The self-supervised trick behind language models makes the second look like the first: hide a piece of the data and use it as the answer.", tex: "p(x_{t+1} \\mid x_1, \\dots, x_t)" },
    ],
    bench: "Each dot is a customer. Decide whether the program gets to see the answers.",
    experiments: [
      { try: "Give it no answers and ask about morning or evening.", set: { mode: "unsup", ask: "group", k: 2 }, see: "It finds the two crowds without any help, and they happen to be exactly what you wanted." },
      { try: "Still without answers, ask about big spenders.", set: { mode: "unsup", ask: "spend", k: 2 }, see: "It makes the same two groups as before, and they are no better than guessing for your question." },
      { try: "Now give it the answers.", set: { mode: "sup", ask: "spend", k: 2 }, see: "Now it learns the split you care about. That is what the labels paid for." },
    ],
    hood: ["Unsupervised methods all contain a hidden opinion about what “alike” means, usually a distance. Measure income in rupees and age in years, and income swamps everything. Rescaling the features changes the groups. So the choice was yours after all, whether you noticed it or not."],
    code: "from sklearn.cluster import KMeans\nfrom sklearn.linear_model import LogisticRegression\n\nKMeans(n_clusters=2).fit(X)          # no y anywhere\nLogisticRegression().fit(X, y)       # needs y",
    practice: ["Shops group customers to decide which offers to print. Astronomers find new kinds of stars. Security teams look for logins that resemble no others. In each case the groups are a starting point for a person, not a final answer."],
    quiz: [
      { q: "A hospital has a million scans, but only 500 were checked by a doctor. What is a sensible plan?", options: ["Use only the 500", "Learn structure from the million first, then learn the answers from the 500", "Let clustering decide who is ill"], answer: 1, why: "This is how most modern systems work: learn general structure without labels, then fine-tune on the few you have." },
      { q: "A clustering finds three clear groups of customers. What do you know?", options: ["There are three kinds of customers that matter to the business", "There are three crowds under the distance you chose"], answer: 1, why: "It found what your distance made visible. Whether that matters is a separate question." },
    ],
    deeper: ["Three more words you will meet. **Semi-supervised**: a few labels, a lot of unlabelled data. **Self-supervised**: labels made from the data itself, as in language models. **Reinforcement learning**: no answers, only rewards. The borders are blurry, and large systems often use all of them in turn."],
  },
  {
    slug: "linear-regression", title: "Linear regression", minutes: 13, needs: ["what-is-machine-learning", "gradients"], also: ["least squares", "slope and intercept", "mean squared error", "fit a line"],
    summary: "Fit a line through house prices by hand, then watch the same line learn by itself.",
    intuition: [
      "Bigger houses cost more. If you had to draw one straight line through the prices, where would it go? You would hold a ruler over the dots and shift it until no dot feels too far away.",
      "“Feels too far away” is the part we need to pin down. Measure the gap at every house, square it, and take the average. Now there is a number for how bad a line is, and learning means making it small.",
    ],
    picture: [
      { d: { kind: "curve", x: [-3, 3], y: [0, 10], xName: "size", yName: "price", lines: [{ f: (x) => 5 + 1.1 * x, name: "the model", tone: "goal" }], dots: [{ x: -2, y: 3.6, tone: "neg", name: "line too low" }, { x: 1.2, y: 5.1, tone: "pos", name: "line too high" }, { x: 2.3, y: 7.9 }, { x: -0.5, y: 4.2 }] }, say: "Every house has an error: how far the line is above it or below it." },
      { d: { kind: "flow", nodes: [{ t: "One line", s: "$w$ and $b$" }, { t: "One number", s: "average squared error", tone: "neg" }, { t: "One point on a map", s: "of all possible lines", tone: "goal" }] }, say: "Because each line is just two numbers, you can draw all lines at once as a map. The best line is the lowest spot." },
    ],
    maths: [
      { say: "The model has two parameters, a slope and an intercept:", tex: "\\hat y = wx + b" },
      { say: "The loss is the average squared error:", tex: "L(w,b) = \\frac1n\\sum_i (wx_i + b - y_i)^2" },
      { say: "Its gradient says how the loss changes when you nudge each parameter:", tex: "\\frac{\\partial L}{\\partial w} = \\frac2n\\sum_i (\\hat y_i - y_i)\\,x_i \\qquad \\frac{\\partial L}{\\partial b} = \\frac2n\\sum_i(\\hat y_i - y_i)" },
      { say: "Here we can even jump to the answer, since the best line has a formula. Most models have none, which is why we learn to walk downhill:", tex: "\\mathbf{w}^* = (X^\\top X)^{-1}X^\\top \\mathbf{y}" },
    ],
    bench: "Move the line by its two handles, or move the lime dot on the map of all lines. They are the same thing.",
    experiments: [
      { try: "Get the error as low as you can by hand. Then press **Descend**.", set: { w: -0.6, b: 3, lr: 0.05, playing: true }, see: "It walks into the valley and stops where the squares have the smallest total area. It cannot reach zero: no line passes through all the houses." },
      { try: "Start again with a learning rate of 0.4.", set: { w: -0.6, b: 3, lr: 0.4, playing: true }, see: "Each step jumps over the valley and lands higher on the other side. The line swings wildly and the error explodes. This happens to real models too." },
      { try: "Try a tiny learning rate.", set: { w: -0.6, b: 3, lr: 0.005, playing: true }, see: "Perfectly safe, and painfully slow." },
    ],
    hood: ["Why does the slope learn faster than the intercept here? Look at the gradient for $w$: every error is multiplied by $x_i$, so houses far from average pull hardest on the slope. The sizes were centred first, so that the average house sits at zero. Without that, slope and intercept fight each other and training crawls. That is why everyone rescales their features."],
    code: "w, b = 0.0, 0.0\nfor step in range(200):\n    error = w * x + b - y\n    w -= 0.05 * 2 * (error * x).mean()\n    b -= 0.05 * 2 * error.mean()",
    practice: ["This is still the most used model in the world: prices, demand, doses, energy use. It is quick, it needs little data, and you can read it. “Each extra square metre adds 40,000 rupees” is a sentence a client understands."],
    quiz: [
      { q: "All your predictions are exactly 2 too high. Which gradient notices?", options: ["Only the one for $b$, when the $x$ values are centred", "Neither, because the errors are equal"], answer: 0, why: "The average error is +2, so b gets a push downwards. For w the pushes cancel out, because the x values average to zero." },
      { q: "Why square the errors instead of just adding them?", options: ["Squaring is faster", "Otherwise errors above and below would cancel out"], answer: 1, why: "A line that is 100 too high for one house and 100 too low for another would look perfect. Squaring also punishes big misses more." },
    ],
    deeper: ["With many features the model is $\\hat y = \\mathbf{w}\\cdot\\mathbf{x} + b$: a dot product. A neuron in a neural network computes exactly this and then bends the result. So this lesson is one neuron without its bend.", "Squared error is not arbitrary. If the noise around the line follows a bell curve, then the line with the smallest squared error is the one under which the data was most probable."],
  },
  {
    slug: "loss-functions", title: "Loss functions", minutes: 9, needs: ["linear-regression"], also: ["mse", "mae", "huber", "cross entropy", "outliers", "cost function"],
    summary: "Drag one bad data point and see which definition of “wrong” lets it ruin everything.",
    intuition: [
      "Ten friends pick a place to meet. Do you minimise the **average** walk, or do you make sure **nobody** walks very far? Both are fair, and they lead to different places.",
      "A loss function is that kind of choice. It says what counts as bad, and how bad. The model will do exactly what you ask for, so ask carefully.",
    ],
    picture: [
      { d: { kind: "curve", x: [-3, 3], y: [0, 6], xName: "error", yName: "cost", lines: [{ f: (x) => x * x, name: "squared", tone: "pos" }, { f: Math.abs, name: "absolute", tone: "neg" }] }, say: "Squared error is gentle on small misses and merciless on large ones. An error of 10 costs 100 times as much as an error of 1. Absolute error charges 10 times as much." },
    ],
    maths: [
      { say: "Mean squared error. Its best constant guess is the **mean**:", tex: "\\text{MSE} = \\frac1n\\sum_i(\\hat y_i - y_i)^2" },
      { say: "Mean absolute error. Its best constant guess is the **median**:", tex: "\\text{MAE} = \\frac1n\\sum_i|\\hat y_i - y_i|" },
      { say: "Huber is squared near zero and straight further out, joining smoothly at $\\delta$:", tex: "H(e) = \\begin{cases}\\tfrac12e^2 & |e|\\le\\delta\\\\ \\delta\\,(|e|-\\tfrac12\\delta) & \\text{otherwise}\\end{cases}" },
    ],
    bench: "Three lines, fitted to the same points under three different losses. Drag the white point.",
    experiments: [
      { try: "Put the odd point far below the rest.", set: { ox: 9.4, oy: 0.3, on: "all", delta: 1 }, see: "The squared line drops to chase it. The absolute line barely moves. One typing mistake in your data can do this." },
      { try: "Put it back among the others.", set: { ox: 8.6, oy: 6.1, on: "all", delta: 1 }, see: "All three agree. With clean data the choice hardly matters." },
      { try: "With the point far out, move the Huber limit from 0.1 to 4.", set: { ox: 9.4, oy: 0.3, on: "huber", delta: 4 }, see: "Huber turns from absolute to squared as the limit grows. It lets you say what counts as an outlier." },
    ],
    hood: ["Learning uses the **slope** of the loss, not its height. For squared error, the slope grows with the error, so big misses shout and small ones whisper. For absolute error, every miss pushes equally hard, right down to zero, which makes the last steps jittery. Huber takes the best of both."],
    code: "error = prediction - target\n\nmse = (error ** 2).mean()\nmae = error.abs().mean()\nhuber = torch.nn.functional.huber_loss(prediction, target, delta=1.0)",
    practice: ["Delivery apps often use a lopsided loss: arriving 10 minutes late annoys people far more than arriving 10 minutes early. For yes-or-no questions the standard choice is cross-entropy, which you will see in the logistic regression lesson. Language models use it too."],
    quiz: [
      { q: "You predict incomes, and a few billionaires are in the data. Which loss describes a typical person better?", options: ["Squared error", "Absolute error"], answer: 1, why: "Absolute error aims for the median, which a billionaire cannot move. Squared error aims for the mean." },
      { q: "For a bridge, one huge error is far worse than many tiny ones. Which loss fits?", options: ["Squared error", "Absolute error"], answer: 0, why: "Here you want big misses to dominate." },
    ],
    deeper: ["Every common loss is a statement about noise. Squared error assumes bell-shaped noise. Absolute error assumes noise with heavy tails (a Laplace distribution). Cross-entropy assumes labels drawn with the predicted probabilities. Minimising the loss is then the same as maximising the likelihood."],
  },
  {
    slug: "gradient-descent", title: "Gradient descent", minutes: 12, needs: ["gradients", "optimization"], also: ["learning rate", "convergence", "divergence", "batch", "stochastic gradient descent", "loss landscape"],
    summary: "Walk down a valley, find the speed limit, then break it.",
    intuition: [
      "You are on a hillside in thick fog and want to get down. Feel the slope under your feet, take a step downhill, and repeat. That is gradient descent, and it trains nearly every AI model in use.",
      "The only setting is **how far to step**. Too timid, and you are still walking tomorrow. Too bold, and you leap across the valley and land higher up on the other side.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "Too small", v: 0.15, tone: "neg", note: "safe, takes forever" }, { t: "About right", v: 0.55, tone: "goal", note: "arrives quickly" }, { t: "A bit too big", v: 0.85, tone: "pos", note: "zigzags down" }, { t: "Over the limit", v: 1, tone: "pos", note: "climbs and explodes" }] }, say: "There is a sharp limit, and the best setting lies uncomfortably close to it." },
    ],
    maths: [
      { say: "Step against the gradient, scaled by the learning rate $\\eta$:", tex: "\\mathbf{w} \\leftarrow \\mathbf{w} - \\eta\\,\\nabla L(\\mathbf{w})" },
      { say: "In a simple valley $L=\\tfrac12 a w^2$ the slope is $aw$, so every step multiplies the distance to the bottom by the same factor:", tex: "w \\leftarrow w - \\eta a w = (1-\\eta a)\\,w" },
      { say: "It shrinks only if that factor is between −1 and 1. So the steepest direction sets the limit for all of them:", tex: "\\eta < \\frac{2}{a_{\\max}}" },
    ],
    bench: "Drag the start, set the learning rate and let it walk. Left is the map from above, right is the same place in 3D.",
    experiments: [
      { try: "Start with a learning rate of 0.3.", set: { lr: 0.3, stretch: 4, x: -2.5, y: 1.8, playing: true }, see: "It reaches the valley floor within a few steps and then strolls along it. The steep direction is finished long before the flat one." },
      { try: "Raise it to 0.9, just under the limit.", set: { lr: 0.9, stretch: 4, x: -2.5, y: 1.8, playing: true }, see: "It bounces from wall to wall, but each bounce is a little lower." },
      { try: "Go to 1.04, just over the limit.", set: { lr: 1.04, stretch: 4, x: -2.5, y: 1.8, playing: true }, see: "The same bouncing, but now each one is higher than the last. The line between learning and exploding is thin." },
      { try: "Now make the valley much narrower.", set: { lr: 0.24, stretch: 15, x: -2.5, y: 1.8, playing: true }, see: "The steep walls force tiny steps, so progress along the floor crawls. This is the problem that momentum and Adam were invented for." },
    ],
    hood: [
      "The gradient of the true loss needs every training example. With billions of them, one step would take days. So we estimate it from a small random **batch**, step, and take the next batch. That is **stochastic gradient descent**. Each step is slightly wrong, but you can take thousands in the time of one exact step.",
    ],
    code: "for batch in loader:                # small random pieces of the data\n    loss = loss_fn(model(batch.x), batch.y)\n    loss.backward()                 # fills in .grad for every weight\n    with torch.no_grad():\n        for w in model.parameters():\n            w -= lr * w.grad\n            w.grad.zero_()",
    practice: ["The learning rate is the first thing to tune in any project, usually by trying powers of ten: 0.1, 0.01, 0.001. Large runs begin with a short **warm-up** from nearly zero and then lower the rate slowly towards the end."],
    quiz: [
      { q: "The loss goes 2.1, 3.8, 9.5, 41, NaN. What should you do first?", options: ["Train longer", "Lower the learning rate", "Get more data"], answer: 1, why: "Growing loss is the signature of steps that are too large. You have just seen it on the bench." },
      { q: "Why do steps get smaller near the bottom, even with a fixed learning rate?", options: ["Because the slope gets smaller", "Because the algorithm slows down on purpose"], answer: 0, why: "Step = learning rate × slope. Flat ground, small steps." },
    ],
    deeper: ["The ratio of steepest to flattest curvature is called the **condition number**. For plain gradient descent the number of steps grows in proportion to it, and with momentum only to its square root. Much of deep learning's craft (normalisation layers, careful starting weights, skip connections) can be read as ways of making this ratio smaller."],
  },
  {
    slug: "logistic-regression", title: "Logistic regression", minutes: 11, needs: ["linear-regression", "probability"], also: ["classification", "sigmoid", "cross entropy", "decision boundary", "threshold", "log loss"],
    summary: "Turn hours of study into a chance of passing, and learn why confident mistakes cost the most.",
    intuition: [
      "Will this student pass? The answer is yes or no, so a straight line is a poor fit: it would happily predict 140% or −20%. We want a **chance**, somewhere between 0 and 1.",
      "So take the straight line and bend it into an S. Far to the left it says “almost surely not”, far to the right “almost surely”, and in the middle “could go either way”.",
    ],
    picture: [
      { d: { kind: "curve", x: [-6, 6], y: [0, 1], xName: "score", yName: "chance", lines: [{ f: sig, name: "sigmoid", tone: "goal" }], dots: [{ x: 0, y: 0.5, name: "score 0 means 50%" }] }, say: "The **sigmoid** squeezes any number into a chance." },
      { d: { kind: "bars", items: [{ t: "Said 90%, right", v: 0.105, note: "0.11", tone: "goal" }, { t: "Said 50%", v: 0.69, note: "0.69", tone: "plain" }, { t: "Said 10%, but it happened", v: 2.3, note: "2.30", tone: "pos" }] }, say: "**Cross-entropy** measures surprise. Being unsure costs a little. Being sure and wrong costs a lot." },
    ],
    maths: [
      { say: "Score first, as in linear regression. Then squeeze:", tex: "p = \\sigma(wx+b), \\qquad \\sigma(z)=\\frac{1}{1+e^{-z}}" },
      { say: "The loss is the negative logarithm of the chance you gave to what really happened:", tex: "L = -\\big[y\\log p + (1-y)\\log(1-p)\\big]" },
      { say: "The gradient comes out beautifully simple: the error times the input, as before.", tex: "\\frac{\\partial L}{\\partial w} = (p-y)\\,x" },
    ],
    bench: "Orange students passed, blue students failed. Shape the curve yourself, or let it learn.",
    experiments: [
      { try: "Let it learn from a poor start.", set: { w: 0.2, b: -0.2, cut: 0.5, playing: true }, see: "It moves the middle to where passes and fails overlap, then steepens until more steepness would make the exceptions too expensive." },
      { try: "Make the curve as steep as possible.", set: { w: 6, b: 0, cut: 0.5, playing: false }, see: "It gets about as many students right as before, but the average surprise is much worse. It is certain, and sometimes certainly wrong." },
      { try: "Say “pass” only above 90%.", set: { w: 1.2, b: 0, cut: 0.9, playing: false }, see: "The curve has not changed, only the decision. How sure you need to be depends on what a mistake costs, and that is your choice, not the model's." },
    ],
    hood: ["Why not use squared error here? For a badly wrong answer the sigmoid is flat, so its slope is almost zero, and squared error would barely learn from the worst mistakes. The logarithm cancels that flatness exactly. In code the two are always computed together from the raw score, because $\\log(\\sigma(z))$ done in two steps falls apart for large numbers."],
    code: "score = w * x + b\nloss = torch.nn.functional.binary_cross_entropy_with_logits(score, y)",
    practice: ["Click prediction for ads, credit approval and medical risk scores often still use this model. It is fast, its probabilities are usually trustworthy, and a regulator can ask why it said no and get an answer."],
    quiz: [
      { q: "A model says 99% “no”, and the answer was yes. Roughly what does it cost?", options: ["0.01", "0.99", "4.6"], answer: 2, why: "−ln(0.01) ≈ 4.6. Had it said 99.99%, the cost would be 9.2. There is no upper limit." },
      { q: "With more than two classes, what replaces the sigmoid?", options: ["Several straight lines", "Softmax, which turns a list of scores into chances that add up to 1"], answer: 1, why: "Softmax with two classes is exactly the sigmoid. A language model uses softmax over its whole vocabulary to choose the next word." },
    ],
    deeper: ["The score $wx+b$ has a meaning of its own: it is the logarithm of the **odds**, $\\log\\frac{p}{1-p}$. That is why raw scores are called **logits**. Adding 1 to a feature multiplies the odds by $e^w$, a sentence that appears in medical papers every day."],
  },
  {
    slug: "train-test", title: "Training, validation and test", minutes: 8, needs: ["what-is-machine-learning"], also: ["train test split", "validation set", "data leakage", "cross-validation", "holdout"],
    summary: "Try 100 models, keep the best, and find out that you mostly picked the luckiest.",
    intuition: [
      "If the exam questions were in the homework, a good mark means nothing. So a model is judged on examples it did not learn from. That much is common sense.",
      "The trap is subtler. If you sit 100 practice exams and report only your best mark, that mark is flattering too, even though you never cheated. **Choosing is a form of learning**, and it needs its own honest check at the end.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "Training", v: 70, note: "to learn the weights", tone: "pos" }, { t: "Validation", v: 15, note: "to choose between models", tone: "neg" }, { t: "Test", v: 15, note: "opened once, at the very end", tone: "goal" }] }, say: "Three piles, three jobs. The test pile stays in the drawer until every decision has been made." },
    ],
    maths: [
      { say: "A score measured on $n$ examples wobbles around the true skill $p$ by about:", tex: "\\sigma = \\sqrt{\\frac{p(1-p)}{n}}" },
      { say: "The best of $m$ equally good models looks better than it is, by roughly:", tex: "\\sigma\\sqrt{2\\ln m}" },
      { say: "With 50 examples and 100 models at 60%, that is a large illusion:", tex: "0.07 \\times 3.0 \\approx 0.2" },
    ],
    bench: "Each dot is one model. The lime one won on the validation set.",
    experiments: [
      { try: "Try 100 models that are all equally good.", set: { tried: 100, size: 50, skill: "same" }, see: "The winner looks far better than 60%, then falls back on the test set. There was never anything to find." },
      { try: "Use 1,000 examples in each set.", set: { tried: 100, size: 1000, skill: "same" }, see: "The cloud shrinks and so does the illusion. Bigger validation sets are the cure." },
      { try: "Now let the models really differ.", set: { tried: 100, size: 50, skill: "mixed" }, see: "The winner is truly one of the better models, so choosing did help. Its score is still too flattering." },
    ],
    hood: ["The most common way to fool yourself is **leakage**: information about the answers creeps into training. Scaling the data before splitting it. The same patient in both piles. A column that was filled in after the outcome was known. If a result looks too good, look for a leak before you celebrate."],
    code: "from sklearn.model_selection import train_test_split\n\nwork, test = train_test_split(data, test_size=0.15, random_state=0)\ntrain, val = train_test_split(work, test_size=0.18, random_state=0)\n# lock `test` away now",
    practice: ["Public AI leaderboards suffer from exactly this. Hundreds of teams tune against the same benchmark, so the scores creep up faster than real ability. The careful ones keep a hidden test set."],
    quiz: [
      { q: "You check the test score, change the model, and check it again. What has the test set become?", options: ["A better test set", "A validation set"], answer: 1, why: "You are choosing with it now. You need fresh data for an honest number." },
      { q: "Your data is five years of daily sales. How should you split it?", options: ["Randomly", "By time: train on the past, test on the most recent part"], answer: 1, why: "In use, the model will only know the past. A random split lets it peek at the days around each test day." },
    ],
    deeper: ["With little data, one validation pile is too noisy. **Cross-validation** cuts the data into, say, five parts, trains five times with a different part held out, and averages the scores. It costs five times the compute, and it still needs a separate test set if you use it to choose."],
  },
  {
    slug: "overfitting", title: "Overfitting and underfitting", minutes: 10, needs: ["linear-regression", "train-test"], also: ["underfitting", "generalization", "model complexity", "polynomial"],
    summary: "Give a curve more and more freedom, and watch it get better, then perfect, then useless.",
    intuition: [
      "One student understands the method. Another memorises every past question with its answer. On old questions the second does better. On a new exam they are lost.",
      "A model with too little freedom cannot follow the pattern: it **underfits**. With too much, it memorises the noise as well: it **overfits**. The training error alone cannot tell you which student you have.",
    ],
    picture: [
      { d: { kind: "curve", x: [1, 10], y: [0, 1], xName: "freedom", yName: "error", lines: [{ f: (x) => 0.9 * Math.exp(-0.5 * (x - 1)) + 0.03, name: "on seen data", tone: "pos" }, { f: (x) => 0.75 * Math.exp(-0.75 * (x - 1)) + 0.2 + 0.008 * (x - 1) ** 2, name: "on new data", tone: "neg" }] }, say: "The error on seen data only ever goes down. The error on new data goes down and then turns up again. You want the bottom of the blue curve." },
    ],
    maths: [
      { say: "The model is a curve with $d$ bends' worth of freedom:", tex: "\\hat y = w_0 + w_1x + w_2x^2 + \\dots + w_dx^d" },
      { say: "What we minimise is the error on the data we have. What we want is the error on data we do not have. The difference is the **generalisation gap**:", tex: "\\text{gap} = L_{\\text{new}} - L_{\\text{train}}" },
      { say: "Once a curve has as many parameters as there are points, it can pass through all of them exactly:", tex: "d+1 \\ge n \\ \\Rightarrow\\ L_{\\text{train}} = 0" },
    ],
    bench: "Orange points are what the curve is fitted to. Change how flexible it may be.",
    experiments: [
      { try: "Start with a straight line.", set: { degree: 1, n: 14, noise: 0.3, hidden: true }, see: "Too stiff. It misses the pattern in the points it has seen, and in new ones alike." },
      { try: "Now go to degree 12, and show the new points.", set: { degree: 12, n: 14, noise: 0.3, hidden: false }, see: "Almost no error on the orange points. In between, the curve does things nobody would believe, and the blue points show it." },
      { try: "Keep degree 12, but give it 80 points.", set: { degree: 12, n: 80, noise: 0.3, hidden: false }, see: "The same flexible curve now behaves. There are too many points to memorise. **More data is the best cure for overfitting.**" },
    ],
    hood: ["Notice what the wild curve is made of: enormous weights with opposite signs that cancel at the orange points and nowhere else. That is a useful symptom, because it can be treated. The regularization lesson does just that."],
    code: "for degree in range(1, 13):\n    w = np.polyfit(x_train, y_train, degree)\n    print(degree, error(w, x_train, y_train), error(w, x_val, y_val))\n# choose the degree with the lowest validation error",
    practice: ["In real training you plot both errors as training goes on. When the validation error stops falling and starts to rise, you stop. That is **early stopping**, and it is the cheapest protection there is."],
    quiz: [
      { q: "Training error 2%, validation error 19%. What is wrong?", options: ["Underfitting", "Overfitting"], answer: 1, why: "A big gap between seen and unseen data. Try more data, regularization or a simpler model." },
      { q: "Training error 18%, validation error 19%. What helps?", options: ["More data of the same kind", "A more capable model, or better features"], answer: 1, why: "It cannot even fit what it has seen. More of the same would not help." },
    ],
    deeper: ["Modern networks have far more parameters than training examples, can memorise everything, and generalise well anyway. If you keep increasing the size past the point of perfect memorisation, the error on new data often comes down a second time. This is called **double descent**. One explanation: among the many models that fit perfectly, gradient descent tends to find a smooth one."],
  },
  {
    slug: "bias-variance", title: "Bias and variance", minutes: 9, needs: ["overfitting", "distributions"], also: ["bias variance tradeoff", "ensemble"],
    summary: "Repeat the same experiment forty times with fresh data, and see two different ways of being wrong.",
    intuition: [
      "Two archers. One hits the same spot every time, a hand's width to the left. The other is all over the target, though centred on it. Both miss, for different reasons, and they need different advice.",
      "**Bias** is missing in the same way every time. **Variance** is missing in a different way each time. You cannot tell them apart from a single shot, so we shoot forty times.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Error on new data" }, { t: "Bias", s: "too stiff", tone: "pos" }, { t: "Variance", s: "too jumpy", tone: "neg" }, { t: "Noise", s: "nobody can fix it" }] }, say: "Every error on new data is made of these three. Making a model more flexible moves you from the first to the second." },
    ],
    maths: [
      { say: "Imagine training on many different samples. Let $\\bar f$ be the average of all the resulting models. Then:", tex: "\\mathbb{E}\\big[(y-\\hat f(x))^2\\big] = \\underbrace{(\\bar f(x)-f(x))^2}_{\\text{bias}^2} + \\underbrace{\\mathbb{E}\\big[(\\hat f(x)-\\bar f(x))^2\\big]}_{\\text{variance}} + \\underbrace{\\sigma^2}_{\\text{noise}}" },
    ],
    bench: "Forty thin blue curves, each fitted to its own fresh sample. Orange is their average, the dashed line is the truth.",
    experiments: [
      { try: "Fit straight lines.", set: { degree: 1, n: 14, noise: 0.35 }, see: "The lines agree with one another, and all are wrong in the same places. Forty more samples would not help." },
      { try: "Fit degree 9.", set: { degree: 9, n: 14, noise: 0.35 }, see: "The orange average lies close to the truth in the middle, but no single curve does. And in real life you get only one of them." },
      { try: "Keep degree 9 and take 100 points per sample.", set: { degree: 9, n: 100, noise: 0.35 }, see: "Variance collapses. More data cures variance. It does nothing for bias." },
    ],
    hood: ["Look again at the orange line in the second experiment: the average of forty jumpy models is good. So why not use the average? That is precisely what a **random forest** does. It grows many jumpy trees and lets them vote."],
    code: "curves = []\nfor _ in range(40):\n    x, y = draw_sample(n=14)\n    curves.append(np.polyval(np.polyfit(x, y, degree), grid))\n\nbias2 = ((np.mean(curves, axis=0) - truth(grid)) ** 2).mean()\nvariance = np.var(curves, axis=0).mean()",
    practice: ["This gives you a diagnosis. High error on training data as well: bias, so use a stronger model. Low on training and high on new data: variance, so use more data, more regularization or an average of several models."],
    quiz: [
      { q: "You average ten models that make independent mistakes. What shrinks?", options: ["Bias", "Variance", "Noise"], answer: 1, why: "Independent wobbles cancel. A mistake that all ten share stays." },
      { q: "Can any model beat the noise term?", options: ["Yes, with enough data", "No"], answer: 1, why: "It is the part of the answer that your features do not contain. Only better features can help." },
    ],
    deeper: ["The formula is exact for squared error. For yes-or-no decisions the two parts interact in odd ways: more variance can even help, if it pushes some wrong answers over the line. And for very large networks, variance can fall again as they grow, which is another view of double descent."],
  },
  {
    slug: "regularization", title: "Regularization", minutes: 10, needs: ["overfitting"], also: ["ridge", "lasso", "l1", "l2", "weight decay", "penalty", "sparsity"],
    summary: "Put a price on large weights and turn a wild curve into a sensible one.",
    intuition: [
      "“You may use any explanation you like, but complicated ones cost extra.” With that rule, people only reach for a complicated story when the facts demand it.",
      "Regularization puts that rule into the loss. The model pays for its mistakes **and** for the size of its weights. A weight stays large only if it earns its keep.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Mistakes on the data", tone: "neg" }, { t: "+" }, { t: "λ × size of the weights", tone: "pos" }, { t: "What we minimise", tone: "goal" }] }, say: "One dial, λ, says how much simplicity is worth compared with accuracy." },
      { d: { kind: "curve", x: [-2, 2], y: [0, 2.4], xName: "weight", yName: "price", lines: [{ f: (x) => x * x, name: "ridge", tone: "pos" }, { f: Math.abs, name: "lasso", tone: "neg" }] }, say: "Near zero, ridge charges almost nothing, so weights settle at small values. Lasso keeps charging right down to zero, so weak weights are pushed all the way there." },
    ],
    maths: [
      { say: "Ridge, also known as L2 or weight decay:", tex: "L = \\text{MSE} + \\lambda\\sum_j w_j^2" },
      { say: "Lasso, or L1:", tex: "L = \\text{MSE} + \\lambda\\sum_j |w_j|" },
      { say: "In a gradient step, ridge shrinks every weight by a small percentage each time. Hence the name **weight decay**:", tex: "w \\leftarrow (1-2\\eta\\lambda)\\,w - \\eta\\,\\frac{\\partial\\,\\text{MSE}}{\\partial w}" },
    ],
    bench: "A curve of degree 12 through 14 points: far too flexible. Turn up the penalty.",
    experiments: [
      { try: "Start with almost no penalty.", set: { kind: "ridge", log: -9 }, see: "The wild curve from the overfitting lesson, with some very large weights." },
      { try: "Raise ridge to 0.001.", set: { kind: "ridge", log: -3 }, see: "Still degree 12, but calm. The error on seen points went up a little, and on new points it went down. That is the trade." },
      { try: "Switch to lasso at 0.01.", set: { kind: "lasso", log: -2 }, see: "Most weights are now exactly zero. Lasso has chosen which powers matter, so you can read the model." },
      { try: "Overdo it.", set: { kind: "ridge", log: 1 }, see: "The penalty outweighs the data and the curve goes flat. You have regularized your way back to underfitting." },
    ],
    hood: ["The constant $w_0$ is not penalised. It only sets the height, and pulling it towards zero would just shift every prediction. For the same reason, features should be on similar scales before you apply a penalty. Otherwise a feature measured in kilometres pays a thousand times more than one in metres."],
    code: "from sklearn.linear_model import Ridge, Lasso\n\nRidge(alpha=0.01).fit(X, y)\nLasso(alpha=0.01).fit(X, y)\n\n# in deep learning it lives in the optimizer\ntorch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=0.01)",
    practice: ["Geneticists use lasso to pick a handful of genes out of twenty thousand. Practically every large language model is trained with weight decay. Dropout, data augmentation and early stopping are regularization too: anything that stops the model from memorising."],
    quiz: [
      { q: "You have 5,000 features and suspect that about 20 matter. Which penalty?", options: ["Ridge", "Lasso"], answer: 1, why: "Lasso sets the useless ones to exactly zero." },
      { q: "How do you choose λ?", options: ["By the training error", "By the validation error", "It is always 0.01"], answer: 1, why: "The training error always prefers λ = 0." },
    ],
    deeper: ["Both penalties are beliefs in disguise. Ridge is what you get if you believed, before seeing any data, that weights follow a bell curve around zero. Lasso corresponds to a sharp peak at zero with heavier tails: “probably nothing, but if something, then maybe a lot”. Regularized fitting finds the most probable weights given both the belief and the data."],
  },
  {
    slug: "nearest-neighbours", title: "K-nearest neighbours", minutes: 7, needs: ["what-is-machine-learning"], also: ["knn", "nearest neighbors", "vector search", "instance based"],
    summary: "Classify a point by asking who lives nearby, with no training at all.",
    intuition: [
      "You want to know whether a restaurant is any good. You ask the five people whose taste is most like yours. No theory of restaurants needed.",
      "K-nearest neighbours does just that. Keep all the examples. When something new arrives, find the $k$ most similar ones and go with the majority.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "New point" }, { t: "Measure the distance", s: "to every example", tone: "neg" }, { t: "Take the k closest", tone: "pos" }, { t: "Vote", tone: "goal" }] }, say: "There is no learning step. All the work happens when you ask." },
    ],
    maths: [
      { say: "Similar means close. The usual distance is the straight line:", tex: "d(\\mathbf{a},\\mathbf{b}) = \\sqrt{\\textstyle\\sum_i(a_i-b_i)^2}" },
      { say: "The chance of a class is the share of neighbours that belong to it:", tex: "p(\\text{orange}) = \\frac{1}{k}\\sum_{i\\in\\text{nearest }k} y_i" },
    ],
    bench: "Drag the white point around and change how many neighbours vote.",
    experiments: [
      { try: "Let only one neighbour decide.", set: { k: 1, shape: "moons", noise: 0.25 }, see: "100% on the points it has seen, of course: each is its own nearest neighbour. The map is full of little islands around noisy points." },
      { try: "Ask 15.", set: { k: 15, shape: "moons", noise: 0.25 }, see: "The islands are gone and it does better on new points. A larger k means less variance and more bias." },
      { try: "Ask all 79.", set: { k: 79, shape: "moons", noise: 0.25 }, see: "Now everybody votes about everything, and place no longer matters. That is as bad as asking nobody." },
    ],
    hood: ["Asking a new question means comparing with every example. With a billion examples that is too slow, so real systems build an index that skips almost all of them and accepts a small risk of missing the very best match. Such **approximate nearest neighbour** indexes sit at the heart of every vector database."],
    code: "distance = np.linalg.norm(X_train - x, axis=1)\nnearest = np.argsort(distance)[:k]\nprediction = y_train[nearest].mean() > 0.5",
    practice: ["On raw data it is rarely the best choice today. On **embeddings** it is everywhere: image search, “more like this”, and finding the documents a chatbot should read before it answers."],
    quiz: [
      { q: "What does KNN do during training?", options: ["Adjusts its weights", "Nothing except store the data"], answer: 1, why: "Training is free. Answering is expensive. Most other models are the other way round." },
      { q: "One feature is age (0 to 100), another is income (0 to 10,000,000). What happens?", options: ["Income decides everything", "Both count equally"], answer: 0, why: "Distances are dominated by the largest numbers. Rescale the features first." },
    ],
    deeper: ["In many dimensions, distance stops working. For random points in 1,000 dimensions, the nearest and the farthest are almost equally far away. This is the **curse of dimensionality**. KNN survives on embeddings only because real data does not fill its space: it lies on a much thinner surface inside it."],
  },
  {
    slug: "decision-trees", title: "Decision trees", minutes: 9, needs: ["what-is-machine-learning"], also: ["gini", "information gain", "entropy", "if-then rules", "interpretable"],
    summary: "Play twenty questions with your data and see how each question cuts the world in two.",
    intuition: [
      "Is it an animal? Does it live in water? Twenty questions works because each good question throws away half of what is left.",
      "A decision tree learns such questions from data. It tries every possible question, keeps the one that separates the classes best, and starts again on each side.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Mixed box" }, { t: "Best question", s: "x above 0.2?", tone: "neg" }, { t: "Two purer boxes", tone: "pos" }, { t: "Repeat in each", tone: "goal" }] }, say: "Every question looks at one feature at a time, so every cut is straight across or straight down." },
    ],
    maths: [
      { say: "How mixed is a box in which a share $p$ is orange? The **Gini impurity** is zero for a pure box and largest at half and half:", tex: "G = 2p(1-p)" },
      { say: "A question is worth how much mixing it removes, weighing the two sides by their number of points:", tex: "\\text{gain} = G - \\frac{n_L}{n}G_L - \\frac{n_R}{n}G_R" },
    ],
    bench: "Above: how the questions cut up the plane. Below: the same questions as a tree.",
    experiments: [
      { try: "Ask only one question.", set: { depth: 1, leaf: 1, shape: "moons", noise: 0.14 }, see: "The single most useful cut there is. For many problems this alone is a decent start." },
      { try: "Allow eight in a row, on noisy data.", set: { depth: 8, leaf: 1, shape: "moons", noise: 0.25 }, see: "Perfect or nearly so on points it has seen, but with thin slivers cut around single noisy points. It does clearly worse on new ones." },
      { try: "Same depth, but at least 8 points per box.", set: { depth: 8, leaf: 8, shape: "moons", noise: 0.25 }, see: "The slivers disappear. Refusing to make rules about a few points is regularization for trees." },
      { try: "Give it the four corners.", set: { depth: 2, leaf: 1, shape: "xor", noise: 0.02 }, see: "Two questions would be enough: right or left, then above or below. The tree fails anyway. No first question helps by itself, so it wastes that one on noise. Raise the depth and it recovers." },
    ],
    hood: ["The tree is **greedy**: it takes the best question now and never goes back. Finding the best possible tree is an extremely hard problem, and greedy is good enough. Sorting the values once lets it try every threshold for a feature in a single sweep."],
    code: "from sklearn.tree import DecisionTreeClassifier, export_text\n\ntree = DecisionTreeClassifier(max_depth=3, min_samples_leaf=8).fit(X, y)\nprint(export_text(tree))      # rules you can read out loud",
    practice: ["Hospitals like small trees, because a nurse can follow one on paper. Trees do not care about the scale of features, cope with missing values, and can be explained to a customer. On their own they are rarely the most accurate, which brings us to forests."],
    quiz: [
      { q: "The true border runs diagonally. What will a tree draw?", options: ["A diagonal line", "A staircase"], answer: 1, why: "It can only cut along one feature at a time, so it approximates a slope with steps." },
      { q: "Which box has the highest impurity?", options: ["10 orange, 0 blue", "5 orange, 5 blue", "9 orange, 1 blue"], answer: 1, why: "Half and half is as mixed as it gets: 2 × 0.5 × 0.5 = 0.5." },
    ],
    deeper: ["Instead of Gini you can use **entropy**, the average number of yes-or-no questions still needed to name the class. The gain is then the information, in bits, that a question gives you. In practice the two almost always choose the same cut."],
  },
  {
    slug: "random-forests", title: "Random forests", minutes: 8, needs: ["decision-trees", "bias-variance"], also: ["ensemble", "bagging", "gradient boosting", "xgboost"],
    summary: "Add shaky trees one by one and watch their vote become steady.",
    intuition: [
      "Ask one person to guess the weight of an ox and they may be far off. Ask 800 and average the guesses, and you will be astonishingly close. It works if they guess **independently**, so that their mistakes point in different directions.",
      "One deep tree is a shaky guesser. A forest grows many, makes sure they differ, and lets them vote.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Your data" }, { t: "Shuffled copies", s: "drawn with repeats", tone: "neg" }, { t: "A tree on each", s: "seeing random features", tone: "pos" }, { t: "Vote", tone: "goal" }] }, say: "Two sources of randomness keep the trees from all making the same mistake." },
    ],
    maths: [
      { say: "Average $B$ trees that each have variance $\\sigma^2$ and are correlated by $\\rho$:", tex: "\\text{variance} = \\rho\\,\\sigma^2 + \\frac{1-\\rho}{B}\\,\\sigma^2" },
      { say: "More trees remove the second part but never the first. So the art is in making trees **different**, not just many." , tex: "B\\to\\infty \\ \\Rightarrow\\ \\text{variance} \\to \\rho\\,\\sigma^2" },
    ],
    bench: "The large map is the vote. The small ones are the trees' own opinions.",
    experiments: [
      { try: "Look at one tree.", set: { trees: 1, depth: 8, noise: 0.22, shape: "moons" }, see: "Stripes and blocks that come from the luck of its sample." },
      { try: "Let 60 vote.", set: { trees: 60, depth: 8, noise: 0.22, shape: "moons" }, see: "The border is smooth, although every tree in it is made of straight cuts. The curve below climbs quickly and then levels off." },
      { try: "Use 60 trees that may ask only one question.", set: { trees: 60, depth: 1, noise: 0.22, shape: "xor" }, see: "On the four corners this is hopeless. Every tree has the same blind spot, and voting cannot remove a mistake that everybody shares." },
    ],
    hood: ["Each tree is trained on a sample drawn with repeats, so it never sees about a third of the points. You can test it on those. This **out-of-bag** score gives you a free validation set."],
    code: "from sklearn.ensemble import RandomForestClassifier\n\nforest = RandomForestClassifier(n_estimators=300, oob_score=True).fit(X, y)\nforest.oob_score_            # honest accuracy, no split needed\nforest.feature_importances_  # what it relied on",
    practice: ["For ordinary tables of data (loans, sales, patient records) forests and their cousin **gradient boosting** still beat neural networks more often than not, with far less tuning. XGBoost and LightGBM win a large share of data competitions."],
    quiz: [
      { q: "Will adding ever more trees make a forest overfit?", options: ["Yes, quickly", "No, it just stops improving"], answer: 1, why: "More voters only steady the vote. Depth and noise can cause overfitting, the number of trees does not." },
      { q: "All trees are trained on the same data with the same settings and no randomness. What does the vote add?", options: ["A lot", "Nothing"], answer: 1, why: "They would be identical. Voting needs disagreement." },
    ],
    deeper: ["Boosting takes the opposite route. A forest averages strong, jumpy trees to reduce variance. **Boosting** adds weak, stiff trees one after another, each trained on what the previous ones got wrong, to reduce bias. It is gradient descent in disguise: every new tree is one step down the slope of the loss."],
  },
  {
    slug: "support-vector-machines", title: "Support vector machines", minutes: 10, needs: ["logistic-regression", "vectors"], also: ["svm", "margin", "kernel trick", "hinge loss", "support vectors"],
    summary: "Find the widest street between two crowds, then bend space so that a straight street fits.",
    intuition: [
      "Two villages, and you must build a road between them. Many roads would do. The safest is the one with the most open space on both sides.",
      "A support vector machine looks for that widest street. Only the houses right at the kerb matter. Those are the **support vectors**. Move any other house and the road stays where it is.",
    ],
    picture: [
      { d: { kind: "curve", x: [-3, 3], y: [-2, 2], lines: [{ f: (x) => 0.6 * x + 0.9, name: "kerb", tone: "neg", dash: true }, { f: (x) => 0.6 * x, name: "middle", tone: "goal" }, { f: (x) => 0.6 * x - 0.9, name: "kerb", tone: "pos", dash: true }] }, say: "The line in the middle decides. The dashed kerbs touch the nearest points of each class." },
      { d: { kind: "flow", nodes: [{ t: "Cannot be split by a line", tone: "neg" }, { t: "Add new features", s: "such as x² and y²" }, { t: "Now it can", tone: "goal" }] }, say: "If no straight street exists, move the points somewhere it does." },
    ],
    maths: [
      { say: "With labels $y=\\pm1$, demand that every point lies on its own side, beyond the kerb:", tex: "y_i(\\mathbf{w}\\cdot\\mathbf{x}_i+b)\\ge 1" },
      { say: "The street is $2/\\lVert\\mathbf{w}\\rVert$ wide, so a small $\\mathbf{w}$ means a wide street. Points that break the rule pay a penalty set by $C$:", tex: "\\min_{\\mathbf{w},b}\\ \\tfrac12\\lVert\\mathbf{w}\\rVert^2 + C\\sum_i\\max\\big(0,\\,1-y_i(\\mathbf{w}\\cdot\\mathbf{x}_i+b)\\big)" },
      { say: "The solution uses the data only through dot products. Replace the dot product by a **kernel** and you work in a richer space without ever going there:", tex: "\\mathbf{x}\\cdot\\mathbf{z} \\ \\longrightarrow\\ K(\\mathbf{x},\\mathbf{z}) = e^{-\\gamma\\lVert\\mathbf{x}-\\mathbf{z}\\rVert^2}" },
    ],
    bench: "Points with a lime ring hold the street in place. You can move the larger blue one.",
    experiments: [
      { try: "Put the loose blue point deep in its own side, then drag it around there.", set: { shape: "blobs", squared: false, log: 1, x: -0.9, y: -0.6 }, see: "Nothing changes. It is not at the kerb, so it has no say." },
      { try: "Now push it into the middle of the street, with strict C.", set: { shape: "blobs", squared: false, log: 3, x: 0.15, y: 0.1 }, see: "One point squeezes the whole street narrow, because no mistake is tolerated." },
      { try: "Same point, but relax C.", set: { shape: "blobs", squared: false, log: -1, x: 0.15, y: 0.1 }, see: "Now it accepts one point on the wrong side in return for a wide street. That usually does better on new data." },
      { try: "Take the ring, and square the coordinates.", set: { shape: "circle", squared: true, log: 1.5, x: 0.1, y: 0.75 }, see: "A ring around a centre becomes “small $x^2+y^2$ against large”, which a straight line can split. Seen from the original space, the line is a closed curve." },
    ],
    hood: ["Squaring gave us two new features. A Gaussian kernel corresponds to infinitely many, and you never compute any of them: only $K(\\mathbf{x},\\mathbf{z})$ for each pair of points. The price is a table of all pairs, which is why kernel machines get into trouble beyond some tens of thousands of examples."],
    code: "from sklearn.svm import SVC\n\nmodel = SVC(kernel=\"rbf\", C=1.0, gamma=\"scale\").fit(X, y)\nlen(model.support_vectors_)   # how many points it had to remember",
    practice: ["Before deep learning, SVMs led in handwriting, face detection and text sorting. They remain a good choice for small data sets with many features, for example in biology."],
    quiz: [
      { q: "You delete all points that are not support vectors and train again. What happens?", options: ["The line moves", "The line stays exactly the same"], answer: 1, why: "Only the points at or inside the kerb shape the solution." },
      { q: "A very large C means…", options: ["mistakes are cheap, so the street is wide", "mistakes are expensive, so the street may be narrow"], answer: 1, why: "A strict teacher allows no exceptions and ends up with a fragile rule." },
    ],
    deeper: ["Kernels and neural networks solve the same problem: make data separable by a straight cut in some better space. A kernel fixes that space in advance. A network **learns** it. The last layer of a network is just a linear classifier. Everything before it is a machine for building features."],
  },
  {
    slug: "k-means", title: "K-means clustering", minutes: 8, needs: ["supervised-unsupervised"], also: ["clustering", "centroids", "elbow method", "vector quantization", "codebook"],
    summary: "Two dull steps, repeated, find groups that nobody pointed out.",
    intuition: [
      "Five ice-cream vans park on a beach. Everyone walks to the nearest van. Each van then moves to the middle of its customers. Now some people are closer to a different van, so they switch. Repeat until no van moves.",
      "That is all of k-means. Nobody told it where the crowds were.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Place k centres" }, { t: "Join the nearest", s: "every point", tone: "neg" }, { t: "Move to the middle", s: "every centre", tone: "pos" }, { t: "Settled", tone: "goal" }], back: "repeat until nothing moves" }, say: "Both steps can only lower the total distance, so it must come to rest." },
    ],
    maths: [
      { say: "The quantity being minimised is the squared distance of every point to its own centre:", tex: "J = \\sum_i \\lVert \\mathbf{x}_i - \\boldsymbol\\mu_{c(i)}\\rVert^2" },
      { say: "Joining the nearest centre lowers $J$ for fixed centres:", tex: "c(i) = \\arg\\min_k \\lVert\\mathbf{x}_i-\\boldsymbol\\mu_k\\rVert" },
      { say: "Moving to the mean lowers $J$ for fixed groups:", tex: "\\boldsymbol\\mu_k = \\text{mean of the points in group } k" },
    ],
    bench: "Crosses are the centres. Step through it slowly the first time.",
    experiments: [
      { try: "Go one step at a time.", set: { k: 5, seed: 1, playing: false }, see: "Colour, move, colour, move. Most of the improvement comes in the first two or three rounds." },
      { try: "Try other starting positions with the same k.", set: { k: 5, seed: 4, playing: true }, see: "Some starts end in a poor arrangement, with two centres in one crowd and one centre shared by two crowds. It is a **local minimum**. The remedy is simple: start several times and keep the best." },
      { try: "Ask for two groups where there are five.", set: { k: 2, seed: 1, playing: true }, see: "It gives you two without complaint. It never tells you that your k was wrong." },
    ],
    hood: ["A good start matters more than anything else. **K-means++** picks the first centre at random and each further one far from those already chosen. To choose k, plot $J$ against k and look for the bend where more groups stop paying off. Often there is no clear bend, and then the honest answer is that there are no clear groups."],
    code: "for _ in range(20):\n    d = np.linalg.norm(X[:, None] - centres[None], axis=2)   # every point to every centre\n    group = d.argmin(axis=1)\n    centres = np.array([X[group == k].mean(axis=0) for k in range(K)])",
    practice: ["Reduce a photo to 16 colours by clustering its pixels, and you have compressed it. The same idea shrinks vector databases: store the number of the nearest centre in place of the full vector. Audio and image models use it to turn sound and pictures into “words”."],
    quiz: [
      { q: "Data forms a small ring inside a large ring. Will k-means with k = 2 separate them?", options: ["Yes", "No, it will cut through both"], answer: 1, why: "It splits space with straight borders halfway between centres. Both rings have the same middle." },
      { q: "Does J always fall when you increase k?", options: ["Yes, down to zero with one centre per point", "No, it has a best k"], answer: 0, why: "That is why J alone cannot choose k for you." },
    ],
    deeper: ["K-means assumes round groups of similar size, and each point belongs wholly to one. A **Gaussian mixture** relaxes both: groups may be stretched, and a point can be 70% in one and 30% in another. It is fitted by the same two steps, in a softer form called expectation–maximisation."],
  },
  {
    slug: "dimensionality-reduction", title: "Dimensionality reduction", minutes: 15, needs: ["matrices", "supervised-unsupervised"], also: ["pca", "principal component analysis", "singular value decomposition", "svd", "t-sne", "umap", "compression"],
    summary: "Turn a line until it loses as little as possible, then rebuild a picture from five numbers.",
    intuition: [
      "Photograph a bicycle from the side and you recognise it at once. From the front you see a thin line. Both pictures flatten three dimensions to two, but one of them keeps what matters.",
      "**Principal component analysis** finds the best side to look from. It looks for the direction in which the data differ most, then the next best one at a right angle to it, and so on. Keep the first few and drop the rest.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "784 pixels", s: "one drawing" }, { t: "5 numbers", s: "how far along each direction", tone: "goal" }, { t: "784 pixels", s: "rebuilt, almost the same" }] }, say: "Pixels depend on each other: if one is part of a stroke, its neighbours probably are too. That is why a few well chosen numbers can stand for hundreds." },
    ],
    maths: [
      { say: "Subtract the mean, then measure how the features vary together:", tex: "C = \\frac1n\\sum_i (x_i-\\mu)(x_i-\\mu)^\\top" },
      { say: "The spread along a direction $u$ of length 1, and the best such direction:", tex: "\\text{spread}(u) = u^\\top C u \\qquad C\\,u_1 = \\lambda_1 u_1" },
      { say: "$u_1$ is the **eigenvector** with the largest eigenvalue $\\lambda_1$. To shorten a point, keep its coordinates along the first $k$ directions. To rebuild it, add them up again:", tex: "z_j = u_j^\\top(x-\\mu) \\qquad \\hat{x} = \\mu + \\sum_{j=1}^{k} z_j u_j" },
    ],
    bench: "Above, turn the green line. Below, a drawing it has never seen, rebuilt from a few numbers.",
    experiments: [
      { try: "Put the line the wrong way.", set: { angle: 125, thin: 0.25 }, see: "The orange lines are long, and only about 6% of the spread is left. Points that were far apart land on top of each other." },
      { try: "Turn it until the orange lines are shortest. Then press “Find the best line”.", set: { angle: 35, thin: 0.25 }, see: "About 94% of the spread survives in a single number per point. The longest spread and the shortest orange lines always belong to the same direction." },
      { try: "Make the cloud round.", set: { angle: 35, thin: 1 }, see: "Now no direction is much better than another, and any line loses about half. PCA helps only if the features depend on each other." },
      { try: "Rebuild the drawing from 5 numbers, then drag the slider to 40.", set: { k: 5, pic: 1 }, see: "Five numbers give a blurred shape. With 40, the drawing is clear. Each direction is itself a picture, with strokes to add in orange and to remove in blue." },
    ],
    hood: ["In practice nobody computes $C$ for thousands of features. The **singular value decomposition** of the data matrix gives the same directions more accurately. When there are fewer examples than features, as with these drawings, it is faster to work with the table of products between examples. The bench does that."],
    code: "from sklearn.decomposition import PCA\n\npca = PCA(n_components=5).fit(X)\nz = pca.transform(X_new)              # 5 numbers per row\nX_back = pca.inverse_transform(z)\nprint(pca.explained_variance_ratio_.sum())",
    practice: ["PCA is a good first look at any data set: plot the first two components and see whether groups appear. It also speeds up methods that suffer from many features, such as nearest neighbours. Scale the features first. Otherwise the one measured in the largest units wins."],
    quiz: [
      { q: "Two features always have the same value. How many components keep everything?", options: ["1", "2"], answer: 0, why: "All points lie on one line, so one number says where." },
      { q: "PCA keeps 95% of the spread. Has it kept what you need to tell two classes apart?", options: ["Yes, nearly all of it", "Not necessarily"], answer: 1, why: "PCA never sees the labels. The difference that matters to you may lie in the 5% it dropped." },
    ],
    deeper: ["PCA can only cut straight. **t-SNE** and **UMAP** bend: they try to keep neighbours together and make striking maps, but distances between far-away groups in them mean little. An **autoencoder** is the neural version, and with linear layers it finds the same plane as PCA."],
  },
  {
    slug: "reinforcement-learning", title: "Reinforcement learning", minutes: 12, needs: ["what-is-machine-learning", "probability"], also: ["q-learning", "reward", "policy", "exploration", "bellman equation", "agent"],
    summary: "Drop a robot into a maze with no map, give it only rewards, and watch the good news travel backwards.",
    intuition: [
      "Nobody explains to a toddler how to walk. They try, fall, and try again. There are no right answers to copy, only results.",
      "The hard part is that the result comes late. You lose a chess game on move 40, but the mistake was on move 12. Reinforcement learning is about passing credit and blame **back in time**.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Where am I?", s: "state" }, { t: "Do something", s: "action", tone: "neg" }, { t: "How did it go?", s: "reward", tone: "pos" }, { t: "Update what I expect", tone: "goal" }], back: "from the new place" }, say: "The agent learns a value for every action in every place: how much reward to expect from here on." },
    ],
    maths: [
      { say: "A reward later is worth less than a reward now. Each step of delay multiplies it by $\\gamma$:", tex: "G = r_1 + \\gamma r_2 + \\gamma^2 r_3 + \\dots" },
      { say: "The **Bellman equation**: an action is worth its reward plus the best you can do from where it takes you:", tex: "Q(s,a) = r + \\gamma\\max_{a'}Q(s',a')" },
      { say: "Q-learning nudges its estimate a little towards that after every single step:", tex: "Q(s,a) \\leftarrow Q(s,a) + \\alpha\\big[\\,r + \\gamma\\max_{a'}Q(s',a') - Q(s,a)\\,\\big]" },
    ],
    bench: "The robot starts at the bottom left. Colour shows how promising it thinks a square is.",
    experiments: [
      { try: "Watch the first attempts at walking speed.", set: { eps: 0.15, lr: 0.4, gamma: 0.95, speed: "slow", playing: true }, see: "At first it wanders. When it stumbles on the goal, only the last square learns something. Next time, the square before that. Value seeps backwards." },
      { try: "Speed it up.", set: { eps: 0.15, lr: 0.4, gamma: 0.95, speed: "fast", playing: true }, see: "Within a few hundred attempts there are arrows leading all the way. The reward keeps dipping now and then because it still tries something random 15% of the time." },
      { try: "Make it care only about the near future.", set: { eps: 0.15, lr: 0.4, gamma: 0.3, speed: "fast", playing: true }, see: "The goal is ten steps away, and with γ = 0.3 its reward has faded to almost nothing at the start. Far squares see only the cost of moving." },
      { try: "Let it act at random all the time.", set: { eps: 1, lr: 0.4, gamma: 0.95, speed: "fast", playing: true }, see: "It scores terribly, and yet the arrows are right. Q-learning can learn the best behaviour while behaving badly. That property is called **off-policy** learning." },
    ],
    hood: [
      "**Explore or exploit?** Always taking the best-known action means never finding a better one. Always exploring means never using what you know. Most systems start curious and become more settled over time.",
      "A table works for 35 squares. Chess has more positions than there are atoms on Earth. So the table is replaced by a neural network that estimates $Q$ for positions it has never seen. That is deep reinforcement learning.",
    ],
    code: "if random() < epsilon:\n    action = random_action()\nelse:\n    action = Q[state].argmax()\n\nnext_state, reward, done = env.step(action)\ntarget = reward + (0 if done else gamma * Q[next_state].max())\nQ[state, action] += alpha * (target - Q[state, action])",
    practice: ["AlphaGo became the best Go player in the world partly by playing against itself. The same family of ideas cools data centres, steers robots and turns a raw language model into a helpful assistant, which you will meet under RLHF."],
    quiz: [
      { q: "A cleaning robot gets a point for every bit of dirt it picks up. What might it learn?", options: ["To keep the house clean", "To spill dirt and pick it up again"], answer: 1, why: "You get what you reward, not what you meant. This is **reward hacking**, and it is a serious problem in practice." },
      { q: "What does a γ close to 1 mean?", options: ["The agent is patient", "The agent is greedy"], answer: 0, why: "Rewards far in the future count almost fully." },
    ],
    deeper: ["Q-learning learns values and derives behaviour from them. **Policy gradient** methods adjust the behaviour directly: make actions that led to good outcomes more likely. They cope with continuous actions such as steering angles, but they are noisy. **Actor–critic** methods combine the two, and PPO, long the standard for training chatbots on human preferences, is one of them."],
  },
];
