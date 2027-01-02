import type { Lesson } from "../../../types.ts";

const chapter = "Classification (predicting a category)";
const sig = (z: number) => 1 / (1 + Math.exp(-z));

export const CLASSIFICATION: Lesson[] = [
  {
    slug: "logistic-regression", title: "Logistic regression", chapter, minutes: 12, also: ["classification", "sigmoid", "cross entropy", "decision boundary", "threshold", "log loss", "logit", "odds", "binary classification"],
    summary: "Predict the chance of a yes or a no.",
    idea: {
      what: "Logistic regression is a model for questions with the answer yes or no. It works out a score with a straight line and then squeezes the score into a chance between 0% and 100%. Despite its name, it does not predict a number, but a category.",
      problem: "Will this student pass? The answers in your data are only 0 (failed) and 1 (passed). A straight line through them would predict 140% for a diligent student and −20% for a lazy one. You want a chance that always makes sense.",
      example: {
        say: "A model has learned: score = 1.5 × hours of study − 6. The function that turns a score into a chance is called the **sigmoid**. A score of 0 becomes exactly 50%.",
        table: { head: ["Hours", "Score", "Chance to pass", "Decision at 50%"], rows: [["2", "1.5 × 2 − 6 = −3", "5%", "fail"], ["4", "1.5 × 4 − 6 = 0", "50%", "on the border"], ["5", "1.5 × 5 − 6 = 1.5", "82%", "pass"], ["6", "1.5 × 6 − 6 = 3", "95%", "pass"]] },
        then: "From 4 to 5 hours, the chance jumps by 32 points. From 5 to 6 it rises by only 13 more. The curve is steep in the middle and flat at the ends, so it never leaves the range from 0 to 100%.",
      },
      words: [
        { term: "Score (logit)", means: "the weighted sum before squeezing. It can be any number." },
        { term: "Sigmoid", means: "the S-shaped function that turns any score into a chance between 0 and 1." },
        { term: "Threshold", means: "the chance from which you say yes. 50% is common, but it is your decision." },
        { term: "Cross-entropy (log loss)", means: "the loss that is used here. It is small if a high chance was given to what really happened." },
      ],
    },
    intuition: ["Think of a dimmer for a lamp instead of a switch. Far to the left the light is off, far to the right it is fully on, and in the middle it changes quickly. The model turns the dimmer according to the evidence. You decide at which brightness you call the lamp “on”."],
    picture: [
      { d: { kind: "curve", x: [-6, 6], y: [0, 1], xName: "score", yName: "chance", lines: [{ f: sig, name: "sigmoid", tone: "goal" }], dots: [{ x: 0, y: 0.5, name: "score 0 means 50%" }] }, say: "The **sigmoid** squeezes any number into a chance." },
      { d: { kind: "bars", items: [{ t: "Said 90%, right", v: 0.105, note: "0.11", tone: "goal" }, { t: "Said 50%", v: 0.69, note: "0.69", tone: "plain" }, { t: "Said 10%, but it happened", v: 2.3, note: "2.30", tone: "pos" }] }, say: "**Cross-entropy** measures surprise. Being unsure costs a little. Being sure and wrong costs a lot." },
    ],
    bench: "Orange students passed, blue students failed. Shape the curve yourself, or let it learn.",
    experiments: [
      { try: "Let it learn from a poor start.", set: { w: 0.2, b: -0.2, cut: 0.5, playing: true }, see: "It moves the middle to where passes and fails overlap, then steepens until more steepness would make the exceptions too expensive." },
      { try: "Make the curve as steep as possible.", set: { w: 6, b: 0, cut: 0.5, playing: false }, see: "It gets about as many students right as before, but the average surprise is much worse. It is certain, and sometimes certainly wrong." },
      { try: "Say “pass” only above 90%.", set: { w: 1.2, b: 0, cut: 0.9, playing: false }, see: "The curve has not changed, only the decision. How sure you need to be depends on what a mistake costs, and that is your choice, not the model's." },
    ],
    hood: [
      "**1. Work out the score:** each feature times its weight, added up, plus a constant.",
      "**2. Squeeze it** with the sigmoid. The result is the chance of a yes.",
      "**3. Measure the surprise.** If the answer was yes, the loss is minus the logarithm of the chance you gave to yes. 90% costs 0.11, 50% costs 0.69 and 1% costs 4.6.",
      "**4. Improve the weights** with gradient descent. The gradient is simply (chance − answer) × feature.",
      "**5. Choose the threshold.** For a dangerous illness, you may want to raise the alarm at 5% already. This is a decision about costs, not about the model.",
      "**Where is the border?** It is where the score is 0. With two features, that is a straight line, and with more, a flat plane. So logistic regression separates classes with straight cuts only.",
      "**Why not squared error?** For a badly wrong answer the sigmoid is flat, so squared error would hardly learn from the worst mistakes. The logarithm cancels this flatness.",
    ],
    maths: [
      { say: "Score first, as in linear regression. Then squeeze:", tex: "p = \\sigma(wx+b), \\qquad \\sigma(z)=\\frac{1}{1+e^{-z}}", where: [["p", "the chance of a yes"], ["\\sigma", "the sigmoid (sigma)"], ["z", "the score"], ["e", "the number 2.718…"]] },
      { say: "For 5 hours in the example:", tex: "\\sigma(1.5) = \\frac{1}{1+e^{-1.5}} = \\frac{1}{1.22} = 0.82" },
      { say: "The loss is minus the logarithm of the chance that you gave to what really happened:", tex: "L = -\\big[y\\log p + (1-y)\\log(1-p)\\big]", where: [["y", "the answer: 1 for yes, 0 for no. One of the two parts is always zero"]] },
      { say: "The gradient is beautifully simple, the error times the input:", tex: "\\frac{\\partial L}{\\partial w} = (p-y)\\,x" },
    ],
    code: "import numpy as np\nfrom sklearn.linear_model import LogisticRegression\n\nhours  = np.array([[1], [2], [3], [4], [5], [6], [7]])\npassed = np.array([0, 0, 1, 0, 1, 1, 1])\n\nmodel = LogisticRegression().fit(hours, passed)\nmodel.predict_proba([[5]])[0, 1]      # the chance to pass with 5 hours\nmodel.predict([[5]])                  # [1]: yes, at a threshold of 50%",
    detail: {
      use: ["The question is yes or no, and you want a chance and not only a verdict.", "The decision has to be explained: each weight pushes in a clear direction.", "You need a quick first model, or have only a few hundred examples."],
      avoid: ["The classes cannot be separated by a straight cut, such as a ring around a centre. Add features, or use trees or a network.", "There are more than two classes. Softmax regression, the next lesson, extends it.", "Features are missing in many rows. Trees cope better."],
      mistakes: [
        { see: "The model says no to everybody and is right in 99% of cases.", fix: "Yes is rare. Lower the threshold, weigh the rare class more, and do not judge by accuracy." },
        { see: "The weights grow without end.", fix: "The classes can be separated perfectly, so steeper is always a little better. Add a penalty (regularization). Libraries do it by default." },
        { see: "The chances are too sure of themselves.", fix: "Check them: of all cases with 80%, about 80% should be yes. If not, they need calibrating." },
      ],
    },
    practice: ["Click prediction for ads, credit approval and medical risk scores often still use this model. It is fast, its probabilities are usually trustworthy, and a regulator can ask why it said no and get an answer."],
    quiz: [
      { q: "A model says 99% “no”, and the answer was yes. Roughly what does it cost?", options: ["0.01", "0.99", "4.6"], answer: 2, why: "−ln(0.01) ≈ 4.6. Had it said 99.99%, the cost would be 9.2. There is no upper limit." },
      { q: "With more than two classes, what replaces the sigmoid?", options: ["Several straight lines, one per class", "Softmax: scores turned into chances adding to 1", "A sigmoid repeated until classes separate"], answer: 1, why: "Softmax with two classes is exactly the sigmoid. A language model uses softmax over its whole vocabulary to choose the next word." },
    ],
    deeper: ["The score $wx+b$ has a meaning of its own: it is the logarithm of the **odds**, $\\log\\frac{p}{1-p}$. That is why raw scores are called **logits**. Adding 1 to a feature multiplies the odds by $e^w$, a sentence that appears in medical papers every day."],
  },
  {
    slug: "softmax-regression", title: "Softmax: more than two classes", chapter, minutes: 10, also: ["softmax regression", "multiclass", "multinomial", "one-vs-rest", "softmax", "temperature", "multinomial logistic regression", "argmax"],
    summary: "Turn a list of scores into chances that add up to 100%, one for each class.",
    idea: {
      what: "Softmax is a function that turns a list of scores into a list of chances that add up to 100%. With it, logistic regression can choose between any number of classes and not only between yes and no.",
      problem: "A photo shows an apple, a lemon or a plum. If you ask three separate yes-or-no models, you might get 80%, 70% and 60%. What is it now? You want one answer in which the three share 100%.",
      example: {
        say: "The model gives each fruit a score: apple 2, lemon 1, plum 0. Softmax does two things. It raises e (2.718) to the power of each score, which makes every number positive. Then it divides by the sum.",
        table: { head: ["Fruit", "Score", "e to the score", "Divided by the sum", "Chance"], rows: [["Apple", "2", "7.39", "7.39 ÷ 11.11", "67%"], ["Lemon", "1", "2.72", "2.72 ÷ 11.11", "24%"], ["Plum", "0", "1.00", "1.00 ÷ 11.11", "9%"]] },
        then: "The chances add up to 100%. The highest score wins, but the others keep a share. Each point of score makes a class 2.7 times as likely as the one below it.",
      },
      words: [
        { term: "Class", means: "one of the possible answers, such as apple." },
        { term: "Score (logit)", means: "any number, one for each class. Larger means more likely." },
        { term: "Softmax", means: "raise e to each score, then divide by the sum." },
        { term: "Temperature", means: "a number that the scores are divided by first. High makes the chances more equal, low makes the winner take all." },
      ],
    },
    intuition: ["Three singers divide the prize money by applause. Twice the applause does not mean twice the money here. The rule favours the loudest, but nobody goes home with nothing, and exactly the whole prize is given out. If one gets more, the others must get less."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Features" }, { t: "One score per class", s: "2, 1, 0", tone: "neg" }, { t: "Softmax", s: "e to the score, share of the sum", tone: "pos" }, { t: "Chances", s: "67%, 24%, 9%", tone: "goal" }] }, say: "Each class has its own weights and so its own score. The softmax lets them compete." },
      { d: { kind: "bars", items: [{ t: "Apple", v: 0.67, tone: "goal", note: "67%" }, { t: "Lemon", v: 0.24, tone: "pos", note: "24%" }, { t: "Plum", v: 0.09, tone: "neg", note: "9%" }] }, say: "The result is a full distribution, so you also see how sure the model is." },
    ],
    bench: "Fruits measured in two ways. The coloured areas show which class wins where. Drag the white fruit and watch its chances.",
    experiments: [
      { try: "Look at the model before it has learned.", set: { kinds: 3, spread: 0.18, rounds: 0, x: 0, y: 0.1 }, see: "All scores are 0, so each fruit gets 33.3%. This is the right answer for somebody who knows nothing." },
      { try: "Let it learn 200 steps.", set: { kinds: 3, spread: 0.18, rounds: 200, x: 0, y: 0.1 }, see: "98.8% of new fruits are right. The white fruit lies near the centre, where all three areas meet: 45%, 34% and 21%." },
      { try: "Move the fruit deep into the area of the apples.", set: { kinds: 3, spread: 0.18, rounds: 200, x: 0.6, y: 0.5 }, see: "Now the apple has 99.9%, and the others share the rest. Far from the borders, the model is sure." },
      { try: "Let the groups overlap.", set: { kinds: 3, spread: 0.4, rounds: 200, x: 0, y: 0.1 }, see: "Only 78% are right now, against 33% for guessing. More learning would not help, because fruits of different kinds have the same measurements." },
    ],
    hood: [
      "**1. Give each class its own weights.** With 3 classes and 2 features, that makes 3 × 2 weights and 3 constants.",
      "**2. Work out one score per class:** features times weights, added up.",
      "**3. Apply softmax** to get the chances.",
      "**4. Measure the loss:** minus the logarithm of the chance that the right class got. The other chances do not appear in it, but they count, because what they get is missing from the right one.",
      "**5. Improve.** The weights of the right class are pushed up, and those of all others down, each by the chance it was given.",
      "**6. Decide.** Usually the class with the highest chance wins. If the best chance is low, you can also hand the case to a person.",
      "**One practical detail.** e to the power of 1,000 is too large for a computer. So subtract the largest score from all of them first. The result is the same, since only differences matter.",
    ],
    maths: [
      { say: "The chance of class $k$ among $K$ classes:", tex: "p_k = \\frac{e^{z_k}}{\\sum_{j=1}^{K} e^{z_j}}", where: [["z_k", "the score of class $k$"], ["K", "the number of classes"], ["\\sum_j", "the sum over all classes"]] },
      { say: "The scores come from the features, with separate weights for each class:", tex: "z_k = \\mathbf{w}_k\\cdot\\mathbf{x} + b_k" },
      { say: "The loss for one example is the surprise at the right class. For the apple with 67%:", tex: "L = -\\ln p_{\\text{right}} = -\\ln 0.67 = 0.41", where: [["\\ln", "the natural logarithm"]] },
      { say: "Its slope for each score is again “chance minus truth”:", tex: "\\frac{\\partial L}{\\partial z_k} = p_k - y_k", where: [["y_k", "1 for the right class and 0 for all others"]] },
      { say: "With two classes, softmax is the sigmoid of the difference between the scores:", tex: "\\frac{e^{z_1}}{e^{z_1}+e^{z_2}} = \\sigma(z_1 - z_2)" },
    ],
    code: "import numpy as np\n\ndef softmax(z, temperature=1.0):\n    z = np.asarray(z) / temperature\n    e = np.exp(z - z.max())          # subtract the largest: safe, same result\n    return e / e.sum()\n\nprint(softmax([2, 1, 0]).round(2))                    # [0.67 0.24 0.09]\nprint(softmax([2, 1, 0], temperature=3).round(2))     # [0.45 0.32 0.23]\n\n# With a library, for three or more classes\n# LogisticRegression().fit(X, y).predict_proba(X_new)",
    detail: {
      use: ["Exactly one of several classes is right.", "You need chances that add up, for example to rank the answers.", "As the last layer of almost every network that classifies."],
      avoid: ["Several answers can be right at once: a photo with a dog and a cat. Use one sigmoid for each label instead.", "The classes have an order, such as 1 to 5 stars. Softmax does not know that 4 is close to 5.", "The right answer may be none of them. Add a class “other”, or softmax will share 100% among wrong ones."],
      mistakes: [
        { see: "A photo of a shoe is an apple with 97%.", fix: "Softmax compares only the classes it knows. A high chance means “more like an apple than like a lemon”, not “certainly an apple”." },
        { see: "Training is strangely slow or poor.", fix: "Many libraries expect raw scores and apply softmax inside the loss. If you apply it yourself as well, it happens twice." },
        { see: "The result is NaN.", fix: "A score was too large for the exponential function. Subtract the largest score first, or use the ready-made function." },
      ],
    },
    practice: ["A language model ends with a softmax over its whole vocabulary, often more than 100,000 classes. The next word is drawn from these chances. The setting called **temperature** divides the scores first: low for facts, higher for ideas. The same function also shares out attention inside the model."],
    quiz: [
      { q: "You add 5 to all scores. What happens to the chances?", options: ["They stay the same", "They all rise", "The largest one rises"], answer: 0, why: "All values e to the score grow by the same factor, and dividing by the sum cancels it. Only differences count." },
      { q: "A photo may contain several animals. What do you put at the end of the model?", options: ["Softmax over all animals at once", "One sigmoid question per animal", "The single most likely animal only"], answer: 1, why: "Softmax forces the animals to share 100%. Separate questions let several be true." },
    ],
    deeper: ["**One against the rest** is the older way: one yes-or-no model for each class, and the most confident one wins. It also works with models that know only two classes, such as support vector machines, but its chances need not add up.", "**Why “soft” max?** A hard maximum gives everything to the winner. Softmax comes close to that when the scores lie far apart, but it stays smooth. So it has a slope, and a model can learn through it."],
  },
  {
    slug: "naive-bayes", title: "Naive Bayes", chapter, minutes: 10, also: ["spam filter", "bag of words", "text classification", "laplace smoothing", "generative classifier", "bayes classifier", "gaussian naive bayes"],
    summary: "A simple classifier that adds up the evidence of each word, as in a spam filter.",
    idea: {
      what: "Naive Bayes is a classifier that treats every feature as a separate piece of evidence and multiplies the evidence together. For a message, the features are its words. It asks: in which class would I be more likely to see these words?",
      problem: "You want to sort messages into spam and normal mail. You have a few hundred sorted examples. You could count how often a whole message appeared in spam, but nearly every message is new. Single words come back all the time, so you count those.",
      example: {
        say: "You have 10 spam messages and 10 normal ones. “win” is in 6 of the spam messages and in 1 normal one. “lunch” is in 1 spam message and in 5 normal ones. A new message says “win lunch”.",
        table: { head: ["Evidence", "In spam", "In normal mail"], rows: [["“win”", "6 of 10 = 0.6", "1 of 10 = 0.1"], ["“lunch”", "1 of 10 = 0.1", "5 of 10 = 0.5"], ["Both, multiplied", "0.6 × 0.1 = 0.06", "0.1 × 0.5 = 0.05"], ["As shares of the sum", "0.06 ÷ 0.11 = 55%", "0.05 ÷ 0.11 = 45%"]] },
        then: "The two words pull in opposite directions, and spam wins narrowly with 55%. With “win” alone it would be 0.6 ÷ 0.7 = 86%. Training was nothing but counting.",
      },
      words: [
        { term: "Naive", means: "it treats every word as if it had nothing to do with the others. That is wrong, and it works well anyway." },
        { term: "Prior", means: "how common each class is before you look at the message." },
        { term: "Bag of words", means: "a text as a list of its words, without their order." },
        { term: "Smoothing", means: "giving every word a small extra count, so that a word never seen in a class does not rule that class out." },
      ],
    },
    intuition: ["A detective finds a muddy boot, a train ticket and a red scarf. Each clue points a little towards one of two suspects. The detective weighs the clues one by one and adds up, without asking whether two of them come from the same trip."],
    picture: [
      { d: { kind: "bars", items: [{ t: "win", v: 1.6, tone: "pos", note: "towards spam" }, { t: "free", v: 1.4, tone: "pos", note: "towards spam" }, { t: "lunch", v: -0.9, tone: "neg", note: "away from it" }] }, say: "Every word adds its own push. The sum decides." },
    ],
    bench: "A filter that has learned from 18 short messages. Type your own.",
    experiments: [
      { try: "Read a harmless invitation.", set: { text: "free lunch today", add: 1 }, see: "“free” pushes hard towards spam, and “lunch” only partly makes up for it. The filter leans the wrong way. It has read six “free” in spam, and three of those came from a single message." },
      { try: "Give words no extra count.", set: { text: "free lunch today", add: 0 }, see: "“lunch” never appeared in spam, so spam is now impossible, whatever the other words say. One missing word has the last word. On messages that it has not seen, the filter gets worse." },
      { try: "Give every word far too much.", set: { text: "win money now", add: 5 }, see: "The pushes shrink, since real counts hardly matter next to the extra ones. A little smoothing helps and a lot drowns the evidence." },
    ],
    hood: [
      "**1. Count.** For each class, count how often each word appears.",
      "**2. Add a little.** Give every word a small extra count, usually 1. Otherwise a single unseen word makes the whole product zero.",
      "**3. Turn counts into chances:** count of the word divided by all words of the class.",
      "**4. For a new message,** start with how common each class is, and multiply by the chance of each word.",
      "**5. In practice, add logarithms.** Many small chances multiplied become too small for the computer. Their logarithms can simply be added, and each word becomes a push in one direction.",
      "**6. Choose** the class with the larger result.",
      "**The verdict is usually right, the certainty is not.** Words that belong together, such as “click” and “here”, are counted as two separate clues. Do not take 99.9% literally.",
    ],
    maths: [
      { say: "Bayes' rule turns “how likely is this message in spam?” into “how likely is spam, given this message?”:", tex: "P(\\text{spam}\\mid w_1,\\dots,w_n) \\propto P(\\text{spam})\\,P(w_1,\\dots,w_n\\mid\\text{spam})", where: [["w_1,\\dots,w_n", "the words of the message"], ["\\propto", "“in proportion to”. The missing factor is the same for all classes"], ["\\mid", "“given”"]] },
      { say: "The naive step: pretend that the words are independent. Then one chance per word is enough:", tex: "P(w_1,\\dots,w_n\\mid\\text{spam}) \\approx \\prod_i P(w_i\\mid\\text{spam})", where: [["\\prod_i", "multiply over all words"]] },
      { say: "In logarithms, the verdict is a sum of pushes:", tex: "\\log\\frac{P(\\text{spam}\\mid w)}{P(\\text{fine}\\mid w)} = \\log\\frac{P(\\text{spam})}{P(\\text{fine})} + \\sum_i \\log\\frac{P(w_i\\mid\\text{spam})}{P(w_i\\mid\\text{fine})}" },
      { say: "With smoothing, no chance is ever exactly zero:", tex: "P(w\\mid\\text{spam}) = \\frac{\\text{count}(w) + a}{\\text{all words} + a\\,V}", where: [["a", "the extra count, usually 1"], ["V", "the number of different words"]] },
    ],
    code: `from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

model = make_pipeline(CountVectorizer(), MultinomialNB(alpha=1.0))
model.fit(messages, is_spam)
print(model.predict_proba(["free lunch today"]))`,
    detail: {
      use: ["Sorting short texts: spam, language, topic, kind of complaint.", "Few examples, or new ones that arrive all the time. Adding one only means counting on.", "You need a first result in minutes, to compare later models with."],
      avoid: ["You need chances that you can rely on. They are far too extreme.", "The order of the words matters: “not good” looks almost like “good”.", "The features are strongly linked. The same clue is then counted several times."],
      mistakes: [
        { see: "One unusual word decides everything.", fix: "Smoothing is missing or too small." },
        { see: "The filter was good last year and is poor now.", fix: "Senders of spam change their words. Keep counting new examples and let old ones fade." },
        { see: "Nearly everything is called spam.", fix: "Check the prior. If your examples are half spam, but only 5% of the real mail is, put in the real share." },
      ],
    },
    practice: ["It is still a sensible first try for sorting short texts: support tickets, languages, news topics. It needs little data and no graphics card, and it sets the mark that a larger model has to beat. For measured values instead of words, the **Gaussian** version fits one bell curve per feature and class."],
    quiz: [
      { q: "Why is it called “naive”?", options: ["It ignores how clues depend on each other", "It uses very few examples to learn from", "It cannot handle numbers, only words"], answer: 0, why: "Given the class, it treats every word as independent of all others." },
      { q: "What does smoothing prevent?", options: ["That a single unseen word rules out a class", "That the filter becomes too slow to use", "That rare words are counted twice over"], answer: 0, why: "Without it, one zero in the product wipes out all other evidence." },
    ],
    deeper: ["Naive Bayes models how each class **produces** its data, $P(x\\mid y)$, and turns that round. Such models are called **generative**. Logistic regression models the border directly, $P(y\\mid x)$, and is called **discriminative**. Both end in a weighted sum of the inputs. With few examples the generative one is often ahead, and with many the discriminative one overtakes it, because its weights may take into account that words go together."],
  },
];

