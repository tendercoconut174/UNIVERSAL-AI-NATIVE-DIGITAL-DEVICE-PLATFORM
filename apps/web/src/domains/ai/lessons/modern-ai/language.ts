import type { Lesson } from "../../../types.ts";

const chapter = "Language models (predicting the next word)";

export const LANGUAGE: Lesson[] = [
  {
    slug: "language-models", title: "Language models", chapter, minutes: 15, also: ["llm", "large language model", "next token prediction", "perplexity", "n-gram", "hallucination", "base model", "context window", "autoregressive"],
    summary: "Models that predict the next word, and write text by doing it again and again.",
    idea: {
      what: "A language model is a program that gives every possible next word a probability, based on the text so far. By picking a word, adding it and starting again, it writes whole texts.",
      problem: "You want one program that can answer questions, translate and summarise. Writing rules for all of this is hopeless. But there is one task that contains all of them: continue this text. And the examples for it are free, because every text shows its own next word.",
      example: {
        say: "Three sentences are all the model has read: “the cat sleeps”, “the cat eats”, “the dog sleeps”. It counts what follows each word.",
        table: { head: ["After the word", "Comes", "How often", "Probability"], rows: [["the", "cat", "2 of 3", "67%"], ["the", "dog", "1 of 3", "33%"], ["cat", "sleeps", "1 of 2", "50%"], ["cat", "eats", "1 of 2", "50%"]] },
        then: "The sentence “the dog eats” never occurs, and this model gives it a chance of 0, because “eats” never followed “dog”. A neural network does better: it notices that dog and cat are used alike.",
      },
      words: [
        { term: "Context", means: "the text that the model can see when it makes its prediction." },
        { term: "Perplexity", means: "between how many equally likely words the model hesitates, on average. Lower is better." },
        { term: "n-gram model", means: "a simple model that counts which word followed the last few, as in the table." },
        { term: "Hallucination", means: "a statement that sounds right and is made up." },
      ],
    },
    intuition: [
      "Your phone suggests the next word while you type. A language model does nothing else. It gives a probability to **every word it knows**, one is picked, the text grows by one word, and it starts again.",
      "That sounds too simple to be interesting. But try to predict the last word of “The capital of France is …”, or of a detective novel's “… and the murderer is …”. To predict well, you have to understand something.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Text so far" }, { t: "Model", s: "a chance for every word", tone: "neg" }, { t: "Pick one", s: "roll the dice", tone: "pos" }, { t: "Append it", tone: "goal" }], back: "and again" }, say: "Every long answer from a chatbot came out of this loop, one token at a time." },
      { d: { kind: "bars", items: [{ t: "evening", v: 0.62, tone: "goal", note: "62%" }, { t: "child", v: 0.12, note: "12%" }, { t: "year", v: 0.11, note: "11%" }, { t: "fish", v: 0.001, note: "0.1%" }] }, say: "The output is never a word. It is a distribution over words." },
    ],
    bench: "This model has read one short story about a lighthouse, and nothing else. Let it write, or tap a word to choose for it.",
    experiments: [
      { try: "Let it write.", set: { order: 2, temp: 0.8, k: 20, text: "every evening the", playing: true }, see: "It sounds like the story, and mostly it is a new mix. The sentences are locally right and lead nowhere, because it can see only two words back." },
      { try: "Take away all context.", set: { order: 0, temp: 0.8, k: 20, text: "every evening the", playing: true }, see: "Word soup. It knows which words are common, and that is all." },
      { try: "Give it four words of context.", set: { order: 4, temp: 0.8, k: 20, text: "every evening the", playing: true }, see: "Much more fluent, but look closely: it is mostly reciting whole sentences. With so little text, a long context has only ever been seen once. It memorises, it does not generalise." },
      { try: "Turn the temperature up to 3.", set: { order: 2, temp: 3, k: 20, text: "every evening the", playing: true }, see: "The dice take over. At the other end, near zero, it always takes the favourite and soon repeats itself." },
    ],
    hood: [
      "**1. Turn the text into tokens.**",
      "**2. Predict.** The model gives a score to every token of the vocabulary, and softmax turns the scores into probabilities.",
      "**3. Pick one.** Taking the best, or drawing at random with limits: the next lesson is about this.",
      "**4. Append it** and go back to step 2, until an end mark comes.",
      "**How it learns.** Hide nothing, ask at every place of the text: how likely did you think the word that really came? The loss is the surprise at it, averaged over trillions of words.",
      "**Counting or computing.** The model on the bench counts. This stops working for long contexts, since most sentences of ten words have never been written before. A transformer computes its prediction from **embeddings**, so what it learned about “lamp” helps with “candle”. That is the whole difference, and it is an enormous one.",
    ],
    maths: [
      { say: "The probability of a whole text is a product of next-word probabilities:", tex: "p(w_1,\\dots,w_n) = \\prod_{t} p(w_t \\mid w_1,\\dots,w_{t-1})", where: [["w_t", "the word at place $t$"], ["\\prod", "multiply all of them"]] },
      { say: "Training minimises the average surprise, the cross-entropy you met before:", tex: "L = -\\frac1n\\sum_t \\log p(w_t \\mid w_{<t})", where: [["w_{<t}", "all words before place $t$"], ["n", "number of words"]] },
      { say: "**Temperature** $T$ divides the scores before the softmax. Low sharpens, high flattens:", tex: "p_i = \\frac{e^{z_i/T}}{\\sum_j e^{z_j/T}}", where: [["z_i", "the score of word $i$"]] },
    ],
    code: "tokens = tokenizer.encode(\"Every evening the\")\nfor _ in range(50):\n    logits = model(tokens)[-1]                     # scores for the next token\n    p = torch.softmax(logits / temperature, dim=-1)\n    tokens.append(torch.multinomial(p, 1).item())",
    detail: {
      use: ["Writing, summarising, translating, explaining, programming.", "Pulling facts out of messy texts.", "As a part of larger systems that give it documents and tools."],
      avoid: ["Exact calculations and counting. Let it call a program.", "Facts that must be right, without a source to check them against.", "Decisions about people, without somebody who checks and answers for them."],
      mistakes: [
        { see: "The model invents a book or a law.", fix: "It is trained to be plausible, not to be true. Give it documents, ask for sources and check them." },
        { see: "It knows nothing about last month.", fix: "Its knowledge ends with its training text. Give it the news in the prompt or let it search." },
        { see: "After a long conversation it forgets the beginning.", fix: "The context is limited. Repeat what matters, or start again with a summary." },
      ],
    },
    practice: ["A confident wrong answer is not a malfunction. It is this loop doing its job where the right answer was not in its reach.", "A model that has only been trained on plain text is called a **base model**. It continues texts, and does not answer questions. How it becomes an assistant is shown in the lesson on fine-tuning."],
    quiz: [
      { q: "You ask the same question twice and get two different answers. Why?", options: ["The model learned something new between the two questions", "The next token is drawn at random from a distribution", "The prompt was tokenized differently the second time round"], answer: 1, why: "At temperature 0 you would get (almost) the same answer each time." },
      { q: "A model's loss is 1 bit per token. Roughly how sure is it?", options: ["As unsure as with a coin toss, on average over tokens", "Completely sure, since one bit is the smallest loss possible", "As unsure as choosing among ten equally likely words"], answer: 0, why: "One bit is one yes-or-no question. **Perplexity** 2 says the same thing: as if choosing between 2 equally likely options." },
    ],
    deeper: ["Is predicting words the same as understanding? To predict the last word of a detective novel, you have to follow the plot. Tests inside models show that they build up more than word statistics, for example a map of cities or the state of a board game. At the same time they make mistakes that no person would make. Both belong to an honest picture."],
  },
  {
    slug: "sampling", title: "Sampling: temperature, top-k and top-p", chapter, minutes: 13, also: ["temperature", "top-k", "top-p", "nucleus sampling", "min-p", "greedy decoding", "beam search", "repetition penalty", "decoding", "randomness"],
    summary: "How a model picks the next word, and how you make it careful or adventurous.",
    idea: {
      what: "Sampling is the step in which one word is drawn from the probabilities that a language model gives. Settings such as temperature, top-k and top-p decide how adventurous this draw is.",
      problem: "If a model always takes the most likely word, its texts are dull and soon go round in circles. If it draws freely from 100,000 words, then sooner or later it draws nonsense, and has to continue from it. You want variety without accidents.",
      example: {
        say: "The model gives four words a chance. Three ways to limit the draw:",
        table: { head: ["Word", "Chance", "Top-k with k = 2", "Top-p with 90%", "Min-p with 20%"], rows: [["soup", "50%", "62.5%", "53%", "53%"], ["rice", "30%", "37.5%", "32%", "32%"], ["fish", "15%", "out", "16%", "16%"], ["carpet", "5%", "out", "out", "out"]] },
        then: "Top-k keeps a fixed number of words. Top-p keeps the best until they reach 90% together: 50 + 30 + 15. Min-p asks for at least 20% of the best chance, here 10%. What is left is scaled up to 100% again.",
      },
      words: [
        { term: "Greedy", means: "always taking the most likely word." },
        { term: "Temperature", means: "a number that makes the chances more unequal (below 1) or more equal (above 1)." },
        { term: "Top-k", means: "only the k best words may be drawn." },
        { term: "Top-p", means: "only the best words that together reach the share p may be drawn. Also called nucleus sampling." },
        { term: "Min-p", means: "only words with at least this share of the best chance may be drawn." },
      ],
    },
    intuition: ["You choose a restaurant. You could always go to your favourite. You could throw a dart at a map of the city. Or you make a list of good ones and draw from it. How long the list is depends on the evening: on some there are ten good places, on others only one. Top-p and min-p make the list longer or shorter as needed, top-k does not."],
    picture: [
      { d: { kind: "bars", items: [{ t: "T = 0.5", v: 0.68, note: "best word 68%", tone: "goal" }, { t: "T = 1", v: 0.5, note: "best word 50%", tone: "pos" }, { t: "T = 2", v: 0.38, note: "best word 38%", tone: "neg" }] }, say: "The chance of “soup” from the table at three temperatures. Low sharpens, high flattens." },
      { d: { kind: "flow", nodes: [{ t: "Scores" }, { t: "Temperature", s: "sharpen or flatten", tone: "neg" }, { t: "Limits", s: "cross out the tail", tone: "pos" }, { t: "Draw", tone: "goal" }] }, say: "The usual order. The limits look at the chances after the temperature." },
    ],
    bench: "Twelve possible words with the scores that a model might give. The last three are nonsense.",
    experiments: [
      { try: "Turn up the temperature, without limits.", set: { ask: "open", temp: 2, k: 12, top: 1, min: 0, seed: 1 }, see: "The chances move closer together, and in 200 draws some nonsense appears. In a text of 200 words that would be several accidents." },
      { try: "Keep the heat, but add top-p of 90%.", set: { ask: "open", temp: 2, k: 12, top: 0.9, min: 0, seed: 1 }, see: "Eight words remain and the nonsense is out. There is still a lot of variety." },
      { try: "Same settings, but only one word is right.", set: { ask: "sure", temp: 2, k: 12, top: 0.9, min: 0, seed: 1 }, see: "Now top-p lets seven words through, and “Paris” gets only 70%. High heat hurts most where there is one right answer." },
      { try: "Use min-p of 10% instead.", set: { ask: "sure", temp: 2, k: 12, top: 1, min: 0.1, seed: 1 }, see: "Paris rises to 91% and only one other word is left. Min-p compares with the best word, so it is strict when the model is sure and generous when it is not." },
      { try: "Go almost to zero.", set: { ask: "open", temp: 0.1, k: 12, top: 1, min: 0, seed: 1 }, see: "Two or three words are left in practice. At 0 it would always be “pizza”." },
    ],
    hood: [
      "**1. Divide the scores by the temperature** and apply softmax.",
      "**2. Sort the words** by their chance.",
      "**3. Cross out the tail** by top-k, top-p or min-p. Usually one of them is enough.",
      "**4. Scale the rest** up to 100%.",
      "**5. Draw one word** at random.",
      "**Against repetition:** a small penalty on the scores of words that were just used. Too much of it makes the model avoid “the”.",
      "**Another way is beam search.** Taking the likeliest word each time does not give the likeliest text. Beam search keeps several beginnings alive and picks the best whole. It suits translation, where there is nearly one right answer. Free text becomes dull with it.",
      "**The same answer every time?** Temperature 0 comes close. Even then, small rounding differences on the servers can change a word now and then.",
    ],
    maths: [
      { say: "Temperature divides the scores before the softmax:", tex: "p_i = \\frac{e^{z_i/T}}{\\sum_j e^{z_j/T}}", where: [["z_i", "the score of word $i$"], ["T", "the temperature. If you only know the chances: raise each to the power $1/T$ and scale to 100%"]] },
      { say: "Top-p keeps the smallest set of best words that reaches the share $p$:", tex: "\\sum_{i\\in S} p_i \\ge p", where: [["S", "the words that stay. In the example: 0.5 + 0.3 + 0.15 = 0.95, which is at least 0.9"]] },
      { say: "Min-p keeps a word if", tex: "p_i \\ge m\\cdot \\max_j p_j", where: [["m", "the share. In the example: 0.2 × 0.5 = 0.10"]] },
    ],
    code: "def draw(scores, temperature=1.0, top_p=0.9):\n    p = torch.softmax(scores / temperature, dim=-1)\n    p, words = p.sort(descending=True)\n    before = p.cumsum(-1) - p             # share reached before this word\n    p[before >= top_p] = 0                # the word that crosses the line stays\n    return words[torch.multinomial(p, 1)] # scales to 100% by itself",
    detail: {
      use: ["**Low (0 to 0.3):** facts, code, pulling data out of texts.", "**Middle (0.5 to 0.8):** conversation, summaries.", "**High (0.9 to 1.2), with top-p or min-p:** ideas, stories, many different versions."],
      avoid: ["Changing temperature and top-p at the same time. You no longer know what did what.", "High temperature for anything that a program will read afterwards."],
      compare: { head: ["Method", "Adapts to how sure the model is", "Weak point"], rows: [["Greedy", "–", "repeats itself"], ["Top-k", "no", "too many words when it is sure, too few when it is not"], ["Top-p", "yes", "lets weak words in at high temperature"], ["Min-p", "yes", "not offered by every service"]] },
      mistakes: [
        { see: "The text goes round in circles.", fix: "Raise the temperature a little or use a mild repetition penalty. Small models do this more often." },
        { see: "Long answers start well and end in nonsense.", fix: "One bad draw spoils all that follows. Lower the temperature or add a limit." },
        { see: "Your tests give different results each time.", fix: "Set the temperature to 0, or run each test several times and count." },
      ],
    },
    practice: ["Many services set reasonable limits by themselves, and some reasoning models do not let you change the temperature at all.", "If you want ten different ideas, asking for ten in one answer often works better than drawing ten times. The model sees what it has already said."],
    quiz: [
      { q: "The model is 98% sure of the next word. What does top-k with k = 50 do?", options: ["It keeps 49 other words in the draw alongside the favourite", "It keeps only the right one, since 98% beats the cutoff", "It renormalises the 98% up to certainty before drawing"], answer: 0, why: "It always keeps 50. In a long text, some of these rare draws will happen. Top-p of 90% would keep only one word here." },
      { q: "You raise the temperature from 0.5 to 1. Does the order of the words change?", options: ["Yes, hotter sampling promotes rare words above common ones", "No, only the distances between their chances shrink", "Yes, but only for words below the top-k cutoff"], answer: 1, why: "The best word stays the best. It only loses some of its lead." },
    ],
    deeper: ["Drawing can also make a model faster. In **speculative decoding**, a small model writes a few words ahead, and the large one checks them all at once. It accepts or rejects them in such a way that the result has exactly the same distribution as if the large one had written alone. You meet this again in the lesson on fast inference."],
  },
  {
    slug: "training-data", title: "Training data for language models", chapter, minutes: 14, also: ["pretraining data", "deduplication", "data curation", "web crawl", "common crawl", "contamination", "minhash", "quality filter", "data mixture", "fineweb"],
    summary: "Where the text comes from, and why cleaning it makes the model better.",
    idea: {
      what: "Training data is the collection of texts that a language model learns from: web pages, books, code and more. Before training it is cleaned: copies, adverts and pages with exam questions are removed.",
      problem: "The web is full of the same news story on a thousand pages, of menus, adverts and machine-made text. A model has a fixed budget of words that it can read. Every bad page takes the place of a good one. And if a test is in the pile, the model looks better than it is.",
      example: {
        say: "Are two sentences copies? Cut both into groups of three words, and divide the common groups by all groups. This number is called the Jaccard similarity.",
        table: { head: ["Sentence", "Groups of three"], rows: [["the shop opens at ten today", "the shop opens · shop opens at · opens at ten · at ten today"], ["the shop opens at ten tomorrow", "the shop opens · shop opens at · opens at ten · at ten tomorrow"], ["common", "3"], ["all different ones", "5"]] },
        then: "3 / 5 = 0.6. One changed word in a short sentence already costs a lot. On a whole page, one changed word would leave the similarity close to 1, and the page would count as a copy.",
      },
      words: [
        { term: "Crawl", means: "a huge collection of web pages gathered by a program. Common Crawl is the best known." },
        { term: "Deduplication", means: "removing copies, also those that differ by a few words." },
        { term: "Contamination", means: "questions of a test have slipped into the training data." },
        { term: "Mixture", means: "how much of each kind of text goes in: web, books, code, science." },
      ],
    },
    intuition: ["You have one month to prepare for a new job, and a room full of paper. Half of it is the same brochure, a quarter is advertising. If you simply read from the top, the month is wasted. An hour of sorting first is the best hour of the month. And if the exam questions lie in the pile, your mark says nothing about you."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Raw pages" }, { t: "Take out the text", s: "no menus" }, { t: "Filter", s: "language, quality", tone: "neg" }, { t: "Remove copies", tone: "pos" }, { t: "Remove tests", tone: "pos" }, { t: "Mix", tone: "goal" }] }, say: "The usual path. Often much less than half of the raw text is left at the end." },
    ],
    bench: "A pile of 200 small web pages. A simple model reads as many words as you allow. Then we measure how surprised it is by new text.",
    experiments: [
      { try: "Read the pile as it is.", set: { alike: 2, spam: false, exam: false, budget: 1500 }, see: "Of the 200 pages, 90 are copies and 40 are adverts. The surprise at new text is 2.84 bits per word." },
      { try: "Remove copies and adverts.", set: { alike: 0.7, spam: true, exam: false, budget: 1500 }, see: "84 pages are left. For the same 1,500 words, the surprise falls to 2.50 bits. No better model, no longer training, only better text." },
      { try: "Read twice as much instead of cleaning.", set: { alike: 2, spam: false, exam: false, budget: 3000 }, see: "2.53 bits. Cleaning was worth about as much as doubling the training." },
      { try: "Now remove the exam pages.", set: { alike: 0.7, spam: true, exam: true, budget: 1500 }, see: "Before, the exam looked easier than a new one of the same kind. Now that advantage is gone, and the exam is even a bit harder than the new one, by chance. Its result can be trusted again." },
      { try: "Be very strict with copies.", set: { alike: 0.1, spam: true, exam: false, budget: 1500 }, see: "Hardly any pages are left, because every article shares a few phrases with others. The model reads the same few again and again, and gets much worse." },
    ],
    hood: [
      "**1. Collect.** Web crawls, books, encyclopaedias, code, scientific papers. Licences and personal data have to be checked here.",
      "**2. Take out the text.** Remove menus, footers and cookie notices.",
      "**3. Filter by rules:** the wrong language, too short, too many repeated words, lists of keywords.",
      "**4. Filter by a small model** that has learned what good, instructive text looks like.",
      "**5. Remove copies.** Comparing every page with every other is impossible for billions of pages. **MinHash** makes a short fingerprint for each page, and only pages with partly equal fingerprints are compared.",
      "**6. Remove tests.** Search for word groups from known exams.",
      "**7. Mix** the sources in fixed shares. Good sources may be read more than once.",
      "**About the bench.** The model there only counts pairs of words. The effects are the same as in large models, but the numbers are not.",
    ],
    maths: [
      { say: "How alike two texts are, by their word groups $A$ and $B$ (Jaccard):", tex: "J(A,B) = \\frac{|A\\cap B|}{|A\\cup B|}", where: [["|A\\cap B|", "groups in both. In the example: 3"], ["|A\\cup B|", "groups in at least one of them: 5"]] },
      { say: "MinHash: give all groups a random order and note which comes first. For two texts, these agree with exactly this chance:", tex: "P(\\min h(A) = \\min h(B)) = J(A,B)", where: [["h", "a random numbering of all groups. With 100 different numberings, the share of agreements is a good estimate"]] },
    ],
    code: "from datasketch import MinHash, MinHashLSH\n\ndef fingerprint(text, k=3):\n    m = MinHash(num_perm=128)\n    words = text.lower().split()\n    for i in range(len(words) - k + 1):\n        m.update(\" \".join(words[i:i + k]).encode())\n    return m\n\nindex, kept = MinHashLSH(threshold=0.7, num_perm=128), []\nfor n, page in enumerate(pages):\n    f = fingerprint(page)\n    if not index.query(f):            # no similar page so far\n        index.insert(str(n), f)\n        kept.append(page)",
    detail: {
      use: ["Before any training or fine-tuning, also with a few thousand examples.", "Before you believe a test result.", "When building a collection of documents for search. Copies fill the list of results there as well."],
      avoid: ["Filters that you have not checked by reading samples of what they throw away.", "Removing copies too strictly in fields with fixed phrases, such as law or medicine."],
      mistakes: [
        { see: "The model recites web pages word for word.", fix: "They were in the data many times. Remove copies. This also protects personal data and copyright." },
        { see: "A great test result, but weak work on real tasks.", fix: "Look for the test in the training data, and use a new, private test." },
        { see: "The model is poor in dialects or certain subjects.", fix: "The quality filter took them for bad text. Look at what it removes, group by group." },
      ],
    },
    practice: ["Open collections such as FineWeb describe every step and its effect, and are a good place to start reading.", "The people who build large models say again and again that work on data brings more than work on the design of the network."],
    quiz: [
      { q: "A page occurs 1,000 times in the data. What is the main damage?", options: ["The model learns it by heart, and other text is left out", "The training file becomes too large to store on one disk", "Duplicates make the loss look worse than it really is"], answer: 0, why: "It is read a thousand times, at the cost of a thousand other pages." },
      { q: "A model gets 95% on an old public exam and 60% on a new one of the same difficulty. What is likely?", options: ["The new exam is unfair, since public exams are easier", "The old exam was probably in its training data all along", "The model forgot the subject between the two sittings"], answer: 1, why: "Public exams are copied all over the web. This is contamination." },
    ],
    deeper: ["Good text is limited. Three ways out are in use: reading good sources several times, letting models write new texts (see Synthetic data), and moving to other sources such as speech and video.", "The question of what may be used is not settled. Courts and lawmakers in many countries are working on copyright and consent. Whoever builds a collection should note the source and licence of each part."],
  },
  {
    slug: "scaling-laws", title: "Scaling laws", chapter, minutes: 12, also: ["chinchilla", "kaplan", "compute-optimal", "pretraining", "tokens per parameter", "emergent abilities", "flops"],
    summary: "How a model improves with its size, its data and its computing time.",
    idea: {
      what: "Scaling laws are formulas that predict how good a language model will be from three numbers: its size, the amount of text and the computing time. They were found by training many small models and measuring.",
      problem: "Training a large model costs millions, and you can do it only once. Should you spend the money on more weights or on more text? You need to know before you start.",
      example: {
        say: "Your budget is fixed. A model with 1 billion weights could read 80 billion tokens for it. Weights times tokens stays the same.",
        table: { head: ["Weights", "Tokens", "Tokens per weight"], rows: [["1 billion", "80 billion", "80"], ["2 billion", "40 billion", "20"], ["4 billion", "20 billion", "5"], ["8 billion", "10 billion", "1.25"]] },
        then: "A well-known study (Chinchilla) found the lowest loss at about 20 tokens per weight, here the second row. Larger models have read too little, smaller ones cannot hold what they read.",
      },
      words: [
        { term: "Loss", means: "the average surprise at the next word. Lower is better." },
        { term: "Compute", means: "the number of calculations for the whole training." },
        { term: "Power law", means: "each further step of the same size takes several times the effort." },
        { term: "Compute-optimal", means: "the mix of size and text with the lowest loss for a budget." },
      ],
    },
    intuition: [
      "You have a fixed amount of money for a student. You can pay for a cleverer student, or for more books. A genius with one book learns little, and so does a slow reader with a library. Somewhere in between lies the best mix.",
      "For language models, this mix is known quite well. The loss falls along smooth curves when you add weights, text or computing power. These **scaling laws** let you predict how good a giant will be from a few small models, before you spend millions.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Budget", s: "operations", tone: "goal" }, { t: "Weights", s: "how much it can hold", tone: "pos" }, { t: "Text", s: "how much it has read", tone: "neg" }, { t: "Loss", s: "falls with both" }] }, say: "Weights and text share one budget. More of one means less of the other." },
    ],
    bench: "One curve per budget. Move the size of the model along it. The text follows from what is left of the budget.",
    experiments: [
      { try: "Build a model with 100 billion weights for 10²³ operations.", set: { budget: 23, size: 11 }, see: "Money remains for less than two tokens per weight. The model is too large for its reading. Early giants were built this way." },
      { try: "Find the best size.", set: { budget: 23, size: 10.45 }, see: "About 28 billion weights, and twenty tokens for each. The curve is flat here: a model of half the size is hardly worse, and much cheaper to use later." },
      { try: "Spend a hundred times as much.", set: { budget: 25, size: 11.5 }, see: "The best size grows about tenfold, and so does the text. The loss falls from about 2.03 to 1.91, although the bill is a hundred times higher." },
    ],
    hood: [
      "**1. Train many small models** with different sizes and amounts of text.",
      "**2. Note the loss** of each one.",
      "**3. Fit a curve** with a few numbers through all points.",
      "**4. Extend the curve** to your budget and read off the best size.",
      "**5. Check** with a medium-sized model before you spend everything.",
      "**About the bench.** It uses the formula of the Chinchilla study (Hoffmann and others, 2022), with corrected values from a later check of its data (Besiroglu and others, 2024). They hold for that kind of model and text. Other designs shift the numbers, though not the shape.",
      "**What the laws do not say.** They speak of loss, not of skills. A small drop in the loss can make the difference between failing and passing an exam. Whether abilities “appear suddenly” with size is disputed: some of these jumps vanish when the exam gives marks for half-right answers.",
    ],
    maths: [
      { say: "The measured loss of a model with $N$ weights that has read $D$ tokens. The first part is what nobody can predict, the second falls with size and the third with text:", tex: "L(N,D) = E + \\frac{A}{N^{\\alpha}} + \\frac{B}{D^{\\beta}}", where: [["E", "what nobody can predict, about 1.8 here"], ["A, B, \\alpha, \\beta", "numbers from the measurements"]] },
      { say: "A forward and a backward pass cost about 6 operations per weight and token. So the budget $C$ ties the two together:", tex: "C \\approx 6\\,N\\,D", where: [["6", "2 operations for reading and about 4 for learning, per weight and token"]] },
      { say: "With the measured values, the best mix has about twenty tokens for each weight:", tex: "D \\approx 20\\,N", where: [["20", "tokens per weight, as in the example"]] },
      { say: "Such laws are **power laws**. Each further step of the same size takes several times the effort:", tex: "L - E \\propto C^{-c}, \\qquad c \\ll 1", where: [["c", "a small number, so progress is slow and steady"]] },
    ],
    code: "def loss(N, D):                                   # Chinchilla formula, corrected values\n    return 1.8172 + 482.01 / N**0.3478 + 2085.43 / D**0.3658\n\nbudget = 1e23                                     # operations\nsizes = [10 ** (9 + i / 20) for i in range(60)]   # 1 billion to 900 billion\nbest = min(sizes, key=lambda N: loss(N, budget / (6 * N)))\nprint(f\"{best / 1e9:.0f} billion weights, {budget / (6 * best) / 1e12:.2f} trillion tokens\")",
    detail: {
      use: ["Planning a training: size, text and time for a budget.", "Predicting whether “ten times more” is worth it.", "Finding errors. If your loss lies far above the curve, something is wrong."],
      avoid: ["Choosing a model to use. The laws ignore what each answer costs.", "Predicting skills on a certain task from the loss alone."],
      mistakes: [
        { see: "You follow “20 tokens per weight” and get a model that is too expensive to run.", fix: "The rule looks only at training. For a model with many users, take a smaller one and let it read more." },
        { see: "The real loss is worse than predicted.", fix: "Check the learning rate and the quality of the text. The law assumes that both are good." },
      ],
    },
    practice: ["Many models today read far more than twenty tokens per weight, some of them more than a thousand. Training is paid for once, while **use** is paid for with every answer, so a small model that has read too much is the cheaper choice. The quality of the text counts as well: removing duplicates, spam and exam questions, and choosing what is instructive, moves the whole curve."],
    quiz: [
      { q: "You have a fixed budget and double the size of the model. What happens to the text it can read?", options: ["It doubles", "It halves", "It stays the same"], answer: 1, why: "Size times text is the budget, up to the factor 6." },
      { q: "Why do companies train small models on far more text than the “best” mix says?", options: ["They have not read the study, or do not believe its result", "A small model costs less at every answer it ever gives", "Small models always reach a lower loss than large ones"], answer: 1, why: "The law asks for the lowest loss per training budget. It leaves out what the model costs in use." },
    ],
    deeper: ["An earlier study (Kaplan and others, 2020) recommended much larger models with less text. The difference came partly from how the learning rate was lowered in its runs, a reminder that even laws depend on careful experiments. Good text on the web is limited, so newer work looks at other ways to spend: synthetic data, training on rewards, and **thinking longer** when answering, which has a scaling curve of its own."],
  },
];
