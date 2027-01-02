import type { Lesson } from "../../../types.ts";

const chapter = "Sequences (data in order)";

export const SEQUENCES: Lesson[] = [
  {
    slug: "recurrent-networks", title: "Recurrent networks (RNNs)", chapter, minutes: 12, also: ["rnn", "hidden state", "sequence", "backpropagation through time", "vanishing gradients", "many to one"],
    summary: "Networks that read a sequence one item at a time and keep a memory.",
    idea: {
      what: "Recurrent networks are networks that read a sequence one item at a time and carry a small memory from each step to the next. The memory is what they know about everything read so far.",
      problem: "An ordinary network takes a fixed number of inputs, and each input is a fresh start for it. But a sentence can have 5 words or 50, and the last word may only make sense because of the first. You need something that can read any length and remembers on the way.",
      example: {
        say: "A memory of one number. At every step, half of the old memory is kept and the new input is added. A sound (1) comes at the first and at the last moment.",
        table: { head: ["Moment", "Input", "Calculation", "Memory"], rows: [["1", "1", "0.5 × 0 + 1", "1"], ["2", "0", "0.5 × 1 + 0", "0.5"], ["3", "0", "0.5 × 0.5 + 0", "0.25"], ["4", "1", "0.5 × 0.25 + 1", "1.125"]] },
        then: "The same rule is used at every step, so the sequence can be as long as you like. But look at the first sound: after three steps only 0.125 of it is left. Forgetting too quickly is the great weakness of these networks.",
      },
      words: [
        { term: "Sequence", means: "data in an order that matters: words, notes, measurements over time." },
        { term: "Hidden state", means: "the memory: a list of numbers that is updated at every step." },
        { term: "Time step", means: "one item of the sequence and one update of the memory." },
        { term: "Unrolling", means: "drawing the network once per step, side by side. It then looks like a deep network." },
      ],
    },
    intuition: ["You read this sentence one word at a time, and by the end you still know how it began. You did not keep every letter. You kept a short, constantly rewritten note in your head."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "“The”" }, { t: "memory", tone: "pos" }, { t: "+ “cat”" }, { t: "memory", tone: "pos" }, { t: "+ “sat”" }, { t: "memory", s: "of the whole sentence", tone: "goal" }] }, say: "Drawn out over time, it is a deep network with one layer per word, and all layers share their weights." },
    ],
    bench: "A network with a single memory cell over 14 moments. Tap the boxes at the bottom to feed it a sound.",
    experiments: [
      { try: "Make one sound at the start and play through time.", set: { taps: 1, w: 0.8, u: 1, act: "tanh", t: 0, playing: true }, see: "The memory fades with each step. After 14 moments only a trace is left." },
      { try: "Take the squashing away and raise the weight above 1.", set: { taps: 1, w: 1.3, u: 1, act: "linear", t: 14, playing: false }, see: "Now the memory grows at every step. In a long text it would overflow. That is the **exploding gradient**." },
      { try: "Use a negative weight.", set: { taps: 1, w: -0.9, u: 1, act: "tanh", t: 14, playing: false }, see: "The memory flips sign at every step. Recurrent networks can swing like a pendulum, which is handy for rhythms and useless for facts." },
      { try: "Make a sound at every moment.", set: { taps: 16383, w: 0.8, u: 1, act: "tanh", t: 14, playing: false }, see: "The memory saturates near 1. The first sound can no longer be told apart from the rest: the lower curve shows that the end hardly depends on it." },
    ],
    hood: [
      "**1. Start with an empty memory**, all zeros.",
      "**2. Read one item**, turned into a list of numbers.",
      "**3. Mix it with the memory:** the old memory times one set of weights, plus the input times another set.",
      "**4. Squash the result** with tanh, so that it stays between −1 and 1. This is the new memory.",
      "**5. Repeat with the same weights** for the next item, until the sequence ends.",
      "**6. Read the answer off the memory**, at the end for a whole sentence, or after every step if each item needs one.",
      "**Training** unrolls the network over time and runs ordinary backpropagation, hence **backpropagation through time**. Long sequences are cut into chunks. Gradients that explode are shortened by clipping. Gradients that vanish are the real trouble, because you cannot tell a lost signal from no signal.",
    ],
    maths: [
      { say: "New memory = old memory and new input, mixed and squashed:", tex: "\\mathbf{h}_t = \\tanh(W\\mathbf{h}_{t-1} + U\\mathbf{x}_t + \\mathbf{b})", where: [["\\mathbf{h}_t", "the memory after step $t$"], ["\\mathbf{x}_t", "the input at step $t$"], ["W", "how the old memory counts"], ["U", "how the new input counts"]] },
      { say: "How much does the end depend on the start? By the chain rule, it is a product with one factor per step:", tex: "\\frac{\\partial h_T}{\\partial h_1} = \\prod_{t=2}^{T} W\\,(1-h_t^2)", where: [["T", "the last step"], ["\\prod", "multiply one factor for each step"]] },
      { say: "Below 1 it dies out, above 1 it explodes:", tex: "0.8^{50} \\approx 0.00001, \\qquad 1.2^{50}\\approx 9100" },
    ],
    code: "h = torch.zeros(hidden)\nfor x in sequence:                    # one step at a time, no shortcuts\n    h = torch.tanh(W @ h + U @ x + b)\nanswer = V @ h",
    detail: {
      use: ["Data arrives one item at a time and an answer is needed at once.", "The device is tiny. Memory and work per step stay the same, however long the sequence is."],
      avoid: ["Long texts. Use attention.", "Training has to be quick on a graphics chip. The steps cannot be done in parallel.", "Something from long ago matters. A plain network forgets it. The next lesson shows a better memory."],
      mistakes: [
        { see: "The loss suddenly becomes NaN.", fix: "The gradient exploded over many steps. Clip it to a length of about 1." },
        { see: "The network ignores the beginning of the sequence.", fix: "The gradient from there has vanished. Use an LSTM or GRU, or attention." },
        { see: "Results depend on the previous example.", fix: "The memory was not reset. Set it to zeros at the start of each new sequence." },
      ],
    },
    practice: ["Early speech recognition and translation ran on recurrent networks. They are still used on tiny devices, since they need only one step of work per moment and a fixed amount of memory."],
    quiz: [
      { q: "Why can a recurrent network not make full use of a GPU?", options: ["Each step needs the result before it", "It has too many weights for the GPU memory", "Its steps are too small for a GPU to notice"], answer: 0, why: "It must go through the text in order. Transformers look at all words at once, which is a main reason why they took over." },
      { q: "A recurrent network reads 1,000 words. How many different weight matrices W does it use?", options: ["1,000 matrices, one per word", "One matrix, reused at every step", "10 matrices, one per hundred words"], answer: 1, why: "The same weights at every step. That is what lets it handle any length." },
    ],
    deeper: ["Recent **state-space models** such as Mamba revive recurrence. The memory update is kept linear, without tanh, and is carefully set up so that it neither fades nor explodes. A linear update can also be computed in parallel. The result reads very long sequences at a cost that grows only in proportion to their length."],
  },
  {
    slug: "lstm-gru", title: "LSTM and GRU (memory with gates)", chapter, minutes: 12, also: ["lstm", "gru", "long short-term memory", "gated recurrent unit", "gates", "cell state", "forget gate"],
    summary: "Recurrent networks that learn what to remember and what to forget.",
    idea: {
      what: "LSTM is a recurrent network with a protected memory and small gates that decide what is written, what is kept and what is read. A **GRU** is a simpler version with fewer gates. Both remember far longer than a plain recurrent network.",
      problem: "A plain recurrent network rewrites its whole memory at every word. After twenty words, little of the first is left. But in “The keys that I left on the table in the kitchen **are** gone”, the verb depends on “keys”, ten words back. The network needs a way to hold on to one thing while everything else goes by.",
      example: {
        say: "The memory holds a 5. The forget gate says how much of it is kept, and the input gate how much of the new value is written. New memory = forget gate × 5 + input gate × new value.",
        table: { head: ["What happens", "Forget gate", "Input gate", "New value", "New memory"], rows: [["keep the note", "1", "0", "9", "5"], ["replace it", "0", "1", "9", "9"], ["add to it", "1", "1", "2", "7"], ["let it fade", "0.5", "0", "9", "2.5"]] },
        then: "In the first row, a 9 went by and the memory did not move. It could stay like that for a hundred steps. The network learns by itself when to open and shut the gates.",
      },
      words: [
        { term: "Gate", means: "a number between 0 (shut) and 1 (open) that is multiplied with a signal." },
        { term: "Cell state", means: "the protected memory of an LSTM." },
        { term: "Forget gate", means: "how much of the old memory is kept. 1 means everything." },
        { term: "Input gate", means: "how much of the new value is written." },
        { term: "Output gate", means: "how much of the memory is shown to the rest of the network." },
      ],
    },
    intuition: ["A plain recurrent network is a whiteboard that everyone smudges in passing. An LSTM is a notebook with three rules: when to write, when to cross out, and when to read aloud. If nobody opens it, a note stays exactly as it was."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Old memory" }, { t: "× forget gate", s: "keep how much?", tone: "neg" }, { t: "+ input gate × new", s: "write how much?", tone: "pos" }, { t: "New memory", tone: "goal" }] }, say: "Note the plus sign. The memory is added to, not pushed through a squashing function at every step. That is what lets it last." },
    ],
    bench: "Numbers stream in. Remember only the one marked in the “remember!” row.",
    experiments: [
      { try: "Mark only the first value.", set: { flags: 1, write: 10, keep: 5, kind: "lstm" }, see: "The LSTM writes 0.9 and carries it to the end almost unharmed, although 13 other values went by. The plain network's memory has faded." },
      { try: "Mark a second value later on.", set: { flags: 513, write: 10, keep: 5, kind: "lstm" }, see: "At moment 10 the forget gate shuts, the old note is wiped, and the new one is written." },
      { try: "Make the gates indecisive.", set: { flags: 1, write: 2, keep: 5, kind: "lstm" }, see: "The input gate now stands ajar all the time, so every passing value leaks in and spoils the note." },
      { try: "Lower the forget gate bias to 0.", set: { flags: 1, write: 10, keep: 0, kind: "lstm" }, see: "Half of the memory is lost at every step. For this reason LSTMs are usually started with a forget bias of 1 or more: remember by default." },
    ],
    hood: [
      "**1. Look at the new input and the last output.** All gates are worked out from these two, each with its own weights and a sigmoid.",
      "**2. Forget.** Multiply the old memory by the forget gate.",
      "**3. Suggest a new value** with tanh, as in a plain recurrent network.",
      "**4. Write.** Multiply the suggestion by the input gate and add it to the memory.",
      "**5. Read.** Multiply the memory by the output gate. This is the output of the step, and it goes to the next one.",
      "**6. Learn the gates** by backpropagation, like all other weights.",
      "**Why does it last?** In step 4 the memory is added to, not pushed through a squashing function. With the forget gate near 1, neither the note nor its gradient shrinks.",
    ],
    maths: [
      { say: "Each gate looks at the input and the previous output, and a sigmoid keeps it between 0 and 1:", tex: "\\mathbf{f}_t = \\sigma(W_f[\\mathbf{h}_{t-1},\\mathbf{x}_t]+\\mathbf{b}_f), \\qquad \\mathbf{i}_t = \\sigma(W_i[\\mathbf{h}_{t-1},\\mathbf{x}_t]+\\mathbf{b}_i)", where: [["\\mathbf{f}_t", "the forget gate"], ["\\mathbf{i}_t", "the input gate"], ["\\sigma", "the sigmoid, which gives numbers from 0 to 1"], ["[\\mathbf{h}_{t-1},\\mathbf{x}_t]", "last output and new input, as one list"]] },
      { say: "The memory cell: keep some, add some.", tex: "\\mathbf{c}_t = \\mathbf{f}_t\\odot\\mathbf{c}_{t-1} + \\mathbf{i}_t\\odot\\tilde{\\mathbf{c}}_t", where: [["\\mathbf{c}_t", "the memory cell"], ["\\tilde{\\mathbf{c}}_t", "the suggested new value"], ["\\odot", "multiply number by number"]] },
      { say: "Going back through the cell, the gradient is multiplied only by the forget gate. If that is near 1, the gradient survives:", tex: "\\frac{\\partial c_t}{\\partial c_{t-1}} \\approx f_t" },
      { say: "A GRU uses one gate for both jobs. What it writes, it must forget:", tex: "\\mathbf{h}_t = (1-\\mathbf{z}_t)\\odot\\mathbf{h}_{t-1} + \\mathbf{z}_t\\odot\\tilde{\\mathbf{h}}_t", where: [["\\mathbf{z}_t", "the single gate that both forgets and writes"]] },
    ],
    code: "f = torch.sigmoid(Wf @ torch.cat([h, x]) + bf)\ni = torch.sigmoid(Wi @ torch.cat([h, x]) + bi)\nnew = torch.tanh(Wc @ torch.cat([h, x]) + bc)\nc = f * c + i * new\no = torch.sigmoid(Wo @ torch.cat([h, x]) + bo)\nh = o * torch.tanh(c)",
    detail: {
      use: ["Sensor data and time series of moderate length and size.", "Small devices that have to answer at every step.", "**GRU** first if data or computing power is short. **LSTM** if you have more of both."],
      avoid: ["Long documents and large language tasks. Transformers have taken over there.", "Short tables of past values. Boosted trees on lag features are often as good and simpler."],
      mistakes: [
        { see: "It forgets although it has gates.", fix: "Set the bias of the forget gate to 1 or more at the start, so that it remembers by default." },
        { see: "Training is painfully slow.", fix: "Use the library's own LSTM over the whole sequence, not a loop in Python. It is many times faster." },
        { see: "It works on short sequences and fails on long ones.", fix: "Even an LSTM rarely bridges more than a few hundred steps. Shorten the sequence, summarise it, or use attention." },
      ],
      compare: { head: ["", "Plain RNN", "GRU", "LSTM"], rows: [["Gates", "none", "2", "3"], ["Separate memory cell", "no", "no", "yes"], ["Weights, for the same size", "1×", "3×", "4×"], ["Remembers for", "about ten steps", "hundreds at best", "hundreds at best"]] },
    },
    practice: ["From about 2014 to 2017 LSTMs ran much of the world's speech recognition and machine translation. They are still a sound choice for sensor data and time series of moderate size."],
    quiz: [
      { q: "Forget gate at 1 and input gate at 0. What happens to the memory?", options: ["It is erased and starts again", "It stays exactly the same", "It doubles at every step"], answer: 1, why: "Keep everything, add nothing. That is how it carries information over long distances." },
      { q: "What is the main difference between a GRU and an LSTM?", options: ["Fewer gates, and no separate cell", "A GRU cannot remember for long", "A GRU reads backwards only"], answer: 0, why: "It is simpler, a little faster, and usually about as good." },
    ],
    deeper: ["Compare $c_t = f\\,c_{t-1} + \\dots$ with the residual connection $x + f(x)$. Both give the signal, and the gradient, a road with no obstacles. The LSTM found this for depth in **time** in 1997, and ResNet found it for depth in **layers** in 2015. It is probably the most useful single idea for training deep things."],
  },
  {
    slug: "attention", title: "Attention (looking back at the right place)", chapter, minutes: 13, also: ["attention mechanism", "query key value", "soft lookup", "bahdanau", "alignment", "scaled dot product"],
    summary: "How a model decides which words matter for understanding another word.",
    idea: {
      what: "Attention is a way for a network to look back at all earlier items and take most from those that matter right now. It compares what it is looking for with every item, and mixes the items according to how well they match.",
      problem: "“The animal did not cross the street because **it** was too tired.” What is “it”? The animal. Now change one word: “…because it was too **wide**.” Suddenly “it” is the street. A recurrent network would have to squeeze the whole sentence into one memory and hope the right thing is still in there. It is better to be able to look back.",
      example: {
        say: "Three words were read. Each has a score for how well it matches what we are looking for, and a value that it can contribute. Softmax turns the scores into shares.",
        table: { head: ["Word", "Score", "Share", "Value", "Share × value"], rows: [["animal", "2", "67%", "10", "6.7"], ["cross", "0", "9%", "20", "1.8"], ["street", "1", "24%", "30", "7.3"]] },
        then: "The result is 6.7 + 1.8 + 7.3 = 15.8, a mix in which “animal” counts most. If the scores change, the mix changes. Nothing had to be squeezed into a single memory.",
      },
      words: [
        { term: "Query", means: "what is being looked for, as a list of numbers." },
        { term: "Key", means: "what an item offers to be found by." },
        { term: "Value", means: "what the item hands over if it is chosen." },
        { term: "Attention weights", means: "the shares. They are positive and add up to 1." },
      ],
    },
    intuition: ["You stand in a library with a question. Every book has a label on its back. You compare your question with all the labels, and then you read a lot in the books that fit and a little in the others. Query, key and value are the question, the label and the text."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Query", s: "what am I looking for?", tone: "goal" }, { t: "Compare with keys", s: "dot product", tone: "neg" }, { t: "Softmax", s: "shares that add up to 1" }, { t: "Mix the values", tone: "pos" }] }, say: "It works like a dictionary that gives you, instead of the one entry you asked for, a blend of all entries weighted by how well they match." },
    ],
    bench: "Change what “it” is looking for. The shading shows how much it takes from each word.",
    experiments: [
      { try: "End the sentence with “tired”.", set: { end: "tired", q0: 1, q1: 0.5, q2: 2, q3: 0, q4: 0, sharp: 1, hard: false }, see: "“It” looks for something that can be tired and finds the animal." },
      { try: "End it with “wide”.", set: { end: "wide", q0: 0, q1: 0.5, q2: 0, q3: 2, q4: 0, sharp: 1, hard: false }, see: "Same words, same keys, different query. Now it settles on the street." },
      { try: "Make the scores completely blunt.", set: { sharp: 0, hard: false }, see: "Every word gets the same share. The result is an average of the whole sentence, which says very little." },
      { try: "Pick only the best match.", set: { sharp: 1, hard: true }, see: "Clear, but there is a catch: a hard choice has no slope. Nudge the query and nothing changes, so nothing can be learned. The soft version is there **for the sake of the gradient**." },
    ],
    hood: [
      "**1. Make a query** from the word that needs information.",
      "**2. Make a key and a value** from every word that may be looked at. Queries, keys and values come from learned weights.",
      "**3. Compare.** The dot product of the query with each key gives a score.",
      "**4. Scale.** Divide by the root of the length of the lists, so that the scores do not become extreme.",
      "**5. Turn scores into shares** with softmax.",
      "**6. Mix.** Multiply every value by its share and add them up.",
      "**On this bench** the numbers were written by hand, with readable labels, so that you can follow them. A real model learns its own, and its directions rarely have such neat names. The arithmetic is exactly the same.",
    ],
    maths: [
      { say: "Compare the query with every key. More match, higher score:", tex: "s_i = \\frac{\\mathbf{q}\\cdot\\mathbf{k}_i}{\\sqrt{d}}", where: [["\\mathbf{q}", "the query"], ["\\mathbf{k}_i", "the key of word $i$"], ["d", "how many numbers a key has"], ["s_i", "the score of word $i$"]] },
      { say: "Turn the scores into shares:", tex: "a_i = \\frac{e^{s_i}}{\\sum_j e^{s_j}}", where: [["a_i", "the share of word $i$"]] },
      { say: "The result is the average of the values, weighted by those shares:", tex: "\\mathbf{o} = \\sum_i a_i\\,\\mathbf{v}_i", where: [["\\mathbf{v}_i", "the value of word $i$"], ["\\mathbf{o}", "the result"]] },
    ],
    code: "scores = keys @ query / math.sqrt(d)        # one number per word\nweights = torch.softmax(scores, dim=0)      # shares that sum to 1\nresult = weights @ values",
    detail: {
      use: ["Any item may need any other, however far away: language, code, proteins.", "Two different sequences have to be matched, such as a sentence and its translation."],
      avoid: ["Extremely long inputs with plain attention. The work grows with the square of the length.", "Tiny data sets on which a simple model does the job."],
      mistakes: [
        { see: "All shares are nearly equal, and stay so.", fix: "Queries and keys have not learned anything yet, or their numbers are too small. Check the start and the learning rate." },
        { see: "Nearly everything lands on one word, and training stalls.", fix: "The scores are too large, so softmax has no slope. Check that they are divided by the root of the key length." },
        { see: "The attention picture is taken as an explanation.", fix: "It shows where the model looked, not why it decided. Test the reason by removing the word and seeing what changes." },
      ],
      compare: { head: ["", "Recurrent network", "Attention"], rows: [["Way from word 1 to word 100", "99 steps", "1 step"], ["Work for n words", "grows with n", "grows with n²"], ["In parallel", "no", "yes"], ["Knows the order", "by itself", "must be told"]] },
    },
    practice: ["Attention first appeared in 2014 to help translation. While writing each word, the network looked back at the relevant words of the source sentence, and long sentences suddenly worked. Three years later came a bolder idea: what if attention is **all** you need?"],
    quiz: [
      { q: "The attention shares for one query add up to…", options: ["The number of words in the whole sentence", "Exactly 1, shared out among the words", "Anything the model finds useful"], answer: 1, why: "Softmax guarantees it. Attention has a fixed budget to spend." },
      { q: "Why is attention better at long distances than an RNN?", options: ["Every word is one step from every other", "It simply has far more weights", "It reads the text several times over"], answer: 0, why: "In an RNN, word 1 reaches word 100 through 99 rewritings. With attention it is looked up directly." },
    ],
    deeper: ["Where does $\\sqrt d$ come from? The dot product of two random vectors with $d$ numbers of spread 1 has a spread of $\\sqrt d$. Without the division, scores in a wide model would be so large that softmax puts everything on one word, and its gradient would vanish."],
  },
];
