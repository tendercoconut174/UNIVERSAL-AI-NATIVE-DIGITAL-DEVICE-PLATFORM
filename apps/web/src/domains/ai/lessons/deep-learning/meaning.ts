import type { Lesson } from "../../../types.ts";

const chapter = "Embeddings and graphs (things as vectors)";

export const MEANING: Lesson[] = [
  {
    slug: "embeddings", title: "Embeddings (meaning as numbers)", chapter, minutes: 13, also: ["embedding", "word vectors", "semantic similarity", "vector representation", "contextual embeddings", "sentence embeddings", "embedding layer"],
    summary: "Turn words or things into vectors, so that similar meanings lie close together.",
    idea: {
      what: "Embeddings are lists of numbers that stand for words, pictures or other things, chosen so that similar things get similar lists. They turn “means something similar” into “lies close together”, which a computer can calculate.",
      problem: "To a computer, “cat” is entry 3 of its dictionary and “dog” is entry 812. The numbers say nothing: 3 is no closer to 4 than to 812. So whatever a model learns about cats does not help it with dogs. You want numbers in which cat and dog are neighbours.",
      example: {
        say: "Three words with two numbers each. You could read them as “how alive” and “how mechanical”: cat [0.9, 0.1], dog [0.8, 0.2], car [0.1, 0.9]. The cosine measures likeness, and 1 means the same direction.",
        table: { head: ["Pair", "Calculation of the dot product", "Cosine similarity"], rows: [["cat and dog", "0.9 × 0.8 + 0.1 × 0.2 = 0.74", "0.99"], ["cat and car", "0.9 × 0.1 + 0.1 × 0.9 = 0.18", "0.22"], ["dog and car", "0.8 × 0.1 + 0.2 × 0.9 = 0.26", "0.35"]] },
        then: "Cat and dog are nearly the same, the car is far off. Real embeddings have hundreds of numbers per word. Nobody writes them by hand, and single numbers rarely have a clear meaning.",
      },
      words: [
        { term: "Embedding", means: "the list of numbers that stands for a thing." },
        { term: "Embedding table", means: "one row of numbers for each word. Looking up a word means taking its row." },
        { term: "Dimension", means: "how many numbers there are per word, such as 768." },
        { term: "Cosine similarity", means: "how alike two lists are in direction, from −1 to 1." },
      ],
    },
    intuition: ["You have never seen the word *tesgüino*. But: “A bottle of tesgüino is on the table. Everyone likes tesgüino. Tesgüino makes you drunk.” Now you know roughly what it is. You know a word by the company it keeps, and embeddings are made from exactly that."],
    picture: [
      { d: { kind: "grids", items: [{ m: [[0, 0, 1, 0, 0]], name: "“cat” as entry 3 of the vocabulary" }, "→", { m: [[0.7, -0.2, 0.9]], name: "“cat” as an embedding" }] }, say: "A row number says nothing about meaning: 3 is no closer to 4 than to 40,000. An embedding does, since similar words have similar numbers." },
      { d: { kind: "flow", nodes: [{ t: "king" }, { t: "− man", tone: "neg" }, { t: "+ woman", tone: "pos" }, { t: "≈ queen", tone: "goal" }] }, say: "Even directions can carry meaning. The step from “man” to “woman” is much the same as the one from “king” to “queen”." },
    ],
    bench: "Tap any word. The map was computed in your browser from simple made-up sentences, by counting.",
    experiments: [
      { try: "Read only 30 sentences.", set: { n: 30, word: "cat" }, see: "The map is mostly accident. Many words turned up once or never." },
      { try: "Read 600.", set: { n: 600, word: "paris" }, see: "Cities gather in one place, and food, animals and royalty have theirs. Nobody told the program what a city is." },
      { try: "Look at the word sum: king − man + woman.", set: { n: 600, a: "king", minus: "man", plus: "woman" }, see: "Queen comes first. It follows from the counting alone: “king” and “man” share *his* and *beard*, “queen” and “woman” share *her* and *necklace*." },
      { try: "Try paris − rome + delhi.", set: { n: 600, a: "paris", minus: "rome", plus: "delhi", word: "delhi" }, see: "Another city, but it means nothing special: our sentences say nothing that tells the cities apart. The map holds only what was in the text." },
    ],
    hood: [
      "**1. Collect text** and note which words appear near each other.",
      "**2. Compare with chance.** “The” appears next to everything and says nothing. What counts is how much more often two words meet than chance would predict.",
      "**3. Write this into a large table**, one row and one column per word.",
      "**4. Squeeze the table** to a few numbers per word, so that words with similar rows get similar numbers. The bench does this in your browser, with 8 numbers.",
      "**5. Compare words** by the angle between their lists.",
      "**In a neural network** the table is simply the first layer, and it is learned along with everything else. The next lesson shows a famous shortcut for learning it on its own.",
    ],
    maths: [
      { say: "An embedding layer is a table $E$ with one row per word. Looking up word $i$ means taking row $i$:", tex: "\\mathbf{e}_i = E_{i,:}", where: [["E", "the embedding table"], ["\\mathbf{e}_i", "the row of word $i$"]] },
      { say: "Similarity is the cosine of the angle between two rows:", tex: "\\text{sim}(a,b) = \\frac{\\mathbf{e}_a\\cdot\\mathbf{e}_b}{\\lVert\\mathbf{e}_a\\rVert\\,\\lVert\\mathbf{e}_b\\rVert}", where: [["\\lVert\\mathbf{e}_a\\rVert", "the length of the list"]] },
      { say: "The bench measures how much more often two words meet than chance would predict, and then compresses that table to 8 numbers per word:", tex: "\\text{PMI}(a,b) = \\log\\frac{p(a,b)}{p(a)\\,p(b)}", where: [["p(a,b)", "how often the two appear together"], ["p(a)\\,p(b)", "how often they would by chance"]] },
    ],
    code: "table = nn.Embedding(num_embeddings=50_000, embedding_dim=768)\nvectors = table(torch.tensor([17, 402, 9]))      # shape (3, 768)\n\nsim = F.cosine_similarity(vectors[0], vectors[1], dim=0)",
    detail: {
      use: ["Search by meaning, finding duplicates, grouping texts.", "Categories with thousands of values, such as products or postcodes, as input of a network.", "Little labelled data: take ready-made embeddings and put a simple model on top."],
      avoid: ["You need an exact match, such as an order number or a name. Ordinary search is better.", "There are only five categories. One column for each is simpler."],
      mistakes: [
        { see: "Opposites such as “cheap” and “expensive” come out as very similar.", fix: "They appear in the same sentences. Similar use is not the same meaning. If the difference matters, train on pairs that show it." },
        { see: "Comparing embeddings from two models gives nonsense.", fix: "Each model has its own map. Use one model for everything, and work everything out again when you change it." },
        { see: "The search favours long documents.", fix: "Use the cosine, or bring all lists to length 1, so that only the direction counts." },
      ],
    },
    practice: ["Products, songs, users and proteins can all be embedded. Search by meaning (“cheap flight” finds “low-cost airline”) compares embeddings of whole sentences. That is the basis of retrieval, which has its own lesson later."],
    quiz: [
      { q: "Old word2vec gives “bank” one single vector. Why is that a problem?", options: ["The word is too short for two meanings", "River bank and money bank share one vector", "Its vector is longer than the other words"], answer: 1, why: "One vector per word cannot follow context. Attention solves this: it adjusts each word's vector by looking at its neighbours." },
      { q: "In your data, “doctor” appears mostly with “he”. What will the embedding do?", options: ["Correct for it", "Absorb it", "Refuse to learn from it"], answer: 1, why: "It copies the patterns of its text, prejudices included. This has been measured in widely used embeddings." },
    ],
    deeper: [
      "A map with two dimensions is a heavy simplification of 8, let alone 768. Points that look close on the flat map may be far apart in the full space, and the reverse. Trust the similarity numbers, and treat pretty embedding plots as a hint at best.",
      "In such a table, “bank” has one arrow for the river and the money. In a transformer the arrow that enters is the same, but each layer mixes in the neighbours, so that a different one comes out in each sentence (**contextual** embeddings). For whole sentences the arrows are averaged and trained with pairs that belong together. And embeddings copy what they read: if texts link nurses with women, so do the arrows. Test for this before a decision depends on them.",
    ],
  },
  {
    slug: "word2vec", title: "Word2vec (learning word vectors by guessing)", chapter, minutes: 13, also: ["skip-gram", "skipgram", "cbow", "negative sampling", "glove", "fasttext", "king minus man plus woman", "context window"],
    summary: "Learn word vectors with a simple game: which words are neighbours, and which are not?",
    idea: {
      what: "Word2vec is a method that learns a vector for every word by playing a guessing game: given a word, which words stand next to it? Words with similar neighbours end up with similar vectors.",
      problem: "The last lesson counted all pairs of words in one huge table. With a million different words, that table has a trillion entries, and it does not fit anywhere. Word2vec never builds it. It reads the text once or a few times and corrects the vectors a little after each pair of neighbours.",
      example: {
        say: "The sentence “cats chase small mice”, looking one word to each side. Every word is paired with its neighbours, and each pair is one lesson for the network.",
        table: { head: ["Word", "Neighbours", "Training pairs"], rows: [["cats", "chase", "1"], ["chase", "cats, small", "2"], ["small", "chase, mice", "2"], ["mice", "small", "1"]] },
        then: "Four words give six lessons, without anyone labelling anything. If the text elsewhere says “dogs chase small balls”, then cats and dogs both learn to be close to “chase”, and so they end up close to each other.",
      },
      words: [
        { term: "Context", means: "the words within a few steps to the left and right." },
        { term: "Skip-gram", means: "the version that starts from the word and guesses its neighbours." },
        { term: "CBOW", means: "the other version: it starts from the neighbours and guesses the word in the middle." },
        { term: "Negative sampling", means: "besides each real neighbour, also show a few random words as wrong answers." },
      ],
    },
    intuition: ["At a big party you learn who belongs together without asking anyone. You just notice who stands next to whom. After an evening you could draw a map with the family here, the football club there and the neighbours by the door."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "“chase”", s: "its vector" }, { t: "Real neighbour", s: "“cats”: pull closer", tone: "pos" }, { t: "Random words", s: "“sofa”, “tax”: push away", tone: "neg" }, { t: "Better vectors", tone: "goal" }], back: "for every pair in the text" }, say: "Without the random words, the best trick would be to put all words in the same place. They keep the map spread out." },
      { d: { kind: "flow", nodes: [{ t: "king" }, { t: "− man", tone: "neg" }, { t: "+ woman", tone: "pos" }, { t: "≈ queen", tone: "goal" }] }, say: "The famous result: directions can carry meaning too. This works for many pairs, but by no means always." },
    ],
    bench: "The bench plays the game on simple made-up sentences, right in your browser. Four kinds of words are coloured.",
    experiments: [
      { try: "Let it read 600 sentences ten times.", set: { n: 600, reach: 2, noise: 5, rounds: 10, word: "paris" }, see: "Paris is closest to Rome. For every coloured word, its nearest coloured neighbour is of the same kind (100%). Nobody told the program what a city is." },
      { try: "Let it read them only once.", set: { n: 600, reach: 2, noise: 5, rounds: 1, word: "paris" }, see: "The kinds are already beginning to separate, with about 81%. But Paris is still nearly as close to a prince as to Rome." },
      { try: "Give it only 30 sentences.", set: { n: 30, reach: 2, noise: 5, rounds: 10, word: "paris" }, see: "Almost nothing is sorted. The program has 332 pairs and not 6,640. Word vectors need a lot of text." },
      { try: "Look at “cat” after 30 readings.", set: { n: 600, reach: 2, noise: 5, rounds: 30, word: "cat" }, see: "Dog comes first, then horse. All three sleep, run and stand in gardens in our sentences." },
    ],
    hood: [
      "**1. Give every word two random vectors:** one for when it is the word in the middle, one for when it is a neighbour.",
      "**2. Slide a window over the text** and take each pair of word and neighbour.",
      "**3. Real pair: pull.** Move both vectors so that their dot product grows.",
      "**4. Random pairs: push.** Draw 5 or so random words and move them away from the word in the middle.",
      "**5. Go on** through the whole text, with ever smaller steps.",
      "**6. Keep the first set of vectors.** The guessing game itself is thrown away. It was only a means to get good vectors.",
      "**Frequent words** such as “the” are skipped most of the time. They stand next to everything and teach little.",
    ],
    maths: [
      { say: "How likely are word $w$ and neighbour $c$ a real pair? A sigmoid of their dot product:", tex: "p(\\text{real}\\mid w,c) = \\sigma(\\mathbf{v}_w\\cdot\\mathbf{u}_c)", where: [["\\mathbf{v}_w", "the vector of the word in the middle"], ["\\mathbf{u}_c", "the vector of the neighbour"], ["\\sigma", "the sigmoid, which gives a number from 0 to 1"]] },
      { say: "The loss for one real pair and $K$ random words:", tex: "\\mathcal{L} = -\\ln\\sigma(\\mathbf{v}_w\\cdot\\mathbf{u}_c) - \\sum_{k=1}^{K}\\ln\\sigma(-\\mathbf{v}_w\\cdot\\mathbf{u}_{r_k})", where: [["r_k", "a random word"], ["K", "how many random words per pair, often 5 to 20"]] },
      { say: "The pull on the word in the middle is large when the guess was poor:", tex: "\\mathbf{v}_w \\leftarrow \\mathbf{v}_w + \\eta\\,\\big(1-\\sigma(\\mathbf{v}_w\\cdot\\mathbf{u}_c)\\big)\\,\\mathbf{u}_c", where: [["\\eta", "the learning rate"]] },
    ],
    code: "from gensim.models import Word2Vec\n\ntext = [[\"cats\", \"chase\", \"small\", \"mice\"], [\"dogs\", \"chase\", \"small\", \"balls\"]]\nmodel = Word2Vec(text, vector_size=100, window=5, negative=5,\n                 sg=1, min_count=1, epochs=10)      # sg=1: skip-gram\nmodel.wv[\"cats\"]                                    # 100 numbers\nmodel.wv.most_similar(\"cats\")\n\nimport gensim.downloader                            # ready-made, from 100 billion words\nbig = gensim.downloader.load(\"word2vec-google-news-300\")\nbig.most_similar(positive=[\"king\", \"woman\"], negative=[\"man\"])   # queen comes first",
    detail: {
      use: ["A small, fast model for a special language, such as product names or medical notes.", "Things in sequences that are not words: songs in playlists, products in baskets.", "You want to understand where embeddings come from."],
      avoid: ["The meaning depends on the sentence. “Bank” gets a single vector here, for the river and for money.", "Searching whole sentences. Take a modern sentence embedding model."],
      mistakes: [
        { see: "The neighbours of a word make no sense.", fix: "There is too little text, or the word is rare. Drop words that appear fewer than five times." },
        { see: "Grammar groups together, not topics: “runs” with “walks”.", fix: "The window is narrow. A window of 2 finds words of the same type, a window of 10 finds words on the same topic." },
        { see: "Unknown words have no vector.", fix: "Use **fastText**, which builds words from pieces of letters and can guess at new ones." },
      ],
      compare: { head: ["", "Word2vec", "GloVe", "fastText", "Transformer"], rows: [["Learns from", "pairs, one by one", "a table of counts", "pairs of word pieces", "whole sentences"], ["Unknown words", "no", "no", "yes", "yes, from pieces"], ["One vector per word", "yes", "yes", "yes", "no, depends on the sentence"]] },
    },
    practice: ["Word2vec appeared in 2013 and changed language processing within a year or two. Today transformers have taken over for text. But the trick lives on in recommendations: treat a shopping basket as a sentence and the products as words, and products that are bought in the same company get similar vectors."],
    quiz: [
      { q: "Why are random words shown as wrong answers?", options: ["To make the training text longer and more varied", "Otherwise all vectors could become the same", "To teach the model rare words more often"], answer: 1, why: "Pulling alone would draw everything together. The pushing keeps different words apart." },
      { q: "Two words never appear in the same sentence. Can they still get similar vectors?", options: ["Yes, if their neighbours are alike enough", "No, words must meet to become alike", "Only if they share most letters"], answer: 0, why: "“Cat” and “dog” may never meet, but both chase, sleep and are fed." },
    ],
    deeper: ["In 2014 it was shown that skip-gram with negative sampling is, in effect, squeezing a table: at its best point, the dot product of word and neighbour equals their PMI from the last lesson, minus the logarithm of the number of random words. So counting and guessing lead to nearly the same place. The word sums should be read with care. The usual test leaves out the three words of the question as answers. If you allow them, “king − man + woman” often gives back “king” itself."],
  },
  {
    slug: "graph-neural-networks", title: "Graph neural networks", chapter, minutes: 12, also: ["gnn", "graph", "message passing", "graph convolution", "gcn", "graphsage", "node classification", "link prediction", "oversmoothing", "knowledge graph", "molecule"],
    summary: "Networks for data made of connections, such as friends, roads or molecules.",
    idea: {
      what: "Graph neural networks are networks for things that are connected with each other. In every round, each thing collects messages from its neighbours and updates what it knows about itself.",
      problem: "A molecule is atoms with bonds between them. A bank sees accounts with payments between them. These data have no first or last, and no grid like a photo. If you put them into a plain table, the most important part is lost: who is connected with whom.",
      example: {
        say: "Three people and a hint of how much each likes jazz. Asha knows Ben and Chitra. Ben and Chitra know only Asha. In each round, everybody takes the average of their own number and those of their friends.",
        table: { head: ["Person", "Start", "After round 1", "After round 2"], rows: [["Asha", "6", "(6 + 0 + 3) ÷ 3 = 3", "3.5"], ["Ben", "0", "(0 + 6) ÷ 2 = 3", "3"], ["Chitra", "3", "(3 + 6) ÷ 2 = 4.5", "3.75"]] },
        then: "After one round, everybody knows something about their friends. After two, Ben has heard from Chitra by way of Asha. Notice as well that the numbers become more and more alike. Too many rounds, and all differences are gone.",
      },
      words: [
        { term: "Graph", means: "a set of things and the links between them." },
        { term: "Node", means: "one thing in the graph, such as a person or an atom." },
        { term: "Edge", means: "a link between two nodes." },
        { term: "Message passing", means: "one round in which every node hears from its neighbours." },
        { term: "Oversmoothing", means: "after many rounds, all nodes look the same." },
      ],
    },
    intuition: ["You want to know what music somebody likes and only have a vague hint. Ask what their friends like. Friends tend to be alike, so their hints help, and those of the friends of friends a little more. But ask the whole town, and you only learn the average taste of the town."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Neighbours", s: "send what they know", tone: "neg" }, { t: "Collect", s: "sum, mean or maximum" }, { t: "Update", s: "mix with own state", tone: "pos" }, { t: "New state", tone: "goal" }], back: "once per layer" }, say: "All nodes do this at the same time, with the same weights." },
    ],
    bench: "24 people in two groups. Each starts with a noisy hint of the group they belong to. In each round, everybody averages with their friends.",
    experiments: [
      { try: "Look at the hints alone.", set: { rounds: 0, across: 0.03, noise: 1, seed: 3 }, see: "About 69% are right. Red rings mark people whose hint points to the wrong group." },
      { try: "Let them talk for two rounds.", set: { rounds: 2, across: 0.03, noise: 1, seed: 3 }, see: "In 120 such graphs, 86% are now right. The noise averages out, and the hint of the group stays, because most friends belong to it." },
      { try: "Let them talk for thirty rounds.", set: { rounds: 30, across: 0.03, noise: 1, seed: 3 }, see: "Everybody has nearly the same value. This is called **oversmoothing**, and it is why most graph networks have only two to four layers." },
      { try: "Mix the groups completely.", set: { rounds: 2, across: 0.35, noise: 1, seed: 3 }, see: "Friends no longer say anything about the group, and listening to them does harm. The links must mean something. Look at that before you use them." },
    ],
    hood: [
      "**1. Give every node a list of numbers:** what you know about it, such as the kind of atom.",
      "**2. Each node sends a message** along its links, usually its own numbers times learned weights.",
      "**3. Each node combines what arrives** by sum, mean or maximum. The order must not matter, because neighbours have none.",
      "**4. Each node updates itself:** mix the combined message with its own numbers, and bend.",
      "**5. Repeat for two to four rounds.** Each round carries information one link further.",
      "**6. Read off the answer:** per node (is this account suspicious?), per link (will these two become friends?), or for the whole graph, by averaging all nodes (is this molecule poisonous?).",
      "**On the bench** the weights and the bend are left out, so that you see what the links alone do. A real network learns them by backpropagation.",
      "**Relation to transformers:** in a transformer, every word is linked to every other. A graph network only looks along the links that exist.",
    ],
    maths: [
      { say: "One round for node $v$ with neighbours $N(v)$. The order of the neighbours must not matter, so their messages are added or averaged:", tex: "\\mathbf{h}_v' = \\phi\\Big(W\\cdot\\text{mean}\\{\\mathbf{h}_u : u\\in N(v)\\cup\\{v\\}\\}\\Big)", where: [["\\mathbf{h}_u", "what node $u$ knows at the moment"], ["N(v)", "the neighbours of node $v$"], ["W", "the learned weights"], ["\\phi", "the bend"]] },
      { say: "For all nodes at once it is a matrix product. $A$ has a 1 for each link, $I$ adds each node itself, and $D$ counts the neighbours:", tex: "H' = \\phi\\big(D^{-1}(A+I)\\,H\\,W\\big)", where: [["A", "the table of links, with a 1 where two nodes are connected"], ["I", "adds each node itself"], ["D", "the number of neighbours of each node"]] },
      { say: "After $k$ rounds, a node has heard from everything up to $k$ links away. But averaging again and again makes all values equal:", tex: "\\big(D^{-1}(A+I)\\big)^k H \\;\\to\\; \\text{the same for every node}" },
    ],
    code: "from torch_geometric.nn import GCNConv\n\nclass Net(nn.Module):\n    def __init__(self, features, classes):\n        super().__init__()\n        self.one, self.two = GCNConv(features, 64), GCNConv(64, classes)\n    def forward(self, x, edges):                # edges: pairs of node numbers\n        x = self.one(x, edges).relu()           # round 1: hear from neighbours\n        return self.two(x, edges)               # round 2: and from their neighbours\n\nloss = F.cross_entropy(net(x, edges)[known], labels[known])   # only labelled nodes",
    detail: {
      use: ["The links carry information that the things themselves do not: fraud rings, molecules, road networks.", "Only a few nodes have labels and you want to use the others too.", "New nodes keep arriving, with links to known ones."],
      avoid: ["The links are accidental, or were made up to have a graph.", "Good features for each row exist already. Try boosted trees first, with the number of neighbours as an extra column.", "Everything matters to everything. That is attention's job."],
      mistakes: [
        { see: "More layers make the result worse.", fix: "That is oversmoothing. Two to four rounds are usually enough. Shortcuts help if you need more." },
        { see: "The test score is suspiciously good.", fix: "Test nodes may be linked to training nodes and leak answers. Split by time or by separate parts of the graph." },
        { see: "Memory runs out on a large graph.", fix: "Do not load all neighbours. Draw a fixed number per node in each round (GraphSAGE)." },
      ],
    },
    practice: ["Molecules are graphs of atoms, and such networks predict their properties and find candidates for new drugs. Map services use them to estimate travel times, banks to find rings of fraudsters who share a phone or an address, shops to recommend. If your links carry little information, boosted trees on the features of each node are hard to beat."],
    quiz: [
      { q: "Why do graph networks add up or average the messages?", options: ["The result must not depend on neighbour order", "It saves memory when a node has many neighbours", "Adding makes every message count exactly twice"], answer: 0, why: "A graph has no first or second neighbour. Sums, means and maxima give the same result in any order." },
      { q: "How far can a node see after three rounds?", options: ["Three links", "Everywhere", "One link"], answer: 0, why: "Each round carries information one link further." },
    ],
    deeper: ["Such a network cannot tell all graphs apart. It is at most as sharp as a classic test (**Weisfeiler–Lehman**), which confuses, for example, a ring of six with two triangles. Remedies are extra features such as the position in the graph, or attention between all nodes. Very large graphs do not fit into memory with all their neighbours, so in training one draws a few neighbours per node (GraphSAGE)."],
  },
];
