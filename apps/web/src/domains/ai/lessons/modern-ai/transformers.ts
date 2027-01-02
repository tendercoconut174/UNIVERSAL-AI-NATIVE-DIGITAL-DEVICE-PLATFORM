import type { Lesson } from "../../../types.ts";

const chapter = "Transformers (the design behind language models)";

export const TRANSFORMERS: Lesson[] = [
  {
    slug: "transformers", title: "Transformers", chapter, minutes: 18, also: ["transformer block", "residual stream", "feed forward", "induction head", "gpt architecture", "in-context learning"],
    summary: "The design behind modern language models: attention and small networks, stacked in blocks.",
    idea: {
      what: "A transformer is a neural network built from equal blocks, each with an attention layer and a small ordinary network. It reads a row of tokens and improves the description of each one, block by block.",
      problem: "A recurrent network reads word by word and has to squeeze all it has read into one memory. That is slow, and old things fade. Attention alone mixes words but hardly processes what it has found. The transformer combines both steps and repeats them many times.",
      example: {
        say: "Follow a single number in the description of the word “bank”. Let it mean “has to do with water”.",
        table: { head: ["Step", "What is added", "Value after it"], rows: [["embedding of “bank”", "–", "0.1"], ["attention, block 1", "+0.7, taken from “river”", "0.8"], ["feed-forward, block 1", "+0.1", "0.9"], ["attention, block 2", "+0.0", "0.9"], ["feed-forward, block 2", "−0.2", "0.7"]] },
        then: "Nothing is replaced. Every layer only adds a correction, so what earlier layers found out stays available.",
      },
      words: [
        { term: "Block", means: "one attention layer plus one feed-forward layer. Models have 12 to over 100 blocks." },
        { term: "Feed-forward layer", means: "a small network that works on each word separately." },
        { term: "Residual stream", means: "the lists of numbers that run through the whole model and to which each layer adds something." },
        { term: "Induction head", means: "a pair of attention heads that continues a pattern seen earlier in the text." },
      ],
    },
    intuition: [
      "Imagine a shared document with one line per word. A layer reads the document, works something out, and **adds a note** to some lines. Nothing is erased. The next layer reads the original together with all notes so far.",
      "That is a transformer. The document is called the **residual stream**. Attention layers move information between lines. Feed-forward layers think about each line on its own. Stack the two, dozens of times.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Tokens + positions" }, { t: "+ attention", s: "look at others", tone: "neg" }, { t: "+ feed-forward", s: "think alone", tone: "pos" }, { t: "Scores for the next word", tone: "goal" }], back: "the two middle steps repeat, 12 to 100 times" }, say: "Between the steps sits a normalisation, and the plus signs are the residual connections." },
    ],
    bench: "Two attention layers that complete a pattern they have never seen before. Tap the letters to change the pattern.",
    experiments: [
      { try: "Run “ABCDABC” through it.", set: { seq: "ABCDABC", at: 0, use1: true, playing: true }, see: "It says D. Nobody programmed “D follows C”. It found the earlier C and copied what came next." },
      { try: "Give it another pattern.", set: { seq: "EBAEB", at: 3, use1: true, playing: false }, see: "Now it says A. The weights are the same as before. It learned the new rule **from the text in front of it**. This is the simplest form of in-context learning." },
      { try: "Switch the first layer off.", set: { seq: "ABCDABC", at: 3, use1: false, playing: false }, see: "It is reduced to guessing. The second layer looks for a note that nobody has written. The two layers only work **together**, and this is why depth matters." },
      { try: "Repeat the last letter only once.", set: { seq: "ABCDE", at: 3, use1: true, playing: false }, see: "There is no earlier E, so there is nothing to copy, and it does not know." },
    ],
    hood: [
      "**1. Tokens become vectors** from the word table.",
      "**2. Attention.** Normalise the vectors, let each word look at the others, and add the result to the stream.",
      "**3. Feed-forward.** Normalise again, send each word on its own through a small network, and add the result. This network is usually four times as wide inside as the stream.",
      "**4. Repeat** steps 2 and 3 in every block. Each block has its own weights.",
      "**5. At the end**, normalise and compare the last vector with every word of the vocabulary. This gives a score for each possible next word.",
      "**Who does what.** Attention moves information between words. The feed-forward layers work on what has arrived. They hold about two thirds of the weights, and much of what a model knows about the world seems to be stored there.",
      "**About the bench.** We set the weights of this small model by hand, so that each number in the stream has a clear meaning, and left out the feed-forward part and the normalisation. The mechanism is real: such **induction heads** have been found inside trained language models. They appear rather suddenly during training, at the moment when the model gets better at using its context.",
    ],
    maths: [
      { say: "One block, in the form most models use today:", tex: "\\mathbf{x} \\leftarrow \\mathbf{x} + \\text{Attention}(\\text{Norm}(\\mathbf{x}))", where: [["\\mathbf{x}", "the stream: one list of numbers per word"], ["\\text{Norm}", "layer normalisation"]] },
      { say: "Then the feed-forward part, a small network applied to each word separately:", tex: "\\mathbf{x} \\leftarrow \\mathbf{x} + \\text{MLP}(\\text{Norm}(\\mathbf{x})), \\qquad \\text{MLP}(\\mathbf{x}) = W_2\\,\\phi(W_1\\mathbf{x})", where: [["W_1, W_2", "the two weight matrices of the small network"], ["\\phi", "the activation function, for example GELU"]] },
      { say: "At the end, compare the last line with every word in the vocabulary:", tex: "p(\\text{next}) = \\text{softmax}(W_{vocab}\\,\\mathbf{x}_{last})", where: [["W_{vocab}", "one row per word of the vocabulary"], ["\\mathbf{x}_{last}", "the stream at the last word"]] },
    ],
    code: "class Block(nn.Module):\n    def __init__(self, d, heads):\n        super().__init__()\n        self.n1, self.n2 = nn.LayerNorm(d), nn.LayerNorm(d)\n        self.attn = MultiHeadAttention(d, heads)\n        self.mlp = nn.Sequential(nn.Linear(d, 4 * d), nn.GELU(), nn.Linear(4 * d, d))\n\n    def forward(self, x):\n        x = x + self.attn(self.n1(x))\n        return x + self.mlp(self.n2(x))",
    detail: {
      use: ["Text of all kinds: writing, translating, sorting, searching.", "Pictures, sound, proteins and other data that can be cut into pieces, if there is a lot of it.", "Starting from a trained model. Few people ever train one from the beginning."],
      avoid: ["Small tables. Boosted trees are better and faster.", "Little data and no trained model for it. Networks with built-in assumptions, such as convolutions, need fewer examples.", "Endless signals on small devices, where the cost of attention is too high."],
      mistakes: [
        { see: "The training loss suddenly jumps up or becomes “not a number”.", fix: "Use a warm-up for the learning rate, shorten long gradients, and normalise before each layer, not after it." },
        { see: "The model trains well but writes nonsense.", fix: "Check the causal mask and whether the targets are shifted by exactly one word." },
        { see: "It works on short texts and fails on long ones.", fix: "It can only use positions and distances that it met in training." },
      ],
    },
    practice: ["The paper “Attention Is All You Need” proposed this in 2017 for translation. Today the same block reads text, images, sound, protein sequences and robot movements. Very little about it is specific to language."],
    quiz: [
      { q: "Where does a transformer move information from one word to another?", options: ["In the attention layers, where words look at each other", "In the feed-forward layers, which mix neighbouring words", "In both equally, since each layer passes words along"], answer: 0, why: "The feed-forward part sees each word on its own." },
      { q: "What would happen without the residual connections?", options: ["The model would be faster and just as good at depth", "Each layer would have to pass on everything itself, and deep stacks would hardly train", "Only the first layer would suffer; the rest would adapt"], answer: 1, why: "The plus sign gives the signal and the gradient an open road through all layers." },
    ],
    deeper: ["Why does a language model need so much width? One explanation is **superposition**: it stores far more features than it has dimensions, by giving them nearly perpendicular directions. That makes single units hard to read. Researchers use **sparse autoencoders** to pull the features apart again, and find directions for things as specific as the Golden Gate Bridge."],
  },
  {
    slug: "transformer-size", title: "Transformer size (weights, memory and work)", chapter, minutes: 13, also: ["parameter count", "number of parameters", "context length", "hidden size", "vram", "7b", "billion parameters", "swiglu", "tied embeddings", "flops"],
    summary: "Work out how many weights a language model has, and what it needs to run.",
    idea: {
      what: "Transformer size means the number of weights in the model, usually given in billions: a “7B” model has about 7 billion. It decides how much memory you need and how long each word takes.",
      problem: "A model page says “8B, 32 layers, hidden size 4096”. Will it run on your laptop? How much slower is a model with twice the width? You can answer this with a few multiplications, before you download anything.",
      example: {
        say: "A toy transformer: 1,000 tokens in the vocabulary, width 10, one block, and a feed-forward layer that is 40 wide inside. Small extras are left out.",
        table: { head: ["Part", "Calculation", "Weights"], rows: [["Word table", "1,000 × 10", "10,000"], ["Attention", "4 matrices of 10 × 10", "400"], ["Feed-forward", "10 × 40 + 40 × 10", "800"], ["Together", "", "11,200"]] },
        then: "In this toy, the word table is the largest part. In a real model with 32 blocks and a width of 4,096, it is the feed-forward layers.",
      },
      words: [
        { term: "Weights", means: "the numbers that training sets. They are also called parameters." },
        { term: "Width", means: "how many numbers describe one word inside the model. Model pages call it hidden size." },
        { term: "Bits per weight", means: "how exactly each number is stored: 16 is usual, 4 is common on laptops." },
        { term: "Tied weights", means: "the word table is used a second time as the output layer, which saves one large matrix." },
      ],
    },
    intuition: ["Before you buy a wardrobe, you measure the room. Height, width and depth are enough. For a model, the measures are width, number of layers and size of the vocabulary. The rest follows from them."],
    picture: [
      { d: { kind: "bars", items: [{ t: "Word table", v: 0.131, note: "131 million", tone: "pos" }, { t: "Attention", v: 2.147, note: "2.15 billion", tone: "neg" }, { t: "Feed-forward", v: 4.329, note: "4.33 billion", tone: "goal" }, { t: "Output layer", v: 0.131, note: "131 million" }] }, say: "The 6.7 billion weights of Llama 2 7B." },
      { d: { kind: "flow", nodes: [{ t: "Weights", s: "6.7 billion" }, { t: "× 2 bytes", s: "16 bits each", tone: "neg" }, { t: "13.5 GB", s: "just to load it", tone: "goal" }] }, say: "Memory is weights times bytes. With 4 bits per weight, it would be 3.4 GB." },
    ],
    bench: "Three real models. The numbers come from their published settings, counted weight by weight.",
    experiments: [
      { try: "Look at GPT-2 small, from 2019.", set: { base: "gpt2", width: 1, layers: 1, bits: 16 }, see: "124,439,808 weights, or 249 MB. The word table alone is almost a third of it, because the model is small and its vocabulary is not." },
      { try: "Load Llama 2 7B.", set: { base: "llama2", width: 1, layers: 1, bits: 16 }, see: "6,738,415,616 weights and 13.5 GB. That is too much for most graphics cards at home. Now choose 4 bits: 3.4 GB." },
      { try: "Double the layers.", set: { base: "llama2", width: 1, layers: 2, bits: 16 }, see: "Not quite twice as many weights, 13.2 billion. Only the two word tables stay the same." },
      { try: "Double the width instead.", set: { base: "llama2", width: 2, layers: 1, bits: 16 }, see: "Almost four times as many: 26.4 billion. A matrix grows in both directions." },
    ],
    hood: [
      "**1. Word table:** vocabulary × width. If there is a separate output layer, count it a second time.",
      "**2. Attention, per block:** four matrices of width × width, for queries, keys, values and output. If heads share keys and values, these two are smaller.",
      "**3. Feed-forward, per block:** width × inner width, twice. Many newer models have a third matrix that works as a gate (**SwiGLU**).",
      "**4. Multiply by the number of blocks**, and add everything up.",
      "**5. Memory to load it:** weights × bits ÷ 8 gives bytes.",
      "**6. Memory to run it:** add the key-value cache and some space for the calculation. As a rough rule, plan 20% more than the weights, and much more for long texts.",
      "**7. Memory to train it:** for each weight also its gradient and two numbers for the optimizer. This is easily 6 to 8 times as much as for running.",
      "**Work per word:** each weight is used once, for one multiplication and one addition. So a word costs about 2 operations per weight.",
    ],
    maths: [
      { say: "A good estimate for models with a simple feed-forward layer of four times the width:", tex: "N \\approx 12\\,L\\,d^2 + V d", where: [["L", "number of blocks"], ["d", "width"], ["V", "size of the vocabulary"], ["12", "4 for attention and 2 × 4 for feed-forward"]] },
      { say: "For GPT-2 small, with 12 blocks, a width of 768 and 50,257 tokens:", tex: "12\\cdot 12\\cdot 768^2 + 50257\\cdot 768 \\approx 123.5 \\text{ million}", where: [["123.5", "the exact number is 124.4 million. Positions and small extras are missing in the estimate"]] },
      { say: "Memory in bytes:", tex: "M = N\\cdot \\frac{b}{8}", where: [["b", "bits per weight"]] },
      { say: "When the text is written from memory, the speed is limited by how fast the weights can be read:", tex: "\\text{words per second} \\lesssim \\frac{\\text{memory bandwidth}}{M}", where: [["\\text{bandwidth}", "a laptop with 100 GB per second and a model of 4 GB reaches at most 25"]] },
    ],
    code: "from transformers import AutoConfig, AutoModelForCausalLM\nimport torch\n\nconfig = AutoConfig.from_pretrained(\"openai-community/gpt2\")\nwith torch.device(\"meta\"):                      # builds the shapes, loads no numbers\n    model = AutoModelForCausalLM.from_config(config)\n\nn = sum(p.numel() for p in model.parameters())\nprint(f\"{n:,} weights, {n * 2 / 1e9:.2f} GB at 16 bits\")",
    detail: {
      use: ["Before downloading a model: does it fit?", "Before renting a machine: which card is enough?", "When comparing models: more weights at the same quality mean higher costs for each answer."],
      avoid: ["Judging quality by size alone. A newer small model often beats an older large one.", "Models with experts, without a second look: memory depends on all weights, speed only on the active ones."],
      mistakes: [
        { see: "The model fits on the card, but it crashes with long texts.", fix: "You forgot the key-value cache. Add it for the longest text and for all people who use it at once." },
        { see: "Running works, fine-tuning runs out of memory.", fix: "Training needs gradients and optimizer values as well. Train only a small part, as in the lesson on LoRA." },
        { see: "Your count is off by exactly the size of the word table.", fix: "Check whether the output layer is tied to it." },
      ],
    },
    practice: ["A graphics card with 24 GB runs an 8B model with 16 bits, or a 30B model with 4 bits.", "The settings file of every open model (config.json) has all the numbers you need: hidden_size, num_hidden_layers, num_key_value_heads, intermediate_size and vocab_size."],
    quiz: [
      { q: "You double the width of a transformer and keep everything else. How do the weights grow?", options: ["About twofold, since only the width of each matrix grows", "About fourfold, since both sides of the matrices grow", "About eightfold, since depth grows with the width too"], answer: 1, why: "Nearly all weights are in matrices whose two sides both depend on the width." },
      { q: "A model has 8 billion weights and is stored with 4 bits each. How much memory do they need?", options: ["4 GB", "8 GB", "32 GB"], answer: 0, why: "4 bits are half a byte: 8 billion × 0.5 = 4 billion bytes." },
    ],
    deeper: ["Does the shape matter if the number of weights is the same? Very narrow and deep models are slow, since the layers must be computed one after another. Very wide and flat ones use fewer steps of thought. In practice, designers scale width and depth together.", "The inner width of the feed-forward layer looks odd in some models: 11,008 for a width of 4,096. The gate adds a third matrix, so the inner width is cut to about two thirds of four times the width to keep the size the same, and then rounded to a number that suits the hardware."],
  },
  {
    slug: "encoder-decoder", title: "Encoder and decoder models", chapter, minutes: 12, also: ["cross attention", "bert", "gpt", "t5", "translation", "causal mask", "seq2seq", "masked language model"],
    summary: "One part reads the input, the other writes the output, as in translation.",
    idea: {
      what: "Encoder and decoder models are the three families of transformers: an encoder reads a text, a decoder writes one, and some models have both. They differ mainly in which words may look at which.",
      problem: "To sort an email, a model should see the whole text at once, forwards and backwards. To write a text, it must not see what comes later, because that does not exist yet. One design cannot be ideal for both.",
      example: {
        say: "The sentence has four words. Which words may the third one look at?",
        table: { head: ["Part", "Third word sees", "Pairs in the table"], rows: [["Encoder", "words 1, 2, 3 and 4", "4 × 4 = 16"], ["Decoder", "words 1, 2 and 3", "1 + 2 + 3 + 4 = 10"], ["Decoder that also has a source of 5 words", "words 1 to 3 of its own text, and all 5 of the source", "10 + 4 × 5 = 30"]] },
        then: "The encoder understands with full sight. The decoder is limited to the past, and in return it can write.",
      },
      words: [
        { term: "Encoder", means: "a transformer in which every word sees all others. BERT is one." },
        { term: "Decoder", means: "a transformer in which each word sees only earlier ones. GPT, Claude and Llama are decoders." },
        { term: "Cross-attention", means: "the text being written looks at the text that was read." },
        { term: "Causal mask", means: "the rule that hides later words in a decoder." },
      ],
    },
    intuition: [
      "A human translator first reads the whole sentence. Then they write the translation word by word, glancing back at the original. The first job is the **encoder's**, the second the **decoder's**.",
      "The glance back has a name too: **cross-attention**. The queries come from the text being written, the keys and values from the text that was read.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "English" }, { t: "Encoder", s: "sees all of it", tone: "neg" }, { t: "Cross-attention", tone: "pos" }, { t: "Decoder", s: "sees only what it has written", tone: "goal" }, { t: "French" }] }, say: "Three kinds of transformer come from this: both halves (T5, Whisper), only the encoder (BERT), only the decoder (GPT, Claude, Llama)." },
    ],
    bench: "Step through the translation, then compare the three maps of who may look at whom.",
    experiments: [
      { try: "Translate word by word.", set: { kind: "both", at: 0, playing: true }, see: "The lines cross at “chat noir”: French puts the noun first. And “dort” draws on two English words." },
      { try: "Look at the encoder's map.", set: { kind: "enc", at: 4, playing: false }, see: "All blue. For understanding a finished text, looking ahead is fine and useful." },
      { try: "Look at the decoder's map.", set: { kind: "dec", at: 4, playing: false }, see: "A staircase. Because of it, one sentence of 100 words gives 100 training examples in a single pass: predict word 2 from 1, word 3 from 1 and 2, and so on." },
    ],
    hood: [
      "**1. The encoder reads the source** in one go. Every word sees every other. It runs only once.",
      "**2. The decoder starts** with a mark for “begin”.",
      "**3. It looks at its own text so far**, with the causal mask.",
      "**4. It looks at the source** by cross-attention: queries from its own text, keys and values from the encoder.",
      "**5. It picks the next word**, appends it and goes back to step 3, until it writes the mark for “end”.",
      "**How they are trained.** Encoders fill gaps: a word is hidden and must be guessed from both sides. Decoders predict the next word, at every place of the text at the same time.",
      "**About the bench.** Each French word asks with a query that we wrote by hand. A trained translator learns such links from millions of sentence pairs, without being told which word matches which.",
    ],
    maths: [
      { say: "Cross-attention is ordinary attention with two sources. $Y$ is being written, $X$ was read:", tex: "Q = YW_Q, \\qquad K = XW_K, \\qquad V = XW_V", where: [["Y", "the text being written"], ["X", "the text that was read"]] },
      { say: "In the decoder, a mask hides the future by sending those scores to minus infinity before the softmax:", tex: "S_{ij} \\leftarrow -\\infty \\quad\\text{for } j > i", where: [["S_{ij}", "the score of word $i$ for word $j$"], ["j > i", "all words that come later"]] },
    ],
    code: "enc = encoder(source)                          # once\nout = [START]\nwhile out[-1] != END:\n    h = decoder(out, memory=enc)               # looks at itself and at enc\n    out.append(h[-1].argmax())",
    detail: {
      use: ["**Encoder only:** sorting texts, finding names in them, search by meaning.", "**Decoder only:** chat, writing, code, and everything that can be put as “continue this text”.", "**Both:** translation and speech recognition, where input and output are of different kinds."],
      avoid: ["A large decoder for sorting millions of short texts. A small encoder is often as good, and far cheaper.", "An encoder for writing. It was never trained to continue a text."],
      compare: { head: ["", "Encoder", "Decoder", "Both"], rows: [["Sees later words", "yes", "no", "in the source only"], ["Can write", "no", "yes", "yes"], ["Training task", "fill the gaps", "next word", "source to target"], ["Examples", "BERT, ModernBERT", "GPT, Llama", "T5, Whisper"]] },
      mistakes: [
        { see: "The translation never stops.", fix: "The model must see the end mark in training, and your loop must check for it." },
        { see: "Similar sentences get very different vectors from your encoder.", fix: "A plain BERT is not made for comparing sentences. Take a model that was trained for embeddings." },
      ],
    },
    practice: ["Decoder-only models won for general use, because one simple design can do everything: put the source text into the prompt and continue. Encoder–decoders are still strong where input and output differ in kind, as in speech recognition. Small encoder-only models power search and classification."],
    quiz: [
      { q: "You want to sort emails into five folders, quickly and cheaply. Which type fits?", options: ["Encoder only: it reads the whole email both ways", "Decoder only: it writes the folder name token by token", "Encoder–decoder: it translates the email into a folder"], answer: 0, why: "Nothing has to be written, and seeing the whole text in both directions helps." },
      { q: "Without the causal mask, how would a language model do in training?", options: ["Worse, since it could no longer learn from future words", "Perfectly, by reading the answer, and useless afterwards", "The same, since the mask only affects speed, not learning"], answer: 1, why: "It would read the next word straight from the input. When writing, there is no next word to read." },
    ],
    deeper: ["The two worlds meet in **prefix** masks: let the prompt be read in both directions and only the answer be causal. Another mix is the **diffusion** language model. It starts from a fully masked answer and fills in words anywhere, in several rounds, so it is not tied to writing from left to right."],
  },
  {
    slug: "mixture-of-experts", title: "Mixture of experts (MoE)", chapter, minutes: 13, also: ["moe", "router", "sparse", "gating", "load balancing", "active parameters"],
    summary: "A large model of many parts, of which only a few work on each word.",
    idea: {
      what: "A mixture of experts is a network layer made of many small networks, of which only one or a few work on each word. A router decides which ones, so the model is large but each word is cheap.",
      problem: "More weights make a model better, but every weight costs time at every word. A model with ten times the weights is ten times slower. Yet hardly any word needs everything the model knows.",
      example: {
        say: "Four experts, and the best two may work. The router gives each a share, and the shares of the chosen two are scaled up to 1.",
        table: { head: ["Expert", "Router's share", "Works?", "Its answer", "Weight in the mix"], rows: [["1", "0.10", "no", "–", "–"], ["2", "0.60", "yes", "5", "0.6 / 0.8 = 0.75"], ["3", "0.20", "yes", "1", "0.2 / 0.8 = 0.25"], ["4", "0.10", "no", "–", "–"]] },
        then: "The result is 0.75 × 5 + 0.25 × 1 = 4. Half of the layer was never touched.",
      },
      words: [
        { term: "Expert", means: "one of the small networks. It is a feed-forward layer like any other." },
        { term: "Router", means: "a tiny layer that gives each expert a share for the word at hand." },
        { term: "Active weights", means: "those that are used for one word. They decide the speed." },
        { term: "Load balancing", means: "making sure that all experts get enough work, so that all of them learn." },
      ],
    },
    intuition: [
      "A hospital does not send every patient to every doctor. Reception takes a quick look and sends you to one or two. The hospital can employ hundreds of specialists, and your visit still costs only two.",
      "A mixture-of-experts layer has many small networks (the **experts**) and a **router**. For each token, the router wakes one or two of them. The model knows as much as a giant and runs at the cost of a small one.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Token" }, { t: "Router", s: "who is good at this?", tone: "neg" }, { t: "2 of 64 experts", tone: "pos" }, { t: "Weighted sum", tone: "goal" }] }, say: "In a transformer this replaces the feed-forward part of a block. Attention stays as it is." },
    ],
    bench: "Each expert can only draw a straight line. Together they must follow the dashed curve.",
    experiments: [
      { try: "Train four experts.", set: { n: 4, top: 1, x: -0.6, playing: true }, see: "The router carves the line into territories, and each expert settles on the piece it can fit. Move the input slider and see who is awake." },
      { try: "Use a single expert.", set: { n: 1, top: 1, x: -0.6, playing: true }, see: "One straight line for a bent curve. That is all a single one can do." },
      { try: "Let two of six work together.", set: { n: 6, top: 2, x: 0.3, playing: true }, see: "The joints between territories become smoother, because neighbours are blended. It costs twice as much per input." },
    ],
    hood: [
      "**1. The router scores the experts** for each word, with a single small matrix.",
      "**2. Keep the best few**, usually 1 to 8.",
      "**3. Send the word** to these experts only.",
      "**4. Mix their answers** by the router's shares.",
      "**5. Train router and experts together.** Nobody assigns subjects. Who does what emerges by itself.",
      "**The hard part is balance.** If one expert gets a little better early on, the router sends it more work, so it improves faster, and soon it does everything while the others starve. Real systems add a penalty for uneven loads, or adjust the router's scores directly.",
      "**What it costs.** Speed depends on the active weights, memory on all of them: nobody knows which expert will be asked next, so all have to be loaded.",
    ],
    maths: [
      { say: "The router gives each expert a share:", tex: "\\mathbf{g} = \\text{softmax}(W_r\\,\\mathbf{x})", where: [["W_r", "the matrix of the router"], ["\\mathbf{g}", "one share per expert"]] },
      { say: "Keep the best $k$, and mix their answers:", tex: "\\mathbf{y} = \\sum_{i\\,\\in\\,\\text{top-}k} \\frac{g_i}{\\sum_{j\\in\\text{top-}k}g_j}\\,E_i(\\mathbf{x})", where: [["E_i", "expert number $i$"], ["g_i / \\sum g_j", "its share, scaled up. In the example: 0.6 / 0.8"]] },
      { say: "Size and cost come apart. For $N$ experts:", tex: "\\text{memory} \\propto N, \\qquad \\text{work per token} \\propto k", where: [["N", "number of experts"], ["k", "how many of them work"]] },
    ],
    code: "scores = router(x)                             # (tokens, experts)\ntop, who = scores.topk(2, dim=-1)\nshare = top.softmax(dim=-1)\nout = torch.zeros_like(x)\nfor e in range(num_experts):\n    tok, slot = (who == e).nonzero(as_tuple=True)\n    out[tok] += share[tok, slot, None] * experts[e](x[tok])",
    detail: {
      use: ["Very large models on servers with much memory and many users.", "When training is the bottleneck: more quality for the same computing time."],
      avoid: ["Phones and laptops with little memory. All experts have to fit.", "Small models. A normal layer of the same active size is simpler and nearly as good."],
      mistakes: [
        { see: "Two experts do nearly all the work.", fix: "Raise the penalty for uneven loads, or add a little noise to the router early in training." },
        { see: "The server is slower than the active weights promise.", fix: "Words for different experts must be collected and sent around. Small batches use the experts badly. Serve many requests together." },
        { see: "You choose the hardware by the active weights, and the model does not load.", fix: "Memory depends on the total. Look at the larger of the two numbers." },
      ],
    },
    practice: ["Mixtral 8x7B wakes 2 of 8 experts. DeepSeek-V3 has 671 billion parameters but uses only 37 billion for any one token. This suits large servers with much memory, and is less suited to a phone."],
    quiz: [
      { q: "A model has 400 billion parameters, 40 billion of them active per token. What decides how much memory you need?", options: ["The 40 billion active ones, since the rest sit unused", "The 400 billion in total, since any expert may be asked", "Whichever experts were used for the previous token"], answer: 1, why: "You never know which expert will be asked next, so all have to be loaded." },
      { q: "Do the experts specialise in subjects such as law or cooking?", options: ["Yes, experts are assigned subjects such as law or cooking", "Mostly not; they split by kinds of tokens and patterns", "Yes, but only in the first few layers of the model"], answer: 1, why: "Nobody assigns subjects. What emerges is usually about form: punctuation, numbers, verbs, certain languages." },
    ],
    deeper: ["The idea dates from 1991. Its use in giant models took off when it became clear that quality depends mostly on total parameters and training compute, while cost depends on active ones. **Load-balancing** losses, **shared** experts that are always on, and very many small experts are the main refinements since."],
  },
  {
    slug: "state-space-models", title: "State-space models and Mamba", chapter, minutes: 17, also: ["ssm", "mamba", "s4", "linear attention", "selective scan", "long context", "recurrent", "hybrid models"],
    summary: "An alternative to attention that reads long texts with a fixed-size memory.",
    idea: {
      what: "State-space models are networks that read a text word by word and keep a memory of fixed size, called the state. Mamba is the best known: each word decides how much of the memory it rewrites.",
      problem: "Attention looks back at every earlier word for each new one. The work per word grows with the text, and so does the memory. For an hour of sound or a long stretch of DNA, this becomes too much. You want a cost per word that never grows.",
      example: {
        say: "A memory with one number. For each word it keeps a part of the old value and takes in the rest from the word. The important word has the value 1, chatter has 0.",
        table: { head: ["Word", "Kept, fixed", "Memory, fixed", "Kept, selective", "Memory, selective"], rows: [["important: 1", "50%", "0.50", "10%", "0.90"], ["chatter: 0", "50%", "0.25", "100%", "0.90"], ["chatter: 0", "50%", "0.13", "100%", "0.90"], ["chatter: 0", "50%", "0.06", "100%", "0.90"]] },
        then: "With a fixed rate, the word fades. If each word sets its own rate, the important one is written down at once and the chatter leaves it alone.",
      },
      words: [
        { term: "State", means: "the memory: a fixed number of values that are passed from word to word." },
        { term: "Step size", means: "how much time passes for the memory at one word. A large step means: forget the old, take in the new." },
        { term: "Selective", means: "the step size is computed from the word itself." },
        { term: "Scan", means: "a way to work out such a chain of updates in parallel." },
      ],
    },
    intuition: [
      "A transformer keeps every page of the book open and looks back at all of them for each new word. That is thorough, and the cost grows with the square of the length. The alternative is to read with a notebook: update your notes after each word and never look back.",
      "A **state-space model** is such a notebook, with many memories that fade at different speeds. **Mamba** adds the decisive step: the word itself decides how much time passes. For chatter the clock stands still. For an important word it jumps ahead and the notes are rewritten.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "word" }, { t: "clock", s: "how much does this one count?", tone: "goal" }, { t: "state", s: "fade a little, add a little", tone: "pos" }, { t: "output" }], back: "the state is all that is passed on" }, say: "The state has a fixed size. A text of a million words needs no more memory than one of ten." },
    ],
    bench: "One important word, then chatter. Four memories with different speeds try to hold on to it.",
    experiments: [
      { try: "Let every word move the clock by the same amount.", set: { pick: false, step: 0.5, n: 60, at: 6, chatter: 0.4 }, see: "The word shows as a short bump and is washed away. At the end, almost nothing of it is left." },
      { try: "Slow the clock down so that nothing is forgotten quickly.", set: { pick: false, step: 0.03, n: 60, at: 6, chatter: 0.4 }, see: "Now the memories hardly take in the word in the first place. With one fixed clock you cannot both write fast and forget slowly." },
      { try: "Switch to the selective clock.", set: { pick: true, n: 60, at: 6, chatter: 0.4 }, see: "The word is written at once and kept through all the chatter. The slower memories take in only part of it, so the average is about two thirds. It stays there." },
      { try: "Make the text 300 words long.", set: { pick: true, n: 300, at: 6, chatter: 0.4 }, see: "The memory still holds. The state-space model needed 300 updates, attention would have needed 45,150 pairs." },
    ],
    hood: [
      "**1. Look at the word** and work out its step size with a small learned layer.",
      "**2. Fade the state.** Each memory has its own rate, some fast and some slow. The step size stretches or shrinks the time.",
      "**3. Take in the word**, as much as was forgotten.",
      "**4. Read out** a mix of all memories. That is the output for this word.",
      "**5. Pass the state on** to the next word.",
      "**Why it can be trained fast.** With a fixed step size the whole chain is one long filter over the text. The bench computes it both ways, and the numbers agree. That made the earlier models (**S4**) fast. Mamba gives this up and uses a parallel **scan** instead.",
      "**What it costs.** The same for each word, however long the text is. The state has a fixed size.",
      "**About the bench.** We set the selective clock by hand: long for the green word, nearly zero for the rest. A trained Mamba learns it.",
    ],
    maths: [
      { say: "The state follows a simple rule in time: fade at rate $\\lambda$, take in the input $u$:", tex: "\\frac{dh}{dt} = -\\lambda h + \\lambda u", where: [["h", "the state"], ["\\lambda", "how fast this memory fades"], ["u", "the input"]] },
      { say: "Let a time $\\Delta$ pass for each word. The exact solution is a weighted average of old and new:", tex: "h_t = e^{-\\lambda\\Delta}\\,h_{t-1} + (1-e^{-\\lambda\\Delta})\\,u_t", where: [["\\Delta", "the step size"], ["e^{-\\lambda\\Delta}", "the part that is kept"]] },
      { say: "Because this is linear, the end result is also one long filter over the text. So training can work on all words in parallel:", tex: "h_n = \\sum_t (1-a)\\,a^{\\,n-t}\\,u_t, \\qquad a = e^{-\\lambda\\Delta}", where: [["a", "the part kept at each word"], ["n-t", "how many words ago it was"]] },
      { say: "Mamba makes the step depend on the word:", tex: "\\Delta_t = \\text{softplus}(w^\\top u_t + b)", where: [["w, b", "learned weights"], ["\\text{softplus}", "a smooth function whose result is always above zero"]] },
    ],
    code: "def selective_scan(u, lam, B, C, delta):      # delta: one step size per word\n    h = torch.zeros(len(lam))\n    out = []\n    for t in range(len(u)):\n        a = torch.exp(-lam * delta[t])\n        h = a * h + (1 - a) * (B @ u[t])\n        out.append(C @ h)\n    return torch.stack(out)",
    detail: {
      use: ["Very long inputs: sound, DNA, log files, sensor data.", "Small devices, where each new word must cost the same.", "Mixed models: mostly state-space layers, with an attention layer every few blocks."],
      avoid: ["Quoting word for word from far back. The state is a summary, not a copy.", "Short texts, where attention is no problem and has better tools."],
      mistakes: [
        { see: "The model forgets a name from the beginning of the text.", fix: "The state has no room for everything. Add a few attention layers, or repeat what matters." },
        { see: "It is slower than a transformer in your test.", fix: "Check that the fast version of the scan is installed. The simple loop is only for understanding." },
      ],
    },
    practice: ["State-space layers shine on very long inputs such as audio, DNA and log files, and on small devices, because each new word costs the same however long the text already is. They are weaker at quoting something word for word from far back. Many recent models mix the two: mostly state-space layers, with an attention layer every few blocks."],
    quiz: [
      { q: "A text gets ten times longer. How much more work for attention, and for a state-space model?", options: ["100 times for attention, and 10 times for the state-space model", "10 times for both, since each word is read once either way", "100 times for attention, and no extra work at all for the other"], answer: 0, why: "Attention compares all pairs. A state-space model does one update per word." },
      { q: "What does “selective” mean in Mamba?", options: ["It attends only to some words and ignores the rest entirely", "Each word controls how much the state changes when it arrives", "It selects which experts process each incoming word"], answer: 1, why: "The step size, and with it what is written and forgotten, is computed from the input." },
    ],
    deeper: ["The gates of an LSTM do nearly the same job: $1-e^{-\\lambda\\Delta_t}$ is an input gate and $e^{-\\lambda\\Delta_t}$ a forget gate. The difference is that nothing nonlinear sits on the path from one state to the next, so the recurrence can be computed in parallel. Transformers with **linear attention** can be rewritten in the same form, and Mamba-2 is built on that link."],
  },
];
