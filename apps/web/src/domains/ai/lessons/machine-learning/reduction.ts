import type { Lesson } from "../../../types.ts";

const chapter = "Dimensionality reduction (fewer columns)";

export const REDUCTION: Lesson[] = [
  {
    slug: "dimensionality-reduction", title: "Principal component analysis (PCA)", chapter, minutes: 13, also: ["pca", "principal component analysis", "dimensionality reduction", "singular value decomposition", "explained variance", "compression", "whitening"],
    summary: "Describe data with fewer numbers and lose as little as possible.",
    idea: {
      what: "Principal component analysis is a method that replaces many columns by a few new ones and keeps as much of the differences between the rows as possible. Each new column is a mixture of the old ones, and is called a **principal component**.",
      problem: "You have 50 measurements for each customer. You cannot draw 50 dimensions, and many columns say nearly the same: height and shoe size, or marks in maths and physics. You want two or three numbers that sum up most of it.",
      example: {
        say: "Five pupils have marks in maths and physics. Both average 6. Pupils who are good at one are usually good at the other. So we replace the two marks by a single number, the position along the diagonal: (maths − 6 + physics − 6) ÷ √2.",
        table: { head: ["Pupil", "Maths", "Physics", "Minus the mean", "New number"], rows: [["Ana", "4", "5", "−2, −1", "−3 ÷ 1.41 = −2.1"], ["Ben", "5", "4", "−1, −2", "−2.1"], ["Chitra", "6", "6", "0, 0", "0"], ["Dev", "7", "8", "1, 2", "2.1"], ["Esha", "8", "7", "2, 1", "2.1"]] },
        then: "One number per pupil keeps 90% of the spread. You could call it “good at science”. What is lost is the small difference between Ana and Ben: one is a little better at maths, the other at physics.",
      },
      words: [
        { term: "Component", means: "a new direction, made of the old columns in fixed proportions." },
        { term: "First component", means: "the direction in which the data differ most. The second is the best one at a right angle to it." },
        { term: "Explained variance", means: "the share of the whole spread that a component keeps." },
        { term: "Reconstruction", means: "going back from the few new numbers to the old columns, as well as possible." },
      ],
    },
    intuition: ["Take a photo of a bicycle from the side, and you recognise it at once. From the front you see a thin line. Both photos turn three dimensions into two, but one of them keeps what matters. PCA walks around the data and finds the best side to take the photo from."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "784 pixels", s: "one drawing" }, { t: "5 numbers", s: "how far along each direction", tone: "goal" }, { t: "784 pixels", s: "rebuilt, almost the same" }] }, say: "Pixels depend on each other: if one is part of a stroke, its neighbours probably are too. That is why a few well chosen numbers can stand for hundreds." },
    ],
    bench: "Above, turn the green line. Below, a drawing it has never seen, rebuilt from a few numbers.",
    experiments: [
      { try: "Put the line the wrong way.", set: { angle: 125, thin: 0.25 }, see: "The orange lines are long, and only about 6% of the spread is left. Points that were far apart land on top of each other." },
      { try: "Turn it until the orange lines are shortest. Then press “Find the best line”.", set: { angle: 35, thin: 0.25 }, see: "About 94% of the spread survives in a single number per point. The longest spread and the shortest orange lines always belong to the same direction." },
      { try: "Make the cloud round.", set: { angle: 35, thin: 1 }, see: "Now no direction is much better than another, and any line loses about half. PCA helps only if the features depend on each other." },
      { try: "Rebuild the drawing from 5 numbers, then drag the slider to 40.", set: { k: 5, pic: 1 }, see: "Five numbers give a blurred shape. With 40, the drawing is clear. Each direction is itself a picture, with strokes to add in orange and to remove in blue." },
    ],
    hood: [
      "**1. Scale the columns** if they have different units. Otherwise the one with the largest numbers wins.",
      "**2. Subtract the mean** of each column, so that the data are centred at zero.",
      "**3. Work out the covariances:** how much each pair of columns varies together.",
      "**4. Find the eigenvectors** of this table. They are the components, and their eigenvalues say how much spread each one holds.",
      "**5. Keep the first few,** for example as many as you need for 95% of the spread, or two if you want to draw a map.",
      "**6. Work out the new numbers** of each row: its dot product with each component.",
      "**7. Learn steps 1 to 4 from the training rows only,** and apply them to new rows.",
      "**In practice** nobody computes the covariance table for thousands of columns. The singular value decomposition of the data gives the same components, faster and more accurately.",
    ],
    maths: [
      { say: "Subtract the mean, then measure how the columns vary together:", tex: "C = \\frac1n\\sum_i (\\mathbf{x}_i-\\boldsymbol\\mu)(\\mathbf{x}_i-\\boldsymbol\\mu)^\\top", where: [["\\mathbf{x}_i", "row number $i$"], ["\\boldsymbol\\mu", "the mean of each column"], ["C", "the covariance matrix"]] },
      { say: "The spread along a direction $\\mathbf{u}$ of length 1, and the best such direction:", tex: "\\text{spread}(\\mathbf{u}) = \\mathbf{u}^\\top C\\,\\mathbf{u} \\qquad C\\,\\mathbf{u}_1 = \\lambda_1 \\mathbf{u}_1", where: [["\\mathbf{u}_1", "the first component, an eigenvector of $C$"], ["\\lambda_1", "its eigenvalue: the spread along it"]] },
      { say: "For the five pupils:", tex: "C = \\begin{pmatrix} 2 & 1.6\\\\ 1.6 & 2\\end{pmatrix}, \\quad \\lambda_1 = 3.6, \\quad \\lambda_2 = 0.4, \\quad \\frac{3.6}{4} = 90\\%" },
      { say: "To shorten a row, keep its coordinates along the first $k$ components. To rebuild it, add them up again:", tex: "z_j = \\mathbf{u}_j\\cdot(\\mathbf{x}-\\boldsymbol\\mu) \\qquad \\hat{\\mathbf{x}} = \\boldsymbol\\mu + \\sum_{j=1}^{k} z_j \\mathbf{u}_j", where: [["z_j", "the new number for component $j$"], ["\\hat{\\mathbf{x}}", "the rebuilt row"]] },
    ],
    code: "import numpy as np\nfrom sklearn.decomposition import PCA\n\nmarks = np.array([[4, 5], [5, 4], [6, 6], [7, 8], [8, 7]])\npca = PCA(n_components=1).fit(marks)\n\nprint(pca.explained_variance_ratio_)          # [0.9]\nprint(pca.transform(marks).ravel().round(1))  # -2.1 -2.1 0 2.1 2.1 (the sign may flip)\nprint(pca.inverse_transform(pca.transform(marks)).round(1))   # rebuilt marks",
    detail: {
      use: ["Many columns that depend on each other.", "A first look at unknown data: draw the first two components.", "As a step before nearest neighbours or clustering, which suffer from many columns."],
      avoid: ["The columns hardly depend on each other. Then nothing can be left out.", "You have to explain the result in the old columns. A mixture of 50 columns is hard to talk about.", "The structure is curved, such as a spiral. PCA only finds straight directions."],
      mistakes: [
        { see: "The first component is simply the column with the largest numbers.", fix: "Scale the columns first." },
        { see: "After PCA, a classifier does worse.", fix: "PCA does not know the labels. What separates the classes may lie in a direction with little spread, which was dropped. Keep more components." },
        { see: "The signs are different on another computer.", fix: "Harmless. A direction and its opposite are equally good." },
      ],
    },
    practice: ["PCA is a good first look at any data set: plot the first two components and see whether groups appear. It also speeds up methods that suffer from many features, such as nearest neighbours. Scale the features first. Otherwise the one measured in the largest units wins."],
    quiz: [
      { q: "Two features always have the same value. How many components keep everything?", options: ["1 component keeps everything", "2 components are still needed", "0 components, since they repeat"], answer: 0, why: "All points lie on one line, so one number says where." },
      { q: "PCA keeps 95% of the spread. Has it kept what you need to tell two classes apart?", options: ["Yes, nearly all of it", "Not necessarily", "Yes, if the classes are balanced"], answer: 1, why: "PCA never sees the labels. The difference that matters to you may lie in the 5% it dropped." },
    ],
    deeper: ["**When only positive parts make sense,** as with words in texts or ingredients, non-negative matrix factorization (NMF) splits the data into parts that can only be added. They are often easier to name.", "An **autoencoder** is the neural version of PCA. With straight layers it finds the same plane, and with bends it can follow curved shapes."],
  },
  {
    slug: "t-sne-umap", title: "t-SNE and UMAP: maps of complex data", chapter, minutes: 10, also: ["t-sne", "umap", "visualisation", "perplexity", "manifold learning", "embedding map", "nonlinear dimensionality reduction", "neighbour embedding"],
    summary: "Draw data with many columns as a map on which similar items lie close together.",
    idea: {
      what: "t-SNE is a method that draws data with many columns as a flat map. Its only aim is that items which are close neighbours in the data are close neighbours on the map. **UMAP** is a newer method with the same aim, and it is faster.",
      problem: "You have 90 items with 10 measurements each, or a million words with 768 numbers each, and you want to see which ones belong together. PCA makes a flat photo. If the groups hide behind each other in the photo, you cannot see them. A map that may bend and stretch can lay them side by side.",
      example: {
        say: "How does t-SNE decide who is a neighbour of item A? It turns distances into shares. The similarity is e to the power of −distance² ÷ 2, and then it divides by the sum.",
        table: { head: ["Item", "Distance to A", "Similarity", "Share"], rows: [["B", "1", "0.607", "82%"], ["C", "2", "0.135", "18%"], ["D", "5", "0.000004", "0%"], ["E", "50", "0", "0%"]] },
        then: "B and C count as neighbours. D and E both get 0%, although E is ten times as far away as D. This is the most important thing to know about these maps: near is meant seriously, and “how far” is forgotten.",
      },
      words: [
        { term: "Neighbour share", means: "how much one item counts another one as its neighbour, between 0 and 1." },
        { term: "Perplexity", means: "about how many neighbours each item should have. Usually between 5 and 50. In UMAP, a similar setting is called n_neighbors." },
        { term: "Cluster on the map", means: "a clump of points. It may be a real group or a product of the method." },
      ],
    },
    intuition: ["You arrange the photos of a wedding on a table. Each photo pulls the ones that look like it towards itself, and pushes all others away a little. After a while there are islands: the dancing, the food, the family. That the island of cake lies next to the island of cars means nothing. It just ended up there."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Many columns" }, { t: "Who is near whom?", s: "shares for each pair", tone: "neg" }, { t: "Scatter on a map", s: "at random" }, { t: "Pull and push", s: "until the shares match", tone: "goal" }], back: "a few hundred times" }, say: "Neighbours pull each other closer, and all others are pushed apart. The map settles when both are in balance." },
    ],
    bench: "Two maps of the same 90 items with 10 measurements each. The percentages say how many of each item's ten nearest neighbours are still among the ten nearest on the map.",
    experiments: [
      { try: "Make a map of three groups.", set: { kind: "groups", perplexity: 20, playing: true }, see: "Three islands appear. In the data, lime lies five times as far from orange as blue does. On the t-SNE map it is less than twice as far. The PCA map on the right shows the large distance correctly." },
      { try: "Give it pure noise.", set: { kind: "noise", perplexity: 3, playing: true }, see: "With a small perplexity you see little clumps and chains, although there is nothing in the data at all. The colours were given out at random." },
      { try: "The same noise with a perplexity of 20.", set: { kind: "noise", perplexity: 20, playing: true }, see: "The clumps are gone, and one round cloud is left. A structure that disappears when you change a setting was not in the data." },
      { try: "Draw a closed ring.", set: { kind: "ring", perplexity: 20, playing: true }, see: "The ring stays in one piece, and about 99% of the neighbours are kept. PCA does it just as well, because this ring happens to be flat." },
    ],
    hood: [
      "**1. Reduce first.** With hundreds of columns, use PCA to get down to about 50. It is faster and removes noise.",
      "**2. For each item, turn distances into shares.** The width is chosen for each item, so that about as many neighbours count as the perplexity says. So dense and sparse areas are treated alike.",
      "**3. Scatter all items** on a flat map.",
      "**4. Work out the shares on the map** in the same way, but with a curve that falls more slowly (the t in t-SNE). This leaves room for groups to move apart.",
      "**5. Move the points** by gradient descent until the shares on the map match those in the data.",
      "**6. Do it again** with another perplexity and another random start. Trust only what appears every time.",
      "**How to read the map.** Groups of neighbours: usually real. Distances between islands: hardly any meaning. The size of an island: none. The axes: none.",
    ],
    maths: [
      { say: "The share that item $i$ gives to item $j$:", tex: "p_{j|i} = \\frac{e^{-\\lVert\\mathbf{x}_i-\\mathbf{x}_j\\rVert^2/2\\sigma_i^2}}{\\sum_{k\\ne i} e^{-\\lVert\\mathbf{x}_i-\\mathbf{x}_k\\rVert^2/2\\sigma_i^2}}", where: [["\\mathbf{x}_i", "item $i$ in the data"], ["\\sigma_i", "the width for this item, set by the perplexity"]] },
      { say: "B in the example, with a width of 1:", tex: "\\frac{0.607}{0.607+0.135+0.000004+0} = 82\\%" },
      { say: "On the map, a curve with a longer tail is used:", tex: "q_{ij} = \\frac{(1+\\lVert\\mathbf{y}_i-\\mathbf{y}_j\\rVert^2)^{-1}}{\\sum_{k\\ne l}(1+\\lVert\\mathbf{y}_k-\\mathbf{y}_l\\rVert^2)^{-1}}", where: [["\\mathbf{y}_i", "the place of item $i$ on the map"]] },
      { say: "The places are moved until the two tables of shares agree as well as possible. The measure is the KL divergence:", tex: "L = \\sum_{i\\ne j} p_{ij}\\,\\log\\frac{p_{ij}}{q_{ij}}", where: [["p_{ij}", "the shares in the data, averaged over both directions"], ["q_{ij}", "the shares on the map"]] },
    ],
    code: "from sklearn.datasets import load_digits\nfrom sklearn.decomposition import PCA\nfrom sklearn.manifold import TSNE\n\nX, digit = load_digits(return_X_y=True)          # 1,797 small pictures, 64 columns\nX = PCA(n_components=30).fit_transform(X)\nplace = TSNE(perplexity=30, random_state=0).fit_transform(X)\nprint(place.shape)                               # (1797, 2): ready to draw\n\n# UMAP is a separate package: pip install umap-learn\n# umap.UMAP(n_neighbors=15, min_dist=0.1).fit_transform(X)",
    detail: {
      use: ["To look at embeddings of words, pictures, cells or customers.", "To find mistakes: a label that sits in the wrong island is worth a look.", "UMAP: large data, or new items have to be placed on an existing map."],
      avoid: ["As input for a model or a clustering. The map distorts distances and densities.", "As proof that groups exist. Check in the original data.", "If a plain PCA picture shows it already. It is quicker, always the same, and its distances mean something."],
      mistakes: [
        { see: "The map looks different each time.", fix: "It starts at random. Fix the random seed for a report, but compare several before you believe anything." },
        { see: "Many tiny clumps.", fix: "The perplexity is too small. Try 30." },
        { see: "Someone concludes that two groups are related because their islands touch.", fix: "Distances between islands mean little. Measure the distance between the groups in the original data." },
      ],
      compare: { head: ["", "PCA", "t-SNE", "UMAP"], rows: [["Keeps", "large distances", "close neighbours", "close neighbours, some of the rest"], ["Bends", "no", "yes", "yes"], ["Same result each time", "yes", "no", "no"], ["New items", "easy", "not foreseen", "possible"], ["Speed", "very fast", "slow", "fast"]] },
    },
    practice: ["In biology, maps of single cells are made this way, with one dot per cell and an island for each type. Teams that work with language models draw their embeddings to see which questions from users belong to one topic. In all these cases, the map gives an idea, and a check in the original data has to follow."],
    quiz: [
      { q: "On a t-SNE map, island A is twice as far from C as from B. What do you know?", options: ["A and B are more alike than A and C", "Hardly anything about the distances", "A and C are twice as different"], answer: 1, why: "Only near neighbours are kept. The places of whole islands are largely an accident." },
      { q: "You see clear clumps with a perplexity of 5, and none with 30. What now?", options: ["Take the picture with the clear clumps in it", "Doubt the clumps, and check in the original data", "Raise perplexity until clumps come back"], answer: 1, why: "Real groups survive a change of the settings. Noise alone produces clumps when the perplexity is small." },
    ],
    deeper: ["**Why the longer tail?** A flat map has much less room than a space with ten dimensions. If the same curve were used, everything would be crowded into the middle. The t distribution allows middling distances in the data to become large ones on the map.", "**What UMAP does differently.** It builds a network of nearest neighbours and then lays it out on the plane. It does not compare every pair, only neighbours and a few random others. That makes it fast enough for millions of items."],
  },
];
