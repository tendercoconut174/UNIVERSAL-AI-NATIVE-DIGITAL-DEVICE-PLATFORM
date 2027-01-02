import type { Lesson } from "../../../types.ts";

const chapter = "Tokens and attention (how a model reads text)";

export const ATTENTION: Lesson[] = [
  {
    slug: "tokenization", title: "Tokenization", chapter, minutes: 12, also: ["bpe", "byte pair encoding", "tokens", "vocabulary", "subword", "wordpiece", "sentencepiece", "special tokens"],
    summary: "Cut text into the small pieces that a language model reads.",
    idea: {
      what: "Tokenization is the step that cuts a text into short pieces, called tokens, and replaces each piece by a number. A language model never sees letters or words, only these numbers.",
      problem: "A model needs a fixed list of things that it can read. A list of all words would never be complete, because new names and typing errors appear every day. A list of single letters is complete, but every text becomes very long. You want common words in one piece and rare words in a few.",
      example: {
        say: "The text “low lower lowest” is cut into letters. Then the most frequent pair of neighbours is joined, again and again. This method is called byte-pair encoding.",
        table: { head: ["Round", "Most frequent pair", "The three words now"], rows: [["start", "–", "l·o·w   l·o·w·e·r   l·o·w·e·s·t"], ["1", "l + o, 3 times", "lo·w   lo·w·e·r   lo·w·e·s·t"], ["2", "lo + w, 3 times", "low   low·e·r   low·e·s·t"], ["3", "low + e, 2 times", "low   lowe·r   lowe·s·t"]] },
        then: "After three rounds, 14 pieces have become 6. “Low” is one piece, because it was frequent. The rare endings stay in letters, so nothing is ever unknown.",
      },
      words: [
        { term: "Token", means: "one piece of text from the fixed list: a word, a part of a word or a single character." },
        { term: "Vocabulary", means: "the fixed list of all tokens, often 30,000 to 200,000 of them." },
        { term: "Merge", means: "joining a frequent pair into one new token." },
        { term: "Special token", means: "a mark that is not text, such as “the answer ends here”." },
      ],
    },
    intuition: ["Think of a box of ready-made rubber stamps. For “the” and “house” you have a whole stamp. For a rare name you put it together from stamps with syllables and letters. The box never gets larger, and you can still print every word."],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "letters", items: ["l", "a", "m", "p", "s"].map((t) => ({ t })) }, { name: "after some merges", items: [{ t: "la", tone: "neg" }, { t: "mp", tone: "pos" }, { t: "s" }] }, { name: "later", items: [{ t: "lamp", tone: "goal" }, { t: "s" }] }] }, say: "**Byte-pair encoding** starts from single letters and keeps gluing together the pair that occurs most often." },
      { d: { kind: "flow", nodes: [{ t: "“lamps”" }, { t: "lamp | s", tone: "neg" }, { t: "5021, 82", s: "numbers in the list", tone: "pos" }, { t: "two vectors", s: "from the embedding table", tone: "goal" }] }, say: "Each token is only a row number. The embedding table turns it into something with meaning." },
    ],
    bench: "Type anything, and move the slider to add merges one at a time.",
    experiments: [
      { try: "Start with no merges at all.", set: { merges: 0, text: "The lighthouse keeper lit the lamps. Unbelievable!" }, see: "One token per letter. A small vocabulary, but a long sequence." },
      { try: "Add 40 merges, then all of them.", set: { merges: 400, text: "The lighthouse keeper lit the lamps. Unbelievable!" }, see: "“Lighthouse” and “keeper” become single tokens, because the story it learned from is full of them. “Unbelievable” never occurs there and stays in pieces." },
      { try: "Try another language.", set: { merges: 400, text: "Der Leuchtturmwärter zündet jeden Abend die Lampe an." }, see: "Many more tokens for the same meaning. Real models have this problem with languages that were rare in the training text: people pay more, and wait longer, to say the same thing." },
    ],
    hood: [
      "**1. Start with single characters.** Most tokenizers use bytes, the 256 basic units in which computers store text. So every script and every emoji can be written.",
      "**2. Count all pairs** of neighbours in a large text.",
      "**3. Join the most frequent pair** into a new token, and write the rule down.",
      "**4. Repeat** until the vocabulary has the size you want, for example 100,000.",
      "**5. To read a new text**, apply the same rules in the same order. Then replace every token by its number in the list.",
      "**6. To write**, look the numbers up and glue the pieces together. Spaces belong to the tokens, so nothing gets lost.",
      "**What follows from it.** A model may miscount the letters in “strawberry”, because it receives two or three tokens and never the ten letters. Numbers are cut into odd chunks as well, which makes arithmetic harder.",
    ],
    maths: [
      { say: "At each step, count all neighbouring pairs in the training text and merge the most frequent:", tex: "(a,b)^* = \\arg\\max_{(a,b)}\\ \\text{count}(a\\,b)", where: [["(a,b)", "two tokens that stand next to each other"], ["\\arg\\max", "take the pair for which the count is largest"]] },
      { say: "The vocabulary grows by one entry per merge. You stop at the size you want:", tex: "|V| = |\\text{letters}| + \\text{merges}", where: [["|V|", "size of the vocabulary. In the example: 7 letters + 3 merges = 10"]] },
    ],
    code: "import tiktoken\n\nenc = tiktoken.get_encoding(\"o200k_base\")\nenc.encode(\"The lighthouse keeper\")       # a short list of numbers\nenc.n_vocab                               # about 200,000 tokens",
    detail: {
      use: ["Every language model needs one. Always use the tokenizer that belongs to the model.", "Estimating costs and limits, which are counted in tokens.", "Training a new vocabulary, if your texts are far from ordinary language, such as DNA or program code."],
      avoid: ["Changing the tokenizer of a finished model. Every row of its word table would lose its meaning.", "Tasks about single letters, such as spelling or rhymes. Let the model use a small program for these."],
      mistakes: [
        { see: "The bill is several times higher for texts in one language.", fix: "Count the tokens, not the words. Languages that were rare in the training text are cut into many small pieces. Newer models have better vocabularies." },
        { see: "The model gives strange answers after loading.", fix: "Check that model and tokenizer belong together, special tokens included." },
        { see: "A prompt that ends with a space gives worse results.", fix: "Leave the last space out. It normally belongs to the start of the next token." },
      ],
    },
    practice: ["Prices and context limits are counted in tokens. As a rule of thumb for English, 100 tokens are about 75 words.", "Many services have a page or a function that shows how a text is cut. Look at your own texts there, above all at tables, code and names."],
    quiz: [
      { q: "You double the size of the vocabulary. What happens to texts?", options: ["They become longer, because each chunk now holds less", "They become shorter, because larger chunks are available", "They stay the same length; only the embedding table grows"], answer: 1, why: "More ready-made chunks, so fewer are needed. The price is a larger embedding table and output layer." },
      { q: "Does the tokenizer learn together with the model?", options: ["Yes, it is retrained with the model at every step", "No, it is made first and then stays fixed during training", "Only the rare tokens are relearned while the rest stay fixed"], answer: 1, why: "It is built from text statistics before training. Changing it later would scramble every row of the embedding table." },
    ],
    deeper: ["Real tokenizers work on **bytes**, not letters, so nothing can ever be unknown: any emoji or script can be spelled out in bytes. Some researchers want to drop tokenizers altogether and let the model read raw bytes, grouped as it sees fit. It works, but so far it costs more compute."],
  },
  {
    slug: "self-attention", title: "Self-attention: queries, keys and values", chapter, minutes: 17, also: ["query key value", "qkv", "scaled dot product attention", "causal mask", "attention matrix"],
    summary: "How each word in a sentence gathers information from all the others.",
    idea: {
      what: "Self-attention is a calculation in which every word of a text looks at every other word and takes over information from those that matter to it. Afterwards each word is described in the light of its sentence.",
      problem: "“Bank” means one thing next to “river” and another next to “loan”. An embedding table gives both the same numbers. The model has to mix in the neighbours, and it must find out by itself which ones count, even if they stand far away.",
      example: {
        say: "The word “bank” has the query [1, 1]. Its dot product with the key of each word gives a score. Dividing by the root of 2 and softmax turn the scores into shares.",
        table: { head: ["Word", "Key", "Score", "Share"], rows: [["river", "[2, 1]", "3", "0.62"], ["the", "[0, 0]", "0", "0.07"], ["bank", "[1, 1]", "2", "0.31"]] },
        then: "“Bank” takes 62% of its new description from “river”, 31% from itself and hardly anything from “the”. All words do this at the same moment, each with its own query.",
      },
      words: [
        { term: "Query", means: "what a word is looking for, as a list of numbers." },
        { term: "Key", means: "how a word wants to be found." },
        { term: "Value", means: "what a word passes on when it is looked at." },
        { term: "Causal mask", means: "a rule that hides all later words, so that a model cannot peek at the word it should predict." },
      ],
    },
    intuition: [
      "In the last lesson, one word asked a question. In self-attention **every word asks at the same time**, and every word answers. It is a round table at which everybody talks to everybody, once.",
      "Afterwards, each word has been rewritten in the light of the others. “Bank” next to “river” is no longer the same as “bank” next to “loan”.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "X", s: "words in" }, { t: "Q, K, V", s: "three views of each word", tone: "neg" }, { t: "QKᵀ", s: "who fits whom" }, { t: "softmax", s: "shares", tone: "pos" }, { t: "× V", s: "words out", tone: "goal" }] }, say: "Why three separate views? What a word is looking for, how it wants to be found and what it has to say are different things." },
    ],
    bench: "Four words, four numbers each. Step through it, and tap any number in X to change it.",
    experiments: [
      { try: "Play all five steps.", set: { at: 0, causal: false, sharp: 1, playing: true }, see: "Look at “hungry” before and after. It started with almost no “noun” in it and ends with plenty, taken from the words it looked at. Its row now stands for something like “hungry, said of cats”." },
      { try: "Hide the later words.", set: { at: 3, causal: true, sharp: 1, playing: false }, see: "The upper right half goes to zero. The first word can only look at itself. A model that predicts the next word must be trained like this, or it would simply peek." },
      { try: "Scale the queries up to 4.", set: { at: 3, causal: false, sharp: 4, playing: false }, see: "The shares become nearly all or nothing. This is what would happen in a wide model without the division by $\\sqrt{d_k}$: large scores, hard choices, and no gradient to learn from." },
    ],
    hood: [
      "**1. Make three lists per word.** Three learned matrices turn the word into a query, a key and a value.",
      "**2. Score.** Take the dot product of each query with each key. This gives a table with one row and one column per word.",
      "**3. Divide by the root of the length of the keys.** Without this, long lists give huge scores, and softmax would choose one word and ignore the rest.",
      "**4. Hide later words**, if the model writes text: their scores are set to minus infinity.",
      "**5. Softmax** turns each row into shares that add up to 1.",
      "**6. Mix the values** by these shares. The result is the new list for the word.",
      "**What it costs.** With $n$ words the table has $n^2$ entries. Twice the text means four times the work. For 100,000 tokens these are ten billion scores for each layer and head. How this is made cheaper has its own lesson: Efficient attention.",
    ],
    maths: [
      { say: "Three learned matrices turn each word into a query, a key and a value:", tex: "Q = XW_Q, \\qquad K = XW_K, \\qquad V = XW_V", where: [["X", "the text, one row per word"], ["W_Q, W_K, W_V", "the three matrices that are learned"]] },
      { say: "All scores at once, as a table with one row and one column per word:", tex: "S = \\frac{QK^\\top}{\\sqrt{d_k}}", where: [["K^\\top", "the keys, turned on their side, so that rows meet columns"], ["d_k", "how many numbers a key has. In the example: 2"]] },
      { say: "Everything in one line. This is the most famous formula in modern AI:", tex: "\\text{Attention}(Q,K,V) = \\text{softmax}\\!\\left(\\frac{QK^\\top}{\\sqrt{d_k}}\\right)V", where: [["V", "the values. Each row of the result is a mix of them"]] },
    ],
    code: "def self_attention(X, mask=None):\n    Q, K, V = X @ Wq, X @ Wk, X @ Wv\n    scores = Q @ K.transpose(-2, -1) / math.sqrt(K.shape[-1])\n    if mask is not None:\n        scores = scores.masked_fill(mask == 0, float(\"-inf\"))\n    return scores.softmax(dim=-1) @ V",
    detail: {
      use: ["Texts, where a word may depend on any other word.", "Any set of things that influence each other: patches of a picture, notes of a melody, atoms of a molecule."],
      avoid: ["Very long inputs with full attention. Use a cheaper form.", "Small data sets where only neighbours matter. A convolution needs fewer examples."],
      mistakes: [
        { see: "The loss of a language model falls almost to zero within minutes.", fix: "The causal mask is missing or turned the wrong way. The model reads the answer from its input." },
        { see: "The shares are all or nothing right from the start, and nothing is learned.", fix: "Check the division by the root of the key length." },
        { see: "Filler words at the end of short texts get attention.", fix: "Mask them as well. They are only there to make all texts in a batch equally long." },
      ],
    },
    practice: ["Everything in this formula is a matrix product, so a GPU handles all words of a sentence in parallel. A recurrent network has to go through them one after another. This difference in speed is what made training on trillions of words affordable."],
    quiz: [
      { q: "You swap two words in X, with no position information. What happens to the output?", options: ["The same rows, swapped in the same way as the words", "Completely different rows, since attention mixes everything", "The same rows in the original order, ignoring the swap"], answer: 0, why: "Attention does not know about order. That is why the positional encoding lesson exists." },
      { q: "Which numbers does training change?", options: ["The attention shares, which are stored for each sentence", "$W_Q$, $W_K$ and $W_V$, the three learned matrices", "The shares and the matrices, both updated by gradient descent"], answer: 1, why: "The shares are worked out afresh for every sentence. Only the three matrices are learned." },
    ],
    deeper: ["Compare a normal layer with attention. In a normal layer, the weights are fixed after training. In attention, the mixing weights are **computed from the input itself**. In that sense a transformer builds a new small network for each sentence it reads.", "If the queries come from one text and the keys and values from another, it is called **cross-attention**. You will meet it in the lesson on encoders and decoders."],
  },
  {
    slug: "multi-head-attention", title: "Multi-head attention", chapter, minutes: 13, also: ["attention heads", "interpretability", "head pruning"],
    summary: "Several attention calculations side by side, each looking for something different.",
    idea: {
      what: "Multi-head attention is self-attention done several times side by side, each time with its own small matrices. Every copy is called a head and can look for a different kind of relation.",
      problem: "One attention table gives each word a single set of shares. But the verb in “the quick fox saw the lazy dog” has to find both who saw and who was seen. With one set of shares, the two are blended into one, and it is no longer clear which was which.",
      example: {
        say: "Two heads look from the word “saw”. Each has its own shares, and each passes on what it found.",
        table: { head: ["Head", "fox", "saw", "dog", "What it finds"], rows: [["1", "0.8", "0.1", "0.1", "who does it"], ["2", "0.1", "0.1", "0.8", "to whom"], ["one head for both", "0.45", "0.1", "0.45", "two animals, roles unknown"]] },
        then: "The two answers are put next to each other, not added. So the next layer still knows which animal did the seeing.",
      },
      words: [
        { term: "Head", means: "one complete attention calculation with its own queries, keys and values." },
        { term: "Width", means: "how many numbers describe a word, for example 768. The heads divide it among themselves." },
        { term: "Output matrix", means: "the matrix that mixes the results of all heads at the end." },
      ],
    },
    intuition: [
      "Read “the quick fox saw the lazy dog”. You notice several things at the same moment: who is quick, who saw whom, which word came before which. One spotlight is not enough for that.",
      "So attention is run several times side by side. Each copy is a **head**, with its own small set of matrices, free to specialise in one kind of relation.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Each word", s: "512 numbers" }, { t: "8 heads", s: "64 numbers each", tone: "neg" }, { t: "Glue together", s: "512 again", tone: "pos" }, { t: "Mix", s: "with one more matrix", tone: "goal" }] }, say: "The heads split the width between them, so eight small heads cost about the same as one large one." },
    ],
    bench: "Tap a word and see where it looks. One colour per head.",
    experiments: [
      { try: "Look from the second “fox”.", set: { text: "fox", word: 9, h0: true, h1: true, h2: true, h3: true }, see: "Head 1 looks at the word before. Head 2 finds the first “fox”, eight words earlier. Distance costs nothing." },
      { try: "Look from “lazy”.", set: { text: "fox", word: 5, h0: false, h1: false, h2: true, h3: false }, see: "Head 3 links the quality to its noun, “dog”." },
      { try: "Look from “ran”, with head 4 only.", set: { text: "fox", word: 10, h0: false, h1: false, h2: false, h3: true }, see: "The verb finds who does it: the fox just before, not the dog." },
    ],
    hood: [
      "**1. Divide the width.** With 768 numbers and 12 heads, each head works with 64 numbers.",
      "**2. Every head makes its own** queries, keys and values, with its own matrices.",
      "**3. Every head calculates its attention** by itself. In practice this is one large calculation, so it runs in parallel.",
      "**4. Put the results next to each other**: 12 × 64 = 768 numbers again.",
      "**5. Mix them** with the output matrix, so that the next layer can combine what different heads have found.",
      "**What it costs.** About the same as a single head with the full width, since each head is so much smaller.",
      "**What heads do in reality.** On the bench we wrote the queries and keys ourselves to get four clean behaviours. In trained models such heads really turn up: heads for the previous word, for repeated words, for the subject of a verb. But most are messy, do several jobs, or do nothing that you could name.",
    ],
    maths: [
      { say: "Each head has its own matrices:", tex: "\\text{head}_i = \\text{Attention}(XW_Q^{(i)},\\ XW_K^{(i)},\\ XW_V^{(i)})", where: [["i", "the number of the head"], ["W_Q^{(i)}", "the matrix for the queries of head $i$"]] },
      { say: "Glue the results together and mix them:", tex: "\\text{MultiHead}(X) = [\\text{head}_1;\\dots;\\text{head}_h]\\,W_O", where: [["[\\,;\\,]", "put next to each other"], ["W_O", "the output matrix"], ["h", "how many heads there are"]] },
      { say: "With width $d$ and $h$ heads, each head works in a smaller space:", tex: "d_k = d/h", where: [["d", "the width. 768 / 12 = 64"]] },
    ],
    code: "B, T, C = x.shape\nq = Wq(x).view(B, T, heads, C // heads).transpose(1, 2)\nk = Wk(x).view(B, T, heads, C // heads).transpose(1, 2)\nv = Wv(x).view(B, T, heads, C // heads).transpose(1, 2)\nout = F.scaled_dot_product_attention(q, k, v, is_causal=True)\nout = Wo(out.transpose(1, 2).reshape(B, T, C))",
    detail: {
      use: ["In every transformer. Usual are 12 heads in small models and up to about 100 in large ones.", "Heads of 64 to 128 numbers have proved themselves. Choose the number of heads to fit."],
      avoid: ["Very many tiny heads. With only a few numbers, a query can no longer say what it is looking for.", "Counting on a head for a certain job. You cannot assign jobs, they emerge in training."],
      mistakes: [
        { see: "An error about shapes, or nonsense without an error.", fix: "The width must be divisible by the number of heads. After the calculation, swap the axes back before you join the heads." },
        { see: "You read an attention map as an explanation of the answer.", fix: "It shows where a head looked, not what it did with it. For causes, switch the head off and see what changes." },
      ],
    },
    practice: ["You can remove many heads from a trained model with hardly any loss. During training, it still seems to help to have them.", "When a model writes, keys and values are kept in memory for every head. So newer models let several heads **share** them. The next lesson shows what that saves."],
    quiz: [
      { q: "Width 768, 12 heads. How many numbers does each head's query have?", options: ["768", "64", "12"], answer: 1, why: "768 / 12 = 64." },
      { q: "Why not just use one head with the full width?", options: ["It can produce only one pattern of shares per word", "It would be slower, since one large head cannot be split", "It could not use positional information in its queries"], answer: 0, why: "One softmax gives one distribution. To look at two places for two reasons, you need two heads." },
    ],
    deeper: ["Two heads in different layers can work together. If the first writes “the word before me was X” into each word, a second can search for “places that come right after my own word” and copy what is there. Such a pair is an **induction head**. You will build one on the bench of the transformer lesson."],
  },
  {
    slug: "efficient-attention", title: "Efficient attention (for long texts)", chapter, minutes: 15, also: ["sliding window attention", "sparse attention", "linear attention", "flashattention", "long context", "grouped query attention", "gqa", "multi-query attention", "mqa", "multi-head latent attention", "mla", "local attention", "global tokens"],
    summary: "Ways to save time and memory, so that a model can read a whole book.",
    idea: {
      what: "Efficient attention is a group of methods that make attention cheaper by comparing fewer pairs of words or by storing less for each word. They are the reason why models can read hundreds of pages at once.",
      problem: "Full attention compares every word with every earlier one. A text that is ten times longer costs a hundred times the work. In addition, a model that writes must keep the keys and values of all earlier words in memory. For a long text, this memory becomes larger than the model itself.",
      example: {
        say: "Each word may look only at itself and the 3 words before it: a window of 4. Count the pairs, and compare with full attention.",
        table: { head: ["Length of the text", "Pairs, full", "Pairs, window of 4"], rows: [["10 words", "55", "34"], ["100 words", "5,050", "394"], ["1,000 words", "500,500", "3,994"]] },
        then: "The full table grows with the square of the length, the window only in step with it. The price: a word no longer sees directly what stands far back.",
      },
      words: [
        { term: "Sliding window", means: "each word sees only the last few thousand words." },
        { term: "Sparse attention", means: "only some pairs are compared, for example a window plus a few places that everybody sees." },
        { term: "Key-value cache", means: "the keys and values of all words so far, kept in memory while the model writes." },
        { term: "Grouped-query attention", means: "several heads share one set of keys and values. Its short name is GQA." },
      ],
    },
    intuition: ["In a small office, everybody talks to everybody. In a company with ten thousand people, that is impossible. You talk to the people in your corridor, and news travels from corridor to corridor. A few notice boards that everyone reads make it faster. Efficient attention organises words in the same way."],
    picture: [
      { d: { kind: "grids", items: [{ m: [[1, 0, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0], [1, 1, 1, 0, 0, 0], [1, 1, 1, 1, 0, 0], [1, 1, 1, 1, 1, 0], [1, 1, 1, 1, 1, 1]], name: "full: 21 pairs" }, { m: [[1, 0, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0], [0, 1, 1, 0, 0, 0], [0, 0, 1, 1, 0, 0], [0, 0, 0, 1, 1, 0], [0, 0, 0, 0, 1, 1]], name: "window of 2: 11 pairs" }] }, say: "Each row is a word, and each 1 is an earlier word that it may look at." },
      { d: { kind: "flow", nodes: [{ t: "Word 1" }, { t: "Word 4", s: "layer 1", tone: "neg" }, { t: "Word 7", s: "layer 2", tone: "pos" }, { t: "Word 10", s: "layer 3", tone: "goal" }] }, say: "With a window of 4, information moves at most 3 words per layer. Many layers together still see far." },
    ],
    bench: "24 words, one row each. Choose who may look at whom, and see how far the news travels.",
    experiments: [
      { try: "Let everybody look at everything.", set: { kind: "full", w: 4, layers: 2, tokens: 100000, kv: 32 }, see: "One layer is enough to hear of the first word. But 100,000 tokens mean 5 billion pairs per layer, and the keys and values take over 52 GB." },
      { try: "Use a window of 4.", set: { kind: "window", w: 4, layers: 2, tokens: 100000, kv: 32 }, see: "Two layers reach back only 6 words, and it takes 8 layers to hear of the first word. In the long text, the pairs fall from 5 billion to about 392 million, and the memory to 2.1 GB." },
      { try: "Add marks that everybody sees.", set: { kind: "marks", w: 4, layers: 1, tokens: 100000, kv: 32 }, see: "Every fourth word is visible to all. Now one layer is enough to reach the first word, although far fewer pairs are compared than in full attention." },
      { try: "Share the keys and values.", set: { kind: "full", w: 4, layers: 2, tokens: 100000, kv: 8 }, see: "Four heads share one set. The memory falls to a quarter, 13.1 GB. The number of pairs stays the same: sharing saves memory, not comparisons." },
    ],
    hood: [
      "**Compare fewer pairs.** With a **sliding window**, a word sees its neighbourhood, and the layers above see further. **Sparse** attention adds some places that all words may read. Many models mix: most layers cheap, a few with full sight.",
      "**Store less per word.** With **multi-query** attention all heads share one set of keys and values. With **grouped** queries, 4 or 8 heads share a set. The queries stay separate, so the heads still look for different things. **Latent** attention (MLA, from the DeepSeek models) stores one short list per word, from which each head works out its own keys and values.",
      "**Compute the same thing faster.** **FlashAttention** changes nothing in the result. It goes through the table in blocks that fit into the fastest memory of the chip. Use it always.",
      "**Avoid the table.** **Linear** attention changes the order of the calculation so that no table is needed. The work then grows in step with the length, but precision is lost: it finds single facts in a long text less reliably.",
    ],
    maths: [
      { say: "Pairs in full attention, where each word sees itself and all earlier ones:", tex: "\\frac{n(n+1)}{2}", where: [["n", "length of the text. For 100 words: 100 × 101 / 2 = 5,050"]] },
      { say: "Pairs with a window. The first words see fewer, all others exactly $w$:", tex: "\\frac{w(w+1)}{2} + (n-w)\\,w", where: [["w", "size of the window. For 100 words and a window of 4: 10 + 96 × 4 = 394"]] },
      { say: "Layers that are needed until the last word has heard of the first:", tex: "\\left\\lceil \\frac{n-1}{w-1} \\right\\rceil", where: [["\\lceil\\ \\rceil", "round up. For 24 words and a window of 4: 23 / 3, rounded up, is 8"]] },
      { say: "Memory for keys and values:", tex: "2\\cdot L\\cdot h_{kv}\\cdot d_k\\cdot n\\cdot \\text{bytes}", where: [["L", "number of layers"], ["h_{kv}", "sets of keys and values per layer. Sharing lowers this number"], ["d_k", "numbers per key"]] },
    ],
    code: "import torch\nimport torch.nn.functional as F\n\n# Let PyTorch pick the fastest exact method (FlashAttention, if the hardware allows)\nout = F.scaled_dot_product_attention(q, k, v, is_causal=True)\n\n# Sliding window: a word sees itself and the w - 1 words before it\ni = torch.arange(n)\ndistance = i[:, None] - i[None, :]\nwindow = (distance >= 0) & (distance < w)\nout = F.scaled_dot_product_attention(q, k, v, attn_mask=window)\n\n# Grouped queries: 8 sets of keys and values for 32 heads\nk = k.repeat_interleave(4, dim=1)        # (batch, 8, n, d) -> (batch, 32, n, d)\nv = v.repeat_interleave(4, dim=1)",
    detail: {
      use: ["FlashAttention: always. The result is the same.", "Grouped queries: when a model has to serve many people or read long texts.", "Windows: when most of what matters stands nearby, as in long conversations or program code."],
      avoid: ["Windows only, if the task is to find one sentence in a long contract. Keep some layers with full sight.", "Any of the approximate methods for texts of a few hundred words. There is nothing to save."],
      compare: { head: ["Method", "Saves work", "Saves memory", "Same result"], rows: [["FlashAttention", "no, but it is faster", "while computing", "yes"], ["Sliding window", "yes", "yes", "no"], ["Sparse, with marks", "yes", "partly", "no"], ["Grouped queries", "no", "yes", "no, nearly as good"], ["Linear", "yes", "yes", "no"]] },
      mistakes: [
        { see: "The model reads 100,000 tokens but overlooks a fact in the middle.", fix: "A long context is not the same as careful reading. Test with facts at different places, and put what matters at the beginning or the end." },
        { see: "Memory runs out although the model itself fits.", fix: "Work out the key-value cache with the formula above. It grows with the length and with the number of people served at the same time." },
        { see: "You built a mask yourself and it became slower.", fix: "The mask hides pairs only after they are computed. To save work, you need a program that skips them." },
      ],
    },
    practice: ["Mistral 7B used a sliding window of 4,096 tokens. Llama 3 8B has 32 heads and 8 sets of keys and values. The DeepSeek models use latent attention.", "If you only use models through a service, you meet all this in the price: long prompts cost more, and stored prompts cost less, because their keys and values are already there."],
    quiz: [
      { q: "A model has 32 heads and shares keys and values in groups of 4. What does the cache need, compared with before?", options: ["A quarter, since 8 key/value sets replace the 32", "Half, since keys and values are each stored once", "The same, since every head still needs its own cache"], answer: 0, why: "There are 8 sets instead of 32. The queries are not stored at all." },
      { q: "With a window of 1,000 words, can the last layer know anything about word 1 of a text with 5,000?", options: ["No, word 1 is outside the window of the last layer", "Yes, if there are enough layers to pass the news along", "Only if the window is widened again at the last layer"], answer: 1, why: "Each layer passes news on by almost 1,000 words. After six layers it can have arrived." },
    ],
    deeper: ["Which places should all words see? In early designs this was fixed, for example every hundredth word. Newer ones let the model choose: a cheap first look decides which blocks of the text deserve a careful one. DeepSeek and others have trained large models with such **learned sparse** attention.", "Another way out is a different design without any table. That is the subject of the lesson on state-space models."],
  },
  {
    slug: "positional-encoding", title: "Positional encoding", chapter, minutes: 12, also: ["sinusoidal", "word order", "learned positions", "position embedding"],
    summary: "Tell a model in which order the words stand.",
    idea: {
      what: "Positional encoding is a set of numbers that is added to each word to say at which place it stands. Without it, a transformer does not know the order of the words.",
      problem: "“Dog bites man” and “man bites dog” contain the same words. Attention compares words by their content, so it gives “bites” the same result in both. Who bit whom is lost.",
      example: {
        say: "Each place gets a pattern of waves. Here are two waves: a fast one, sin(place), and a slow one, sin(place / 10).",
        table: { head: ["Place", "Fast wave", "Slow wave"], rows: [["0", "0", "0"], ["1", "0.84", "0.10"], ["2", "0.91", "0.20"], ["3", "0.14", "0.30"], ["6", "−0.28", "0.56"]] },
        then: "Places 0 and 3 look nearly alike in the fast wave, but the slow one tells them apart. With enough waves, every place has a pattern of its own, and no number is larger than 1.",
      },
      words: [
        { term: "Position", means: "the place of a word in the text: 0, 1, 2 and so on." },
        { term: "Sinusoidal", means: "made of sine and cosine waves." },
        { term: "Learned positions", means: "a table with one row for each place that is trained like the word table." },
      ],
    },
    intuition: [
      "Shuffle the words of a sentence and attention gives you the same answer, shuffled. It sees a bag of words. So the order has to be put into the words themselves, like page numbers on loose sheets.",
      "A plain number (1, 2, 3 … 5000) would grow without limit and drown the word. The original transformer used a set of clock hands instead: one turns fast, the next more slowly, and so on. Read all of them together and you know the position exactly.",
    ],
    picture: [
      { d: { kind: "curve", x: [0, 20], y: [-1.1, 1.1], xName: "position", lines: [{ f: Math.sin, name: "fast", tone: "pos" }, { f: (x) => Math.sin(x / 3), name: "slower", tone: "neg" }, { f: (x) => Math.sin(x / 10), name: "slowest", tone: "goal" }] }, say: "Every position has its own combination of readings, like hours, minutes and seconds." },
    ],
    bench: "Above: the fingerprint of 60 positions. Below: a three-word test of whether order matters.",
    experiments: [
      { try: "Switch positions off, then swap dog and man.", set: { use: false, swap: true, pos: 20, dim: 32 }, see: "Toggle the swap back and forth. The three numbers for “bites” do not change. Without positions, who bit whom is lost." },
      { try: "Switch them on and swap again.", set: { use: true, swap: true, pos: 20, dim: 32 }, see: "Now the numbers differ between the two sentences." },
      { try: "Move the chosen position along.", set: { use: true, swap: false, pos: 45, dim: 32 }, see: "The hill in the lower chart moves along with the same shape. “Three words back” looks the same everywhere in the text, which makes it easy to learn." },
    ],
    hood: [
      "**1. Take the place** of the word, for example 5.",
      "**2. Work out its waves.** Each pair of numbers is a sine and a cosine of the same speed. The first pair turns fast, the last one very slowly.",
      "**3. Add the pattern** to the embedding of the word. Meaning and place now share one list of numbers.",
      "**4. Go on as usual.** The queries and keys are made from this list, so attention can use the place.",
      "**Why waves?** The likeness of two patterns depends only on their distance. So “the word before me” looks the same everywhere in the text, and has to be learned only once.",
      "**The simple alternative** is a table with one learned row per place, as in GPT-2. It works, but it ends: place 1,025 does not exist if the table has 1,024 rows.",
    ],
    maths: [
      { say: "Dimensions come in pairs, each pair with its own speed:", tex: "PE_{(pos,\\,2i)} = \\sin\\!\\frac{pos}{10000^{2i/d}}, \\qquad PE_{(pos,\\,2i+1)} = \\cos\\!\\frac{pos}{10000^{2i/d}}", where: [["pos", "the place of the word"], ["i", "the number of the pair, from 0"], ["d", "how many numbers a word has"]] },
      { say: "It is simply added to the word's vector:", tex: "\\mathbf{x}_{pos} = \\mathbf{e}_{word} + PE_{pos}", where: [["\\mathbf{e}_{word}", "the embedding of the word"]] },
      { say: "The nice property: the similarity of two positions depends only on how far apart they are.", tex: "PE_{p}\\cdot PE_{q} = \\sum_i \\cos\\big(\\omega_i\\,(p-q)\\big)", where: [["\\omega_i", "the speed of pair $i$"], ["p-q", "the distance between the two places"]] },
    ],
    code: "pos = torch.arange(n)[:, None]\nspeed = 10000 ** (-torch.arange(0, d, 2) / d)\npe = torch.zeros(n, d)\npe[:, 0::2] = torch.sin(pos * speed)\npe[:, 1::2] = torch.cos(pos * speed)\nx = x + pe",
    detail: {
      use: ["Everywhere that attention meets an order: text, sound, moves in a game.", "Pictures, with one pattern for the row and one for the column."],
      avoid: ["Things without an order, such as the items in a shopping basket. Leaving positions out is right there.", "New language models usually take rotary embeddings instead, the subject of the next lesson."],
      mistakes: [
        { see: "The model fails as soon as texts are longer than in training.", fix: "It has never seen these places. Train on longer texts, or use a method that works with distances." },
        { see: "It treats a sentence as a bag of words.", fix: "Check that the positions are really added, and only once." },
      ],
    },
    practice: ["The first transformer (2017) used the waves of this lesson. BERT and GPT-2 used learned tables. Most language models since about 2022 turn the queries and keys instead.", "For pictures, the row and the column each get a pattern of their own."],
    quiz: [
      { q: "Why not simply add the number 1, 2, 3 … to the vector?", options: ["Large positions would swamp the meaning of the word itself", "Computers cannot add a plain integer to a learned vector", "The numbers would repeat every thousand positions or so"], answer: 0, why: "At position 5,000 the word would be invisible. The waves always stay between −1 and 1." },
      { q: "Does a convolution need positional encoding?", options: ["Usually not, since its window already has a left and a right", "Yes, always; without it a convolution cannot tell order", "Only for the first layer, after which order is forgotten"], answer: 0, why: "The filter has a left and a right. Attention does not." },
    ],
    deeper: ["Look at the lower rows of the heat map: they hardly change over 60 positions. Those are the slow hands, there for texts thousands of words long. If a model never sees long texts in training, it never learns to read them. A context window is therefore as much a question of training as of memory."],
  },
  {
    slug: "rotary-embeddings", title: "Rotary embeddings (RoPE)", chapter, minutes: 13, also: ["rope", "rotary position embedding", "relative position", "alibi", "yarn", "context extension", "ntk scaling"],
    summary: "Show the order of words by turning their numbers instead of adding to them.",
    idea: {
      what: "Rotary embeddings are a way to tell a model where words stand: each query and key is turned by an angle that grows with its place in the text. When two of them are compared, only the distance between the words counts.",
      problem: "Adding a pattern to each word mixes place and meaning in one list, and the model has to separate them again. It also says “place 712”, while grammar cares about “two words back”. And beyond the longest text in training, added patterns fail.",
      example: {
        say: "Two equal words are arrows that point to the right. Each is turned by 10° per place. The score is the cosine of the angle between them.",
        table: { head: ["Places", "Turned by", "Angle between", "Score"], rows: [["2 and 5", "20° and 50°", "30°", "0.87"], ["102 and 105", "1,020° and 1,050°", "30°", "0.87"], ["2 and 8", "20° and 80°", "60°", "0.50"]] },
        then: "Three words apart gives the same score at the beginning of the text and far into it. That is the whole trick.",
      },
      words: [
        { term: "RoPE", means: "short for rotary position embedding." },
        { term: "Pair", means: "two numbers of a query or key, seen as an arrow in the plane. Each pair turns at its own speed." },
        { term: "Relative position", means: "how far apart two words are, no matter where they stand." },
      ],
    },
    intuition: ["Think of two clocks that started at different times. You do not know when either was started. But the angle between the two hands tells you how many hours lie between them, today and also next week."],
    picture: [
      { d: { kind: "curve", x: [0, 30], y: [-1.1, 1.1], xName: "distance between the two words", lines: [{ f: (d) => Math.cos(d), name: "fast pair", tone: "pos" }, { f: (d) => Math.cos(d / 10), name: "slower pair", tone: "neg" }, { f: (d) => Math.cos(d / 100), name: "slow pair", tone: "goal" }] }, say: "Each pair measures the distance on its own scale: the fast ones words, the slow ones pages." },
      { d: { kind: "flow", nodes: [{ t: "Query and key", s: "meaning only" }, { t: "Turn by place", tone: "pos" }, { t: "Dot product", s: "meaning and distance", tone: "goal" }] }, say: "The word itself is not changed. Only its query and key are turned, in every layer anew." },
    ],
    bench: "One pair of a query (orange) and a key (blue). Dashed is before turning. Move the places.",
    experiments: [
      { try: "Compare two words 3 places apart, at place 5.", set: { place: 5, gap: 3, pair: 1, stretch: 1 }, see: "Both arrows turn, and the angle between them changes by three small steps. The score is 0.587." },
      { try: "Move both far into the text.", set: { place: 150, gap: 3, pair: 1, stretch: 1 }, see: "The arrows now point somewhere else, but the score is still 0.587. Only the distance counts." },
      { try: "Look at the slow pair.", set: { place: 5, gap: 40, pair: 3, stretch: 1 }, see: "Forty words later, the slow pair has turned by only about 2 degrees. It is there for distances of thousands of words." },
      { try: "Slow everything down 16 times.", set: { place: 5, gap: 3, pair: 1, stretch: 16 }, see: "The hill on the right becomes much wider: words far apart now look near. This is how a finished model is stretched to longer texts. The price is that close neighbours are harder to tell apart." },
    ],
    hood: [
      "**1. Split the query into pairs** of two numbers. Each pair is an arrow in the plane.",
      "**2. Turn each arrow** by its place times the speed of the pair. The first pair turns by 1 radian per word (57 degrees), the last by a tiny fraction.",
      "**3. Do the same with the keys.** The values are not turned: what a word has to say does not depend on its place.",
      "**4. Take the dot product as usual.** Turning both arrows by the same extra angle changes nothing, so only the difference is left.",
      "**5. Repeat in every layer.** The place is given anew each time and cannot fade.",
      "**What it costs:** almost nothing. There are no new weights, only a few multiplications per number.",
      "**Longer texts.** A model trained on 8,000 tokens meets unknown angles at 32,000. Slowing the turning down brings them back into the known range. Good methods, such as **YaRN**, slow the slow pairs down and leave the fast ones alone. A short additional training helps the model to get used to it.",
    ],
    maths: [
      { say: "Turning a pair by an angle $\\theta$:", tex: "R(\\theta)\\begin{bmatrix}x\\\\y\\end{bmatrix} = \\begin{bmatrix}x\\cos\\theta - y\\sin\\theta\\\\ x\\sin\\theta + y\\cos\\theta\\end{bmatrix}", where: [["\\theta", "the angle: place times speed"]] },
      { say: "Pair number $i$ has its own speed:", tex: "\\omega_i = 10000^{-2i/d}", where: [["d", "how many numbers a query has. For $d=8$ the speeds are 1, 0.1, 0.01 and 0.001"]] },
      { say: "In the score, only the distance is left:", tex: "\\big(R(p\\,\\omega)\\,\\mathbf{q}\\big)\\cdot\\big(R(s\\,\\omega)\\,\\mathbf{k}\\big) = \\mathbf{q}\\cdot R\\big((s-p)\\,\\omega\\big)\\,\\mathbf{k}", where: [["p, s", "the places of query and key"]] },
    ],
    code: "def rotary(x, base=10000):                     # x: (..., words, d)\n    n, d = x.shape[-2:]\n    speed = base ** (-torch.arange(0, d, 2) / d)\n    angle = torch.arange(n)[:, None] * speed   # (words, d / 2)\n    cos, sin = angle.cos(), angle.sin()\n    a, b = x[..., 0::2], x[..., 1::2]\n    out = torch.empty_like(x)\n    out[..., 0::2] = a * cos - b * sin\n    out[..., 1::2] = a * sin + b * cos\n    return out\n\nscores = rotary(q) @ rotary(k).transpose(-2, -1)",
    detail: {
      use: ["New language models. Nearly all open ones use it: Llama, Mistral, Qwen, Gemma.", "Stretching a finished model to longer texts.", "Pictures and video, with separate pairs for row, column and time."],
      avoid: ["Models with fixed short inputs, where a learned table does the job just as well.", "Changing the base or the slowing down of a finished model without a test. It was trained with one setting."],
      compare: { head: ["Method", "How", "Knows distance directly", "Beyond the trained length"], rows: [["Learned table", "one row per place is added", "no", "not possible"], ["Waves", "a pattern is added", "only roughly", "poor"], ["Rotary", "queries and keys are turned", "yes", "possible with slowing down"], ["ALiBi", "scores get a penalty for distance", "yes", "good, but far words fade"]] },
      mistakes: [
        { see: "A model from the internet produces nonsense in your own program.", fix: "There are two ways to form the pairs: neighbours, or first half with second half. Weights and program must use the same one." },
        { see: "It writes well and then goes wrong when continuing a text with a cache.", fix: "The new word must be turned by its true place, not by place 0." },
        { see: "After stretching, short texts get worse.", fix: "Slow down only as much as you need, or use a method that depends on the length of the text." },
      ],
    },
    practice: ["Look into the settings file of an open model. There you find “rope_theta” (the base, 10,000 or up to a million) and often “rope_scaling”, the slowing down.", "A larger base makes all pairs slower and is chosen for models that should read long texts from the start."],
    quiz: [
      { q: "Query and key both move 500 words further into the text. What happens to their score?", options: ["It gets smaller, because both words are further away", "It stays the same, since both turn by the same angle", "It grows, because later positions get larger rotations"], answer: 1, why: "Both are turned by the same extra angle, so the angle between them does not change." },
      { q: "Why are there fast and slow pairs?", options: ["To measure both small and large distances between words", "To save memory by storing fewer position numbers overall", "To let each head ignore position when it wants to"], answer: 0, why: "A fast pair separates neighbours but repeats itself soon. A slow one does not repeat, but hardly notices one step." },
    ],
    deeper: ["Rotary embeddings (Su and others, 2021) unite two ideas: the place is given in absolute terms, one word at a time, and yet the score depends only on distances. That is convenient for the cache, because the key of an earlier word never has to be changed.", "Some newer models leave positions out in part of their layers. The causal mask alone already gives a hint of the order, since the first word sees one word and the tenth sees ten."],
  },
];
