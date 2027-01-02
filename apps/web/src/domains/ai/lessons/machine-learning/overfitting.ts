import type { Lesson } from "../../../types.ts";

const chapter = "Overfitting (learning by heart)";

export const OVERFITTING: Lesson[] = [
  {
    slug: "overfitting", title: "Overfitting and underfitting", chapter, minutes: 11, also: ["underfitting", "generalization", "model complexity", "generalisation gap", "early stopping", "double descent", "learning curve"],
    summary: "When a model learns the examples by heart, or is too simple to learn them.",
    idea: {
      what: "Overfitting means that a model has learned its examples too exactly, with all their accidents, and does badly on new ones. **Underfitting** is the opposite: the model is too simple to follow the pattern, and does badly on both.",
      problem: "You give a model more and more freedom, and its error on the training data gets smaller and smaller. That looks like progress. But from some point on, it no longer learns the pattern, only the luck in these particular examples. On new data it gets worse, and the training error does not tell you.",
      example: {
        say: "Three known points: (1, 1), (2, 3) and (3, 2). One model is a straight line, y = 1 + 0.5x. The other is a curve that goes exactly through all three. Then a fourth point turns up at x = 4, with the value 3.5.",
        table: { head: ["x", "Real value", "Line says", "Line is off by", "Curve says", "Curve is off by"], rows: [["1", "1", "1.5", "0.5", "1", "0"], ["2", "3", "2", "1", "3", "0"], ["3", "2", "2.5", "0.5", "2", "0"], ["4 (new)", "3.5", "3", "0.5", "−2", "5.5"]] },
        then: "On the known points the curve is perfect and the line is not. On the new point the line is off by 0.5 and the curve by 5.5. The curve has bent itself around accidents.",
      },
      words: [
        { term: "Noise", means: "the part of the data that is accident and will not repeat." },
        { term: "Flexibility (capacity)", means: "how many different shapes a model can take. More parameters usually mean more of it." },
        { term: "Generalisation gap", means: "error on new data minus error on known data. A large gap is the sign of overfitting." },
        { term: "Early stopping", means: "ending the training when the error on validation data starts to rise." },
      ],
    },
    intuition: ["One student understands the method. Another memorises every past question with its answer. On old questions, the second one does better. In the exam, with new questions, that student is lost."],
    picture: [
      { d: { kind: "curve", x: [1, 10], y: [0, 1], xName: "freedom", yName: "error", lines: [{ f: (x) => 0.9 * Math.exp(-0.5 * (x - 1)) + 0.03, name: "on seen data", tone: "pos" }, { f: (x) => 0.75 * Math.exp(-0.75 * (x - 1)) + 0.2 + 0.008 * (x - 1) ** 2, name: "on new data", tone: "neg" }] }, say: "The error on seen data only ever goes down. The error on new data goes down and then turns up again. You want the bottom of the blue curve." },
    ],
    bench: "Orange points are what the curve is fitted to. Change how flexible it may be.",
    experiments: [
      { try: "Start with a straight line.", set: { degree: 1, n: 14, noise: 0.3, hidden: true }, see: "Too stiff. It misses the pattern in the points it has seen, and in new ones alike." },
      { try: "Now go to degree 12, and show the new points.", set: { degree: 12, n: 14, noise: 0.3, hidden: false }, see: "Almost no error on the orange points. In between, the curve does things nobody would believe, and the blue points show it." },
      { try: "Keep degree 12, but give it 80 points.", set: { degree: 12, n: 80, noise: 0.3, hidden: false }, see: "The same flexible curve now behaves. There are too many points to memorise. **More data is the best cure for overfitting.**" },
    ],
    hood: [
      "**1. Always look at two errors:** on the training data and on validation data.",
      "**2. Both high?** Underfitting. Take a more flexible model, better features, or train longer.",
      "**3. Training low, validation high?** Overfitting. Go to step 5.",
      "**4. Both low and close together?** Good. Stop here.",
      "**5. Get more data,** if you can. It is the best cure, because more examples are harder to learn by heart.",
      "**6. Hold the model back.** Punish large weights (regularization), limit the depth of trees, stop early, or choose a simpler model.",
      "**7. Average several models.** Their accidents differ and cancel out.",
      "**What does an overfitted curve look like inside?** It has enormous weights with opposite signs, which cancel at the known points and nowhere else. That is why punishing large weights helps.",
    ],
    maths: [
      { say: "On the bench, the model is a polynomial. The degree $d$ sets its freedom:", tex: "\\hat y = w_0 + w_1x + w_2x^2 + \\dots + w_dx^d", where: [["d", "the degree. The curve can turn at most $d-1$ times"], ["w_0,\\dots,w_d", "the weights"]] },
      { say: "We minimise the error on the data we have. What we want is a small error on data we do not have:", tex: "\\text{gap} = L_{\\text{new}} - L_{\\text{train}}", where: [["L_{\\text{new}}", "the loss on new data"], ["L_{\\text{train}}", "the loss on the training data"]] },
      { say: "Once a curve has as many weights as there are points, it can pass through all of them, whatever they are:", tex: "d+1 \\ge n \\ \\Rightarrow\\ L_{\\text{train}} = 0", where: [["n", "the number of training examples"]] },
      { say: "In the example, three weights meet three points exactly:", tex: "\\hat y = -4 + 6.5x - 1.5x^2, \\qquad \\hat y(4) = -4 + 26 - 24 = -2" },
    ],
    code: "import numpy as np\n\nx, y = np.array([1, 2, 3]), np.array([1, 3, 2])\nfor degree in (1, 2):\n    w = np.polyfit(x, y, degree)\n    known = np.abs(np.polyval(w, x) - y).mean()\n    new   = abs(np.polyval(w, 4) - 3.5)\n    print(degree, round(known, 2), round(new, 2))\n# 1  0.67  0.5\n# 2  0.0   5.5",
    detail: {
      use: ["Check for it with every model, without exception.", "Draw both errors during training. The moment when they part is easy to see.", "When a flexible model disappoints, compare it with a simple one on the same validation data."],
      avoid: ["Do not answer underfitting with more data. The model cannot even use what it has.", "Do not call every gap overfitting. A small gap is normal. What counts is whether the validation error could be lower."],
      mistakes: [
        { see: "Training error 0%, validation error 25%.", fix: "Overfitting. More data, more regularization, or a simpler model. Also check that no example is in both sets." },
        { see: "Training error 24%, validation error 25%.", fix: "Underfitting. Look at the mistakes: is there a feature that would help you decide? The model needs it too." },
        { see: "The validation error falls at first and then rises.", fix: "Keep the weights from the lowest point. This is early stopping." },
      ],
    },
    practice: ["In real training you plot both errors as training goes on. When the validation error stops falling and starts to rise, you stop. That is **early stopping**, and it is the cheapest protection there is."],
    quiz: [
      { q: "Training error 2%, validation error 19%. What is wrong?", options: ["Underfitting the training data", "Overfitting the training data", "Neither; such gaps are normal"], answer: 1, why: "A big gap between seen and unseen data. Try more data, regularization or a simpler model." },
      { q: "Training error 18%, validation error 19%. What helps?", options: ["More data of the same kind as before", "A more capable model, or better features", "A smaller model with fewer features"], answer: 1, why: "It cannot even fit what it has seen. More of the same would not help." },
    ],
    deeper: ["Modern networks have far more parameters than training examples, can memorise everything, and generalise well anyway. If you keep increasing the size past the point of perfect memorisation, the error on new data often comes down a second time. This is called **double descent**. One explanation: among the many models that fit perfectly, gradient descent tends to find a smooth one."],
  },
  {
    slug: "bias-variance", title: "Bias and variance", chapter, minutes: 10, also: ["bias variance tradeoff", "bias-variance decomposition", "noise", "irreducible error"],
    summary: "Two reasons why a model is wrong: too simple, or too sensitive to its examples.",
    idea: {
      what: "Bias is the error that a model makes in the same way every time, because it is too simple. **Variance** is the error that changes with every new set of training data, because the model reacts to accidents. Together with noise, they make up the whole error.",
      problem: "Your model is wrong, and you want to know what to do. Collect more data? Take a stronger model? The two cures are opposite, and the wrong one costs months. Bias and variance tell you which one you need.",
      example: {
        say: "The right answer is 10. Two models are each trained four times, every time on other examples, and make a prediction.",
        table: { head: ["Model", "Four predictions", "Mean", "Off on average (bias)", "Variance", "Mean squared error"], rows: [["A, stiff", "7, 7, 8, 6", "7", "−3", "0.5", "9 + 0.5 = 9.5"], ["B, flexible", "6, 14, 12, 8", "10", "0", "10", "0 + 10 = 10"]] },
        then: "Both are about equally wrong, for different reasons. A is always too low, and more examples will not change that. B is right on average, but each single model is far off. More examples, or the average of several B models, would help.",
      },
      words: [
        { term: "Bias", means: "the average prediction minus the truth. It is what stays wrong however often you train." },
        { term: "Variance", means: "how much the predictions scatter from one training to the next." },
        { term: "Noise", means: "the part of the answer that is not in your features. No model can remove it." },
        { term: "Trade-off", means: "more flexibility usually lowers bias and raises variance." },
      ],
    },
    intuition: ["Two archers shoot at a target. One hits the same spot every time, a hand's width to the left. The other hits all over the target, though centred on the middle. Both miss, and they need different advice. The first should move the sight. The second needs a steadier hand."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Error on new data" }, { t: "Bias", s: "too stiff", tone: "pos" }, { t: "Variance", s: "too jumpy", tone: "neg" }, { t: "Noise", s: "nobody can fix it" }] }, say: "Every error on new data is made of these three. Making a model more flexible moves you from the first to the second." },
    ],
    bench: "Forty thin blue curves, each fitted to its own fresh sample. Orange is their average, the dashed line is the truth.",
    experiments: [
      { try: "Fit straight lines.", set: { degree: 1, n: 14, noise: 0.35 }, see: "The lines agree with one another, and all are wrong in the same places. Forty more samples would not help." },
      { try: "Fit degree 9.", set: { degree: 9, n: 14, noise: 0.35 }, see: "The orange average lies close to the truth in the middle, but no single curve does. And in real life you get only one of them." },
      { try: "Keep degree 9 and take 100 points per sample.", set: { degree: 9, n: 100, noise: 0.35 }, see: "Variance collapses. More data cures variance. It does nothing for bias." },
    ],
    hood: [
      "**1. In theory,** you would train the same model many times on fresh data. The bench does this 40 times.",
      "**2. In real life** you have one data set. So you read the two errors instead.",
      "**3. High error on the training data** means bias. The model cannot even follow what it has seen.",
      "**4. A low training error and a much higher validation error** mean variance.",
      "**5. Against bias:** a more flexible model, more or better features, less regularization, longer training.",
      "**6. Against variance:** more data, more regularization, a simpler model, or an average of several models.",
      "**7. Know the limit.** If people who see the same features also disagree in 5% of cases, no model will get below 5%.",
      "**Averaging is special:** it lowers variance and leaves bias alone. A random forest is built on this.",
    ],
    maths: [
      { say: "Imagine training on many different samples. For squared error, the expected error splits exactly into three parts:", tex: "\\mathbb{E}\\big[(y-\\hat f(x))^2\\big] = \\underbrace{(\\bar f(x)-f(x))^2}_{\\text{bias}^2} + \\underbrace{\\mathbb{E}\\big[(\\hat f(x)-\\bar f(x))^2\\big]}_{\\text{variance}} + \\underbrace{\\sigma^2}_{\\text{noise}}", where: [["f(x)", "the truth"], ["\\hat f(x)", "the prediction of one trained model"], ["\\bar f(x)", "the average prediction over many trainings"], ["\\sigma^2", "the variance of the noise in the answers"], ["\\mathbb{E}", "the average over all trainings"]] },
      { say: "Model A from the example, without noise:", tex: "(7-10)^2 + \\frac{0^2+0^2+1^2+1^2}{4} = 9 + 0.5 = 9.5" },
      { say: "Averaging $B$ independent models divides the variance and leaves the bias:", tex: "\\text{bias}^2 + \\frac{\\text{variance}}{B}", where: [["B", "the number of models"]] },
    ],
    code: "import numpy as np\n\ntruth = 10\nfor name, p in {\"stiff\": [7, 7, 8, 6], \"flexible\": [6, 14, 12, 8]}.items():\n    p = np.array(p)\n    bias, variance = p.mean() - truth, p.var()\n    print(name, bias, variance, bias ** 2 + variance, ((p - truth) ** 2).mean())\n# stiff    -3.0  0.5   9.5   9.5\n# flexible  0.0  10.0  10.0  10.0",
    detail: {
      use: ["To decide what to do next, before you spend money on data or machines.", "To understand why some methods are combined: forests average shaky trees, boosting repairs stiff ones."],
      avoid: ["Do not try to compute both parts for a real project. Reading the training and validation errors is enough.", "Do not treat the trade-off as a law of nature. More data lowers variance without adding bias, and very large networks often have little of both."],
      mistakes: [
        { see: "You doubled the data, and nothing improved.", fix: "The problem was bias. Use a stronger model or better features." },
        { see: "You took a larger model, and it got worse.", fix: "The problem was variance. Go back, or add regularization and data." },
      ],
      compare: { head: ["", "Bias is high", "Variance is high"], rows: [["Training error", "high", "low"], ["Validation error", "high, close to it", "much higher"], ["Retrain on other data", "nearly the same model", "a quite different model"], ["What helps", "more flexibility", "more data, averaging, a penalty"]] },
    },
    practice: ["This gives you a diagnosis. High error on training data as well: bias, so use a stronger model. Low on training and high on new data: variance, so use more data, more regularization or an average of several models."],
    quiz: [
      { q: "You average ten models that make independent mistakes. What shrinks?", options: ["Bias, the shared mistake", "Variance, the wobble", "Noise in the answers"], answer: 1, why: "Independent wobbles cancel. A mistake that all ten share stays." },
      { q: "Can any model beat the noise term?", options: ["Yes, with enough data and a big model", "No, not with these features", "Yes, if the model memorises the data"], answer: 1, why: "It is the part of the answer that your features do not contain. Only better features can help." },
    ],
    deeper: ["The formula is exact for squared error. For yes-or-no decisions the two parts interact in odd ways: more variance can even help, if it pushes some wrong answers over the line. And for very large networks, variance can fall again as they grow, which is another view of double descent."],
  },
  {
    slug: "regularization", title: "Regularization: ridge and lasso", chapter, minutes: 12, also: ["ridge", "lasso", "l1", "l2", "weight decay", "penalty", "sparsity", "elastic net", "shrinkage"],
    summary: "Keep a model simple by making large weights cost something.",
    idea: {
      what: "Regularization is a way to hold a model back from learning by heart. The most common form adds a price for large weights to the loss. The model then has to be right **and** keep its weights small. **Ridge** and **lasso** are two ways to set the price.",
      problem: "A flexible curve through 14 points swings wildly, because nothing stops it from using huge weights. You do not want to give up the flexibility, since you may need it. You want the model to use it only where it pays off.",
      example: {
        say: "Two models with two weights each. A fits the data better, but needs large weights. The price is λ times the sum of the squared weights.",
        table: { head: ["Model", "Error", "Weights", "Sum of squares", "Total at λ = 0", "Total at λ = 0.1"], rows: [["A", "2.0", "5 and −4", "25 + 16 = 41", "2.0", "2.0 + 4.1 = 6.1"], ["B", "2.5", "1 and 1", "1 + 1 = 2", "2.5", "2.5 + 0.2 = 2.7"]] },
        then: "Without a price, A wins. With λ = 0.1, B wins clearly. B is a little less exact on the known data and much calmer, so it usually does better on new data.",
      },
      words: [
        { term: "Penalty", means: "the extra cost for large weights." },
        { term: "λ (lambda)", means: "how expensive large weights are. 0 means no penalty." },
        { term: "Ridge (L2)", means: "the penalty is the sum of the squared weights. All weights get smaller, none becomes exactly zero." },
        { term: "Lasso (L1)", means: "the penalty is the sum of the sizes. Weak weights become exactly zero, so the model chooses its features." },
      ],
    },
    intuition: ["You pack a suitcase, and every item costs a fee. You still take what you really need, and leave the third umbrella at home. With ridge, the fee grows with the weight of each item, so you take a lighter version of everything. With lasso, even the smallest item has a price from the first gram, so useless things stay behind entirely."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Mistakes on the data", tone: "neg" }, { t: "+" }, { t: "λ × size of the weights", tone: "pos" }, { t: "What we minimise", tone: "goal" }] }, say: "One dial, λ, says how much simplicity is worth compared with accuracy." },
      { d: { kind: "curve", x: [-2, 2], y: [0, 2.4], xName: "weight", yName: "price", lines: [{ f: (x) => x * x, name: "ridge", tone: "pos" }, { f: Math.abs, name: "lasso", tone: "neg" }] }, say: "Near zero, ridge charges almost nothing, so weights settle at small values. Lasso keeps charging right down to zero, so weak weights are pushed all the way there." },
    ],
    bench: "A curve of degree 12 through 14 points: far too flexible. Turn up the penalty.",
    experiments: [
      { try: "Start with almost no penalty.", set: { kind: "ridge", log: -9 }, see: "The wild curve from the overfitting lesson, with some very large weights." },
      { try: "Raise ridge to 0.001.", set: { kind: "ridge", log: -3 }, see: "Still degree 12, but calm. The error on seen points went up a little, and on new points it went down. That is the trade." },
      { try: "Switch to lasso at 0.01.", set: { kind: "lasso", log: -2 }, see: "Most weights are now exactly zero. Lasso has chosen which powers matter, so you can read the model." },
      { try: "Overdo it.", set: { kind: "ridge", log: 1 }, see: "The penalty outweighs the data and the curve goes flat. You have regularized your way back to underfitting." },
    ],
    hood: [
      "**1. Scale the features first.** The penalty treats all weights alike. A feature in kilometres needs a weight a thousand times as large as the same one in metres, and would pay far more.",
      "**2. Choose the kind.** Ridge if most features matter a little. Lasso if you expect that only a few matter.",
      "**3. Add the penalty** to the loss, and train as usual. The constant is not punished, since it only sets the height.",
      "**4. Try values for λ** that differ by a factor of about three, and keep the one with the best validation score. The training data cannot choose λ, because it would always vote for 0.",
      "**5. Look at the weights.** With lasso, the ones that are left tell you which features the model needs.",
      "**In networks** the ridge penalty is called **weight decay**: in each step, every weight shrinks by a tiny percentage.",
      "**Other ways to hold back a model:** early stopping, dropout, changing the training pictures a little (data augmentation). They all make learning by heart harder.",
    ],
    maths: [
      { say: "Ridge, also known as L2:", tex: "L = \\text{MSE} + \\lambda\\sum_j w_j^2", where: [["\\text{MSE}", "the mean squared error on the data"], ["\\lambda", "the strength of the penalty"], ["w_j", "weight number $j$"]] },
      { say: "Lasso, or L1:", tex: "L = \\text{MSE} + \\lambda\\sum_j |w_j|" },
      { say: "In a gradient step, ridge shrinks every weight by a small percentage. Hence the name weight decay:", tex: "w \\leftarrow (1-2\\eta\\lambda)\\,w - \\eta\\,\\frac{\\partial\\,\\text{MSE}}{\\partial w}", where: [["\\eta", "the learning rate"]] },
      { say: "Why does lasso reach zero and ridge not? Look at the push towards zero. For ridge it fades as the weight gets small, and for lasso it stays the same:", tex: "\\frac{d}{dw}\\,w^2 = 2w \\qquad \\frac{d}{dw}\\,|w| = \\pm 1" },
    ],
    code: "from sklearn.linear_model import Lasso, LassoCV, Ridge\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\n\nmake_pipeline(StandardScaler(), Ridge(alpha=1.0)).fit(X, y)     # alpha is lambda\nmake_pipeline(StandardScaler(), Lasso(alpha=0.1)).fit(X, y)\nmake_pipeline(StandardScaler(), LassoCV(cv=5)).fit(X, y)        # chooses alpha itself\n\n# In deep learning it is part of the optimizer\n# torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=0.01)",
    detail: {
      use: ["The model does well on known data and worse on new data.", "There are many features compared with the number of rows.", "Several features say nearly the same. Ridge shares the weight among them and becomes stable."],
      avoid: ["The model underfits already. A penalty makes it worse.", "You want to read the exact size of an effect. The penalty pulls every weight towards zero on purpose."],
      mistakes: [
        { see: "The curve becomes flat and the model predicts the mean for everything.", fix: "λ is too large. Lower it by a factor of ten." },
        { see: "Lasso picks other features each time you train.", fix: "Some features are nearly the same, and lasso keeps one of them more or less by chance. Use elastic net, which keeps or drops them together." },
        { see: "One feature is punished much more than the others.", fix: "Its unit makes its weight large. Scale the features first." },
      ],
      compare: { head: ["", "Ridge (L2)", "Lasso (L1)", "Elastic net"], rows: [["Penalty", "squared weights", "sizes of the weights", "a mix of both"], ["Weights of exactly zero", "no", "yes", "yes"], ["Features that are nearly alike", "share the weight", "keeps one by chance", "keeps them together"], ["Good for", "many small effects", "a few strong effects", "groups of features"]] },
    },
    practice: ["Geneticists use lasso to pick a handful of genes out of twenty thousand. Practically every large language model is trained with weight decay. Dropout, data augmentation and early stopping are regularization too: anything that stops the model from memorising."],
    quiz: [
      { q: "You have 5,000 features and suspect that about 20 matter. Which penalty?", options: ["Ridge, which shrinks all weights", "Lasso, which sets many to zero", "Neither penalty can drop features"], answer: 1, why: "Lasso sets the useless ones to exactly zero." },
      { q: "How do you choose λ?", options: ["By the training error alone", "By the validation error", "It is always 0.01 in practice"], answer: 1, why: "The training error always prefers λ = 0." },
    ],
    deeper: [
      "Both penalties are beliefs in disguise. Ridge is what you get if you believed, before seeing any data, that weights follow a bell curve around zero. Lasso corresponds to a sharp peak at zero with heavier tails: “probably nothing, but if something, then maybe a lot”. Regularized fitting finds the most probable weights given both the belief and the data.",
      "If several features say the same, lasso keeps one of them, more or less by chance. **Elastic net** mixes both penalties and keeps or drops them together. The strength $\\lambda$ cannot be learned from the training data, which would always choose zero. It is chosen on the validation set, by trying values that each differ by a factor of about three.",
    ],
  },
];
