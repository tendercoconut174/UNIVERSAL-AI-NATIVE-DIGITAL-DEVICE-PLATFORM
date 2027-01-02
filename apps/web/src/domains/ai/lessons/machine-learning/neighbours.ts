import type { Lesson } from "../../../types.ts";

const chapter = "Distances and margins (KNN and SVM)";

export const NEIGHBOURS: Lesson[] = [
  {
    slug: "nearest-neighbours", title: "K-nearest neighbours (KNN)", chapter, minutes: 10, also: ["knn", "nearest neighbors", "k nearest neighbors", "instance based", "lazy learning", "curse of dimensionality"],
    summary: "Classify something by looking at the most similar examples.",
    idea: {
      what: "K-nearest neighbours is a method that judges a new case by the known cases most similar to it. It finds the **k** closest examples and lets them vote. For a number instead of a category, it takes their average.",
      problem: "You want to guess whether somebody will like a restaurant. You have no theory of taste, and no formula. But you know which places similar people liked. Asking them is often good enough, and there is nothing to train.",
      example: {
        say: "A new restaurant has the values (3, 3) for spice and price. Five known ones are marked good or bad. We measure the distance to each and sort.",
        table: { head: ["Restaurant", "Values", "Distance to (3, 3)", "Known as"], rows: [["1st", "(3, 4)", "1", "good"], ["2nd", "(5, 3)", "2", "good"], ["3rd", "(3, 0)", "3", "bad"], ["4th", "(7, 6)", "√(4² + 3²) = 5", "bad"], ["5th", "(6, 7)", "√(3² + 4²) = 5", "bad"]] },
        then: "With k = 1 the answer is good. With k = 3 it is good by 2 to 1. With k = 5 it is bad by 3 to 2, although the bad ones are far away. So the choice of k matters.",
      },
      words: [
        { term: "k", means: "how many neighbours have a vote. You choose it, usually an odd number." },
        { term: "Neighbour", means: "a known example with a small distance to the new case." },
        { term: "Majority vote", means: "the class that most of the k neighbours belong to wins." },
        { term: "Index", means: "a way to store the examples so that near ones are found without looking at all of them." },
      ],
    },
    intuition: ["You move to a new town and look for a good doctor. You ask the five people who are most like you. You do not need to know why the doctor is good. You only trust that people like you will have an experience like yours."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "New point" }, { t: "Measure the distance", s: "to every example", tone: "neg" }, { t: "Take the k closest", tone: "pos" }, { t: "Vote", tone: "goal" }] }, say: "There is no learning step. All the work happens when you ask." },
    ],
    bench: "Drag the white point around and change how many neighbours vote.",
    experiments: [
      { try: "Let only one neighbour decide.", set: { k: 1, shape: "moons", noise: 0.25 }, see: "100% on the points it has seen, of course: each is its own nearest neighbour. The map is full of little islands around noisy points." },
      { try: "Ask 15.", set: { k: 15, shape: "moons", noise: 0.25 }, see: "The islands are gone and it does better on new points. A larger k means less variance and more bias." },
      { try: "Ask all 79.", set: { k: 79, shape: "moons", noise: 0.25 }, see: "Now everybody votes about everything, and place no longer matters. That is as bad as asking nobody." },
    ],
    hood: [
      "**1. Scale the features,** so that no column counts more only because of its unit.",
      "**2. Store all examples.** That is the whole training.",
      "**3. For a new case,** measure the distance to every example.",
      "**4. Take the k closest** and let them vote. You can give closer ones more weight.",
      "**5. Choose k** on validation data. A small k follows every accident, and a very large one ignores the place altogether.",
      "**The cost is the other way round.** Training is free, and every question is expensive: a million examples mean a million distances. So large systems use an index that skips almost all of them and accepts a small risk of missing the very best match. This is called approximate nearest neighbour search, and it is the heart of every vector database.",
    ],
    maths: [
      { say: "Similar means close. The usual distance is the straight line:", tex: "d(\\mathbf{a},\\mathbf{b}) = \\sqrt{\\textstyle\\sum_i(a_i-b_i)^2}", where: [["\\mathbf{a}, \\mathbf{b}", "two cases, each a list of features"], ["a_i", "feature number $i$"]] },
      { say: "The chance of a class is the share of neighbours that belong to it:", tex: "p(\\text{good}) = \\frac{1}{k}\\sum_{i\\in\\text{nearest }k} y_i", where: [["y_i", "1 if neighbour $i$ is good, otherwise 0"]] },
      { say: "In the example with $k = 3$:", tex: "p(\\text{good}) = \\frac{1+1+0}{3} = 67\\%" },
    ],
    code: "import numpy as np\n\nX = np.array([[3, 4], [5, 3], [3, 0], [7, 6], [6, 7]])\ngood = np.array([1, 1, 0, 0, 0])\n\ndef judge(x, k):\n    distance = np.linalg.norm(X - x, axis=1)\n    nearest = np.argsort(distance)[:k]\n    return good[nearest].mean()          # the share that votes “good”\n\nprint(judge([3, 3], 1), judge([3, 3], 3), judge([3, 3], 5))   # 1.0  0.67  0.4",
    detail: {
      use: ["There are few features, and distance means something.", "New examples arrive all the time. You simply add them.", "On embeddings: finding similar pictures, texts or products."],
      avoid: ["Many raw features. In hundreds of dimensions, all points are about equally far apart.", "Answers must come in a flash and the data is huge, unless you use an index.", "Many features are irrelevant. Each one adds noise to the distance."],
      mistakes: [
        { see: "Only one column seems to matter.", fix: "The features are not on the same scale." },
        { see: "The common class nearly always wins.", fix: "It has more members everywhere. Give closer neighbours more weight, or balance the classes." },
        { see: "100% on the training data.", fix: "With k = 1, every example is its own nearest neighbour. This number says nothing. Look at new data." },
      ],
    },
    practice: ["On raw data it is rarely the best choice today. On **embeddings** it is everywhere: image search, “more like this”, and finding the documents a chatbot should read before it answers."],
    quiz: [
      { q: "What does KNN do during training?", options: ["Adjusts its weights to fit the data", "Nothing except store the data", "Chooses the best value of k itself"], answer: 1, why: "Training is free. Answering is expensive. Most other models are the other way round." },
      { q: "One feature is age (0 to 100), another is income (0 to 10,000,000). What happens?", options: ["Income decides everything", "Both count equally in the distance", "Age decides, as it comes first"], answer: 0, why: "Distances are dominated by the largest numbers. Rescale the features first." },
    ],
    deeper: ["In many dimensions, distance stops working. For random points in 1,000 dimensions, the nearest and the farthest are almost equally far away. This is the **curse of dimensionality**. KNN survives on embeddings only because real data does not fill its space: it lies on a much thinner surface inside it."],
  },
  {
    slug: "support-vector-machines", title: "Support vector machines (SVM)", chapter, minutes: 11, also: ["svm", "margin", "hinge loss", "support vectors", "maximum margin", "soft margin"],
    summary: "Separate two groups with the widest possible gap between them.",
    idea: {
      what: "A support vector machine is a classifier that separates two groups with a straight border and keeps the largest possible distance to both. The empty strip on both sides of the border is called the **margin**.",
      problem: "Two groups can often be separated by many different lines, and all of them are right on the known examples. Which one should you trust with a new example? A line that nearly touches one of the groups will soon make mistakes. The one in the middle of the gap has room on both sides.",
      example: {
        say: "Mangoes by softness: 2 and 4 are unripe, 6 and 8 are ripe. Every limit between 4 and 6 separates them. Look at the distance to the nearest mango on each side.",
        table: { head: ["Limit", "To the nearest unripe (4)", "To the nearest ripe (6)", "Smaller of the two"], rows: [["4.5", "0.5", "1.5", "0.5"], ["5", "1", "1", "1"], ["5.5", "1.5", "0.5", "0.5"]] },
        then: "The limit 5 has the most room. The strip from 4 to 6 is 2 wide. Only the mangoes 4 and 6 decide this. You could remove 2 and 8, and nothing would change.",
      },
      words: [
        { term: "Border (hyperplane)", means: "the line between the classes. With more than two features it is a flat plane." },
        { term: "Margin", means: "the empty strip around the border. The method makes it as wide as possible." },
        { term: "Support vectors", means: "the examples at the edge of the strip. They alone hold the border in place." },
        { term: "C", means: "how strictly mistakes are punished. A small C allows some points inside the strip." },
      ],
    },
    intuition: ["You build a road between two villages. Many routes would fit, and the safest is the one with the most open space on both sides. Only the houses right at the kerb matter. Move any other house, and the road stays where it is."],
    picture: [
      { d: { kind: "curve", x: [-3, 3], y: [-2, 2], lines: [{ f: (x) => 0.6 * x + 0.9, name: "kerb", tone: "neg", dash: true }, { f: (x) => 0.6 * x, name: "middle", tone: "goal" }, { f: (x) => 0.6 * x - 0.9, name: "kerb", tone: "pos", dash: true }] }, say: "The line in the middle decides. The dashed kerbs touch the nearest points of each class." },
      { d: { kind: "flow", nodes: [{ t: "Cannot be split by a line", tone: "neg" }, { t: "Add new features", s: "such as x² and y²" }, { t: "Now it can", tone: "goal" }] }, say: "If no straight street exists, move the points somewhere it does." },
    ],
    bench: "Points with a lime ring hold the street in place. You can move the larger blue one.",
    experiments: [
      { try: "Put the loose blue point deep in its own side, then drag it around there.", set: { shape: "blobs", squared: false, log: 1, x: -0.9, y: -0.6 }, see: "Nothing changes. It is not at the kerb, so it has no say." },
      { try: "Now push it into the middle of the street, with strict C.", set: { shape: "blobs", squared: false, log: 3, x: 0.15, y: 0.1 }, see: "One point squeezes the whole street narrow, because no mistake is tolerated." },
      { try: "Same point, but relax C.", set: { shape: "blobs", squared: false, log: -1, x: 0.15, y: 0.1 }, see: "Now it accepts one point on the wrong side in return for a wide street. That usually does better on new data." },
      { try: "Take the ring, and square the coordinates.", set: { shape: "circle", squared: true, log: 1.5, x: 0.1, y: 0.75 }, see: "A ring around a centre becomes “small $x^2+y^2$ against large”, which a straight line can split. Seen from the original space, the line is a closed curve." },
    ],
    hood: [
      "**1. Scale the features,** because the width of the strip is a distance.",
      "**2. Draw a border** and look for the closest example on each side.",
      "**3. Turn and shift it** until the strip is as wide as possible. The computer solves this as an optimization problem with a single best answer.",
      "**4. Allow exceptions.** Real groups overlap. Points inside the strip or on the wrong side pay a price, and C sets how high it is.",
      "**5. Keep the support vectors** and forget the rest. They are all you need to judge new cases.",
      "**6. If no straight border works,** bend the space. The next lesson shows how, with kernels.",
      "**Compared with logistic regression:** both draw a straight border. Logistic regression listens to every example and gives chances. The SVM listens only to those near the border and gives a verdict.",
    ],
    maths: [
      { say: "Write the two classes as $y = +1$ and $y = -1$, and demand that every example lies outside the strip, on its own side:", tex: "y_i(\\mathbf{w}\\cdot\\mathbf{x}_i+b)\\ge 1", where: [["\\mathbf{w}", "the weights. They point across the border"], ["b", "shifts the border"], ["y_i", "+1 or −1, the class of example $i$"]] },
      { say: "The strip is then this wide, so small weights mean a wide strip:", tex: "\\frac{2}{\\lVert\\mathbf{w}\\rVert}", where: [["\\lVert\\mathbf{w}\\rVert", "the length of the weight vector"]] },
      { say: "For the mangoes, $w = 1$ and $b = -5$ give exactly −1 at softness 4 and +1 at 6. The width is:", tex: "\\frac{2}{1} = 2" },
      { say: "With exceptions, the examples that break the rule pay a penalty:", tex: "\\min_{\\mathbf{w},b}\\ \\tfrac12\\lVert\\mathbf{w}\\rVert^2 + C\\sum_i\\max\\big(0,\\,1-y_i(\\mathbf{w}\\cdot\\mathbf{x}_i+b)\\big)", where: [["C", "the price of a violation"], ["\\max(0,\\,\\cdot)", "the **hinge loss**: zero for examples that are safely right, rising in a straight line for the others"]] },
    ],
    code: "import numpy as np\nfrom sklearn.svm import SVC\n\nsoft = np.array([[2], [4], [6], [8]])\nripe = np.array([0, 0, 1, 1])\n\nmodel = SVC(kernel=\"linear\", C=100).fit(soft, ripe)\nprint(model.support_vectors_.ravel())             # [4. 6.]\nprint(-model.intercept_ / model.coef_[0])         # [5.]: the limit",
    detail: {
      use: ["Small and medium data sets with clear classes.", "Many features and few rows, such as genes or words.", "You want a result that does not change when far-away examples change."],
      avoid: ["More than some tens of thousands of rows with a kernel. Training gets very slow.", "You need chances. An SVM gives a side and a distance. Chances have to be added afterwards.", "Tables with many categories and gaps. Boosted trees are easier and usually better."],
      mistakes: [
        { see: "Nearly all examples are support vectors.", fix: "C is too small, the features are not scaled, or the classes really overlap." },
        { see: "Perfect on known data, poor on new data.", fix: "C is too large. The border bends to please single points. Try powers of ten below it." },
        { see: "Training never ends.", fix: "Too many rows. Use a linear SVM made for large data, or another model." },
      ],
    },
    practice: ["Before deep learning, SVMs led in handwriting, face detection and text sorting. They remain a good choice for small data sets with many features, for example in biology."],
    quiz: [
      { q: "You delete all points that are not support vectors and train again. What happens?", options: ["The line moves to a new place", "The line stays exactly the same", "The line becomes a curve instead"], answer: 1, why: "Only the points at or inside the kerb shape the solution." },
      { q: "A very large C means…", options: ["mistakes are cheap, so the street can be wide", "mistakes are expensive, so the street may be narrow", "mistakes do not count at all in training"], answer: 1, why: "A strict teacher allows no exceptions and ends up with a fragile rule." },
    ],
    deeper: ["Kernels and neural networks solve the same problem: make data separable by a straight cut in some better space. A kernel fixes that space in advance. A network **learns** it. The last layer of a network is just a linear classifier. Everything before it is a machine for building features."],
  },
  {
    slug: "kernel-trick", title: "Kernels: curved borders from straight ones", chapter, minutes: 11, also: ["kernel trick", "rbf kernel", "gaussian kernel", "polynomial kernel", "gamma", "kernel methods", "feature map", "gaussian process"],
    summary: "Let a method that only draws straight borders separate groups with a curve.",
    idea: {
      what: "A kernel is a function that says how similar two examples are. If you give a support vector machine a kernel instead of the plain dot product, its straight border becomes a curved one. The method itself stays the same.",
      problem: "One group sits in the middle, and the other surrounds it like a ring. No straight line can separate them. You could add new features, such as the distance from the centre, and then a straight cut would do. But which features should you add when you cannot see the data? A kernel adds a great many at once, without ever computing them.",
      example: {
        say: "Four points on a line. The inner two belong to group A, the outer two to group B. No single limit separates them. Now add a second feature, the square.",
        table: { head: ["x", "Group", "x²", "x² below 5?"], rows: [["−3", "B", "9", "no"], ["−1", "A", "1", "yes"], ["1", "A", "1", "yes"], ["3", "B", "9", "no"]] },
        then: "With x², one straight cut at 5 is enough. Seen on the old line, this one cut is two borders, at −2.24 and +2.24. A kernel makes such a move without writing the new feature down.",
      },
      words: [
        { term: "Kernel", means: "a function that takes two examples and returns how alike they are." },
        { term: "Feature space", means: "the space with the added features, in which a straight border is enough." },
        { term: "RBF kernel", means: "similarity by nearness: 1 for the same point, falling towards 0 with distance. The most used one." },
        { term: "Gamma (γ)", means: "how quickly similarity fades with distance in the RBF kernel." },
      ],
    },
    intuition: ["Red and blue beads lie mixed on a sheet, the red ones in the middle. You cannot part them with one straight cut. So you push the middle of the sheet up from below, and the red beads rise with it. Now you can slide a flat board between them. Seen from above, the edge of the board is a circle."],
    picture: [
      { d: { kind: "curve", x: [-3.5, 3.5], y: [0, 10], xName: "x", yName: "x²", lines: [{ f: (x) => x * x, name: "the same points, lifted" }, { f: () => 5, name: "a straight cut", tone: "goal", dash: true }], dots: [{ x: -1, y: 1, tone: "pos", name: "A" }, { x: 1, y: 1, tone: "pos" }, { x: -3, y: 9, tone: "neg", name: "B" }, { x: 3, y: 9, tone: "neg" }] }, say: "On the line, A is trapped between the two B. Lifted onto the curve, a straight cut separates them." },
    ],
    bench: "A support vector machine with three kernels to choose from. The colours show its verdict for every place. Points with a ring are support vectors.",
    experiments: [
      { try: "Try the ring with a linear kernel.", set: { kind: "linear", shape: "circle", gamma: 0.5, noise: 0.1 }, see: "Hopeless: 65% on new points. A straight border has to cut through the ring." },
      { try: "Switch to the quadratic kernel.", set: { kind: "square", shape: "circle", gamma: 0.5, noise: 0.1 }, see: "98% on new points. This kernel contains the squares of the coordinates, and a circle is a straight cut through those." },
      { try: "Take the RBF kernel for the two moons.", set: { kind: "rbf", shape: "moons", gamma: 0.5, noise: 0.1 }, see: "99%, with a border that no simple formula describes. It is held by only 16 of the 100 points." },
      { try: "Turn gamma far up on the ring.", set: { kind: "rbf", shape: "circle", gamma: 2.5, noise: 0.1 }, see: "100% on known points and 88% on new ones. 98 of 100 points are support vectors: each one only trusts itself. This is overfitting." },
      { try: "Turn it far down.", set: { kind: "rbf", shape: "circle", gamma: -1, noise: 0.1 }, see: "Now everything counts as similar, the border is too stiff, and the score falls to 82%. Gamma has to be tuned, together with C." },
    ],
    hood: [
      "**1. The key fact:** a support vector machine uses the examples only through dot products between pairs of them.",
      "**2. A dot product measures similarity.** So replace it by another measure of similarity, the kernel.",
      "**3. That is the same as adding features.** For suitable kernels, one can prove that there is a space of new features in which the kernel is the ordinary dot product. The border is straight there and curved in the original space.",
      "**4. You never go there.** For the quadratic kernel, you compute a dot product, add 1 and square it. For the RBF kernel the space has infinitely many dimensions, and the kernel is still one short formula. This is the **kernel trick**.",
      "**5. To judge a new point,** measure its similarity to each support vector, multiply by that vector's weight, and add up.",
      "**6. Tune C and gamma together** on validation data, over powers of ten.",
      "**The price:** the method needs the similarity of every pair. 10,000 examples make 100 million pairs. That is why kernels are rarely used on very large data.",
    ],
    maths: [
      { say: "The trick: replace every dot product by a kernel.", tex: "\\mathbf{x}\\cdot\\mathbf{z} \\ \\longrightarrow\\ K(\\mathbf{x},\\mathbf{z})", where: [["\\mathbf{x}, \\mathbf{z}", "two examples"], ["K", "the kernel"]] },
      { say: "The quadratic kernel equals a dot product of longer lists. For one feature:", tex: "(xz+1)^2 = x^2z^2 + 2xz + 1 = \\big(x^2,\\ \\sqrt2\\,x,\\ 1\\big)\\cdot\\big(z^2,\\ \\sqrt2\\,z,\\ 1\\big)" },
      { say: "Check it with $x = 1$ and $z = 3$:", tex: "(3+1)^2 = 16 \\qquad 1\\times 9 + 2\\times 3 + 1 = 16" },
      { say: "The RBF kernel, also called the Gaussian kernel:", tex: "K(\\mathbf{x},\\mathbf{z}) = e^{-\\gamma\\lVert\\mathbf{x}-\\mathbf{z}\\rVert^2}", where: [["\\gamma", "how quickly similarity fades (gamma)"], ["\\lVert\\mathbf{x}-\\mathbf{z}\\rVert^2", "the squared distance"]] },
      { say: "The verdict for a new point is a weighted sum of similarities:", tex: "f(\\mathbf{x}) = \\sum_{i\\in\\text{SV}} \\alpha_i\\,y_i\\,K(\\mathbf{x}_i,\\mathbf{x}) + b", where: [["\\text{SV}", "the support vectors"], ["\\alpha_i", "the weight of support vector $i$, between 0 and $C$"]] },
    ],
    code: "import numpy as np\nfrom sklearn.svm import SVC\n\nx = np.array([[-3], [-1], [1], [3]])\ngroup = np.array([0, 1, 1, 0])\n\nprint(SVC(kernel=\"linear\").fit(x, group).score(x, group))        # 0.5: a line cannot do it\nprint(SVC(kernel=\"poly\", degree=2, coef0=1, C=100).fit(x, group).score(x, group))   # 1.0\nprint(SVC(kernel=\"rbf\", gamma=0.5, C=100).fit(x, group).score(x, group))            # 1.0",
    detail: {
      use: ["Small data, up to about 10,000 rows, with a curved border between the classes.", "You have a good idea of what “similar” means, for example for molecules or texts. You can then write your own kernel.", "RBF: the usual first choice, after scaling."],
      avoid: ["Large data. Use boosted trees or a network.", "The classes can be separated by a straight cut already. The linear version is faster and easier to explain.", "Features on different scales. The distance in the RBF kernel would follow the largest one."],
      mistakes: [
        { see: "Training is perfect, and every new point gets the same answer.", fix: "Gamma is too large. The similarity to all known points is nearly zero, so only the constant is left." },
        { see: "The RBF kernel does no better than a straight line.", fix: "Gamma is too small, or C is." },
        { see: "Memory runs out.", fix: "The table of all pairs is too big. Take a sample, or use approximate kernels (Nyström, random features) with a linear model." },
      ],
      compare: { head: ["Kernel", "Similarity", "Borders", "Settings"], rows: [["Linear", "a · b", "straight", "C"], ["Polynomial", "(a · b + 1) to the power of d", "smooth curves", "C, d"], ["RBF", "nearness", "any smooth shape", "C, gamma"]] },
    },
    practice: ["Kernels appear far beyond the SVM. **Gaussian processes** use them to predict a value together with its uncertainty, and tuning libraries use those to choose the next try. Kernel PCA draws curved directions. In biology, special kernels compare DNA sequences of different lengths."],
    quiz: [
      { q: "What do you need to compute in order to use the RBF kernel?", options: ["All of its infinitely many features, one by one", "Only the distance between pairs of examples", "The labels of the nearest examples"], answer: 1, why: "This is the trick. The features exist in theory, and the formula gives their dot product directly." },
      { q: "Gamma is very large. What does the border look like?", options: ["Small islands around single points", "Nearly a straight line across the data", "One smooth region for each class"], answer: 0, why: "Similarity fades so quickly that each point only influences its closest surroundings." },
    ],
    deeper: ["**Kernels and networks solve the same problem:** find a space in which a straight cut is enough. A kernel fixes this space beforehand. A network learns it from the data, which needs more examples and gives more freedom.", "**Not every function is a kernel.** The table of all pairs must behave like a table of dot products (no negative eigenvalues). Sums and products of kernels are kernels again, so you can build new ones from old ones."],
  },
];
