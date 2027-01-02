import type { Lesson } from "../../../types.ts";

const chapter = "Decision trees and their teams (ensembles)";

export const TREES: Lesson[] = [
  {
    slug: "decision-trees", title: "Decision trees", chapter, minutes: 11, also: ["gini", "information gain", "if-then rules", "interpretable", "regression tree", "pruning", "cart", "split"],
    summary: "Models that decide by asking one simple question after another.",
    idea: {
      what: "A decision tree is a model that reaches its answer through a series of yes-or-no questions, such as “is it softer than 5?”. The answer to one question decides which question comes next. At the end of each path stands a prediction. The tree finds its questions by itself, from examples.",
      problem: "A formula with weights may be right, but few people can follow it. A nurse, a bank clerk or a customer wants to know why. A list of simple questions can be read aloud, checked and discussed. And many real decisions are made that way anyway.",
      example: {
        say: "Ten mangoes, 5 ripe and 5 unripe. Which question separates them better? The **Gini impurity** says how mixed a group is: 0 is pure, and 0.5 is half and half.",
        table: { head: ["Question", "Group “no”", "Group “yes”", "Impurity afterwards", "Gain"], rows: [["Soft?", "4 unripe, 1 ripe", "1 unripe, 4 ripe", "0.5 × 0.32 + 0.5 × 0.32 = 0.32", "0.50 − 0.32 = 0.18"], ["Red?", "5 unripe, 2 ripe", "0 unripe, 3 ripe", "0.7 × 0.41 + 0.3 × 0 = 0.29", "0.50 − 0.29 = 0.21"]] },
        then: "“Red?” wins by a little, because its “yes” group is completely pure. The tree asks this first. Then it starts again with the seven mangoes in the “no” group.",
      },
      words: [
        { term: "Node", means: "a place in the tree where a question is asked." },
        { term: "Leaf", means: "the end of a path. It holds the prediction, usually the majority of its examples." },
        { term: "Depth", means: "how many questions are asked in a row at most." },
        { term: "Impurity", means: "how mixed a group is. A good question makes it small." },
        { term: "Pruning", means: "cutting off branches that do not help on new data." },
      ],
    },
    intuition: ["In the game of twenty questions, a good player asks first whether it is an animal, not whether it is your neighbour's cat. Each good question throws away half of what is left. A decision tree plays this game with your data."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Mixed box" }, { t: "Best question", s: "x above 0.2?", tone: "neg" }, { t: "Two purer boxes", tone: "pos" }, { t: "Repeat in each", tone: "goal" }] }, say: "Every question looks at one feature at a time, so every cut is straight across or straight down." },
    ],
    bench: "Above: how the questions cut up the plane. Below: the same questions as a tree.",
    experiments: [
      { try: "Ask only one question.", set: { depth: 1, leaf: 1, shape: "moons", noise: 0.14 }, see: "The single most useful cut there is. For many problems this alone is a decent start." },
      { try: "Allow eight in a row, on noisy data.", set: { depth: 8, leaf: 1, shape: "moons", noise: 0.25 }, see: "Perfect or nearly so on points it has seen, but with thin slivers cut around single noisy points. It does clearly worse on new ones." },
      { try: "Same depth, but at least 8 points per box.", set: { depth: 8, leaf: 8, shape: "moons", noise: 0.25 }, see: "The slivers disappear. Refusing to make rules about a few points is regularization for trees." },
      { try: "Give it the four corners.", set: { depth: 2, leaf: 1, shape: "xor", noise: 0.02 }, see: "Two questions would be enough: right or left, then above or below. The tree fails anyway. No first question helps by itself, so it wastes that one on noise. Raise the depth and it recovers." },
    ],
    hood: [
      "**1. Start with all examples** in one group.",
      "**2. Try every question.** For each feature, sort its values and test a limit between any two neighbours.",
      "**3. Keep the question with the largest gain,** which means the purest groups afterwards.",
      "**4. Split the group** and do the same with each part.",
      "**5. Stop** when a group is pure, when it has too few examples, or when the depth limit is reached.",
      "**6. Fill the leaves.** For a category, the majority. For a number, the average of the examples in the leaf. So a tree can never predict more than the largest value it has seen.",
      "**It never looks back.** The best first question need not lead to the best tree. Finding the best tree of all is far too expensive, and this greedy way is good enough.",
      "**Without limits it learns by heart.** A tree that may grow until every leaf is pure remembers each example. Limit its depth, demand a minimum number of examples per leaf, or prune it.",
    ],
    maths: [
      { say: "The Gini impurity of a group with two classes:", tex: "G = 2p(1-p)", where: [["p", "the share of one of the classes"]] },
      { say: "The group with 4 unripe and 1 ripe mango:", tex: "2 \\times 0.2 \\times 0.8 = 0.32" },
      { say: "A question is worth how much impurity it removes. The two groups count by their size:", tex: "\\text{gain} = G - \\frac{n_L}{n}G_L - \\frac{n_R}{n}G_R", where: [["n", "the number of examples before the question"], ["n_L, n_R", "the numbers in the left and in the right group"], ["G_L, G_R", "their impurities"]] },
      { say: "When the prediction is a number, the best question is the one that lowers the squared error most:", tex: "\\sum_{i\\in L}(y_i-\\bar y_L)^2 + \\sum_{i\\in R}(y_i-\\bar y_R)^2", where: [["\\bar y_L, \\bar y_R", "the averages of the two groups"]] },
    ],
    code: "from sklearn.tree import DecisionTreeClassifier, export_text\n\nX = [[2, 1], [3, 2], [4, 6], [6, 3], [7, 7], [8, 8], [5, 9], [9, 4]]   # softness, redness\ny = [0, 0, 1, 0, 1, 1, 1, 0]\n\ntree = DecisionTreeClassifier(max_depth=2).fit(X, y)\nprint(export_text(tree, feature_names=[\"softness\", \"redness\"]))\n# |--- redness <= 5.00\n# |   |--- class: 0\n# |--- redness >  5.00\n# |   |--- class: 1",
    detail: {
      use: ["The decision must be explained, or followed on paper.", "The table mixes numbers and categories, and has gaps.", "As the building block of forests and boosting, which are far more accurate."],
      avoid: ["You need the best possible accuracy. A single tree rarely gives it.", "The relation is smooth, such as a price that grows steadily. A tree makes steps.", "You have to predict beyond the known range. It cannot."],
      mistakes: [
        { see: "The tree has hundreds of leaves and does poorly on new data.", fix: "It learned by heart. Limit the depth, or demand at least 10 or 20 examples per leaf." },
        { see: "A few new examples give a completely different tree.", fix: "Trees are shaky by nature. A forest, the next lesson, averages this out." },
        { see: "A column with many different values, such as a customer number, is always the first question.", fix: "It offers many limits, so one fits by luck. Remove such columns." },
      ],
    },
    practice: ["Hospitals like small trees, because a nurse can follow one on paper. Trees do not care about the scale of features, cope with missing values, and can be explained to a customer. On their own they are rarely the most accurate, which brings us to forests."],
    quiz: [
      { q: "The true border runs diagonally. What will a tree draw?", options: ["A diagonal line, like the truth", "A staircase of axis-aligned cuts", "A circle around each class"], answer: 1, why: "It can only cut along one feature at a time, so it approximates a slope with steps." },
      { q: "Which box has the highest impurity?", options: ["10 orange, 0 blue", "5 orange, 5 blue", "9 orange, 1 blue"], answer: 1, why: "Half and half is as mixed as it gets: 2 × 0.5 × 0.5 = 0.5." },
    ],
    deeper: ["Instead of Gini you can use **entropy**, the average number of yes-or-no questions still needed to name the class. The gain is then the information, in bits, that a question gives you. In practice the two almost always choose the same cut."],
  },
  {
    slug: "random-forests", title: "Random forests", chapter, minutes: 10, also: ["ensemble", "bagging", "bootstrap", "out-of-bag", "feature importance", "extra trees", "majority vote"],
    summary: "Many different decision trees that vote.",
    idea: {
      what: "A random forest is a team of many decision trees that vote. Each tree is grown on a slightly different version of the data, so the trees make different mistakes. The vote of all is steadier than any single one.",
      problem: "One deep tree follows every accident in its examples. Change a few of them, and you get another tree with other mistakes. But if the mistakes differ from tree to tree, most trees are right in any one place. So you ask all of them.",
      example: {
        say: "Three trees answer five questions. Each tree is right 4 times out of 5. A cross marks a wrong answer.",
        table: { head: ["Question", "Tree 1", "Tree 2", "Tree 3", "Vote"], rows: [["1", "✗", "✓", "✓", "right, 2 to 1"], ["2", "✓", "✓", "✓", "right, 3 to 0"], ["3", "✓", "✗", "✓", "right, 2 to 1"], ["4", "✓", "✓", "✓", "right, 3 to 0"], ["5", "✓", "✓", "✗", "right, 2 to 1"]] },
        then: "Each tree alone gets 80%, and the vote gets 100%. This works only because they fail at different questions. If all three failed at question 1, the vote would fail too.",
      },
      words: [
        { term: "Ensemble", means: "several models that answer together." },
        { term: "Bootstrap sample", means: "a new data set of the same size, drawn from the old one with repeats. Some examples appear twice, others not at all." },
        { term: "Bagging", means: "training each model on its own bootstrap sample and averaging the answers." },
        { term: "Out-of-bag", means: "the examples that a tree did not get. You can test the tree on them." },
      ],
    },
    intuition: ["At a fair, 800 people guess the weight of an ox. Hardly anyone is close, but the average of all guesses is nearly exact. Too high and too low cancel out. It works if people guess on their own. If they all repeat what the first one said, the average is no better than that one guess."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Your data" }, { t: "Shuffled copies", s: "drawn with repeats", tone: "neg" }, { t: "A tree on each", s: "seeing random features", tone: "pos" }, { t: "Vote", tone: "goal" }] }, say: "Two sources of randomness keep the trees from all making the same mistake." },
    ],
    bench: "The large map is the vote. The small ones are the trees' own opinions.",
    experiments: [
      { try: "Look at one tree.", set: { trees: 1, depth: 8, noise: 0.22, shape: "moons" }, see: "Stripes and blocks that come from the luck of its sample." },
      { try: "Let 60 vote.", set: { trees: 60, depth: 8, noise: 0.22, shape: "moons" }, see: "The border is smooth, although every tree in it is made of straight cuts. The curve below climbs quickly and then levels off." },
      { try: "Use 60 trees that may ask only one question.", set: { trees: 60, depth: 1, noise: 0.22, shape: "xor" }, see: "On the four corners this is hopeless. Every tree has the same blind spot, and voting cannot remove a mistake that everybody shares." },
    ],
    hood: [
      "**1. Draw a sample** of the examples with repeats, as many as there are in the data. About 63% of the examples get in, some of them more than once.",
      "**2. Grow a deep tree** on it. At each question, let it choose from a random few of the features only, for example the square root of their number.",
      "**3. Do this 100 to 500 times.** The trees do not depend on each other, so they can be grown at the same time.",
      "**4. Let them vote,** or take the average if you predict a number.",
      "**5. Test for free.** Each tree has not seen about a third of the examples. Judge every example only with the trees that did not see it. This out-of-bag score is almost as good as cross-validation.",
      "**Why the random features?** If one feature is very strong, all trees would begin with it and look alike. Hiding it now and then makes them different, and this is what the vote lives on.",
    ],
    maths: [
      { say: "The variance of the average of many trees:", tex: "\\text{variance} = \\rho\\,\\sigma^2 + \\frac{1-\\rho}{B}\\,\\sigma^2", where: [["B", "the number of trees"], ["\\sigma^2", "the variance of a single tree"], ["\\rho", "how alike the trees are (their correlation, rho)"]] },
      { say: "With 100 trees and a correlation of 0.3, less than a third is left:", tex: "0.3\\,\\sigma^2 + \\frac{0.7}{100}\\,\\sigma^2 = 0.307\\,\\sigma^2" },
      { say: "More trees remove the second part but never the first. So the art is to make them different:", tex: "B\\to\\infty \\ \\Rightarrow\\ \\text{variance} \\to \\rho\\,\\sigma^2" },
      { say: "Why a tree misses about a third of the examples:", tex: "\\Big(1-\\frac1n\\Big)^n \\approx \\frac1e = 0.37", where: [["n", "the number of examples, and of draws"]] },
    ],
    code: "from sklearn.datasets import make_moons\nfrom sklearn.ensemble import RandomForestClassifier\n\nX, y = make_moons(400, noise=0.3, random_state=0)\nforest = RandomForestClassifier(n_estimators=300, oob_score=True, random_state=0).fit(X, y)\n\nprint(forest.oob_score_)               # honest accuracy without a split\nprint(forest.feature_importances_)     # what it relied on",
    detail: {
      use: ["Tables of any kind. It works well with its default settings.", "You want a strong result in ten minutes, without tuning.", "The data is noisy. Averaging is patient with accidents."],
      avoid: ["You need the last point of accuracy on a table. Boosting usually wins by a little.", "The model must be tiny or explained rule by rule. 300 trees cannot be read.", "Pictures, sound and text. Networks are far better there."],
      mistakes: [
        { see: "All trees agree, and the forest is no better than one tree.", fix: "They are too alike. Let each question choose from fewer features." },
        { see: "A useless column with many values ranks as important.", fix: "The built-in importance favours such columns. Shuffle one column at a time on held-back data instead, and see how much the score falls (permutation importance)." },
        { see: "Predictions are slow.", fix: "Use fewer trees. After about 100, the gain is small." },
      ],
    },
    practice: ["For ordinary tables of data, such as loans, sales or patient records, forests are the usual first serious model. They need hardly any preparation. Many teams use one to see quickly which features matter, and then decide whether a more careful model is worth the effort."],
    quiz: [
      { q: "Will adding ever more trees make a forest overfit?", options: ["Yes, quickly, as trees memorise", "No, it just stops improving", "Yes, once there are over 100 trees"], answer: 1, why: "More voters only steady the vote. Depth and noise can cause overfitting, the number of trees does not." },
      { q: "All trees are trained on the same data with the same settings and no randomness. What does the vote add?", options: ["A lot, by voting", "Nothing at all", "A little, by averaging"], answer: 1, why: "They would be identical. Voting needs disagreement." },
    ],
    deeper: ["Boosting takes the opposite route. A forest averages strong, jumpy trees to reduce variance. **Boosting** adds weak, stiff trees one after another, each trained on what the previous ones got wrong, to reduce bias. It is gradient descent in disguise: every new tree is one step down the slope of the loss."],
  },
  {
    slug: "gradient-boosting", title: "Gradient boosting", chapter, minutes: 12, also: ["xgboost", "lightgbm", "catboost", "gbm", "boosting", "adaboost", "weak learner", "early stopping", "tabular data", "learning rate"],
    summary: "Many small trees in a row, each correcting the mistakes of the ones before.",
    idea: {
      what: "Gradient boosting is a method that builds many small decision trees one after another. Each new tree is trained on what is still wrong after all the earlier ones. The prediction is the sum of all trees.",
      problem: "A small tree is too crude, and a large one learns by heart. A forest makes large trees steadier. Boosting goes the other way: it starts crude, looks at the remaining errors, repairs a little, and looks again. On tables of data, this wins more often than anything else.",
      example: {
        say: "Four houses cost 10, 20, 30 and 60. We begin by predicting the mean, 30, for all of them. Then a tree with one question looks at the errors. Its best question separates the last house from the others. We add only half of its answer.",
        table: { head: ["Real price", "First guess", "Error left", "Tree says", "New guess (half)", "Error left"], rows: [["10", "30", "−20", "−10", "30 − 5 = 25", "−15"], ["20", "30", "−10", "−10", "25", "−5"], ["30", "30", "0", "−10", "25", "5"], ["60", "30", "30", "30", "30 + 15 = 45", "15"]] },
        then: "The mean squared error falls from 350 to 125 with one tiny tree. The next tree is trained on the last column, and so on, a few hundred times.",
      },
      words: [
        { term: "Weak learner", means: "a small model that is only a little better than guessing, such as a tree with one to six questions in a row." },
        { term: "Residual", means: "what is still wrong: real value minus current prediction." },
        { term: "Learning rate (shrinkage)", means: "the part of each tree that is added, such as 0.05." },
        { term: "Early stopping", means: "adding no more trees once the validation error has stopped falling." },
      ],
    },
    intuition: ["You carve a figure from wood. The first cuts are crude. Then you look at what is still wrong and remove a little there. Then you look again. No single cut is clever, but the figure gets finer and finer. If you never stop, you begin to carve the grain of the wood."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "A constant", s: "the mean" }, { t: "+ tree 1", s: "on the errors", tone: "pos" }, { t: "+ tree 2", s: "on what is left", tone: "pos" }, { t: "+ …", tone: "pos" }, { t: "Prediction", tone: "goal" }] }, say: "A forest grows its trees side by side and averages them. Boosting grows them one after another and adds them up." },
    ],
    bench: "80 noisy points, the hidden truth as a dashed line, and the sum of all trees so far in orange.",
    experiments: [
      { try: "Look at a single tree with one question.", set: { trees: 1, rate: 1, depth: 1 }, see: "One step at one place. Alone it is nearly useless, which is why it is called a **weak learner**." },
      { try: "Add 100 trees and use a tenth of each.", set: { trees: 100, rate: 0.1, depth: 2 }, see: "The steps blend into a curve that follows the truth. The miss on new points is about 0.43, not far above the noise of 0.35 that nobody can remove." },
      { try: "Use all of each tree, and 300 of them.", set: { trees: 300, rate: 1, depth: 3 }, see: "On the known points, almost nothing is wrong any more. On new points it was best after two or three trees and has become worse since. The trees now chase the noise." },
      { try: "Be patient: many trees, small steps.", set: { trees: 300, rate: 0.04, depth: 2 }, see: "Small steps need more trees and forgive more. In practice, you choose a small rate and let the validation data say when to stop." },
    ],
    hood: [
      "**1. Start** with one number for everybody, the mean.",
      "**2. Work out what is still wrong** for each example.",
      "**3. Train a small tree** to predict these errors.",
      "**4. Add a small part of it,** for example 5%, to the prediction.",
      "**5. Repeat** steps 2 to 4 hundreds of times.",
      "**6. Stop in time.** Watch the validation error, and stop when it has not improved for 50 rounds.",
      "**Which settings matter?** The learning rate, the depth of the trees and their number. Halve the rate, and you need about twice as many trees. Choose a small rate and let early stopping find the number.",
      "**What XGBoost, LightGBM and CatBoost add:** they sort values into a few hundred bins for speed, use the curvature of the loss as well as its slope, punish trees with many leaves, show each tree only some of the rows and columns, and learn where empty cells belong.",
    ],
    maths: [
      { say: "In round $m$, work out what is still wrong:", tex: "r_i = y_i - F_{m-1}(x_i)", where: [["r_i", "the residual of example $i$"], ["F_{m-1}", "the prediction after the first $m-1$ trees"]] },
      { say: "Fit a small tree to the residuals and add a part of it:", tex: "F_m(x) = F_{m-1}(x) + \\eta\\,h_m(x)", where: [["h_m", "the new tree"], ["\\eta", "the learning rate, 0.5 in the example"]] },
      { say: "Why “gradient”? For squared error, the residual is exactly the downhill slope of the loss. So each tree is one step of gradient descent, taken in the predictions and not in weights:", tex: "-\\frac{\\partial}{\\partial F}\\,\\tfrac12\\,(y-F)^2 = y - F" },
      { say: "The error in the example, before and after the first tree:", tex: "\\frac{400+100+0+900}{4} = 350 \\qquad \\frac{225+25+25+225}{4} = 125" },
    ],
    code: "import numpy as np\nfrom sklearn.tree import DecisionTreeRegressor\n\nx, y = np.array([[1], [2], [3], [4]]), np.array([10, 20, 30, 60])\n\nguess = np.full(4, y.mean())                       # 30, 30, 30, 30\nfor m in range(50):\n    tree = DecisionTreeRegressor(max_depth=1).fit(x, y - guess)\n    guess = guess + 0.5 * tree.predict(x)\n    if m == 0: print(guess)                        # [25. 25. 25. 45.]\nprint(guess.round(1))                              # close to 10, 20, 30, 60\n\n# For real work\n# lightgbm.LGBMRegressor(n_estimators=5000, learning_rate=0.03)\n#   .fit(X_train, y_train, eval_set=[(X_val, y_val)], callbacks=[lightgbm.early_stopping(50)])",
    detail: {
      use: ["Tables with hundreds to millions of rows: credit, demand, prices, ranking.", "Accuracy matters more than reading the model.", "Columns of mixed kinds, with gaps."],
      avoid: ["Tiny or very noisy data. A linear model or a forest is safer.", "Pictures, sound and long texts.", "You must predict far beyond the known range. Trees cannot."],
      mistakes: [
        { see: "The training error keeps falling, and the validation error has begun to rise.", fix: "Too many trees. Use early stopping. Unlike a forest, boosting overfits if you go on." },
        { see: "Training takes for ever.", fix: "Use one of the libraries with bins, a slightly larger rate, or a sample of the rows." },
        { see: "One wild value spoils everything.", fix: "Squared error chases it in every round. Use absolute error or the Huber loss." },
      ],
      compare: { head: ["", "Random forest", "Gradient boosting"], rows: [["Trees are grown", "side by side", "one after another"], ["Single tree", "large and shaky", "small and crude"], ["Mainly lowers", "variance", "bias"], ["More trees", "never hurt", "overfit after a while"], ["Tuning", "hardly any", "worth it"]] },
    },
    practice: ["For tables, this is usually the model to beat: credit risk, demand, prices, clicks, ranking of search results. Start with the default settings, a rate of 0.05 and early stopping. That alone often beats a neural network that somebody tuned for a week. For small tables, networks that were pretrained on millions of invented tables, such as TabPFN, have become serious rivals."],
    quiz: [
      { q: "What is the second tree trained on?", options: ["The same targets as the first", "What the first one got wrong", "A random part of the columns only"], answer: 1, why: "It predicts the residuals. Added to the first tree, it brings the sum closer to the data." },
      { q: "What happens if you add far too many trees?", options: ["In a random forest it hardly hurts, in boosting it overfits", "It hurts both in exactly the same way", "Boosting stops improving, forests overfit"], answer: 0, why: "A forest averages, so more trees only make the average steadier. Boosting keeps reducing the training error, and after a while only noise is left to learn." },
    ],
    deeper: ["The recipe works for any loss with a slope: absolute error, the lopsided quantile loss for forecasts with a range, or the log loss for yes and no, where the residual is label minus probability. The first famous version, **AdaBoost** (1995), did not speak of slopes. It gave more weight to examples that were still misclassified, and later turned out to be the same recipe with an exponential loss."],
  },
];
