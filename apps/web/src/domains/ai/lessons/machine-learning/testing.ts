import type { Lesson } from "../../../types.ts";

const chapter = "Testing a model honestly";

export const TESTING: Lesson[] = [
  {
    slug: "train-test", title: "Training, validation and test data", chapter, minutes: 10, also: ["train test split", "validation set", "holdout", "stratified", "group split", "time split", "test set", "dev set"],
    summary: "Split your data so that you can tell whether a model really learned.",
    idea: {
      what: "Training data is the part of your examples that the model learns from. **Validation data** is a second part, used to choose between models. **Test data** is a third part that you keep locked away and use once, at the very end, to find out how good the chosen model is.",
      problem: "A model that has seen a question and its answer can simply remember them. If you test it on the same examples, it looks brilliant and may be useless. So you need examples that it has never seen. And since you will compare many models, you need two such sets, not one.",
      example: {
        say: "You have 1,000 sorted emails and split them into 700, 150 and 150. Three models learn from the 700. Then you count how many emails each one gets right.",
        table: { head: ["Model", "On the 700 it learned from", "On 150 for validation"], rows: [["A: remembers every email", "700 = 100%", "105 = 70%"], ["B: learned a rule", "630 = 90%", "129 = 86%"], ["C: learned a simpler rule", "595 = 85%", "126 = 84%"]] },
        then: "Judged on the training data, A would win, and it is the worst one. The validation data says B. Now you open the test set for B alone: 126 of 150, which is 84%. That is the number you report. It is a little lower than 86%, because choosing the best of three also picked some luck.",
      },
      words: [
        { term: "Training set", means: "examples that the model learns from. Often 60 to 80% of the data." },
        { term: "Validation set", means: "examples for choosing: which model, which settings, when to stop." },
        { term: "Test set", means: "examples for one final, honest measurement." },
        { term: "Stratified split", means: "a split that keeps the share of each class equal in all parts." },
      ],
    },
    intuition: ["The training set is the homework, the validation set is the practice exam, and the test set is the real exam. If the exam questions were in the homework, a good mark means nothing. And if you sit a hundred practice exams and report only your best mark, that mark is flattering too, although you never cheated."],
    picture: [
      { d: { kind: "bars", items: [{ t: "Training", v: 70, note: "to learn the weights", tone: "pos" }, { t: "Validation", v: 15, note: "to choose between models", tone: "neg" }, { t: "Test", v: 15, note: "opened once, at the very end", tone: "goal" }] }, say: "Three piles, three jobs. The test pile stays in the drawer until every decision has been made." },
    ],
    bench: "Each dot is one model. The lime one won on the validation set.",
    experiments: [
      { try: "Try 100 models that are all equally good.", set: { tried: 100, size: 50, skill: "same" }, see: "The winner looks far better than 60%, then falls back on the test set. There was never anything to find." },
      { try: "Use 1,000 examples in each set.", set: { tried: 100, size: 1000, skill: "same" }, see: "The cloud shrinks and so does the illusion. Bigger validation sets are the cure." },
      { try: "Now let the models really differ.", set: { tried: 100, size: 50, skill: "mixed" }, see: "The winner is truly one of the better models, so choosing did help. Its score is still too flattering." },
    ],
    hood: [
      "**1. Remove doubles** from the data first. Otherwise the same example ends up on both sides.",
      "**2. Think about what will be new later,** and split in the same way. This is the most important step.",
      "**3. At random,** if the examples have nothing to do with each other. Keep the share of rare classes equal in all parts (stratified).",
      "**4. By person or place,** if several rows belong together. All scans of one patient go to the same side.",
      "**5. By time,** if you predict the future. Train on the past and test on what came later.",
      "**6. Lock the test set away.** Train on the first part, compare on the second, and do both as often as you like.",
      "**7. At the end,** measure the winner once on the test set. If you then change the model and measure again, the test set has become a validation set.",
      "**How large should the parts be?** The score has to be steady enough to decide. With 100 test examples and a score near 80%, it wobbles by 4 points, with 10,000 only by 0.4.",
    ],
    maths: [
      { say: "A score measured on a limited number of examples wobbles around the true skill by about:", tex: "\\sigma = \\sqrt{\\frac{p(1-p)}{n}}", where: [["p", "the true skill, as a share"], ["n", "the number of examples in the set"], ["\\sigma", "the standard error, the typical distance"]] },
      { say: "For 100 examples and a skill of 80%:", tex: "\\sqrt{\\frac{0.8 \\times 0.2}{100}} = 0.04" },
      { say: "The best of several equally good models looks better than it is, by roughly:", tex: "\\sigma\\sqrt{2\\ln m}", where: [["m", "the number of models compared"], ["\\ln", "the natural logarithm"]] },
      { say: "With 50 examples and 100 models at 60%, this is a large illusion:", tex: "0.07 \\times 3.0 \\approx 0.2" },
    ],
    code: "from sklearn.model_selection import train_test_split\n\n# 70% training, 15% validation, 15% test\nrest_X, test_X, rest_y, test_y = train_test_split(X, y, test_size=0.15, stratify=y, random_state=0)\ntrain_X, val_X, train_y, val_y = train_test_split(rest_X, rest_y, test_size=0.15 / 0.85, stratify=rest_y, random_state=0)\n\n# Compare models on val_X. Touch test_X once, at the end.",
    detail: {
      use: ["Always, before any model is trained.", "A fixed validation set: you have plenty of data, or training takes long.", "A split by time or by person: rows close to each other are alike."],
      avoid: ["A random split of data over time. It lets the model peek at the days around each test day.", "One small validation set when you have only a few hundred rows. Use cross-validation, the next lesson."],
      mistakes: [
        { see: "The test score is far higher than what users experience.", fix: "The split is easier than reality. Were people, days or places on both sides?" },
        { see: "The score on the validation set rises from week to week, and the product does not get better.", fix: "You have tuned to this set. Collect a fresh one." },
        { see: "The rare class is missing from the test set.", fix: "Split with stratification, or collect more examples of it." },
      ],
    },
    practice: ["Public AI leaderboards suffer from exactly this. Hundreds of teams tune against the same benchmark, so the scores creep up faster than real ability. The careful ones keep a hidden test set."],
    quiz: [
      { q: "You check the test score, change the model, and check it again. What has the test set become?", options: ["A better test set", "A validation set", "A training set for the model"], answer: 1, why: "You are choosing with it now. You need fresh data for an honest number." },
      { q: "Your data is five years of daily sales. How should you split it?", options: ["Randomly, like any other data set", "By time: past for training, recent for testing", "By size: large days first, then small"], answer: 1, why: "In use, the model will only know the past. A random split lets it peek at the days around each test day." },
    ],
    deeper: ["**Tuning on a public benchmark** has the same effect as tuning on your test set, only spread over hundreds of teams. That is why careful leaderboards keep a hidden part.", "**After the final measurement,** many teams train the chosen model once more on all the data. It is usually a little better, but now there is nothing left to prove it with."],
  },
  {
    slug: "cross-validation", title: "Cross-validation", chapter, minutes: 10, also: ["k-fold", "k-fold cross validation", "leave-one-out", "folds", "nested cross-validation", "stratified k-fold", "repeated cross-validation"],
    summary: "Test a model several times on different parts of the data, and average the results.",
    idea: {
      what: "Cross-validation is a way to use every example for training and for checking, but never both at the same time. You cut the data into parts, hold back one part, train on the rest and check on the held-back part. Then you do the same with the next part, and average the scores.",
      problem: "You have only 60 examples. If you hold back 12 for validation, the score depends mostly on which 12 they are. Shuffle again, and a model that had 92% now has 75%. You cannot choose between models with a number that jumps like this.",
      example: {
        say: "Cut 60 examples into 5 parts of 12, called **folds**. In each round, another fold is held back and the model learns from the other 48.",
        table: { head: ["Round", "Held back", "Learns from", "Right", "Score"], rows: [["1", "fold 1", "2, 3, 4, 5", "10 of 12", "83%"], ["2", "fold 2", "1, 3, 4, 5", "11 of 12", "92%"], ["3", "fold 3", "1, 2, 4, 5", "10 of 12", "83%"], ["4", "fold 4", "1, 2, 3, 5", "9 of 12", "75%"], ["5", "fold 5", "1, 2, 3, 4", "11 of 12", "92%"]] },
        then: "Together, 51 of 60 were right, which is 85%. Had you looked at one round only, you would have reported something between 75% and 92%, depending on luck.",
      },
      words: [
        { term: "Fold", means: "one of the equal parts of the data." },
        { term: "k-fold", means: "cross-validation with k parts. 5 and 10 are common." },
        { term: "Held back", means: "not used for training in this round." },
        { term: "Leave-one-out", means: "the extreme: as many folds as examples, so each round checks a single one." },
      ],
    },
    intuition: ["Five friends write a quiz together. In each round, one of them leaves the room and the other four prepare that person. After five rounds, everybody was tested once, on questions they had not seen, and nobody had to sit out the whole game."],
    picture: [
      { d: { kind: "tokens", rows: [1, 2, 3, 4, 5].map((r) => ({ name: `round ${r}`, items: [1, 2, 3, 4, 5].map((f) => ({ t: f === r ? "check" : "learn", ...(f === r ? { tone: "pos" as const } : {}) })) })) }, say: "Each column is one fold. In every round, another one is held back. In the end, each example was checked exactly once." },
    ],
    bench: "The same data, cut into folds. Orange is held back. Below, each dot is the score of one round, the lime line is their mean, and the dashed line is the true skill, measured on 1,000 further examples.",
    experiments: [
      { try: "Look at five rounds with 60 examples.", set: { n: 60, folds: 5, seed: 1 }, see: "The rounds range from 75% to 92%. Their mean is 85%, and the true skill is 83%." },
      { try: "Shuffle again.", set: { n: 60, folds: 5, seed: 2 }, see: "The rounds now range from 67% to 92%, but the mean only moved to 81.7%. Over 20 shuffles, one round is off by 8.7 points and the mean by 2.3." },
      { try: "Use only two folds.", set: { n: 60, folds: 2, seed: 1 }, see: "Each model learns from only half of the data. The mean falls to 80% and is less steady, off by 3.5 points." },
      { try: "Take 200 examples.", set: { n: 200, folds: 5, seed: 1 }, see: "One round is now off by 5.5 points and the mean by 1. With a lot of data, a single split is good enough, and it saves four training runs." },
    ],
    hood: [
      "**1. Put the test set aside.** Cross-validation replaces the validation set, not the test set.",
      "**2. Shuffle the rest** and cut it into k equal parts, usually 5 or 10.",
      "**3. For each part,** train a fresh model on the other parts and measure it on this one. Everything that learns from data, such as scaling, is done again in each round, on the training parts only.",
      "**4. Average the scores** and note how far they scatter.",
      "**5. Compare models on the same folds.** Then both have the same luck, and the difference is more trustworthy.",
      "**6. Train the winner once more** on all the data except the test set, and measure it there.",
      "**The cost.** k folds take k training runs. For a network that trains for a week, nobody does this. There, a single large validation set has to do.",
    ],
    maths: [
      { say: "The result is the mean over the folds:", tex: "\\text{CV} = \\frac{1}{k}\\sum_{j=1}^{k} s_j", where: [["k", "the number of folds"], ["s_j", "the score on fold $j$"]] },
      { say: "With the numbers from the example:", tex: "\\frac{0.83+0.92+0.83+0.75+0.92}{5} = 0.85" },
      { say: "Each model learns from this share of the data. With few folds, the models are weaker than the final one, so the score is too low:", tex: "\\frac{k-1}{k}: \\qquad k=2 \\to 50\\%, \\quad k=5 \\to 80\\%, \\quad k=10 \\to 90\\%" },
    ],
    code: "from sklearn.linear_model import LogisticRegression\nfrom sklearn.model_selection import cross_val_score\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\n\n# Scaling belongs inside, so that it is learned again in each round\nmodel = make_pipeline(StandardScaler(), LogisticRegression())\nscores = cross_val_score(model, X, y, cv=5)\nprint(scores.mean().round(3), \"+/-\", scores.std().round(3))",
    detail: {
      use: ["Small and medium data sets, up to some tens of thousands of rows.", "You compare models or settings whose scores lie close together.", "Training is quick."],
      avoid: ["Training takes hours or days. Use one fixed validation set.", "Data over time. Ordinary folds would let the model learn from the future. Use a rolling version: train on the past, check on the next stretch, move on.", "Several rows belong to the same person, unless you keep each person within one fold (grouped folds)."],
      mistakes: [
        { see: "The scores are excellent, and the test result is poor.", fix: "Something was learned from all the data before the folds were made, such as choosing columns. Put every such step inside the rounds." },
        { see: "One fold is far worse than the others.", fix: "Look at it. It may hold a special group, such as one hospital or one month." },
        { see: "You report the best cross-validation score out of 200 settings.", fix: "It is flattering, because you chose it. Measure the winner on the test set." },
      ],
      compare: { head: ["Method", "Training runs", "Best for"], rows: [["One validation set", "1", "a lot of data, slow training"], ["5 or 10 folds", "5 or 10", "the usual case"], ["Leave-one-out", "one per example", "very few examples"], ["Rolling, by time", "a few", "forecasts"], ["Grouped folds", "5 or 10", "several rows per person"]] },
    },
    practice: ["In medicine, where a study may have only 80 patients, cross-validation is often the only way to get a usable number. In data competitions, teams trust their own cross-validation more than the public ranking, because that one is measured on a small part of the test data."],
    quiz: [
      { q: "You use 10 folds. How many times is each example used for checking?", options: ["Once", "Nine times", "Ten times"], answer: 0, why: "It lies in exactly one fold. In the other nine rounds it is used for training." },
      { q: "You scale all data with its overall mean and then start cross-validation. What is wrong?", options: ["Nothing: scaling cannot leak information", "Each round has learned from its held-back part", "The mean becomes too accurate to be fair"], answer: 1, why: "The mean contains the held-back rows. Here the harm is small. With choosing columns, the same mistake can invent a result out of nothing, as the next lesson shows." },
    ],
    deeper: ["**Nested cross-validation** has an outer loop that measures and an inner loop that chooses the settings. It gives an honest score for the whole procedure, including the choosing, at the price of 25 or more training runs per setting.", "**The rounds are not independent.** Any two of them share most of their training data. So the scatter of the fold scores does not give an exact error bar. Treat it as a hint."],
  },
  {
    slug: "data-leakage", title: "Data leakage", chapter, minutes: 10, also: ["leakage", "target leakage", "train test contamination", "data snooping", "too good to be true", "feature leakage"],
    summary: "When a model gets a peek at the answers during training or testing, and looks better than it is.",
    idea: {
      what: "Data leakage means that information reaches the model which it will not have in real use. The test then looks great, because the model has seen part of the answer. In real use, the information is missing, and the model fails.",
      problem: "A bank trains a model to predict who will not pay back a loan. It scores 99%. Everybody is thrilled until somebody notices the column “number of reminders sent”. Reminders are sent only after somebody has stopped paying. For a new customer, this column is always 0.",
      example: {
        say: "Four old loans, and the rule that the model has learned: “no reminders means pays back”.",
        table: { head: ["Customer", "Income", "Reminders", "Paid back?", "Model says"], rows: [["Ana", "40,000", "0", "yes", "yes ✓"], ["Ben", "35,000", "3", "no", "no ✓"], ["Chitra", "60,000", "0", "yes", "yes ✓"], ["Dev", "55,000", "2", "no", "no ✓"]] },
        then: "Four out of four. But on the day somebody asks for a loan, nobody has sent a reminder yet, so the model says “pays back” to everyone. It has learned nothing about who pays.",
      },
      words: [
        { term: "Target leakage", means: "a feature that contains the answer, or was written down after the answer was known." },
        { term: "Contamination", means: "test rows, or facts worked out from them, were used in training." },
        { term: "Real use (production)", means: "the moment at which the model has to answer. Only what is known then may be used." },
      ],
    },
    intuition: ["You practise for a quiz with a friend who, without noticing, nods when you are right. You get every question. On the day of the quiz, nobody nods. You never knew the answers, but you had learned to watch the friend."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Known before", s: "income, age", tone: "goal" }, { t: "The moment you decide", s: "draw a line here" }, { t: "Known after", s: "reminders, diagnosis code", tone: "neg" }] }, say: "Ask of every column: was it known at the moment of the decision? If not, it has to go." },
    ],
    bench: "A trap on purpose: none of the measurements has anything to do with the illness, so the honest result is a coin toss. Orange is the score in your own test, blue is the score with new patients.",
    experiments: [
      { try: "Test without a leak.", set: { leak: "none", n: 60, columns: 200 }, see: "52% in the test and 50% with new patients. Nothing was learned, and the test says so." },
      { try: "Choose the ten best of 200 columns first, and split afterwards.", set: { leak: "choose", n: 60, columns: 200 }, see: "The test says 79%. In real use it is 50%. The columns were chosen with the help of the test rows, so they fit those rows by luck." },
      { try: "Take only ten columns.", set: { leak: "choose", n: 60, columns: 10 }, see: "Nothing is left to choose, and the illusion is gone: 50%. The more columns you search, the more luck you find." },
      { try: "Let each patient appear twice, on both sides.", set: { leak: "twice", n: 60, columns: 200 }, see: "83% in the test. The model recognises the person and repeats the diagnosis. New patients get a coin toss." },
      { try: "Add a column that is filled in after the diagnosis.", set: { leak: "later", n: 60, columns: 200 }, see: "100% in the test, 49% in real use. A perfect score is a reason to be suspicious, not to celebrate." },
    ],
    hood: [
      "**1. Name the moment.** When exactly will the model be asked? At the application, at admission, at midnight?",
      "**2. Go through every column.** When is it filled in, and by whom? Anything written later is out, and so is anything that is updated later.",
      "**3. Split first.** Do everything else afterwards: filling gaps, scaling, choosing columns, balancing classes.",
      "**4. Learn each step from the training part only.** Apply it to the other parts without learning anything new. A pipeline does this for you.",
      "**5. Keep together what belongs together:** the same person, the same photo in two sizes, sentences from the same article.",
      "**6. Be suspicious of good news.** Look at the most important feature. If it explains nearly everything, ask how that can be.",
      "**7. Rehearse real use.** Let the model run quietly for a week on fresh cases, and compare.",
    ],
    maths: [
      { say: "Why choosing among many columns invents results: a useless column has a small chance to look good by luck, and you have many of them.", tex: "P(\\text{at least one looks good}) = 1 - (1-\\alpha)^m", where: [["\\alpha", "the chance that one useless column looks good"], ["m", "the number of columns"]] },
      { say: "With 200 useless columns and a chance of 5% each, about 10 look good, and it is practically certain that at least one does:", tex: "200 \\times 0.05 = 10, \\qquad 1 - 0.95^{200} = 0.99996" },
      { say: "A feature is allowed only if it was known in time:", tex: "t_{\\text{feature}} \\le t_{\\text{decision}} < t_{\\text{answer}}", where: [["t", "the moment at which something is known"]] },
    ],
    code: "from sklearn.feature_selection import SelectKBest\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.model_selection import cross_val_score\nfrom sklearn.pipeline import make_pipeline\n\n# Wrong: the columns are chosen with the help of all rows\nX_best = SelectKBest(k=10).fit_transform(X, y)\ncross_val_score(LogisticRegression(), X_best, y)         # far too good\n\n# Right: choosing is part of the model and is done again in each round\nmodel = make_pipeline(SelectKBest(k=10), LogisticRegression())\ncross_val_score(model, X, y)                             # honest",
    detail: {
      use: ["Go through the steps above before you believe any result, above all a surprisingly good one.", "Use pipelines from the start, also for quick tries.", "Ask the people who enter the data when each column is filled in."],
      avoid: ["Do not drop a column only because it is strong. Some things really predict well. Check when it is known.", "Do not rely on the test score alone to find leaks. The leak is in the test as well."],
      mistakes: [
        { see: "The score is far better than anything published before.", fix: "Assume a leak until you have shown that there is none. Remove the strongest feature and see what happens." },
        { see: "Cross-validation is excellent, and the first week in use is a disaster.", fix: "Compare the features of real cases with those in training. One of them is probably empty or different." },
        { see: "A model finds illness in X-rays, but only in one hospital.", fix: "It read the mark of the machine for very ill patients, not the lungs. Test on data from another hospital." },
      ],
    },
    practice: ["Leaks are common even among experts. A review by researchers in Princeton found leakage in hundreds of published studies from many different fields. Language models have their own version: if the questions of a benchmark were on the web, the model may have read the answers during training."],
    quiz: [
      { q: "You predict whether a patient will be admitted. Which column leaks?", options: ["Age of the patient on arrival", "Ward number", "Temperature on arrival at hospital"], answer: 1, why: "Only admitted patients have a ward. The column is filled in after the event that you want to predict." },
      { q: "In which order?", options: ["Fill gaps, scale everything, then split it", "Split first, then fill and scale from training part", "Scale first, split, then fill the gaps"], answer: 1, why: "Everything that is learned from data, even an average, must come from the training part alone." },
    ],
    deeper: ["**Duplicates are the quiet kind.** Photos from the same series, reposted texts, one customer with two accounts. Look for near-copies, for example by comparing embeddings, before you split.", "**Leakage in features that are updated.** The column “late deliveries of this shop” holds today's number. For an order from March you need the number as it was in March. The operations course shows how a feature store solves this."],
  },
  {
    slug: "hyperparameter-tuning", title: "Tuning settings (hyperparameters)", chapter, minutes: 10, also: ["hyperparameter tuning", "grid search", "random search", "bayesian optimization", "hyperparameter", "successive halving", "hyperband", "optuna", "automl"],
    summary: "Find good values for the settings that a model cannot learn by itself.",
    idea: {
      what: "Tuning means trying different values for the settings of a model and keeping those with the best validation score. Such settings are called **hyperparameters**. You choose them before training, because training itself cannot find them.",
      problem: "A model learns its weights from the data. But somebody must decide how fast it learns, how flexible it may be, or how many neighbours it asks. The training data cannot answer this: it would always vote for the most flexible model, because that one remembers best.",
      example: {
        say: "A model judges a new case by its nearest neighbours. How many should it ask? We try several numbers. It learns from 100 examples and is checked on 200 others.",
        table: { head: ["Neighbours", "Right on training data", "Right on validation data"], rows: [["1", "100%", "79%"], ["5", "87%", "87%"], ["25", "84%", "83%"], ["75", "80%", "79%"]] },
        then: "With 1 neighbour, the model just remembers, and the training score is perfect. With 75 of 100, nearly everybody votes on everything. The validation score is best at 5, so 5 is your choice. On fresh test data, this model gets 83%.",
      },
      words: [
        { term: "Parameter", means: "a number that is learned from the data, such as a weight." },
        { term: "Hyperparameter", means: "a setting that you choose, such as the learning rate or the depth of a tree." },
        { term: "Grid search", means: "try every combination of a few fixed values." },
        { term: "Random search", means: "try random combinations. With the same work, it tests more different values of each setting." },
      ],
    },
    intuition: ["A radio plays a station badly, and there are two knobs. One is the tuning, and the other is hardly connected. If you try three positions of each, you make nine attempts, but you hear only three different tunings. If you turn both at random nine times, you hear nine. You did not know in advance which knob matters, and this way you did not need to."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Pick settings" }, { t: "Train", s: "on the training data", tone: "neg" }, { t: "Score", s: "on the validation data", tone: "pos" }, { t: "Keep the best", tone: "goal" }], back: "again, with other settings" }, say: "Learning happens inside the second box. Tuning is the loop around it, and it costs one full training run per round." },
    ],
    bench: "Each dot is one trained model, a support vector machine with two settings. Both run over many powers of ten. The number at the dot is its validation score.",
    experiments: [
      { try: "Try a grid of 2 by 2.", set: { how: "grid", side: 2, seed: 1, map: false }, see: "Four models, but only two values of each setting. The best one reaches 84.2%." },
      { try: "Place the four tries at random.", set: { how: "random", side: 2, seed: 1, map: false }, see: "90.8% with the same work. This draw was lucky. Move “Other random places”: over 12 draws, the average is 88%, which is still more than the grid gets." },
      { try: "Look at the whole map.", set: { how: "random", side: 2, seed: 1, map: true }, see: "324 models are trained to draw it. Good settings (orange) lie in a broad band. It matters much more to hit the right power of ten than the exact number." },
      { try: "Take a grid of 6 by 6.", set: { how: "grid", side: 6, seed: 1, map: true }, see: "36 models, and the best is 90.8% again. On the test set, the winner gets only 86.3%. The validation score of a winner is always a little too good." },
    ],
    hood: [
      "**1. List the settings that matter.** For boosted trees: rate, depth, number of trees. For networks: the learning rate first, then the rest.",
      "**2. Give each a range.** Use powers of ten for learning rates and penalties: 0.001, 0.01, 0.1. The step from 0.001 to 0.01 matters as much as the one from 0.1 to 1.",
      "**3. Draw random combinations,** for example 30, train each and note its validation score.",
      "**4. Zoom in.** Look where the good ones lie, narrow the ranges and draw again. If the best value is at the edge of a range, extend the range.",
      "**5. Give up early on hopeless ones.** Start many with little training, keep the best half, train them longer, and repeat. This is called successive halving, and it saves most of the work.",
      "**6. Measure the winner once** on the test set.",
      "**The cost** is tries × training time. If one training run takes an hour, 30 tries take more than a day. So look at the data and the features first. They often bring more.",
    ],
    maths: [
      { say: "Tuning is a search around the training. The inner line learns the weights, and the outer one chooses the settings:", tex: "\\lambda^* = \\arg\\min_{\\lambda}\\ L_{\\text{val}}\\big(\\mathbf{w}^*(\\lambda)\\big), \\qquad \\mathbf{w}^*(\\lambda) = \\arg\\min_{\\mathbf{w}} L_{\\text{train}}(\\mathbf{w};\\lambda)", where: [["\\lambda", "the hyperparameters (lambda)"], ["\\mathbf{w}^*(\\lambda)", "the weights that training finds with these settings"], ["L_{\\text{val}}", "the loss on the validation data"]] },
      { say: "A grid grows very fast. With $v$ values for each of $d$ settings you need:", tex: "v^d: \\qquad 5^2 = 25, \\quad 5^4 = 625", where: [["v", "values per setting"], ["d", "number of settings"]] },
      { say: "Random tries do not depend on $d$. If 5% of all combinations are good enough, 59 random tries hit at least one of them with a chance of 95%:", tex: "1 - 0.95^{59} = 0.95" },
    ],
    code: "from scipy.stats import loguniform\nfrom sklearn.model_selection import RandomizedSearchCV\nfrom sklearn.svm import SVC\n\nsearch = RandomizedSearchCV(\n    SVC(),\n    {\"C\": loguniform(1e-2, 1e4), \"gamma\": loguniform(1e-2, 1e3)},   # powers of ten\n    n_iter=30, cv=5, random_state=0,\n)\nsearch.fit(X_train, y_train)\nprint(search.best_params_, search.best_score_)\nprint(search.score(X_test, y_test))       # once, at the end",
    detail: {
      use: ["The first simple version works, and you want to get the last few points.", "You compare two kinds of model. Give both the same amount of tuning, or the comparison is unfair.", "Random search: whenever there are more than two settings."],
      avoid: ["As a first step. Default settings are often fine, and better data helps more.", "On a tiny validation set. You would be choosing noise.", "A fine grid around a value. Differences of 0.1 points are usually luck."],
      mistakes: [
        { see: "The winner is worse on the test set than on validation.", fix: "That is normal, and it is more marked the more settings you tried. Report the test number." },
        { see: "The best value is always the largest one you allowed.", fix: "The range is too small. Extend it." },
        { see: "Every value gives about the same score.", fix: "Either this setting does not matter, or you tried 1, 2 and 3 where 0.01, 1 and 100 were needed." },
      ],
      compare: { head: ["Method", "How it picks the next try", "Good for"], rows: [["Grid", "every combination", "one or two settings"], ["Random", "at random", "the usual start"], ["Successive halving", "random, and the weak ones stop early", "slow training"], ["Bayesian optimization", "where earlier results promise most", "few, very expensive tries"]] },
    },
    practice: ["Libraries such as Optuna or Ray Tune run the search on many machines and stop the hopeless tries. For very large language models, nobody can afford to try. Teams tune small versions and use rules that say how the best settings shift with size."],
    quiz: [
      { q: "Which of these is a hyperparameter?", options: ["The slope of a fitted line", "The learning rate", "The weight of a feature"], answer: 1, why: "You set it before training. The other two are learned from the data." },
      { q: "Why not choose the settings by the training score?", options: ["It would always prefer the most flexible model", "It is too slow to compute each time", "Training scores are always exactly equal"], answer: 0, why: "A model that remembers every example has a perfect training score and is useless on new ones." },
    ],
    deeper: ["**Bayesian optimization** builds a small model of the score itself: which settings are probably good, and where is the uncertainty still large? It then tries the most promising place. It pays off when a single run costs a lot.", "**Early stopping is a free kind of tuning.** The number of training steps is a hyperparameter as well. If you watch the validation score during training, one run tests all values of it."],
  },
];
