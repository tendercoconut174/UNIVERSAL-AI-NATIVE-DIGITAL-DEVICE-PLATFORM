import type { Lesson } from "../../../types.ts";

const chapter = "Vector search (finding what is similar)";

export const SEARCH: Lesson[] = [
  {
    slug: "vector-search", title: "Vector search", chapter, minutes: 13, also: ["approximate nearest neighbour", "ann", "ivf", "faiss", "vector database", "pgvector", "product quantization", "recall at k", "similarity search", "index"],
    summary: "Find the most similar vectors among millions without comparing them all.",
    idea: {
      what: "Vector search is finding, among many lists of numbers, those that are most similar to a given one. It is how a program finds texts, pictures or products with a similar meaning.",
      problem: "You have ten million documents, each turned into an embedding. A question comes in, and you want the ten closest. Comparing it with all ten million takes too long if a hundred people ask at the same time. So you accept a small loss in accuracy and look only where the chances are good.",
      example: {
        say: "1,000,000 vectors are sorted into 1,000 drawers beforehand, about 1,000 in each. A question is compared with the centres of the drawers first.",
        table: { head: ["Drawers opened", "Comparisons", "Share of the full search"], rows: [["all (exact search)", "1,000,000", "100%"], ["1", "1,000 + 1,000 = 2,000", "0.2%"], ["8", "1,000 + 8,000 = 9,000", "0.9%"]] },
        then: "Even with eight open drawers, less than one percent of the work is left. What you may lose is a neighbour that lies just behind the border of a closed drawer.",
      },
      words: [
        { term: "Index", means: "the prepared order that makes the search fast." },
        { term: "Approximate", means: "nearly always right, but without a guarantee." },
        { term: "IVF", means: "the index with drawers. The short name stands for inverted file." },
        { term: "Recall", means: "the share of the true nearest neighbours that were found." },
        { term: "Vector database", means: "a program that stores vectors with their documents and searches them." },
      ],
    },
    intuition: [
      "You look for a book in a library. You do not read the title of every book. You go to the right shelf and look there. That is a hundred times faster, and once in a while the book you want stands on the next shelf.",
      "Finding the most similar embeddings is the same task. With ten million documents, comparing the question with each of them takes too long. So the vectors are sorted into **drawers** beforehand, and only the nearest drawers are opened.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Question", s: "as a vector", tone: "pos" }, { t: "Nearest drawers", s: "compare with their centres", tone: "neg" }, { t: "Look inside", s: "compare with each vector" }, { t: "Best ten", tone: "goal" }] }, say: "Two quick looks instead of one endless one." },
    ],
    bench: "1,500 points, sorted into drawers by k-means. Drag the orange question. Only the blue points are compared with it.",
    experiments: [
      { try: "Use 16 drawers and open one.", set: { lists: 16, probes: 1, x: 0.1, y: 0.1 }, see: "Only about a twelfth of the points are looked at, and over many searches 91% of the ten nearest are found." },
      { try: "Open a second drawer.", set: { lists: 16, probes: 2, x: 0.1, y: 0.1 }, see: "99% are found, and the work is still a small part of the full search. What is missed nearly always lies just behind a border." },
      { try: "Make 64 small drawers and open one.", set: { lists: 64, probes: 1, x: 0.1, y: 0.1 }, see: "Fast and careless: a quarter of the true neighbours are missed. Now open four. That gives over 99% for about the same work as 16 drawers with one or two open." },
    ],
    hood: [
      "**1. Turn all documents into vectors** with one embedding model.",
      "**2. Make drawers.** K-means finds the centres, and each vector goes into the drawer of its nearest centre.",
      "**3. A question comes.** Turn it into a vector with the same model.",
      "**4. Compare it with the centres**, and open the nearest few drawers.",
      "**5. Compare it with everything inside** and keep the best ten.",
      "**6. Measure the recall** on some hundred questions, against the exact search. If it is too low, open more drawers.",
      "**Saving memory.** A vector with 1,000 numbers takes 4,000 bytes. **Product quantization** cuts it into short pieces and stores for each only the number of the most similar standard piece. A hundred bytes are often enough. The best candidates are then compared again at full precision.",
      "**About the bench.** It uses two dimensions so that you can see something. With 1,000 dimensions there are many more borders, so more drawers have to be opened for the same recall.",
    ],
    maths: [
      { say: "The exact search compares the question with all $n$ vectors of $d$ numbers:", tex: "\\text{work} = n\\cdot d", where: [["n", "number of vectors"], ["d", "numbers per vector"]] },
      { say: "With $L$ drawers of about equal size, of which $k$ are opened (this index is called **IVF**):", tex: "\\text{work} \\approx \\Big(L + k\\,\\frac{n}{L}\\Big)\\,d", where: [["L", "number of drawers"], ["k", "how many are opened"], ["n/L", "vectors per drawer"]] },
      { say: "For a single open drawer, the best number of drawers is the root of $n$. In practice one takes a few times that and opens several:", tex: "L \\approx \\sqrt n", where: [["\\sqrt n", "for a million vectors: 1,000"]] },
      { say: "What is lost is measured by the **recall**: how many of the true ten best were found?", tex: "\\text{recall@10} = \\frac{|\\text{found}\\cap\\text{true ten}|}{10}", where: [["\\cap", "in both lists"]] },
    ],
    code: `import faiss

d = vectors.shape[1]
index = faiss.IndexIVFFlat(faiss.IndexFlatIP(d), d, 4096, faiss.METRIC_INNER_PRODUCT)   # 4,096 drawers
index.train(vectors)          # k-means finds the centres
index.add(vectors)
index.nprobe = 16             # drawers to open
scores, ids = index.search(questions, 10)`,
    detail: {
      use: ["Search by meaning in more than about a hundred thousand items.", "Finding duplicates, similar pictures, matching products.", "Picking candidates for a recommender system."],
      avoid: ["A few thousand items. The exact search is fast enough, and nothing can get lost.", "Names, order numbers and exact phrases. Ordinary word search is better at these."],
      mistakes: [
        { see: "The recall is 99%, and people still complain about the results.", fix: "The index finds the nearest vectors. But nearest is not always helpful. Look at the embedding model and at how the texts were cut." },
        { see: "With a filter such as “only this year”, too few results come back.", fix: "The filter ran after the search. Use a database that filters during the search." },
        { see: "After changing the embedding model, the results are random.", fix: "All vectors must be computed anew. The maps of two models have nothing in common." },
      ],
    },
    practice: ["An extension of the database you already have, such as pgvector, is often enough for millions of vectors.", "Combine it with a search for words. The lesson on search and reranking shows how two lists are merged."],
    quiz: [
      { q: "What do you give up with an approximate index?", options: ["The order of the results, which becomes purely random", "The certainty of finding all of the nearest neighbours", "The ability to return more than one result per query"], answer: 1, why: "A neighbour in a closed drawer is not found. Opening more drawers buys certainty with time." },
      { q: "The recall is 99%, but the answers of your assistant are bad. What does that mean?", options: ["The index is broken and returns neighbours at random", "The index finds the nearest, but the nearest does not help", "Recall of 99% means 1% of answers must be wrong"], answer: 1, why: "Recall compares with the exact search and not with what people need. Then look at the embedding model, at how texts are cut, or add a reranker." },
    ],
    deeper: ["Drawers are one of two large families. The other links every vector to its neighbours and walks through the web of links. It is called HNSW, it is the default in most vector databases, and it is the subject of the next lesson."],
  },
  {
    slug: "hnsw", title: "HNSW (searching in a web of neighbours)", chapter, minutes: 14, also: ["hierarchical navigable small world", "graph index", "small world", "ef search", "efconstruction", "greedy search", "nearest neighbour graph"],
    summary: "Link every item to a few similar ones, and walk from link to link to the goal.",
    idea: {
      what: "HNSW is an index for vector search in which every vector is linked to a few of its neighbours. A search starts somewhere and always walks to the linked vector that is closest to the question.",
      problem: "Drawers have borders, and what lies just behind one is missed. To be safe, you must open many of them. It would be better to walk directly towards the goal, and to look around carefully only when you are near.",
      example: {
        say: "Six points. The walk starts at A. The numbers are distances to the question.",
        table: { head: ["Now at", "Distance", "Linked to", "Go to"], rows: [["A", "9", "B (6), C (7)", "B"], ["B", "6", "A (9), D (3)", "D"], ["D", "3", "B (6), E (1), F (4)", "E"], ["E", "1", "D (3), F (4)", "stay: nothing is closer"]] },
        then: "The nearest point is found in three steps. With millions of points, the walk needs a few hundred or thousand comparisons, not millions.",
      },
      words: [
        { term: "HNSW", means: "short for hierarchical navigable small world." },
        { term: "Link", means: "a note at one vector that says which others are close to it." },
        { term: "Level", means: "a web with only some of the vectors and longer links. The top level has the fewest." },
        { term: "Candidates", means: "the best places seen so far. The search follows several of them, not only the best one." },
      ],
    },
    intuition: ["You want to visit a farm in another country. You take a plane to a large airport, a train to the next town, a bus to the village, and then you ask your way from house to house. Nobody would go from house to house for the whole journey. The upper levels are the planes and trains."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Top level", s: "few points, long jumps", tone: "pos" }, { t: "Middle level", s: "more points", tone: "neg" }, { t: "Ground level", s: "all points, short steps" }, { t: "Nearest", tone: "goal" }] }, say: "The place reached on one level is the start on the next one." },
      { d: { kind: "bars", items: [{ t: "Top", v: 0.03, note: "about 1 in 36", tone: "pos" }, { t: "Middle", v: 0.17, note: "about 1 in 6", tone: "neg" }, { t: "Ground", v: 1, note: "all" }] }, say: "How many points each level of the bench contains. Chance decides which point goes up." },
    ],
    bench: "1,500 points and their links. Drag the green question. Orange is the way over the upper levels, blue the search on the ground.",
    experiments: [
      { try: "Search with 3 links and 5 candidates.", set: { m: 3, wide: 5, levels: true, x: 0.45, y: -0.5 }, see: "On average only 36 of 1,500 points are looked at, and 97.2% of the five nearest are found." },
      { try: "Keep more candidates.", set: { m: 3, wide: 30, levels: true, x: 0.45, y: -0.5 }, see: "99.5% are found, for about twice the work. This is the setting to change when the recall is too low. The web does not have to be built again." },
      { try: "Switch the upper levels off.", set: { m: 3, wide: 5, levels: false, x: 0.45, y: -0.5 }, see: "The quality stays the same, but 71 points are looked at. The search has to walk the whole way in small steps. With millions of points, the difference is far larger." },
      { try: "Allow only one link per point.", set: { m: 1, wide: 5, levels: true, x: 0.45, y: -0.5 }, see: "Fewer than one in ten is found. The web falls apart into islands, and the walk cannot leave its own." },
    ],
    hood: [
      "**Building.** Add the vectors one by one:",
      "**1. Throw a die** for the highest level of the new vector. Most stay on the ground.",
      "**2. Search for its neighbours** with the web as it is so far.",
      "**3. Link it** to a few of them, in both directions. Prefer links that point in different directions, so that no region is cut off.",
      "**Searching.**",
      "**4. Start at the top** and walk to the closest point, until no link leads closer.",
      "**5. Go down one level** and continue from there.",
      "**6. On the ground**, keep a list of the best candidates and visit the links of each, until none of them brings anything better.",
      "**The three settings.** Links per vector (M, often 16 to 64) cost memory. Candidates while building make a better web and take time once. Candidates while searching (ef) trade speed for recall, and you can change them at any time.",
      "**What it costs.** Fast search, but all links and usually all vectors must be in memory. Deleting is awkward, because the links of others lead to the deleted vector.",
    ],
    maths: [
      { say: "The highest level of a new vector is random. Each level holds only a fraction of the one below:", tex: "\\ell = \\lfloor -\\ln(u)\\cdot m_L \\rfloor", where: [["u", "a random number between 0 and 1"], ["m_L", "decides how fast the levels thin out. On the bench, each has a sixth of the one below"]] },
      { say: "The work grows very slowly with the number of vectors:", tex: "\\text{comparisons} \\approx c\\cdot \\log n", where: [["n", "number of vectors. From a million to a billion, the logarithm grows only by half"], ["c", "depends on links and candidates, and grows with the number of dimensions"]] },
      { say: "Extra memory for the links:", tex: "n\\cdot 2M\\cdot 4 \\text{ bytes}", where: [["2M", "links per vector on the ground, at most"], ["4", "bytes for the number of a neighbour. For 10 million vectors and M = 16: 1.28 GB"]] },
    ],
    code: "import hnswlib\n\nindex = hnswlib.Index(space=\"cosine\", dim=vectors.shape[1])\nindex.init_index(max_elements=len(vectors), M=16, ef_construction=200)\nindex.add_items(vectors)\n\nindex.set_ef(50)                      # candidates kept while searching\nids, distances = index.knn_query(questions, k=10)",
    detail: {
      use: ["The usual choice for up to some ten million vectors that fit into memory.", "When answers must come within milliseconds and with high recall."],
      avoid: ["Billions of vectors on one machine. Use drawers with shortened vectors, or an index on disk.", "Collections in which most entries change every day.", "A few thousand vectors. Compare them all."],
      compare: { head: ["", "Exact", "Drawers (IVF)", "HNSW"], rows: [["Speed", "slow", "fast", "very fast"], ["Memory", "vectors", "vectors, can be shortened well", "vectors and links"], ["Building", "nothing", "quick", "slow"], ["New entries", "easy", "easy", "easy"], ["Deleting", "easy", "easy", "awkward"]] },
      mistakes: [
        { see: "The recall gets worse month after month.", fix: "Many entries were deleted or replaced, and the web has holes. Build it again from time to time." },
        { see: "More candidates do not help any more.", fix: "The web itself is poor. Build it with more links and more candidates during construction." },
        { see: "The machine runs out of memory.", fix: "Work out vectors plus links beforehand. Store the vectors with fewer bits, or fewer links." },
      ],
    },
    practice: ["pgvector, Qdrant, Weaviate, Elasticsearch and many others offer HNSW. The settings are called M, ef_construction and ef nearly everywhere.", "Start with the default values. Measure the recall against the exact search on your own data, and raise ef until it is good enough."],
    quiz: [
      { q: "The recall is 92% and you need 98%. What do you try first?", options: ["Build the index again with more links", "Keep more candidates while searching"], answer: 1, why: "That takes effect at once and costs only some time per search. Build again only if it is not enough." },
      { q: "What are the upper levels good for?", options: ["They bring the search quickly into the right region first", "They store the most important documents where all can see them", "They hold copies in case the lower levels lose a document"], answer: 0, why: "Chance decides who is on them. Their long links save many small steps." },
    ],
    deeper: ["Why does walking from neighbour to neighbour work at all? In a **small world** a few steps connect any two points, like the friends of friends among people. That needs many short links and a few long ones. HNSW (Malkov and Yashunin, 2016) gets the long ones from its levels.", "For collections that do not fit into memory, there are webs that live on a fast disk (**DiskANN**). They keep only shortened vectors in memory and read the few they need."],
  },
];
