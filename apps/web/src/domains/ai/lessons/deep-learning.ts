import type { Lesson } from "../../types.ts";

const relu = (x: number) => Math.max(0, x);

export const deepLearning: Lesson[] = [
  {
    slug: "perceptron", title: "The perceptron", minutes: 10, also: ["artificial neuron", "biological neuron", "weights and bias", "linear separability", "xor problem"],
    summary: "Build one artificial neuron, teach it to decide, and find the simple question it can never answer.",
    intuition: [
      "Should you go to the party? You go if enough of the right friends are going. Some friends count for more than others. Some even count against. If the total passes your limit, you go.",
      "A real nerve cell does something loosely similar. It collects signals from other cells, some exciting and some calming, and **fires** if the total is strong enough. In 1958 Frank Rosenblatt turned that cartoon of a neuron into a learning machine. A real neuron is vastly more complicated, so take “inspired by the brain” with a grain of salt.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Inputs", s: "who is going" }, { t: "× weights", s: "how much each counts", tone: "neg" }, { t: "Add up + bias", tone: "pos" }, { t: "Above zero?", s: "fire", tone: "goal" }] }, say: "**Weights** say how much each input counts. The **bias** says how easily you are persuaded in general." },
    ],
    maths: [
      { say: "The sum is a dot product plus a bias:", tex: "z = w_1x_1 + w_2x_2 + b = \\mathbf{w}\\cdot\\mathbf{x} + b" },
      { say: "It fires if the sum is positive:", tex: "\\hat y = \\begin{cases}1 & z > 0\\\\ 0 & \\text{otherwise}\\end{cases}" },
      { say: "The learning rule: if the answer is right, do nothing. If it is wrong, move each weight towards the right answer, in proportion to its input:", tex: "w_i \\leftarrow w_i + \\eta\\,(y-\\hat y)\\,x_i" },
    ],
    bench: "Left: the neuron looking at one case. Right: all four cases. Set the weights so that every dot lies on ground of its own colour.",
    experiments: [
      { try: "Teach it “go only if both go”.", set: { gate: "and", w1: 0.4, w2: -0.6, b: 0.1, i: 0, playing: true }, see: "After a handful of corrections it has all four right. It only changes when it makes a mistake." },
      { try: "Teach it “at least one”.", set: { gate: "or", w1: 0.4, w2: -0.6, b: 0.1, i: 0, playing: true }, see: "Same neuron, same rule, a different line." },
      { try: "Now “exactly one, but not both”.", set: { gate: "xor", w1: 0.4, w2: -0.6, b: 0.1, i: 0, playing: true }, see: "It never settles. Try it by hand if you like. The two orange dots sit on opposite corners, and one straight line cannot fence them off from the two blue ones." },
    ],
    hood: ["That last failure is called the **XOR problem**. In 1969 a famous book proved it, and interest in neural networks faded for years. The way out was known in principle: use more than one layer. What was missing was a way to train the layers in between. That way is backpropagation."],
    code: "for x, y in data:\n    guess = 1 if w @ x + b > 0 else 0\n    w += lr * (y - guess) * x\n    b += lr * (y - guess)",
    practice: ["You will rarely see a lone perceptron at work. But the sum inside it, $\\mathbf{w}\\cdot\\mathbf{x}+b$, sits in every unit of every network, billions of times over."],
    quiz: [
      { q: "A weight is strongly negative. What does its input do?", options: ["Nothing", "Argues against firing"], answer: 1, why: "When that input is on, it pulls the sum down." },
      { q: "What does the bias do to the border line?", options: ["Turns it", "Shifts it without turning it"], answer: 1, why: "The weights set the direction, the bias sets the position." },
    ],
    deeper: ["Rosenblatt's rule comes with a proof: if a separating line exists, it will be found after a finite number of mistakes. If the widest possible margin is $\\gamma$ and the points lie within radius $R$, there are at most $(R/\\gamma)^2$ mistakes, no matter how many points or dimensions there are."],
  },
  {
    slug: "neural-networks", title: "Neural networks", minutes: 15, also: ["forward propagation", "layers", "hidden layer", "multilayer perceptron", "mlp", "neurons and layers"],
    summary: "Open up a working network, change any of its thirteen numbers, and watch the answer move.",
    intuition: [
      "One neuron draws one straight line. That is not much. But put three side by side, and let a fourth neuron look at **their** answers and not at the raw input. Now it can say “above the first line, but below the second”.",
      "That is a layer. Each layer describes the world a little better for the next one. In a network that looks at photos, the first layers see edges, later ones see shapes, and the last ones see faces. Nobody tells them to.",
    ],
    picture: [
      { d: { kind: "net", layers: [{ n: 2, name: "input" }, { n: 3, name: "hidden layer" }, { n: 1, name: "output" }] }, say: "Every line is a weight. Every unit adds up what arrives, adds its bias and bends the result. Hidden layers are called hidden simply because you see neither their input nor their output from outside." },
      { d: { kind: "flow", nodes: [{ t: "$\\mathbf{x}$" }, { t: "$W_1\\mathbf{x}+\\mathbf{b}_1$", s: "mix", tone: "neg" }, { t: "bend", tone: "pos" }, { t: "$W_2\\mathbf{h}+\\mathbf{b}_2$", s: "mix again", tone: "neg" }, { t: "answer", tone: "goal" }] }, say: "Running from left to right is called **forward propagation**. It is mix, bend, mix, bend." },
    ],
    maths: [
      { say: "A whole layer at once is a matrix times a vector, then a bend $\\phi$ applied to each number:", tex: "\\mathbf{h} = \\phi(W_1\\mathbf{x} + \\mathbf{b}_1)" },
      { say: "The output layer mixes the hidden units, and a sigmoid turns the result into a chance:", tex: "p = \\sigma(W_2\\mathbf{h} + b_2)" },
      { say: "Count the parameters of this one: 2 × 3 weights, 3 biases, 3 × 1 weights and 1 bias.", tex: "6 + 3 + 3 + 1 = 13" },
    ],
    bench: "Tap any line or unit to change its number. Drag the white dot to feed in a different input.",
    experiments: [
      { try: "Watch the signals run forward.", set: { view: "forward", reveal: 0, playing: true }, see: "First the three hidden units get their values, and only then can the output work out its own." },
      { try: "Load a hand-made solution to “exactly one corner pair”.", set: { act: "tanh", w0: 3, w1: 3, w2: -3, w3: -3, w4: 0, w5: 0, w6: 4, w7: 4, w8: 0, w9: -2, w10: -2, w11: 0, w12: 4, view: "forward", reveal: 99, x: 0.6, y: 0.6 }, see: "This is the XOR problem that beat the perceptron. Unit 1 watches the top right corner and unit 2 the bottom left. The output says orange if either one fires. Two lines and a combination get about nine in ten right. It only slips on dots close to the middle, where the corners meet." },
      { try: "Take the bend away from that solution.", set: { act: "linear", w0: 3, w1: 3, w2: -3, w3: -3, w4: 0, w5: 0, w6: 4, w7: 4, w8: 0, w9: -2, w10: -2, w11: 0, w12: 4, train: false, view: "forward", reveal: 99 }, see: "The pattern is gone and one colour covers everything. Without the bend, the two units cancel out exactly. And whatever weights you try, you will only ever get one straight split: without the bend, two layers are no better than one." },
      { try: "Start from scratch and let it learn the dots.", set: { w0: -0.8, w1: 0.4, w2: 0.3, w3: -0.3, w4: 0.9, w5: 0.1, w6: 0.4, w7: -0.8, w8: -1, w9: 0, w10: 0, w11: 0, w12: 0, act: "tanh", train: true, reveal: 99, view: "forward" }, see: "Watch the small maps. The hidden units turn and slide until their three views, taken together, are enough to answer. They invent a solution of their own, usually not the tidy one from before." },
      { try: "Turn the signals round.", set: { view: "backward", reveal: 0, playing: true, train: false, x: 0.35, y: -0.15, target: 1 }, see: "Now the numbers say who is to blame for the error. They start at the output and spread backwards. How that works is the subject of the backpropagation lesson." },
    ],
    hood: ["In real code nobody loops over units. A layer is one matrix multiplication, and a batch of 256 inputs is multiplied in a single call. GPUs are built for that. A layer with 4,096 inputs and 4,096 units has almost 17 million weights and takes a few millionths of a second."],
    code: "import torch.nn as nn\n\nmodel = nn.Sequential(\n    nn.Linear(2, 3),    # 2 x 3 weights and 3 biases\n    nn.Tanh(),\n    nn.Linear(3, 1),    # 3 weights and 1 bias\n)\nsum(p.numel() for p in model.parameters())   # 13",
    practice: ["Everything after this lesson is a variation. Convolutional networks share weights across an image. Transformers let the units look at each other. Underneath it is still mix and bend."],
    quiz: [
      { q: "A network has layers of 10, 20 and 5 units. How many weights, not counting biases?", options: ["35", "300", "1,000"], answer: 1, why: "10 × 20 + 20 × 5 = 300." },
      { q: "Two hidden units always produce the same value. What can you say?", options: ["The network is twice as sure", "One of them is wasted"], answer: 1, why: "The next layer learns nothing from the second. This is what happens if you start with equal weights." },
    ],
    deeper: ["The **universal approximation theorem** says that a single hidden layer, if wide enough, can come as close as you like to any continuous function. It does not say how wide, or that training will find it. Depth is the practical answer: some functions that a deep network expresses with a few hundred units would need exponentially many in a single layer."],
  },
  {
    slug: "activation-functions", title: "Activation functions", minutes: 10, also: ["relu", "gelu", "sigmoid", "tanh", "vanishing gradient", "nonlinearity", "leaky relu", "swish", "silu", "swiglu", "softmax", "dying relu"],
    summary: "Swap the bend inside every unit and see what the network can and cannot draw.",
    intuition: [
      "Stack ten sheets of glass and you still look straight through. Only when one of them is curved do you get a lens. An activation function is the curve.",
      "Without it, a network of a hundred layers could draw only straight lines. With even the simplest bend, **a corner at zero**, it can draw anything.",
    ],
    picture: [
      { d: { kind: "curve", x: [-3, 3], y: [-1.2, 3], lines: [{ f: relu, name: "ReLU", tone: "pos" }, { f: Math.tanh, name: "tanh", tone: "neg" }, { f: (z) => 0.5 * z * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (z + 0.044715 * z ** 3))), name: "GELU", tone: "goal", dash: true }] }, say: "Tanh squeezes both ends. ReLU cuts off the negative side and leaves the rest alone. GELU is a ReLU with a rounded corner." },
    ],
    maths: [
      { say: "Why a bend is needed: two layers without one are just another single layer.", tex: "W_2(W_1\\mathbf{x}) = (W_2W_1)\\,\\mathbf{x}" },
      { say: "The most common one could hardly be simpler:", tex: "\\text{ReLU}(z) = \\max(0, z), \\qquad \\text{slope} = \\begin{cases}1 & z>0\\\\0 & z<0\\end{cases}" },
      { say: "The sigmoid's slope is never more than a quarter. After ten layers, little is left of a gradient:", tex: "\\sigma'(z) \\le \\tfrac14 \\quad\\Rightarrow\\quad \\left(\\tfrac14\\right)^{10} \\approx 0.000001" },
      { say: "The smooth relatives of ReLU let a little of the negative side through. **SiLU** (also Swish) and the gate used in many language models, **SwiGLU**:", tex: "\\text{SiLU}(x) = x\\,\\sigma(x), \\qquad \\text{SwiGLU}(\\mathbf{x}) = \\text{SiLU}(W_1\\mathbf{x})\\odot W_2\\mathbf{x}" },
    ],
    bench: "Left: one unit's bend and its slope. Right: the best copy of the dashed curve that a layer of such units can make.",
    experiments: [
      { try: "Use no activation at all, with 16 units.", set: { act: "linear", units: 16, z: 0.8, depth: 10 }, see: "A straight line. All sixteen units together cannot do better." },
      { try: "Switch to ReLU with few units, then more.", set: { act: "relu", units: 4, z: 0.8, depth: 10 }, see: "The copy is made of straight pieces that meet at corners. Every unit can add one. Raise the number and the pieces hug the curve." },
      { try: "Look at the slope of a sigmoid through 10 layers.", set: { act: "sigmoid", units: 6, z: 0, depth: 10 }, see: "Even at its steepest point, one millionth is left. Early layers of a deep sigmoid network learn next to nothing. That is the **vanishing gradient**, and it held the field back for years." },
      { try: "Take ReLU and drag z below zero.", set: { act: "relu", units: 6, z: -1.5, depth: 10 }, see: "The slope is exactly 0. If a unit lands there for every input, it never gets a gradient again. It is a **dead** ReLU." },
    ],
    hood: [
      "ReLU needs one comparison, while tanh needs an exponential. That sounds trivial, but it happens billions of times. ReLU also sets about half of its outputs to exactly zero, which makes the signals sparse. Today's language models mostly use GELU or SwiGLU, which multiplies two mixes together so that one acts as a gate for the other.",
      "A ReLU unit whose input is negative for all examples has slope 0 everywhere. It gets no blame and never learns again: a **dead** unit. A step that was too large is the usual cause. Leaky ReLU gives the negative side a small slope, and that is enough to bring it back.",
    ],
    code: "relu = lambda z: np.maximum(0, z)\ngelu = lambda z: 0.5 * z * (1 + np.tanh(np.sqrt(2/np.pi) * (z + 0.044715 * z**3)))",
    practice: ["A rule of thumb: ReLU or GELU in hidden layers, no activation at the end for predicting a quantity, a sigmoid for yes or no, and a softmax for choosing one out of many."],
    quiz: [
      { q: "You build a 50-layer network and forget the activations. What do you have?", options: ["A very powerful model", "A linear model that is slow to train"], answer: 1, why: "All the matrices collapse into a single one." },
      { q: "Why did ReLU make deep networks trainable?", options: ["Its slope is 1 wherever it is active, so gradients do not shrink", "Its output is always between 0 and 1"], answer: 0, why: "1 × 1 × 1 … stays 1. For the sigmoid it is a quarter times a quarter times a quarter." },
    ],
    deeper: ["A ReLU network is piecewise linear: it cuts its input space into flat regions, with a different linear function on each. The number of regions can grow exponentially with depth but only polynomially with width. That is a concrete reason why deep beats wide."],
  },
  {
    slug: "backpropagation", title: "Backpropagation", minutes: 13, also: ["computational graph", "autograd", "automatic differentiation", "reverse mode", "backward pass"],
    summary: "Send a mistake backwards through a calculation, one multiplication at a time, until every weight knows its share.",
    intuition: [
      "A factory ships a faulty phone. The last station looks at the fault and says: “That much is the fault of what I was handed.” It passes the complaint one station back. Each station works out its own share and passes on the rest.",
      "Nobody needs to understand the whole factory. **Each station only knows its own step.** That is why it works for a network with a hundred layers just as it does for the small graph on the bench.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Forward", s: "work out each value and keep it", tone: "neg" }, { t: "Loss", s: "one number", tone: "goal" }, { t: "Backward", s: "multiply by each local slope", tone: "pos" }, { t: "Update the weights" }], back: "millions of times" }, say: "A **computational graph** writes a formula as small steps joined by arrows. Go forward for values, backward for blame." },
    ],
    maths: [
      { say: "The calculation on the bench, as small steps:", tex: "m = wx,\\quad z = m+b,\\quad a=\\tanh z,\\quad L=(a-y)^2" },
      { say: "Start at the end and multiply local slopes on the way back:", tex: "\\frac{\\partial L}{\\partial a} = 2(a-y), \\qquad \\frac{\\partial L}{\\partial z} = \\frac{\\partial L}{\\partial a}\\,(1-a^2)" },
      { say: "Until you reach the weights:", tex: "\\frac{\\partial L}{\\partial w} = \\frac{\\partial L}{\\partial z}\\cdot x, \\qquad \\frac{\\partial L}{\\partial b} = \\frac{\\partial L}{\\partial z}" },
      { say: "For a whole layer it is the same thing with matrices. $\\boldsymbol\\delta$ is the blame at each unit:", tex: "\\boldsymbol\\delta_l = (W_{l+1}^\\top\\boldsymbol\\delta_{l+1})\\odot\\phi'(\\mathbf{z}_l), \\qquad \\frac{\\partial L}{\\partial W_l} = \\boldsymbol\\delta_l\\,\\mathbf{h}_{l-1}^\\top" },
    ],
    bench: "Press **One step** and go through it slowly. Blue numbers travel right, orange numbers travel left.",
    experiments: [
      { try: "Go through one full round by hand.", set: { x: 1.5, w: 0.8, b: -0.4, y: -0.5, at: 0, playing: false }, see: "Four steps forward, four back. After the last one, w and b move, and the next loss is smaller." },
      { try: "Let it run for a while.", set: { x: 1.5, w: 0.8, b: -0.4, y: -0.5, at: 0, playing: true }, see: "Each time round, the orange numbers get smaller, because there is less to complain about." },
      { try: "Set the input x to zero.", set: { x: 0, w: 0.8, b: -0.4, y: 0.5, at: 8, playing: false }, see: "The blame for w is zero. A weight whose input was silent had no part in the result, so it learns nothing this time. Only the bias does." },
      { try: "Push w and x so high that tanh saturates.", set: { x: 3, w: 2, b: 0, y: -0.5, at: 8, playing: false }, see: "The answer is badly wrong, and yet hardly any blame gets through: the slope of tanh is nearly zero out there. That is a vanishing gradient, up close." },
    ],
    hood: [
      "Look at what the backward pass needs: the values from the forward pass ($x$, $a$, $y$). So they all have to be kept in memory. That is why training takes several times more memory than using a model, and why you hit “out of memory” in training first.",
      "Every operation in PyTorch comes with a matching backward rule. When you compute, it quietly records the graph. When you call `.backward()`, it walks the graph in reverse.",
    ],
    code: "# one backward pass by hand\ndL_da = 2 * (a - y)\ndL_dz = dL_da * (1 - a**2)\ndL_dw = dL_dz * x\ndL_db = dL_dz\n\n# or let the library do it\nloss.backward()\nw.grad, b.grad",
    practice: ["You will probably never write backpropagation yourself. But knowing it explains most of what goes wrong: losses that turn into NaN, layers that do not learn, and why normalisation and skip connections help."],
    quiz: [
      { q: "A value is used in two places later on. What is its gradient?", options: ["The larger of the two that come back", "The sum of the two that come back"], answer: 1, why: "It influenced the loss by two routes, and both count." },
      { q: "How much more work is a backward pass than a forward pass?", options: ["About as much, up to two or three times", "As many times more as there are weights"], answer: 0, why: "That is the miracle. All gradients for the price of a few forward passes, however many weights there are." },
    ],
    deeper: ["Walking backwards is right when there are many inputs and a single output. With few inputs and many outputs, walking forwards is cheaper (**forward-mode** differentiation). To save memory you can throw away some of the stored values and compute them again when they are needed. This **gradient checkpointing** typically costs about a third more time and saves most of the memory."],
  },
  {
    slug: "optimizers", title: "Optimizers", minutes: 13, also: ["sgd", "momentum", "rmsprop", "adam", "adamw", "weight decay", "gradient descent variants", "learning rate schedule", "warmup", "cosine decay", "gradient clipping", "batch size"],
    summary: "Race five algorithms down the same landscape and learn why Adam became the default.",
    intuition: [
      "Plain gradient descent has no memory. At every step it asks “which way is down?” and forgets the answer. In a narrow valley that means bouncing from wall to wall.",
      "**Momentum** is a heavy ball: it keeps its direction, so sideways bounces cancel and forward progress adds up. **Adam** also keeps track of how steep each direction usually is and takes smaller steps where it is steep and larger ones where it is flat. Every weight gets its own step size.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "SGD", s: "the slope only" }, { t: "Momentum", s: "+ average of past slopes", tone: "neg" }, { t: "RMSprop", s: "÷ usual size of the slope", tone: "pos" }, { t: "Adam", s: "both", tone: "goal" }] }, say: "Each one fixes a weakness of the one before." },
    ],
    maths: [
      { say: "Momentum keeps a running sum of gradients $\\mathbf{g}$:", tex: "\\mathbf{m} \\leftarrow \\beta\\mathbf{m} + \\mathbf{g}, \\qquad \\mathbf{w}\\leftarrow\\mathbf{w}-\\eta\\,\\mathbf{m}" },
      { say: "Adam keeps two running averages, of the gradient and of its square:", tex: "\\mathbf{m} \\leftarrow \\beta_1\\mathbf{m}+(1-\\beta_1)\\mathbf{g}, \\qquad \\mathbf{v}\\leftarrow\\beta_2\\mathbf{v}+(1-\\beta_2)\\mathbf{g}^2" },
      { say: "Both start at zero, so they are too small at first. Correct for that, then divide:", tex: "\\mathbf{w}\\leftarrow\\mathbf{w}-\\eta\\,\\frac{\\hat{\\mathbf{m}}}{\\sqrt{\\hat{\\mathbf{v}}}+\\epsilon}, \\qquad \\hat{\\mathbf{m}}=\\frac{\\mathbf{m}}{1-\\beta_1^t},\\ \\hat{\\mathbf{v}}=\\frac{\\mathbf{v}}{1-\\beta_2^t}" },
      { say: "AdamW shrinks the weights separately, so the shrinking is not divided by $\\sqrt{\\hat{\\mathbf{v}}}$ too:", tex: "\\mathbf{w}\\leftarrow\\mathbf{w}-\\eta\\Big(\\frac{\\hat{\\mathbf{m}}}{\\sqrt{\\hat{\\mathbf{v}}}+\\epsilon}+\\lambda\\mathbf{w}\\Big)" },
      { say: "The step size is rarely constant. A common plan for $T$ steps: rise in a straight line during the **warm-up**, then fall like half a cosine wave:", tex: "\\eta_t = \\tfrac12\\,\\eta_{\\max}\\Big(1+\\cos\\frac{\\pi t}{T}\\Big)" },
    ],
    bench: "Same start, same landscape. Each optimizer runs at a learning rate that suits it.",
    experiments: [
      { try: "Run the narrow valley.", set: { land: "valley", speed: 1, noise: 0, decay: 0, only: "all", playing: true }, see: "SGD drops into the valley at once and then creeps along the floor, because the slope there is tiny. Adam and RMSprop do not care that it is tiny and walk on at their usual pace. Momentum gets there by building up speed." },
      { try: "Triple the learning rate.", set: { land: "valley", speed: 3, noise: 0, decay: 0, only: "all", playing: true }, see: "SGD blows up: the steep walls are now too much for it. The adaptive ones become jittery but survive. That tolerance is a big reason for Adam's popularity." },
      { try: "Start almost exactly on the ridge of a saddle.", set: { land: "saddle", speed: 1, noise: 0, decay: 0, only: "all", playing: true }, see: "Some go straight to the middle and hesitate, because the way out is nearly flat at first. RMSprop and Adam scale that tiny slope up and leave early. SGD needs about four times as many steps as Adam." },
      { try: "Add noise, as small batches would.", set: { land: "bend", speed: 1, noise: 1, decay: 0, only: "all", playing: true }, see: "Nobody comes to rest any more. They dance around the bottom in a circle that shrinks with the learning rate. That is why training lowers the learning rate towards the end." },
    ],
    hood: ["Adam stores two extra numbers for every weight. For a model with 7 billion weights at 4 bytes each, that is 56 GB on top of 28 GB for the weights and 28 GB for the gradients. This is why there is a whole research field on lighter optimizers, and why fine-tuning only a small part of a model is so attractive."],
    code: "optimizer = torch.optim.AdamW(model.parameters(), lr=3e-4, weight_decay=0.01)\n\nfor batch in loader:\n    loss = compute_loss(model, batch)\n    loss.backward()\n    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)\n    optimizer.step()\n    optimizer.zero_grad()",
    practice: [
      "Start with AdamW. It is the standard for transformers. For image networks, well-tuned SGD with momentum is still competitive and sometimes generalises slightly better.",
      "Three settings matter more than the name of the optimizer. The **learning rate**: raise it until training becomes unstable, then go back to about a third. The **batch size**: a larger batch gives a calmer slope and allows a larger step, up to a point where nothing is gained. **Clipping**: if the whole gradient is longer than, say, 1, shorten it to 1. That saves a long run from a single bad batch.",
    ],
    quiz: [
      { q: "A weight's gradient has always been about 0.001. Another's has been about 10. How do Adam's steps for the two compare?", options: ["10,000 times different", "About the same size"], answer: 1, why: "Dividing by the usual size cancels the scale. Adam responds to direction and consistency, not to size." },
      { q: "What does momentum do with gradients that flip sign every step?", options: ["Cancels them", "Adds them up"], answer: 0, why: "+1, −1, +1 averages to nearly nothing. That is how the zigzag disappears." },
    ],
    deeper: ["Dividing by $\\sqrt{\\hat{\\mathbf{v}}}$ is a rough stand-in for dividing by curvature, which is what Newton's method would do at impossible cost. Newer optimizers such as Shampoo and Muon treat a weight matrix as a matrix and not as a bag of independent numbers, and have been reported to train large models with noticeably fewer steps."],
  },
  {
    slug: "weight-initialization", title: "Weight initialization", minutes: 8, also: ["xavier", "he initialization", "glorot", "exploding gradients"],
    summary: "Send a signal through ten layers and find the narrow setting where it neither dies nor explodes.",
    intuition: [
      "Whisper a message along a line of ten people. If each one whispers a little more quietly than the last, the end hears nothing. If each one is a little louder, the end is shouting. You need everybody to pass it on at the same volume.",
      "The starting weights set that volume. And this happens **before any learning**: a badly started network may never begin to learn at all.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "Each layer × 0.5", v: 0.001, note: "0.001 after ten", tone: "neg" }, { t: "Each layer × 1", v: 0.02, note: "1", tone: "goal" }, { t: "Each layer × 1.5", v: 1, note: "58 after ten", tone: "pos" }] }, say: "Small differences per layer become enormous over many layers." },
    ],
    maths: [
      { say: "A unit adds up $n$ inputs, each times a random weight. The spreads add up:", tex: "\\text{Var}(z) = n\\,\\text{Var}(w)\\,\\text{Var}(x)" },
      { say: "To keep the spread the same from layer to layer, choose (Xavier):", tex: "\\text{Var}(w) = \\frac1n" },
      { say: "ReLU throws away the negative half of the signal, so double it (He):", tex: "\\text{Var}(w) = \\frac2n" },
    ],
    bench: "Ten layers of 50 units each. The small charts show the values in each layer, before any training.",
    experiments: [
      { try: "Start too small.", set: { gain: 0.5, act: "tanh" }, see: "The charts narrow to a spike. By layer ten the signal is a thousandth of what it was, and so is the gradient at the far end." },
      { try: "Use the Xavier setting.", set: { gain: 1, act: "tanh" }, see: "Both lines are nearly level. Every layer gets a usable signal in both directions." },
      { try: "Go too large.", set: { gain: 2.5, act: "tanh" }, see: "The values pile up at −1 and +1, where tanh is flat. The signal survives, but the units are jammed." },
      { try: "Switch to ReLU, still with gain 1.", set: { gain: 1, act: "relu" }, see: "Fading again, because half of the signal is cut off in each layer. Set the gain to 1.41 and it levels out." },
    ],
    hood: ["Why not start with zeros? Then all units in a layer compute the same thing, get the same gradient and stay identical for ever. Random starts **break the symmetry**. Biases may start at zero, since the weights have already made the units different."],
    code: "layer = nn.Linear(512, 512)\nnn.init.kaiming_normal_(layer.weight, nonlinearity=\"relu\")   # He\nnn.init.zeros_(layer.bias)",
    practice: ["Libraries choose sensible defaults, so you may never touch this. You will need it when you design a new layer, or when a very deep network refuses to start learning."],
    quiz: [
      { q: "You double the number of units per layer. What should happen to the spread of the weights?", options: ["It should double", "It should shrink by √2", "Nothing"], answer: 1, why: "Variance goes with 1/n, so the spread goes with 1/√n." },
      { q: "All weights start at 0.5. What goes wrong?", options: ["All units in a layer stay identical", "The numbers are too large"], answer: 0, why: "Equal weights, equal gradients, equal updates. You have one unit, many times over." },
    ],
    deeper: ["Residual connections change the picture. If a layer computes $x + f(x)$, the signal always has a free path. Many deep designs therefore start with $f$ at zero, so that the whole network begins as the identity and every layer gradually earns its influence."],
  },
  {
    slug: "batch-normalization", title: "Batch normalization", minutes: 11, also: ["layer normalization", "layernorm", "rmsnorm", "batchnorm", "feature scaling", "group normalization", "instance normalization", "pre-norm"],
    summary: "Rescale what enters a layer and turn a narrow gorge into a round bowl.",
    intuition: [
      "You are cooking with one spice measured in grams and another in kilograms. Turn both dials by the same amount and one does nothing while the other ruins the dish. Put them on the same scale and cooking gets easy.",
      "Inside a network, every layer receives values with their own scale and offset, and these drift as earlier layers learn. Normalisation resets them: **subtract the mean, divide by the spread**, at every layer and every step.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[4, 0.1, 9], [6, 0.3, 7], [5, 0.2, 8]], rows: ["example 1", "example 2", "example 3"], cols: ["f₁", "f₂", "f₃"], name: "as they arrive" }, "→", { m: [[-1.2, -1.2, 1.2], [1.2, 1.2, -1.2], [0, 0, 0]], name: "each column normalised" }] }, say: "**Batch** norm works down the columns: one feature, over all examples in the batch. **Layer** norm works along the rows: one example, over all its features." },
    ],
    maths: [
      { say: "Mean and spread of a feature over the batch:", tex: "\\mu = \\frac1m\\sum_i x_i, \\qquad \\sigma^2=\\frac1m\\sum_i(x_i-\\mu)^2" },
      { say: "Normalise. The tiny $\\epsilon$ prevents dividing by zero:", tex: "\\hat x_i = \\frac{x_i-\\mu}{\\sqrt{\\sigma^2+\\epsilon}}" },
      { say: "Then let the network choose its own scale and offset, so nothing is lost:", tex: "y_i = \\gamma\\,\\hat x_i + \\beta" },
    ],
    bench: "The same layer trained twice: on values as they arrive, and on normalised values.",
    experiments: [
      { try: "Give one feature three times the spread.", set: { scale: 3, offset: 1, playing: true }, see: "The raw landscape is a gorge, and the orange walker zigzags. The lime one goes almost straight in." },
      { try: "Make it ten times.", set: { scale: 10, offset: 0, playing: true }, see: "The gorge is now so narrow that the safe learning rate is tiny, and the flat direction barely moves. The normalised side does not change at all. That is the whole point." },
      { try: "Give both the same spread, but shift one far from zero.", set: { scale: 1, offset: 8, playing: true }, see: "An offset is just as harmful as a scale. Subtracting the mean matters as much as dividing." },
    ],
    hood: ["At training time, each example is normalised with the help of the others in its batch. When the model is used there may be only one example, so batch norm keeps running averages of the mean and spread and uses those. Forgetting to switch from training to evaluation mode is a classic bug: `model.eval()`."],
    code: "x = x - x.mean(dim=0)\nx = x / torch.sqrt(x.var(dim=0, unbiased=False) + 1e-5)\nx = gamma * x + beta          # learned\n\nnn.BatchNorm1d(256)           # images and tables\nnn.LayerNorm(256)             # transformers",
    practice: ["Batch norm made image networks with a hundred layers practical. Transformers use layer norm, or its simpler cousin RMSNorm, because sentences differ in length and batches can be small."],
    quiz: [
      { q: "You train with a batch size of 1. What goes wrong with batch norm?", options: ["Every value is normalised to zero", "Nothing"], answer: 0, why: "The mean of one value is that value. Subtract it and nothing is left. Layer norm has no such problem." },
      { q: "Why add γ and β after normalising?", options: ["To undo the normalisation if that is useful", "To save memory"], answer: 0, why: "The network should be able to choose any scale. It now does so with two numbers that are easy to learn." },
    ],
    deeper: [
      "The original paper explained the benefit by “internal covariate shift”, the drifting of inputs. Later experiments added drift on purpose after the normalisation, and training was still fast. The better explanation seems to be the one on the bench: normalisation makes the landscape smoother, so larger steps are safe.",
      "The variants differ only in what they average over. Batch norm takes one feature over all examples. **Layer norm** takes all features of one example. **Group norm** takes a few channels of one picture and works with small batches. **Instance norm** takes a single channel and is used for changing styles. Position matters as well: today's transformers normalise **before** each part (pre-norm), so that the shortcut stays free. This makes deep ones much easier to train.",
    ],
  },
  {
    slug: "residual-connections", title: "Residual connections", minutes: 13, also: ["resnet", "skip connections", "shortcut", "residual stream", "vanishing gradient"],
    summary: "Give each layer a shortcut and watch a network of 24 layers learn what its twin cannot.",
    intuition: [
      "Pass a message through 24 people and it arrives garbled. Now let each person pass on the original note and only add a remark. The message survives, however long the chain.",
      "A **residual connection** does this. A layer's input is added to its output, so the layer only has to learn a correction. If it has nothing to add, it can stay near zero and do no harm.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "x", s: "comes in" }, { t: "layer", s: "works out a correction", tone: "pos" }, { t: "x + layer(x)", s: "goes on", tone: "goal" }] }, say: "The input takes two roads: through the layer, and straight past it. The two are added." },
    ],
    maths: [
      { say: "Without and with the shortcut:", tex: "h_{l+1} = f(W h_l) \\qquad h_{l+1} = h_l + f(W h_l)" },
      { say: "Going back, the slope of a plain chain is a product of many factors. Below 1, they shrink it to nothing:", tex: "\\frac{\\partial h_L}{\\partial h_0} = \\prod_l J_l" },
      { say: "The shortcut adds a 1 to every factor, so there is always one road on which nothing is lost:", tex: "\\frac{\\partial h_L}{\\partial h_0} = \\prod_l (I + J_l) = I + \\sum_l J_l + \\dots" },
    ],
    bench: "Two networks with the same weights and the same data. Only the second one has shortcuts.",
    experiments: [
      { try: "Train both with 24 layers.", set: { depth: 24, lr: 0.05, playing: true }, see: "At the start, the gradient that reaches the plain network's first layer is hundreds of times weaker. The one with shortcuts gets every point right. The plain one is still far behind after 300 steps." },
      { try: "Now only 2 layers.", set: { depth: 2, lr: 0.05, playing: true }, see: "Hardly any difference. The problem is depth." },
      { try: "Go to 30 layers with a larger learning rate.", set: { depth: 30, lr: 0.15, playing: true }, see: "The plain network learns nothing at all. Its loss stops at 0.69, the value of a coin toss, and almost no gradient reaches the first layer. The other one hardly notices the extra depth." },
    ],
    hood: ["Before 2015, networks with more than about 20 layers got worse, even on their own training data. That could not be overfitting. The extra layers were simply hard to train. **ResNet** added shortcuts and reached 152 layers. Dimensions must match for the addition, so most networks keep the same width for long stretches."],
    code: "class Block(nn.Module):\n    def __init__(self, d):\n        super().__init__()\n        self.norm = nn.LayerNorm(d)\n        self.layer = nn.Sequential(nn.Linear(d, 4 * d), nn.GELU(), nn.Linear(4 * d, d))\n\n    def forward(self, x):\n        return x + self.layer(self.norm(x))     # the shortcut is this plus sign",
    practice: ["Every transformer block has two of them, one around attention and one around the small network. Seen from the side, a transformer is one long road, the **residual stream**, on which each layer reads and to which it adds."],
    quiz: [
      { q: "What must a layer with a shortcut learn if the best thing is to change nothing?", options: ["To copy its input exactly", "To output zero"], answer: 1, why: "The input travels past the layer anyway, so an output of zero leaves it unchanged. That is far easier than learning to copy." },
      { q: "Why do shortcuts help the gradient?", options: ["They make it larger in every layer", "They give it a path that is not multiplied by the layers' small slopes"], answer: 1, why: "An addition passes the blame on unchanged." },
    ],
    deeper: ["A residual network can be read as an ensemble: with $L$ blocks there are $2^L$ routes from input to output, and most of the gradient travels along short ones. Taking out a single block from a trained ResNet hardly hurts, whereas taking a layer out of a plain network destroys it. Another view treats each block as a small step in time, and leads to networks described by differential equations."],
  },
  {
    slug: "dropout", title: "Dropout", minutes: 7, also: ["regularization", "co-adaptation", "ensemble", "early stopping", "label smoothing", "mixup"],
    summary: "Switch off random units while training, and get a network that memorises less.",
    intuition: [
      "A team in which only one person knows how anything works is fragile. So every day, send a random few home. Soon everybody can cover for everybody.",
      "Dropout does this to units. At every training step a random share is set to zero. No unit can count on a particular colleague, so knowledge spreads out. When training is over, everyone comes back.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[0.8, 0.3, 0.5, 0.9]], name: "values" }, "×", { m: [[1, 0, 1, 0]], name: "random mask" }, "× 2 =", { m: [[1.6, 0, 1, 0]], name: "passed on" }] }, say: "Half are switched off, and the survivors are doubled, so the next layer still receives the same total on average." },
    ],
    maths: [
      { say: "Each unit survives with probability $1-p$ and is scaled up to make up for the missing ones:", tex: "\\tilde h_i = \\frac{m_i}{1-p}\\,h_i, \\qquad m_i\\sim\\text{Bernoulli}(1-p)" },
      { say: "On average nothing changes, so no mask is needed later when the model is used:", tex: "\\mathbb{E}[\\tilde h_i] = h_i" },
    ],
    bench: "Two networks with the same start and the same 50 noisy points. Only the right one uses dropout.",
    experiments: [
      { try: "Train both with 40% dropout.", set: { rate: 0.4, playing: true }, see: "The left one gets steadily better on the points it has seen, while its score on new ones sinks. The right one is worse on what it has seen and holds its ground on what it has not." },
      { try: "Drop 90%.", set: { rate: 0.9, playing: true }, see: "Too much. With two or three units left at a time, it cannot learn the shape. It underfits." },
      { try: "Drop only 10%.", set: { rate: 0.1, playing: true }, see: "A mild effect. The right amount depends on how badly the network overfits." },
    ],
    hood: ["With 48 hidden units there are $2^{48}$ possible masks. So you train a different thinned network at every step, all sharing their weights. Using the full network at the end is roughly like averaging all of them. It is an ensemble for the price of one."],
    code: "mask = (torch.rand_like(h) > p) / (1 - p)\nh = h * mask                 # while training only\n\nnn.Dropout(p=0.2)            # switches itself off after model.eval()",
    practice: [
      "Common values are 0.1 in transformers and up to 0.5 in large fully connected layers. The largest language models often use none: with trillions of words seen about once, there is little to memorise by accident.",
      "Dropout is one of several ways to keep a network from learning by heart. More data comes first, then augmented data, then **early stopping**: keep the weights from the moment when the validation loss was lowest. Mixing two examples and their labels (**mixup**) and softening the labels a little (**label smoothing**) are cheap and often help too.",
    ],
    quiz: [
      { q: "Training loss is higher with dropout than without. Is that a bug?", options: ["Yes", "No, that is expected"], answer: 1, why: "During training the network works with part of its units missing. What counts is the validation loss." },
      { q: "Your model underfits. Should you add dropout?", options: ["Yes", "No"], answer: 1, why: "Dropout makes learning harder on purpose. An underfitting model needs the opposite." },
    ],
    deeper: ["Leave dropout switched on when the model is in use and run the same input many times. The spread of the answers gives a rough idea of how unsure the model is. This is called **Monte Carlo dropout**, and it can be read as an approximation to Bayesian inference."],
  },
  {
    slug: "convolutional-networks", title: "Convolutional networks", minutes: 15, also: ["cnn", "convolution", "filter", "kernel", "feature map", "pooling", "stride", "edge detection", "image recognition", "receptive field", "data augmentation", "transfer learning", "depthwise convolution", "1x1 convolution", "object detection", "segmentation", "u-net", "yolo", "resnet"],
    summary: "Draw a picture, slide a tiny filter over it, and see edges appear.",
    intuition: [
      "How would you find a cat in a photo through a keyhole? You would slide the keyhole over the picture and look for the same things everywhere: an ear, a whisker, a stripe.",
      "A convolution does this. A **filter** is a tiny pattern of, say, 3 × 3 numbers. It slides over the image and reports how well each spot matches. **The same nine numbers are used everywhere**, because an ear is an ear in whichever corner it is.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[0, 0, 1], [0, 0, 1], [0, 0, 1]], name: "patch of the image" }, "×", { m: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], name: "filter: dark left, bright right" }, "→ added up: 3"] }, say: "Large when the patch looks like the filter, near zero when it does not, negative when it looks like the opposite." },
      { d: { kind: "flow", nodes: [{ t: "Pixels" }, { t: "Edges", tone: "neg" }, { t: "Corners, textures", tone: "neg" }, { t: "Eyes, wheels", tone: "pos" }, { t: "“Cat”", tone: "goal" }] }, say: "Stack such layers. The second looks for patterns among the edges the first one found, and so on. Each layer sees a wider area of the original picture." },
    ],
    maths: [
      { say: "One pixel of the feature map: multiply the filter $K$ with the patch under it and add up.", tex: "S_{ij} = \\sum_{a}\\sum_{b} K_{ab}\\,I_{i+a,\\,j+b}" },
      { say: "Size of the map for an image of width $n$, filter $k$, padding $p$ and stride $s$:", tex: "\\left\\lfloor\\frac{n - k + 2p}{s}\\right\\rfloor + 1" },
      { say: "The saving is dramatic. Compare one filter with a full layer from 28 × 28 pixels to 26 × 26 values:", tex: "9 \\quad\\text{weights instead of}\\quad 784\\times676 = 529{,}984" },
      { say: "How much of the picture does one value see? With layers of filter size $k$ and stride 1, the **receptive field** grows by $k-1$ per layer. Each halving of the picture doubles all later growth:", tex: "R = 1 + \\sum_{l=1}^{L} (k_l-1)\\prod_{i<l}s_i" },
    ],
    bench: "Draw on the picture, upload a photo, or change the numbers in the filter.",
    experiments: [
      { try: "Slide the “upright edges” filter over the house.", set: { pic: "house", kernel: "vertical", stride: 1, size: 2, pos: 0, playing: true }, see: "The walls light up: orange where dark turns to bright, blue where bright turns to dark. The floor stays silent, since it has no upright edge." },
      { try: "Same picture, flat edges.", set: { pic: "house", kernel: "horizontal", stride: 1, size: 2, pos: 9999, playing: false }, see: "Now the floor speaks and the walls are quiet. Each filter asks one question. A real layer has dozens." },
      { try: "Give it the smooth fade.", set: { pic: "fade", kernel: "outline", stride: 1, size: 2, pos: 9999, playing: false }, see: "Nothing at all. The outline filter reports change that is sudden, and a gentle fade has none. Filters ignore overall brightness." },
      { try: "Use pooling 4 × 4 on the ring.", set: { pic: "ring", kernel: "outline", stride: 1, size: 4, how: "max", pos: 9999, playing: false }, see: "Only 6 × 6 numbers are left and you can still tell it is a ring. Pooling keeps “there is an edge around here” and forgets exactly where. That makes the network relaxed about small shifts." },
    ],
    hood: ["On this page you picked the filters. In a real network the nine numbers are **weights** that start random and are learned by backpropagation. Train a network on photos and look at its first layer, and you will find edge detectors at various angles. The visual cortex of cats and monkeys has cells that do much the same."],
    code: "model = nn.Sequential(\n    nn.Conv2d(1, 16, kernel_size=3), nn.ReLU(), nn.MaxPool2d(2),   # 28 -> 26 -> 13\n    nn.Conv2d(16, 32, kernel_size=3), nn.ReLU(), nn.MaxPool2d(2),  # 13 -> 11 -> 5\n    nn.Flatten(),\n    nn.Linear(32 * 5 * 5, 10),                                     # ten digits\n)",
    practice: [
      "In 2012 a convolutional network called AlexNet won the ImageNet competition by a wide margin, and deep learning took off. They still run in phone cameras, factory inspection and medical scans, where they are small, quick and need less data than transformers.",
      "Hardly anybody starts from random filters. Take a network trained on millions of photos, replace its last layer and train that on your few hundred pictures (**transfer learning**). Turn, crop and recolour the pictures, so that each looks new every time (**augmentation**). The same body serves other tasks as well: **detection** draws boxes around objects (YOLO), **segmentation** labels every pixel (U-Net, which joins a shrinking path with a growing one by shortcuts).",
    ],
    quiz: [
      { q: "A 5 × 5 filter without padding slides over a 32 × 32 image with stride 1. How large is the map?", options: ["32 × 32", "28 × 28", "27 × 27"], answer: 1, why: "(32 − 5)/1 + 1 = 28." },
      { q: "The cat moves ten pixels to the right. What happens to the feature map?", options: ["The pattern moves ten pixels to the right", "It changes completely"], answer: 0, why: "Same filter everywhere, so the response moves along. This is called **equivariance**." },
    ],
    deeper: [
      "Very deep convolutional networks were hard to train until **residual connections** (ResNet, 2015): each block computes a correction and adds it to its input, $x + f(x)$. The gradient then always has a direct road back. This trick made networks of 150 layers trainable, and transformers use it too.",
      "Two savings make networks fit into a phone. A **1 × 1 filter** looks at a single place and only mixes the channels. A **depthwise** filter looks at one channel only. One after the other, they do nearly the work of a full filter for about an eighth of the cost (MobileNet).",
    ],
  },
  {
    slug: "autoencoders", title: "Autoencoders", minutes: 14, also: ["bottleneck", "latent space", "denoising", "representation learning", "compression"],
    summary: "Force a network through a bottleneck of two numbers and see what it decides to keep.",
    intuition: [
      "Describe a painting over the phone so well that a friend can paint it again, but use only two numbers. You would have to find out what really distinguishes one painting from the next.",
      "An **autoencoder** is trained to give back its own input. That would be trivial, if there were not a narrow gap in the middle. The first half, the **encoder**, has to squeeze the picture into a few numbers. The second half, the **decoder**, has to rebuild it from them.",
    ],
    picture: [
      { d: { kind: "net", layers: [{ n: 6, name: "picture" }, { n: 4, name: "encoder" }, { n: 2, name: "code" }, { n: 4, name: "decoder" }, { n: 6, name: "rebuilt" }] }, say: "Everything the decoder knows about the picture has to pass through the two numbers in the middle." },
    ],
    maths: [
      { say: "Encoder $e$ and decoder $d$, one after the other:", tex: "z = e(x) \\qquad \\hat{x} = d(z)" },
      { say: "The loss compares the result with the input itself. No labels are needed:", tex: "\\mathcal{L} = \\frac1n\\sum_i \\lVert x_i - d(e(x_i))\\rVert^2" },
      { say: "In a **denoising** autoencoder, the input is spoiled first and the clean picture is the target:", tex: "\\mathcal{L} = \\frac1n\\sum_i \\lVert x_i - d(e(x_i+\\text{noise}))\\rVert^2" },
    ],
    bench: "Each picture shows a ball somewhere on a square of 8 × 8 pixels. The network is never told that.",
    experiments: [
      { try: "Train with two code numbers.", set: { k: 2, noise: 0, playing: true }, see: "After 80 rounds the new pictures come back almost unchanged. In the map, colours are sorted: the network has invented coordinates." },
      { try: "Leave it only one number.", set: { k: 1, noise: 0, playing: true }, see: "The error stays several times higher. A square cannot be laid out along a line without tearing neighbours apart." },
      { try: "Give it five.", set: { k: 5, noise: 0, playing: true }, see: "Better again, but the big step was from one to two. A ball on a square has two degrees of freedom. The extra numbers mostly make the code easier to learn." },
      { try: "Spoil the input with noise.", set: { k: 2, noise: 0.3, playing: true }, see: "The rebuilt pictures are cleaner than what went in. Noise does not fit through the bottleneck, but the position of the ball does." },
    ],
    hood: ["The bench trains two real networks: 64 → 20 → code and code → 20 → 64, about 2,700 weights for a code of two. The slope of the loss travels back through the decoder, comes out at the code and goes on into the encoder. That is ordinary backpropagation. The two halves are one network with a narrow waist."],
    code: "encoder = nn.Sequential(nn.Linear(64, 20), nn.Tanh(), nn.Linear(20, 2))\ndecoder = nn.Sequential(nn.Linear(2, 20), nn.Tanh(), nn.Linear(20, 64), nn.Sigmoid())\n\nfor x in batches:                       # pictures only, no labels\n    loss = F.binary_cross_entropy(decoder(encoder(x)), x)\n    loss.backward(); opt.step(); opt.zero_grad()",
    practice: ["Banks and factories train autoencoders on normal cases only. Something unusual is then rebuilt badly, and a large error raises the alarm. Image generators such as Stable Diffusion do their work inside the code of an autoencoder, because it is far smaller than the picture."],
    quiz: [
      { q: "What would an autoencoder without a bottleneck learn?", options: ["To copy its input", "A very good code"], answer: 0, why: "If everything fits through, copying is the easiest answer and nothing has to be understood." },
      { q: "Why is there no need for labels?", options: ["The input is also the right answer", "The decoder produces the labels"], answer: 0, why: "This makes it self-supervised: the question and the answer come from the same data." },
    ],
    deeper: ["The bottleneck does not have to be narrow. A **sparse** autoencoder has a very wide middle, but only a few units may be active at a time. Applied to the inside of a language model, its units often turn out to stand for ideas people can name. That is one of the main tools for looking into these models."],
  },
  {
    slug: "variational-autoencoders", title: "Variational autoencoders", minutes: 16, also: ["vae", "latent variable", "elbo", "reparameterization trick", "generative model", "beta-vae", "conditional vae", "vq-vae"],
    summary: "Fill the gaps in the code, so that any random point turns into a sensible picture.",
    intuition: [
      "An autoencoder's code is like a city map with houses here and there. Drop a pin at random and you usually hit an empty field. If you want to invent new pictures, you want a city without empty fields.",
      "A **variational autoencoder** gives each picture a small cloud instead of a point, and gently pulls all clouds towards the middle. They have to overlap, and so neighbours must mean similar things. Now any point near the middle decodes to something sensible.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "picture" }, { t: "middle and width", s: "of a cloud", tone: "pos" }, { t: "draw a point", s: "at random", tone: "goal" }, { t: "picture", s: "rebuilt" }] }, say: "The encoder answers with a small bell curve. The decoder gets a random draw from it, so it must cope with every point of the cloud." },
    ],
    maths: [
      { say: "The encoder gives a mean and a spread. The code is a random draw:", tex: "z = \\mu(x) + \\sigma(x)\\cdot\\varepsilon, \\qquad \\varepsilon\\sim\\mathcal{N}(0,1)" },
      { say: "Written like this, the luck $\\varepsilon$ comes from outside, and slopes can flow through $\\mu$ and $\\sigma$. This is the **reparameterization trick**." , tex: "\\frac{\\partial z}{\\partial\\mu}=1 \\qquad \\frac{\\partial z}{\\partial\\sigma}=\\varepsilon" },
      { say: "The loss has two parts: rebuild the picture, and keep the cloud near a standard bell curve:", tex: "\\mathcal{L} = \\text{rebuilding error} + \\beta\\, D_{KL}\\big(\\mathcal{N}(\\mu,\\sigma^2)\\,\\|\\,\\mathcal{N}(0,1)\\big)" },
      { say: "For bell curves the second part has a simple form:", tex: "D_{KL} = \\tfrac12\\sum_j\\big(\\mu_j^2+\\sigma_j^2-\\ln\\sigma_j^2-1\\big)" },
    ],
    bench: "The same pictures of a ball as in the last lesson, now with clouds and a pull.",
    experiments: [
      { try: "Train without any pull.", set: { beta: 0, playing: true }, see: "The codes drift far apart. New pictures are rebuilt well, but most invented ones are smears, because random points land between the clouds." },
      { try: "Train with a moderate pull.", set: { beta: 0.5, playing: true }, see: "The clouds fill the dashed circle, and most invented pictures show one clean ball. Rebuilding is a little less exact. That is the price." },
      { try: "Drag the white point slowly across the middle.", set: { beta: 0.5 }, see: "The ball glides over the square. Every step in the code is a small step in the picture." },
      { try: "Pull far too hard.", set: { beta: 5, playing: true }, see: "All clouds become the same standard bell curve and say nothing about the picture. The decoder answers with one grey average. This is called **posterior collapse**." },
    ],
    hood: ["The encoder's last layer has twice as many outputs as there are code numbers: a mean and a log-variance for each. Using the logarithm keeps the spread positive without any special rule. During training each picture is drawn from its cloud once per round. When you only want the code, you take the mean."],
    code: "mu, log_var = encoder(x).chunk(2, dim=-1)\nz = mu + torch.exp(0.5 * log_var) * torch.randn_like(mu)\nx_hat = decoder(z)\n\nrebuild = F.binary_cross_entropy(x_hat, x, reduction='sum')\nkl = 0.5 * (mu**2 + log_var.exp() - log_var - 1).sum()\nloss = rebuild + beta * kl",
    practice: ["VAEs alone give slightly blurred pictures, since they average over what they are unsure about. Their strength is a smooth, well-behaved code. Image generators use one to shrink pictures before a diffusion model does the creative work. Chemists search the code of a VAE for new molecules."],
    quiz: [
      { q: "Why does a plain autoencoder make a poor generator?", options: ["Its decoder is too small", "Random codes fall into regions the decoder has never seen"], answer: 1, why: "Nothing in its training says what should happen between the codes of real pictures." },
      { q: "You raise β. What happens to the rebuilt pictures?", options: ["They become less exact", "They become sharper"], answer: 0, why: "More pull means more overlap between clouds, so the decoder knows less precisely which picture is meant." },
    ],
    deeper: [
      "The loss is not an invention. It is a bound: the negative loss with $\\beta=1$ is always at most the logarithm of the probability the model gives to the data, so lowering it raises that probability from below (the **evidence lower bound**). In terms of information, the KL part counts how many nats the code carries about the picture. β sets the price per nat.",
      "Two extensions are used a lot. Give the encoder and the decoder the label as well, and you can order a digit of your choice (**conditional** VAE). Or allow only codes from a fixed list, so that a picture becomes a short row of numbers, like words (**VQ-VAE**). A transformer can then learn to write pictures or sound in the way that it writes text.",
    ],
  },
  {
    slug: "gans", title: "Generative adversarial networks", minutes: 15, also: ["gan", "generator", "discriminator", "critic", "mode collapse", "adversarial training", "conditional gan", "pix2pix"],
    summary: "Let a forger and a critic train each other, and watch the forger take the easy way out.",
    intuition: [
      "A forger paints fakes. A critic tries to tell them from real paintings. Each mistake of the critic teaches the critic, and each fake that is caught teaches the forger. If both keep improving, the fakes end up as good as the originals.",
      "In a **generative adversarial network** both are neural networks. The **generator** turns random numbers into data. The **discriminator**, or critic, says “real” or “fake”. The generator never sees real data. It only feels which direction would have fooled the critic a bit more.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "random numbers" }, { t: "generator", tone: "goal" }, { t: "fake" }, { t: "critic", s: "also sees real data", tone: "neg" }, { t: "real or fake?" }], back: "which way would have fooled it more?" }, say: "The slope of the critic's verdict travels back through the critic into the generator." },
    ],
    maths: [
      { say: "The critic $D$ wants to say 1 for real data and 0 for fakes. That is ordinary logistic regression with a deeper network:", tex: "\\mathcal{L}_D = -\\ln D(x) - \\ln\\big(1-D(G(z))\\big)" },
      { say: "The generator $G$ wants its fakes to be called real:", tex: "\\mathcal{L}_G = -\\ln D(G(z))" },
      { say: "If the generator were perfect, the best critic could only guess:", tex: "D^*(x) = \\frac{p_{\\text{real}}(x)}{p_{\\text{real}}(x)+p_{\\text{fake}}(x)} = \\tfrac12" },
    ],
    bench: "Real points lie in a few crowds on a ring. Two small networks compete in front of you.",
    experiments: [
      { try: "Two crowds, equal learning rates.", set: { k: 2, lrG: 0.003, lrD: 0.003, critic: 1, playing: true }, see: "Both crowds are covered evenly, and the critic ends up right only about half the time. It is guessing." },
      { try: "Now five crowds.", set: { k: 5, lrG: 0.003, lrD: 0.003, critic: 1, playing: true }, see: "Slower and less even, with some points on the way between crowds. The generator chases, and the critic keeps moving." },
      { try: "Give the generator a much higher learning rate than the critic.", set: { k: 5, lrG: 0.01, lrD: 0.001, critic: 1, playing: true }, see: "The generator throws its points at whatever the critic likes just now, then jumps elsewhere. Most crowds are never covered at the same time: **mode collapse**." },
      { try: "Give the critic three lessons for each one of the generator.", set: { k: 5, lrG: 0.002, lrD: 0.004, critic: 3, playing: true }, see: "The critic stays ahead and is right far more often than chance. The generator still settles on some crowds and neglects others. Balance is hard, and no loss curve tells you that you have it." },
    ],
    hood: ["Each step on the bench has two halves. First the critic gets 24 real and 24 fake points and one update. Then the generator makes 24 new ones. Their blame is computed at the critic's output, passed back through the critic without changing it, and used to update the generator only."],
    code: "# critic\nloss_d = bce(D(real), ones) + bce(D(G(z).detach()), zeros)\nloss_d.backward(); opt_d.step(); opt_d.zero_grad()\n\n# generator: same critic, opposite wish\nloss_g = bce(D(G(z)), ones)\nloss_g.backward(); opt_g.step(); opt_g.zero_grad()",
    practice: ["From about 2015 to 2021, GANs made the most convincing artificial faces. Diffusion models have since replaced them for most pictures, because their training is a plain regression that does not wobble. GANs remain useful where speed counts, since they need a single pass: for enlarging pictures, for example, or as an extra critic in other models."],
    quiz: [
      { q: "The critic is right 50% of the time. What does that mean?", options: ["The critic is broken", "It cannot tell fakes from real data any more", "Either is possible, so look at the fakes"], answer: 2, why: "Guessing is the goal, but an untrained or collapsed critic guesses too. The number alone does not tell you which." },
      { q: "Why does mode collapse happen?", options: ["The generator is only asked to fool the critic, not to cover everything", "There is too little noise at the input"], answer: 0, why: "A few convincing fakes satisfy the loss. Nothing in it counts what is missing." },
    ],
    deeper: [
      "With a perfect critic, the original loss measures the **Jensen–Shannon divergence** between real and fake data. If the two do not overlap, that is flat, and the generator gets no slope. The **Wasserstein** version measures instead how far the fakes would have to be moved, which has a useful slope everywhere, provided the critic is kept smooth, for instance with a gradient penalty.",
      "If both networks also get to know the class, you can say what is to be made (**conditional** GAN). If the generator gets a picture, it learns to translate: sketches into photos, summer into winter. To compare generators one uses the **FID**: how far apart are real and invented pictures, seen through the features of a trained network? It can only be compared for the same number of pictures.",
    ],
  },
  {
    slug: "diffusion-models", title: "Diffusion models", minutes: 12, also: ["diffusion", "stable diffusion", "ddpm", "ddim", "score matching", "denoising", "image generation", "text to image", "classifier-free guidance", "guidance scale", "flow matching", "latent diffusion", "noise schedule"],
    summary: "Dissolve a picture into noise, then walk back from pure noise to a picture that did not exist before.",
    intuition: [
      "Drop ink into water. It spreads until the water is evenly grey. Nobody can undo that in one go. But if you had a film of it, frame by frame, each frame would differ only a little from the one before, and going back **one** frame is an easy task.",
      "A **diffusion model** learns this easy task. Take a real picture, add a bit of noise, and train a network to guess what was under the noise. Do that for every amount of noise. Then start from pure noise and let the network clean up a little, again and again. What appears was never in the data.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Picture", tone: "goal" }, { t: "a little noise" }, { t: "more noise" }, { t: "Pure noise", tone: "neg" }], back: "learned: one small step back" }, say: "The way to the right needs no learning. The way back is learned, one small step at a time." },
    ],
    maths: [
      { say: "Mix the picture $x_0$ with noise $\\varepsilon$. The share $\\bar\\alpha_t$ falls from 1 to 0 as time goes on:", tex: "x_t = \\sqrt{\\bar\\alpha_t}\\;x_0 + \\sqrt{1-\\bar\\alpha_t}\\;\\varepsilon, \\qquad \\varepsilon\\sim\\mathcal{N}(0,1)" },
      { say: "Training is plain regression: guess the noise that was added.", tex: "\\mathcal{L} = \\mathbb{E}\\,\\lVert \\varepsilon - \\varepsilon_\\theta(x_t,\\,t)\\rVert^2" },
      { say: "Knowing the noise, you know the best guess of the clean picture:", tex: "\\hat x_0 = \\frac{x_t - \\sqrt{1-\\bar\\alpha_t}\\;\\varepsilon_\\theta}{\\sqrt{\\bar\\alpha_t}}" },
      { say: "Take one step back: mix the guess with a little less noise than before.", tex: "x_{t-1} = \\sqrt{\\bar\\alpha_{t-1}}\\;\\hat x_0 + \\sqrt{1-\\bar\\alpha_{t-1}}\\;\\varepsilon_\\theta" },
      { say: "To follow a wish $c$, such as a text, exaggerate the difference that the wish makes (**classifier-free guidance**):", tex: "\\varepsilon = \\varepsilon_\\theta(x_t) + w\\,\\big(\\varepsilon_\\theta(x_t,c)-\\varepsilon_\\theta(x_t)\\big)" },
    ],
    bench: "Pictures are too large to draw as points, so here each “picture” is a point with two numbers, and the data lies on a smile. The rest is the real procedure.",
    experiments: [
      { try: "Add noise, and move the time.", set: { way: "spoil", kind: "faces", at: 0.4 }, see: "The eyes and the mouth melt into a cloud. At the end, orange and blue are mixed completely, and all knowledge of the data is gone." },
      { try: "Create 160 new points in 20 steps.", set: { way: "create", kind: "faces", steps: 20, at: 1, guide: 0, random: true }, see: "Move “How far along” from 0 to the end. The cloud first decides on the rough place, then on the details. This order can be seen in image generators too." },
      { try: "Do it in a single step.", set: { way: "create", kind: "faces", steps: 1, at: 1, guide: 0, random: true }, see: "All points land in the middle, where there is no data at all. From pure noise, the best single guess is the average of everything, which is why such pictures would be a blur." },
      { try: "Ask for the eyes.", set: { way: "create", kind: "faces", steps: 20, at: 1, guide: 1, random: true }, see: "Now the points end up on the orange part. A text prompt does the same: it pulls every step towards pictures that fit the words." },
    ],
    hood: [
      "The bench does not use a network. For a data set this small, the best possible guess of the clean point can be worked out exactly: an average of all data points, weighted by how likely each could have led to this noisy one. A network learns an approximation of this function.",
      "The perfect solution has a surprising flaw. It can only give back the data it knows, slightly blurred. A real model invents something **new** because its network is not perfect: it smooths between the examples. If a model sees the same picture hundreds of times, it may indeed give it back.",
    ],
    code: `def training_step(model, x0):
    t = torch.rand(len(x0), 1, 1, 1)                 # a random amount of noise
    keep = torch.cos(t * torch.pi / 2) ** 2          # from 1 down to 0
    noise = torch.randn_like(x0)
    x_t = keep.sqrt() * x0 + (1 - keep).sqrt() * noise
    return ((model(x_t, t) - noise) ** 2).mean()     # guess the noise`,
    practice: ["Most image and video generators work like this. To save time, they do not work on the pixels but in the small code of an autoencoder (**latent diffusion**). The network is a U-Net or, today mostly, a transformer over patches, and the text enters through cross-attention. The same method designs proteins, plans movements of robots and sharpens recordings."],
    quiz: [
      { q: "What is the network trained to do?", options: ["Tell real pictures from invented ones", "Guess the noise in a noisy picture", "Draw a picture in one go"], answer: 1, why: "It is ordinary regression with a known answer, since we added the noise ourselves. This is why training is so much calmer than with a GAN." },
      { q: "What does a high guidance value do?", options: ["The result follows the prompt more closely and varies less", "The result is computed faster"], answer: 0, why: "It exaggerates what the prompt changes. If it is set too high, pictures become harsh and all look alike." },
    ],
    deeper: ["The direction from the noisy point to the guess is, up to a factor, the slope of the logarithm of the probability, called the **score**. So the model learns in which direction data gets more likely. With fresh noise in each step, this is a random walk (DDPM). Without it, it is a fixed path that needs fewer steps (DDIM). **Flow matching** learns straight paths from noise to data, which is simpler and now common. **Distilled** versions get along with one to four steps."],
  },
  {
    slug: "recurrent-networks", title: "Recurrent networks", minutes: 10, also: ["rnn", "hidden state", "sequence", "backpropagation through time", "vanishing gradients"],
    summary: "Give a network a memory, then watch the memory fade.",
    intuition: [
      "You read this sentence one word at a time, and by the end you still know how it began. An ordinary network has no such thing: each input is a fresh start.",
      "A recurrent network carries a small **memory** from step to step. At each moment it mixes the new input with what it remembers. The same weights are used at every step, so it can read sequences of any length.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "“The”" }, { t: "memory", tone: "pos" }, { t: "+ “cat”" }, { t: "memory", tone: "pos" }, { t: "+ “sat”" }, { t: "memory", s: "of the whole sentence", tone: "goal" }] }, say: "Drawn out over time, it is a deep network with one layer per word, and all layers share their weights." },
    ],
    maths: [
      { say: "New memory = old memory and new input, mixed and squashed:", tex: "\\mathbf{h}_t = \\tanh(W\\mathbf{h}_{t-1} + U\\mathbf{x}_t + \\mathbf{b})" },
      { say: "How much does the end depend on the start? By the chain rule, it is a product with one factor per step:", tex: "\\frac{\\partial h_T}{\\partial h_1} = \\prod_{t=2}^{T} W\\,(1-h_t^2)" },
      { say: "Below 1 it dies out, above 1 it explodes:", tex: "0.8^{50} \\approx 0.00001, \\qquad 1.2^{50}\\approx 9100" },
    ],
    bench: "A network with a single memory cell over 14 moments. Tap the boxes at the bottom to feed it a sound.",
    experiments: [
      { try: "Make one sound at the start and play through time.", set: { taps: 1, w: 0.8, u: 1, act: "tanh", t: 0, playing: true }, see: "The memory fades with each step. After 14 moments only a trace is left." },
      { try: "Take the squashing away and raise the weight above 1.", set: { taps: 1, w: 1.3, u: 1, act: "linear", t: 14, playing: false }, see: "Now the memory grows at every step. In a long text it would overflow. That is the **exploding gradient**." },
      { try: "Use a negative weight.", set: { taps: 1, w: -0.9, u: 1, act: "tanh", t: 14, playing: false }, see: "The memory flips sign at every step. Recurrent networks can swing like a pendulum, which is handy for rhythms and useless for facts." },
      { try: "Make a sound at every moment.", set: { taps: 16383, w: 0.8, u: 1, act: "tanh", t: 14, playing: false }, see: "The memory saturates near 1. The first sound can no longer be told apart from the rest: the lower curve shows that the end hardly depends on it." },
    ],
    hood: ["Training unrolls the network over time and runs ordinary backpropagation, hence **backpropagation through time**. For long sequences this is cut into chunks. Exploding gradients are easy to treat: if the gradient is too long, shorten it (**gradient clipping**). Vanishing ones are the real trouble, because you cannot tell a lost signal from no signal."],
    code: "h = torch.zeros(hidden)\nfor x in sequence:                    # one step at a time, no shortcuts\n    h = torch.tanh(W @ h + U @ x + b)\nanswer = V @ h",
    practice: ["Early speech recognition and translation ran on recurrent networks. They are still used on tiny devices, since they need only one step of work per moment and a fixed amount of memory."],
    quiz: [
      { q: "Why can a recurrent network not make full use of a GPU?", options: ["Each step needs the result of the one before", "It has too many weights"], answer: 0, why: "It must go through the text in order. Transformers look at all words at once, which is a main reason why they took over." },
      { q: "A recurrent network reads 1,000 words. How many different weight matrices W does it use?", options: ["1,000", "One"], answer: 1, why: "The same weights at every step. That is what lets it handle any length." },
    ],
    deeper: ["Recent **state-space models** such as Mamba revive recurrence. The memory update is kept linear, without tanh, and is carefully set up so that it neither fades nor explodes. A linear update can also be computed in parallel. The result reads very long sequences at a cost that grows only in proportion to their length."],
  },
  {
    slug: "lstm-gru", title: "LSTMs and GRUs", minutes: 9, also: ["long short-term memory", "gated recurrent unit", "gates", "cell state", "forget gate"],
    summary: "Put gates on the memory, and make it hold one number for as long as you like.",
    intuition: [
      "A plain recurrent network rewrites its whole memory at every word, like a whiteboard that everyone smudges. An LSTM has a notebook and three rules: when to **write**, when to **erase**, and when to **read out**.",
      "The rules are **gates**: numbers between 0 (shut) and 1 (open). The network learns when to open them. If the gates stay shut, a note stays exactly as it was, for a hundred steps if need be.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Old memory" }, { t: "× forget gate", s: "keep how much?", tone: "neg" }, { t: "+ input gate × new", s: "write how much?", tone: "pos" }, { t: "New memory", tone: "goal" }] }, say: "Note the plus sign. The memory is added to, not pushed through a squashing function at every step. That is what lets it last." },
    ],
    maths: [
      { say: "Each gate looks at the input and the previous output, and a sigmoid keeps it between 0 and 1:", tex: "\\mathbf{f}_t = \\sigma(W_f[\\mathbf{h}_{t-1},\\mathbf{x}_t]+\\mathbf{b}_f), \\qquad \\mathbf{i}_t = \\sigma(W_i[\\mathbf{h}_{t-1},\\mathbf{x}_t]+\\mathbf{b}_i)" },
      { say: "The memory cell: keep some, add some.", tex: "\\mathbf{c}_t = \\mathbf{f}_t\\odot\\mathbf{c}_{t-1} + \\mathbf{i}_t\\odot\\tilde{\\mathbf{c}}_t" },
      { say: "Going back through the cell, the gradient is multiplied only by the forget gate. If that is near 1, the gradient survives:", tex: "\\frac{\\partial c_t}{\\partial c_{t-1}} \\approx f_t" },
      { say: "A GRU uses one gate for both jobs. What it writes, it must forget:", tex: "\\mathbf{h}_t = (1-\\mathbf{z}_t)\\odot\\mathbf{h}_{t-1} + \\mathbf{z}_t\\odot\\tilde{\\mathbf{h}}_t" },
    ],
    bench: "Numbers stream in. Remember only the one marked in the “remember!” row.",
    experiments: [
      { try: "Mark only the first value.", set: { flags: 1, write: 10, keep: 5, kind: "lstm" }, see: "The LSTM writes 0.9 and carries it to the end almost unharmed, although 13 other values went by. The plain network's memory has faded." },
      { try: "Mark a second value later on.", set: { flags: 513, write: 10, keep: 5, kind: "lstm" }, see: "At moment 10 the forget gate shuts, the old note is wiped, and the new one is written." },
      { try: "Make the gates indecisive.", set: { flags: 1, write: 2, keep: 5, kind: "lstm" }, see: "The input gate now stands ajar all the time, so every passing value leaks in and spoils the note." },
      { try: "Lower the forget gate bias to 0.", set: { flags: 1, write: 10, keep: 0, kind: "lstm" }, see: "Half of the memory is lost at every step. For this reason LSTMs are usually started with a forget bias of 1 or more: remember by default." },
    ],
    hood: ["On the bench the gates are wired by hand to the “remember!” signal, so you can see what they do. A real LSTM has hundreds of cells and learns its gates from data. In one well-known experiment on text, researchers found single cells that kept track of whether a quotation was still open, or how long the line was."],
    code: "f = torch.sigmoid(Wf @ torch.cat([h, x]) + bf)\ni = torch.sigmoid(Wi @ torch.cat([h, x]) + bi)\nnew = torch.tanh(Wc @ torch.cat([h, x]) + bc)\nc = f * c + i * new\no = torch.sigmoid(Wo @ torch.cat([h, x]) + bo)\nh = o * torch.tanh(c)",
    practice: ["From about 2014 to 2017 LSTMs ran much of the world's speech recognition and machine translation. They are still a sound choice for sensor data and time series of moderate size."],
    quiz: [
      { q: "Forget gate at 1 and input gate at 0. What happens to the memory?", options: ["It is erased", "It stays exactly the same"], answer: 1, why: "Keep everything, add nothing. That is how it carries information over long distances." },
      { q: "What is the main difference between a GRU and an LSTM?", options: ["A GRU has fewer gates and no separate cell", "A GRU cannot remember"], answer: 0, why: "It is simpler, a little faster, and usually about as good." },
    ],
    deeper: ["Compare $c_t = f\\,c_{t-1} + \\dots$ with the residual connection $x + f(x)$. Both give the signal, and the gradient, a road with no obstacles. The LSTM found this for depth in **time** in 1997, and ResNet found it for depth in **layers** in 2015. It is probably the most useful single idea for training deep things."],
  },
  {
    slug: "embeddings", title: "Embeddings", minutes: 13, also: ["word2vec", "word vectors", "semantic similarity", "king minus man plus woman", "vector representation", "glove", "contextual embeddings", "sentence embeddings"],
    summary: "Count which words keep each other's company, and meaning appears on a map.",
    intuition: [
      "You have never seen the word *tesgüino*. But: “A bottle of tesgüino is on the table. Everyone likes tesgüino. Tesgüino makes you drunk.” Now you know roughly what it is. **You know a word by the company it keeps.**",
      "An embedding turns that into geometry. Each word becomes a list of numbers, a place on a map, so that words used in similar ways end up close together.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[0, 0, 1, 0, 0]], name: "“cat” as entry 3 of the vocabulary" }, "→", { m: [[0.7, -0.2, 0.9]], name: "“cat” as an embedding" }] }, say: "A row number says nothing about meaning: 3 is no closer to 4 than to 40,000. An embedding does, since similar words have similar numbers." },
      { d: { kind: "flow", nodes: [{ t: "king" }, { t: "− man", tone: "neg" }, { t: "+ woman", tone: "pos" }, { t: "≈ queen", tone: "goal" }] }, say: "Even directions can carry meaning. The step from “man” to “woman” is much the same as the one from “king” to “queen”." },
    ],
    maths: [
      { say: "An embedding layer is a table $E$ with one row per word. Looking up word $i$ means taking row $i$:", tex: "\\mathbf{e}_i = E_{i,:}" },
      { say: "Similarity is the cosine of the angle between two rows:", tex: "\\text{sim}(a,b) = \\frac{\\mathbf{e}_a\\cdot\\mathbf{e}_b}{\\lVert\\mathbf{e}_a\\rVert\\,\\lVert\\mathbf{e}_b\\rVert}" },
      { say: "The bench measures how much more often two words meet than chance would predict, and then compresses that table to 8 numbers per word:", tex: "\\text{PMI}(a,b) = \\log\\frac{p(a,b)}{p(a)\\,p(b)}" },
    ],
    bench: "Tap any word. The map was computed in your browser from simple made-up sentences, by counting.",
    experiments: [
      { try: "Read only 30 sentences.", set: { n: 30, word: "cat" }, see: "The map is mostly accident. Many words turned up once or never." },
      { try: "Read 600.", set: { n: 600, word: "paris" }, see: "Cities gather in one place, and food, animals and royalty have theirs. Nobody told the program what a city is." },
      { try: "Look at the word sum: king − man + woman.", set: { n: 600, a: "king", minus: "man", plus: "woman" }, see: "Queen comes first. It follows from the counting alone: “king” and “man” share *his* and *beard*, “queen” and “woman” share *her* and *necklace*." },
      { try: "Try paris − rome + delhi.", set: { n: 600, a: "paris", minus: "rome", plus: "delhi", word: "delhi" }, see: "Another city, but it means nothing special: our sentences say nothing that tells the cities apart. The map holds only what was in the text." },
    ],
    hood: ["Neural networks learn the table $E$ like any other weights. **Word2vec** trains it to predict neighbouring words, and it was later shown to do almost the same as compressing the counting table on the bench. In a language model, $E$ is the very first layer, and it is learned along with everything else."],
    code: "table = nn.Embedding(num_embeddings=50_000, embedding_dim=768)\nvectors = table(torch.tensor([17, 402, 9]))      # shape (3, 768)\n\nsim = F.cosine_similarity(vectors[0], vectors[1], dim=0)",
    practice: ["Products, songs, users and proteins can all be embedded. Search by meaning (“cheap flight” finds “low-cost airline”) compares embeddings of whole sentences. That is the basis of retrieval, which has its own lesson later."],
    quiz: [
      { q: "Old word2vec gives “bank” one single vector. Why is that a problem?", options: ["The word is too short", "River bank and money bank are squeezed into one place"], answer: 1, why: "One vector per word cannot follow context. Attention solves this: it adjusts each word's vector by looking at its neighbours." },
      { q: "In your data, “doctor” appears mostly with “he”. What will the embedding do?", options: ["Correct for it", "Absorb it"], answer: 1, why: "It copies the patterns of its text, prejudices included. This has been measured in widely used embeddings." },
    ],
    deeper: [
      "A map with two dimensions is a heavy simplification of 8, let alone 768. Points that look close on the flat map may be far apart in the full space, and the reverse. Trust the similarity numbers, and treat pretty embedding plots as a hint at best.",
      "In such a table, “bank” has one arrow for the river and the money. In a transformer the arrow that enters is the same, but each layer mixes in the neighbours, so that a different one comes out in each sentence (**contextual** embeddings). For whole sentences the arrows are averaged and trained with pairs that belong together. And embeddings copy what they read: if texts link nurses with women, so do the arrows. Test for this before a decision depends on them.",
    ],
  },
  {
    slug: "graph-neural-networks", title: "Graph neural networks", minutes: 9, also: ["gnn", "graph", "message passing", "graph convolution", "gcn", "node classification", "link prediction", "oversmoothing", "knowledge graph", "molecule"],
    summary: "Let people average with their friends, and see groups appear, and then disappear again.",
    intuition: [
      "You want to know what kind of music somebody likes, and you only have a vague hint. Ask what their friends like. Friends tend to be alike, so their hints help. And their friends' friends say a little more.",
      "A **graph** is a set of things and the links between them: people, atoms in a molecule, pages, roads. A **graph neural network** lets every node collect messages from its neighbours and update itself. After two rounds, each node knows something about its surroundings two steps away.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Neighbours", s: "send what they know", tone: "neg" }, { t: "Collect", s: "sum, mean or maximum" }, { t: "Update", s: "mix with own state", tone: "pos" }, { t: "New state", tone: "goal" }], back: "once per layer" }, say: "All nodes do this at the same time, with the same weights." },
    ],
    maths: [
      { say: "One round for node $v$ with neighbours $N(v)$. The order of the neighbours must not matter, so their messages are added or averaged:", tex: "\\mathbf{h}_v' = \\phi\\Big(W\\cdot\\text{mean}\\{\\mathbf{h}_u : u\\in N(v)\\cup\\{v\\}\\}\\Big)" },
      { say: "For all nodes at once it is a matrix product. $A$ has a 1 for each link, $I$ adds each node itself, and $D$ counts the neighbours:", tex: "H' = \\phi\\big(D^{-1}(A+I)\\,H\\,W\\big)" },
      { say: "After $k$ rounds, a node has heard from everything up to $k$ links away. But averaging again and again makes all values equal:", tex: "\\big(D^{-1}(A+I)\\big)^k H \\;\\to\\; \\text{the same for every node}" },
    ],
    bench: "24 people in two groups. Each starts with a noisy hint of the group they belong to. In each round, everybody averages with their friends.",
    experiments: [
      { try: "Look at the hints alone.", set: { rounds: 0, across: 0.03, noise: 1, seed: 3 }, see: "About 69% are right. Red rings mark people whose hint points to the wrong group." },
      { try: "Let them talk for two rounds.", set: { rounds: 2, across: 0.03, noise: 1, seed: 3 }, see: "In 120 such graphs, 86% are now right. The noise averages out, and the hint of the group stays, because most friends belong to it." },
      { try: "Let them talk for thirty rounds.", set: { rounds: 30, across: 0.03, noise: 1, seed: 3 }, see: "Everybody has nearly the same value. This is called **oversmoothing**, and it is why most graph networks have only two to four layers." },
      { try: "Mix the groups completely.", set: { rounds: 2, across: 0.35, noise: 1, seed: 3 }, see: "Friends no longer say anything about the group, and listening to them does harm. The links must mean something. Look at that before you use them." },
    ],
    hood: [
      "The bench leaves out the weights $W$ and the bend, so that you see what the links alone do. A real network learns them by backpropagation, with a loss on the few nodes whose answer is known.",
      "Attention can replace the plain mean, so that some neighbours count for more. Seen this way, a transformer is a graph network in which every word is linked to every other, and a graph network is a transformer that is only allowed to look along the links.",
    ],
    practice: ["Molecules are graphs of atoms, and such networks predict their properties and find candidates for new drugs. Map services use them to estimate travel times, banks to find rings of fraudsters who share a phone or an address, shops to recommend. If your links carry little information, boosted trees on the features of each node are hard to beat."],
    quiz: [
      { q: "Why do graph networks add up or average the messages?", options: ["The neighbours have no natural order, so the result must not depend on one", "It saves memory"], answer: 0, why: "A graph has no first or second neighbour. Sums, means and maxima give the same result in any order." },
      { q: "How far can a node see after three rounds?", options: ["Three links", "Everywhere"], answer: 0, why: "Each round carries information one link further." },
    ],
    deeper: ["Such a network cannot tell all graphs apart. It is at most as sharp as a classic test (**Weisfeiler–Lehman**), which confuses, for example, a ring of six with two triangles. Remedies are extra features such as the position in the graph, or attention between all nodes. Very large graphs do not fit into memory with all their neighbours, so in training one draws a few neighbours per node (GraphSAGE)."],
  },
  {
    slug: "attention", title: "Attention", minutes: 11, also: ["query key value", "soft lookup", "attention mechanism", "bahdanau"],
    summary: "Let one word ask a question of all the others, and see where its meaning comes from.",
    intuition: [
      "“The animal did not cross the street because **it** was too tired.” What is “it”? The animal. Now change one word: “…because it was too **wide**.” Suddenly “it” is the street. You did that by looking back at the right word.",
      "Attention gives a network that ability. A word sends out a **query** (“I am looking for something that can be tired”). Every other word holds up a **key** (“I am alive and can be tired”). Where they match, information flows.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Query", s: "what am I looking for?", tone: "goal" }, { t: "Compare with keys", s: "dot product", tone: "neg" }, { t: "Softmax", s: "shares that add up to 1" }, { t: "Mix the values", tone: "pos" }] }, say: "It works like a dictionary that gives you, instead of the one entry you asked for, a blend of all entries weighted by how well they match." },
    ],
    maths: [
      { say: "Compare the query with every key. More match, higher score:", tex: "s_i = \\frac{\\mathbf{q}\\cdot\\mathbf{k}_i}{\\sqrt{d}}" },
      { say: "Turn the scores into shares:", tex: "a_i = \\frac{e^{s_i}}{\\sum_j e^{s_j}}" },
      { say: "The result is the average of the values, weighted by those shares:", tex: "\\mathbf{o} = \\sum_i a_i\\,\\mathbf{v}_i" },
    ],
    bench: "Change what “it” is looking for. The shading shows how much it takes from each word.",
    experiments: [
      { try: "End the sentence with “tired”.", set: { end: "tired", q0: 1, q1: 0.5, q2: 2, q3: 0, q4: 0, sharp: 1, hard: false }, see: "“It” looks for something that can be tired and finds the animal." },
      { try: "End it with “wide”.", set: { end: "wide", q0: 0, q1: 0.5, q2: 0, q3: 2, q4: 0, sharp: 1, hard: false }, see: "Same words, same keys, different query. Now it settles on the street." },
      { try: "Make the scores completely blunt.", set: { sharp: 0, hard: false }, see: "Every word gets the same share. The result is an average of the whole sentence, which says very little." },
      { try: "Pick only the best match.", set: { sharp: 1, hard: true }, see: "Clear, but there is a catch: a hard choice has no slope. Nudge the query and nothing changes, so nothing can be learned. The soft version is there **for the sake of the gradient**." },
    ],
    hood: ["The numbers on this bench were written by hand, with readable labels, so that you can follow them. A real model learns its queries, keys and values, and its directions rarely have such neat names. The arithmetic is exactly the same."],
    code: "scores = keys @ query / math.sqrt(d)        # one number per word\nweights = torch.softmax(scores, dim=0)      # shares that sum to 1\nresult = weights @ values",
    practice: ["Attention first appeared in 2014 to help translation. While writing each word, the network looked back at the relevant words of the source sentence, and long sentences suddenly worked. Three years later came a bolder idea: what if attention is **all** you need?"],
    quiz: [
      { q: "The attention shares for one query add up to…", options: ["The number of words", "1", "Anything"], answer: 1, why: "Softmax guarantees it. Attention has a fixed budget to spend." },
      { q: "Why is attention better at long distances than an RNN?", options: ["Every word is one step away from every other", "It has more weights"], answer: 0, why: "In an RNN, word 1 reaches word 100 through 99 rewritings. With attention it is looked up directly." },
    ],
    deeper: ["Where does $\\sqrt d$ come from? The dot product of two random vectors with $d$ numbers of spread 1 has a spread of $\\sqrt d$. Without the division, scores in a wide model would be so large that softmax puts everything on one word, and its gradient would vanish."],
  },
];
