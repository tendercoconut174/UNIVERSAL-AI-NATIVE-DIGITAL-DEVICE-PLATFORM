import type { Lesson } from "../../../types.ts";

const chapter = "Neural networks (layers of simple units)";
const relu = (x: number) => Math.max(0, x);

export const NETWORKS: Lesson[] = [
  {
    slug: "perceptron", title: "The perceptron (one artificial neuron)", chapter, minutes: 11, also: ["perceptron", "artificial neuron", "biological neuron", "weights and bias", "linear separability", "xor problem", "threshold"],
    summary: "One artificial neuron: it adds up its inputs and decides yes or no.",
    idea: {
      what: "The perceptron is the simplest artificial neuron: a small rule that multiplies each input by a weight, adds everything up and says yes if the total is above zero. It learns by changing the weights a little whenever it is wrong.",
      problem: "Many decisions weigh several hints against each other. Should you go to the party? It matters who goes, how much you like them, and whether it rains. You could write down how much each hint counts, but it is better if a program finds those numbers from past decisions.",
      example: {
        say: "Going to a party. Asha counts +2, Ben counts +1 and rain counts −3. The starting value is −1, because you would rather stay at home. You go if the total is above 0.",
        table: { head: ["Who and what", "Calculation", "Total", "Decision"], rows: [["Asha goes", "2 − 1", "1", "go"], ["Ben goes", "1 − 1", "0", "stay"], ["Both go", "2 + 1 − 1", "2", "go"], ["Both go, it rains", "2 + 1 − 3 − 1", "−1", "stay"]] },
        then: "The weights 2, 1 and −3 say how much each input counts. The −1 says how hard you are to persuade. Learning means finding these four numbers.",
      },
      words: [
        { term: "Input", means: "one number that goes in, such as 1 for “Asha goes” and 0 for “she does not”." },
        { term: "Weight", means: "how much an input counts. A negative weight counts against." },
        { term: "Bias", means: "a number that is always added. It moves the limit for saying yes." },
        { term: "To fire", means: "to answer yes, because the total is above zero." },
      ],
    },
    intuition: ["A nerve cell does something loosely similar. It collects signals from other cells, some exciting and some calming, and fires if the total is strong enough. A real neuron is vastly more complicated, so take “inspired by the brain” with a grain of salt."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Inputs", s: "who is going" }, { t: "× weights", s: "how much each counts", tone: "neg" }, { t: "Add up + bias", tone: "pos" }, { t: "Above zero?", s: "fire", tone: "goal" }] }, say: "**Weights** say how much each input counts. The **bias** says how easily you are persuaded in general." },
    ],
    bench: "Left: the neuron looking at one case. Right: all four cases. Set the weights so that every dot lies on ground of its own colour.",
    experiments: [
      { try: "Teach it “go only if both go”.", set: { gate: "and", w1: 0.4, w2: -0.6, b: 0.1, i: 0, playing: true }, see: "After a handful of corrections it has all four right. It only changes when it makes a mistake." },
      { try: "Teach it “at least one”.", set: { gate: "or", w1: 0.4, w2: -0.6, b: 0.1, i: 0, playing: true }, see: "Same neuron, same rule, a different line." },
      { try: "Now “exactly one, but not both”.", set: { gate: "xor", w1: 0.4, w2: -0.6, b: 0.1, i: 0, playing: true }, see: "It never settles. Try it by hand if you like. The two orange dots sit on opposite corners, and one straight line cannot fence them off from the two blue ones." },
    ],
    hood: [
      "**1. Multiply.** Each input is multiplied by its weight.",
      "**2. Add up.** All products and the bias give one number, the score.",
      "**3. Decide.** Above zero means yes, otherwise no.",
      "**4. Compare with the right answer.** If the decision was right, nothing changes.",
      "**5. Correct.** If it said no and should have said yes, every weight whose input was on goes up a little. In the opposite case it goes down.",
      "**6. Repeat** with the next example, until there are no mistakes left, or until you give up.",
      "**What it cannot do:** its border is always one straight line. “Exactly one, but not both” needs more than that. This is the famous **XOR problem**, and the way out is to use several neurons in layers.",
    ],
    maths: [
      { say: "The sum is a dot product plus a bias:", tex: "z = w_1x_1 + w_2x_2 + b = \\mathbf{w}\\cdot\\mathbf{x} + b", where: [["x_1, x_2", "the inputs"], ["w_1, w_2", "their weights"], ["b", "the bias"], ["z", "the total, also called the score"]] },
      { say: "It fires if the sum is positive:", tex: "\\hat y = \\begin{cases}1 & z > 0\\\\ 0 & \\text{otherwise}\\end{cases}" },
      { say: "The learning rule: if the answer is right, do nothing. If it is wrong, move each weight towards the right answer, in proportion to its input:", tex: "w_i \\leftarrow w_i + \\eta\\,(y-\\hat y)\\,x_i", where: [["\\eta", "the learning rate, a small number such as 0.1"], ["y", "the right answer, 0 or 1"], ["\\hat y", "what the neuron said"]] },
    ],
    code: "for x, y in data:\n    guess = 1 if w @ x + b > 0 else 0\n    w += lr * (y - guess) * x\n    b += lr * (y - guess)",
    detail: {
      use: ["You want to understand networks: every unit in them does this sum.", "Two groups can be split by one straight line, and speed is everything.", "Data arrives one example at a time and the rule should adjust on the way."],
      avoid: ["The border between the groups is curved or has corners.", "You need a probability and not just yes or no. Logistic regression gives one.", "The groups overlap. Then the simple rule never comes to rest."],
      mistakes: [
        { see: "The number of mistakes never reaches zero, however long it trains.", fix: "No straight line separates the data. Use logistic regression, better features, or a network with a hidden layer." },
        { see: "All answers are yes, or all are no.", fix: "Check that there is a bias. Without one, the border always runs through the origin." },
        { see: "One input decides everything.", fix: "It is probably measured in much larger numbers than the others. Bring all inputs to a similar scale." },
      ],
    },
    practice: ["You will rarely see a lone perceptron at work. But the sum inside it, $\\mathbf{w}\\cdot\\mathbf{x}+b$, sits in every unit of every network, billions of times over."],
    quiz: [
      { q: "A weight is strongly negative. What does its input do?", options: ["Nothing at all happens", "Argues against firing", "It always makes it fire"], answer: 1, why: "When that input is on, it pulls the sum down." },
      { q: "What does the bias do to the border line?", options: ["Turns it to a new angle", "Shifts it without turning it", "Makes both sides longer"], answer: 1, why: "The weights set the direction, the bias sets the position." },
    ],
    deeper: ["Rosenblatt's rule comes with a proof: if a separating line exists, it will be found after a finite number of mistakes. If the widest possible margin is $\\gamma$ and the points lie within radius $R$, there are at most $(R/\\gamma)^2$ mistakes, no matter how many points or dimensions there are."],
  },
  {
    slug: "neural-networks", title: "Neural networks (neurons in layers)", chapter, minutes: 15, also: ["forward propagation", "layers", "hidden layer", "multilayer perceptron", "mlp", "neurons and layers", "forward pass", "width and depth"],
    summary: "Many simple neurons in layers, which together can learn complicated patterns.",
    idea: {
      what: "Neural networks are programs in which many simple neurons work in layers: the answers of one layer are the inputs of the next. Together they can draw borders that no single neuron can.",
      problem: "One neuron can only split the world with one straight line. Take a lamp with two switches, one at each end of the stairs. It is on if exactly one switch is up. No single line separates “on” from “off”. Two neurons and a third that listens to them can do it.",
      example: {
        say: "The lamp with two switches (1 means up). Unit A adds up both switches. Unit B adds them up and subtracts 1. Both replace negative results by 0. The output is A − 2 × B.",
        table: { head: ["Switch 1", "Switch 2", "Unit A", "Unit B", "Output A − 2B"], rows: [["0", "0", "0", "0", "0: off"], ["1", "0", "1", "0", "1: on"], ["0", "1", "1", "0", "1: on"], ["1", "1", "2", "1", "0: off"]] },
        then: "Neither A nor B knows the answer. A counts the switches, and B notices when both are up. The output combines the two. This is what layers do: later ones build on what earlier ones found out.",
      },
      words: [
        { term: "Unit", means: "one artificial neuron in a network." },
        { term: "Layer", means: "a group of units that all look at the same inputs." },
        { term: "Hidden layer", means: "a layer between input and output. You see neither its input nor its output from outside." },
        { term: "Parameters", means: "all weights and biases together. They are what is learned." },
        { term: "Forward propagation", means: "calculating the answer, layer by layer, from left to right." },
      ],
    },
    intuition: ["Think of a newspaper. Reporters look at the raw events, editors read only what the reporters wrote, and the chief editor reads only what the editors made of it. Nobody at the top saw the events, and yet the front page is about them. In a network for photos, the first layers see edges, later ones shapes, and the last ones faces."],
    picture: [
      { d: { kind: "net", layers: [{ n: 2, name: "input" }, { n: 3, name: "hidden layer" }, { n: 1, name: "output" }] }, say: "Every line is a weight. Every unit adds up what arrives, adds its bias and bends the result. Hidden layers are called hidden simply because you see neither their input nor their output from outside." },
      { d: { kind: "flow", nodes: [{ t: "$\\mathbf{x}$" }, { t: "$W_1\\mathbf{x}+\\mathbf{b}_1$", s: "mix", tone: "neg" }, { t: "bend", tone: "pos" }, { t: "$W_2\\mathbf{h}+\\mathbf{b}_2$", s: "mix again", tone: "neg" }, { t: "answer", tone: "goal" }] }, say: "Running from left to right is called **forward propagation**. It is mix, bend, mix, bend." },
    ],
    bench: "Tap any line or unit to change its number. Drag the white dot to feed in a different input.",
    experiments: [
      { try: "Watch the signals run forward.", set: { view: "forward", reveal: 0, playing: true }, see: "First the three hidden units get their values, and only then can the output work out its own." },
      { try: "Load a hand-made solution to “exactly one corner pair”.", set: { act: "tanh", w0: 3, w1: 3, w2: -3, w3: -3, w4: 0, w5: 0, w6: 4, w7: 4, w8: 0, w9: -2, w10: -2, w11: 0, w12: 4, view: "forward", reveal: 99, x: 0.6, y: 0.6 }, see: "This is the XOR problem that beat the perceptron. Unit 1 watches the top right corner and unit 2 the bottom left. The output says orange if either one fires. Two lines and a combination get about nine in ten right. It only slips on dots close to the middle, where the corners meet." },
      { try: "Take the bend away from that solution.", set: { act: "linear", w0: 3, w1: 3, w2: -3, w3: -3, w4: 0, w5: 0, w6: 4, w7: 4, w8: 0, w9: -2, w10: -2, w11: 0, w12: 4, train: false, view: "forward", reveal: 99 }, see: "The pattern is gone and one colour covers everything. Without the bend, the two units cancel out exactly. And whatever weights you try, you will only ever get one straight split: without the bend, two layers are no better than one." },
      { try: "Start from scratch and let it learn the dots.", set: { w0: -0.8, w1: 0.4, w2: 0.3, w3: -0.3, w4: 0.9, w5: 0.1, w6: 0.4, w7: -0.8, w8: -1, w9: 0, w10: 0, w11: 0, w12: 0, act: "tanh", train: true, reveal: 99, view: "forward" }, see: "Watch the small maps. The hidden units turn and slide until their three views, taken together, are enough to answer. They invent a solution of their own, usually not the tidy one from before." },
      { try: "Turn the signals round.", set: { view: "backward", reveal: 0, playing: true, train: false, x: 0.35, y: -0.15, target: 1 }, see: "Now the numbers say who is to blame for the error. They start at the output and spread backwards. How that works is the subject of the backpropagation lesson." },
    ],
    hood: [
      "**1. Put the inputs into a list**, one number per input unit.",
      "**2. Each hidden unit adds up** all inputs, each times its own weight, and adds its bias.",
      "**3. Bend the result.** Without a bend, all layers together would be no better than one. The next lesson shows why.",
      "**4. Pass the results on** as the inputs of the next layer, and repeat.",
      "**5. The last layer gives the answer:** one number for a yes or no, or one per class.",
      "**In real code nobody loops over units.** A layer is one matrix multiplication, and a batch of 256 inputs is multiplied in a single call. GPUs are built for that. A layer with 4,096 inputs and 4,096 units has almost 17 million weights.",
    ],
    maths: [
      { say: "A whole layer at once is a matrix times a vector, then a bend $\\phi$ applied to each number:", tex: "\\mathbf{h} = \\phi(W_1\\mathbf{x} + \\mathbf{b}_1)", where: [["\\mathbf{x}", "the inputs, as a list"], ["W_1", "the weights of the first layer, one row per unit"], ["\\mathbf{b}_1", "one bias per unit"], ["\\phi", "the bend, such as tanh"], ["\\mathbf{h}", "the results of the hidden layer"]] },
      { say: "The output layer mixes the hidden units, and a sigmoid turns the result into a chance:", tex: "p = \\sigma(W_2\\mathbf{h} + b_2)", where: [["\\sigma", "the sigmoid, which squeezes any number between 0 and 1"], ["p", "the chance of “yes”"]] },
      { say: "Count the parameters of this one: 2 × 3 weights, 3 biases, 3 × 1 weights and 1 bias.", tex: "6 + 3 + 3 + 1 = 13" },
    ],
    code: "import torch.nn as nn\n\nmodel = nn.Sequential(\n    nn.Linear(2, 3),    # 2 x 3 weights and 3 biases\n    nn.Tanh(),\n    nn.Linear(3, 1),    # 3 weights and 1 bias\n)\nsum(p.numel() for p in model.parameters())   # 13",
    detail: {
      use: ["Pictures, sound and text, where nobody can say which features matter.", "There is a lot of data, and simpler models have stopped improving.", "Several kinds of input or output have to be handled by one model."],
      avoid: ["A table with a few thousand rows. Boosted trees are usually better and quicker.", "Somebody must be able to follow each decision.", "There is hardly any data, and no trained network to start from."],
      mistakes: [
        { see: "The loss does not move at all.", fix: "Try to learn just ten examples by heart. If even that fails, there is a bug: a wrong label order, a missing bend, or a learning rate that is far off." },
        { see: "Good on training data, poor on new data.", fix: "The network is learning by heart. Get more data, or see the lessons on dropout and data augmentation." },
        { see: "Error message about shapes that do not match.", fix: "Write down the size after every layer. The outputs of one layer must be as many as the inputs of the next." },
      ],
      compare: { head: ["", "One neuron", "A network"], rows: [["Border", "one straight line", "almost any shape"], ["Finds features by itself", "no", "yes, in the hidden layers"], ["Data needed", "little", "much"], ["Easy to explain", "yes, by the weights", "hardly"]] },
    },
    practice: ["Everything after this lesson is a variation. Convolutional networks share weights across an image. Transformers let the units look at each other. Underneath it is still mix and bend."],
    quiz: [
      { q: "A network has layers of 10, 20 and 5 units. How many weights, not counting biases?", options: ["35", "300", "1,000"], answer: 1, why: "10 × 20 + 20 × 5 = 300." },
      { q: "Two hidden units always produce the same value. What can you say?", options: ["The network is twice as sure", "One of them is wasted", "The network learns twice as fast"], answer: 1, why: "The next layer learns nothing from the second. This is what happens if you start with equal weights." },
    ],
    deeper: ["The **universal approximation theorem** says that a single hidden layer, if wide enough, can come as close as you like to any continuous function. It does not say how wide, or that training will find it. Depth is the practical answer: some functions that a deep network expresses with a few hundred units would need exponentially many in a single layer."],
  },
  {
    slug: "activation-functions", title: "Activation functions (the bend after each unit)", chapter, minutes: 12, also: ["relu", "gelu", "sigmoid", "tanh", "vanishing gradient", "nonlinearity", "leaky relu", "swish", "silu", "swiglu", "dying relu"],
    summary: "The small bend after each neuron, without which a deep network could only draw straight lines.",
    idea: {
      what: "Activation functions are small fixed rules that bend the result of every unit, for example “replace negative numbers by 0”. Without such a bend, a network of any depth could only draw straight lines.",
      problem: "Two layers without a bend do no more than one. If the first doubles a number and the second triples it, you could have multiplied by 6 at once. Stack a hundred such layers and you still have one multiplication. The bend between them is what makes depth worth having.",
      example: {
        say: "The same five totals, sent through three common activation functions.",
        table: { head: ["Total", "ReLU", "Tanh", "Sigmoid"], rows: [["−2", "0", "−0.96", "0.12"], ["−0.5", "0", "−0.46", "0.38"], ["0", "0", "0", "0.50"], ["1", "1", "0.76", "0.73"], ["3", "3", "1.00", "0.95"]] },
        then: "ReLU cuts off everything negative and leaves the rest alone. Tanh squeezes every number between −1 and 1, and the sigmoid between 0 and 1. For large totals the last two hardly change any more, and this causes trouble in deep networks.",
      },
      words: [
        { term: "Activation", means: "the result of a unit after the bend." },
        { term: "ReLU", means: "keep positive numbers and turn negative ones into 0. It is short for rectified linear unit." },
        { term: "To saturate", means: "to reach the flat part of a curve, where the input can change and the output does not." },
        { term: "Vanishing gradient", means: "the slopes of many layers multiply to almost nothing, so early layers do not learn." },
      ],
    },
    intuition: ["Stack ten sheets of flat glass and you still look straight through. Only when one of them is curved do you get a lens. An activation function is the curve."],
    picture: [
      { d: { kind: "curve", x: [-3, 3], y: [-1.2, 3], lines: [{ f: relu, name: "ReLU", tone: "pos" }, { f: Math.tanh, name: "tanh", tone: "neg" }, { f: (z) => 0.5 * z * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (z + 0.044715 * z ** 3))), name: "GELU", tone: "goal", dash: true }] }, say: "Tanh squeezes both ends. ReLU cuts off the negative side and leaves the rest alone. GELU is a ReLU with a rounded corner." },
    ],
    bench: "Left: one unit's bend and its slope. Right: the best copy of the dashed curve that a layer of such units can make.",
    experiments: [
      { try: "Use no activation at all, with 16 units.", set: { act: "linear", units: 16, z: 0.8, depth: 10 }, see: "A straight line. All sixteen units together cannot do better." },
      { try: "Switch to ReLU with few units, then more.", set: { act: "relu", units: 4, z: 0.8, depth: 10 }, see: "The copy is made of straight pieces that meet at corners. Every unit can add one. Raise the number and the pieces hug the curve." },
      { try: "Look at the slope of a sigmoid through 10 layers.", set: { act: "sigmoid", units: 6, z: 0, depth: 10 }, see: "Even at its steepest point, one millionth is left. Early layers of a deep sigmoid network learn next to nothing. That is the **vanishing gradient**, and it held the field back for years." },
      { try: "Take ReLU and drag z below zero.", set: { act: "relu", units: 6, z: -1.5, depth: 10 }, see: "The slope is exactly 0. If a unit lands there for every input, it never gets a gradient again. It is a **dead** ReLU." },
    ],
    hood: [
      "**1. A unit adds up its inputs** and gets one number, positive or negative.",
      "**2. The activation function changes that number**, the same way for every unit in the layer. It has no weights and learns nothing.",
      "**3. Each unit adds one corner or curve** to the result. Many units with one corner each can follow any curve.",
      "**4. On the way back, its slope counts.** The blame for an error is multiplied by the slope of the bend. Where the curve is flat, no blame gets through.",
      "**5. Dead units.** If a ReLU gets negative totals for every example, its slope is 0 everywhere and it never learns again. A step that was too large is the usual cause. **Leaky ReLU** keeps a small slope on the negative side to prevent this.",
      "**What today's language models use:** GELU, or SwiGLU, which multiplies two mixes so that one acts as a gate for the other.",
    ],
    maths: [
      { say: "Why a bend is needed: two layers without one are just another single layer.", tex: "W_2(W_1\\mathbf{x}) = (W_2W_1)\\,\\mathbf{x}" },
      { say: "The most common one could hardly be simpler:", tex: "\\text{ReLU}(z) = \\max(0, z), \\qquad \\text{slope} = \\begin{cases}1 & z>0\\\\0 & z<0\\end{cases}", where: [["z", "the total of the unit"], ["\\max(0, z)", "the larger of 0 and $z$"]] },
      { say: "The sigmoid's slope is never more than a quarter. After ten layers, little is left of a gradient:", tex: "\\sigma'(z) \\le \\tfrac14 \\quad\\Rightarrow\\quad \\left(\\tfrac14\\right)^{10} \\approx 0.000001", where: [["\\sigma'", "the slope of the sigmoid"], ["10", "the number of layers in this example"]] },
      { say: "The smooth relatives of ReLU let a little of the negative side through. **SiLU** (also Swish) and the gate used in many language models, **SwiGLU**:", tex: "\\text{SiLU}(x) = x\\,\\sigma(x), \\qquad \\text{SwiGLU}(\\mathbf{x}) = \\text{SiLU}(W_1\\mathbf{x})\\odot W_2\\mathbf{x}", where: [["\\odot", "multiply number by number"], ["W_1, W_2", "two separate mixes of the same input"]] },
    ],
    code: "relu = lambda z: np.maximum(0, z)\ngelu = lambda z: 0.5 * z * (1 + np.tanh(np.sqrt(2/np.pi) * (z + 0.044715 * z**3)))",
    detail: {
      use: ["**ReLU** in hidden layers of image networks and small networks. It is fast and rarely wrong.", "**GELU or SwiGLU** in transformers.", "**Sigmoid** at the very end for a yes or no, **softmax** at the end for one of many classes."],
      avoid: ["Sigmoid or tanh in the hidden layers of a deep network. The slopes vanish.", "Any bend after the last layer when you predict a quantity, such as a price. ReLU there would make negative results impossible."],
      mistakes: [
        { see: "Many units always give 0.", fix: "They are dead ReLUs. Lower the learning rate, check the starting weights, or use Leaky ReLU or GELU." },
        { see: "The first layers hardly change during training.", fix: "The gradient vanishes on the way. Replace sigmoid or tanh by ReLU, and add normalisation and shortcuts." },
        { see: "The loss is strange although the code runs.", fix: "Perhaps softmax was applied twice. PyTorch's `CrossEntropyLoss` contains it already and wants the raw scores." },
      ],
      compare: { head: ["", "Range", "Steepest slope", "Typical place"], rows: [["ReLU", "0 and up", "1", "hidden layers"], ["Tanh", "−1 to 1", "1", "recurrent networks"], ["Sigmoid", "0 to 1", "0.25", "the end, and gates"], ["GELU", "about −0.17 and up", "about 1.13", "transformers"]] },
    },
    practice: ["A rule of thumb: ReLU or GELU in hidden layers, no activation at the end for predicting a quantity, a sigmoid for yes or no, and a softmax for choosing one out of many."],
    quiz: [
      { q: "You build a 50-layer network and forget the activations. What do you have?", options: ["A very powerful deep model", "A linear model that is slow to train", "A model that cannot train at all"], answer: 1, why: "All the matrices collapse into a single one." },
      { q: "Why did ReLU make deep networks trainable?", options: ["Its slope is 1 when active, so gradients survive", "Its output is always between 0 and 1, like a chance", "It has more weights than the older activations"], answer: 0, why: "1 × 1 × 1 … stays 1. For the sigmoid it is a quarter times a quarter times a quarter." },
    ],
    deeper: ["A ReLU network is piecewise linear: it cuts its input space into flat regions, with a different linear function on each. The number of regions can grow exponentially with depth but only polynomially with width. That is a concrete reason why deep beats wide."],
  },
];
