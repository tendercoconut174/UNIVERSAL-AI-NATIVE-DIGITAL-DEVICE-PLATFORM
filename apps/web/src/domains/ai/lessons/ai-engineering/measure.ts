import type { Lesson } from "../../../types.ts";

const chapter = "Evaluation (measuring how good a model is)";

export const MEASURE: Lesson[] = [
  {
    slug: "evaluation", title: "Precision and recall", chapter, minutes: 13, also: ["precision", "recall", "f1", "confusion matrix", "accuracy", "macro f1", "micro f1", "false positive", "false negative", "threshold", "model evaluation", "metrics"],
    summary: "Two numbers that show which mistakes a model makes.",
    idea: {
      what: "Precision is the share of alarms that are right. Recall is the share of the real cases that are found. Together they show which kind of mistake a model makes.",
      problem: "An illness affects 1 in 100 people. A test that always says “healthy” is right for 99% of them, and useless. Accuracy hides this. You need to know how many ill people are missed, and how many healthy ones are alarmed.",
      example: {
        say: "A test on 1,000 people, of whom 100 are ill.",
        table: { head: ["", "Alarm", "No alarm"], rows: [["ill", "90 found", "10 missed"], ["healthy", "40 alarmed for nothing", "860"]] },
        then: "Recall is 90 of 100 ill people: 90%. Precision is 90 of 130 alarms: 69%. Accuracy is 950 of 1,000: 95%, and says neither.",
      },
      words: [
        { term: "True positive", means: "a real case that was found. Short: TP." },
        { term: "False positive", means: "an alarm for nothing. Short: FP." },
        { term: "False negative", means: "a real case that was missed. Short: FN." },
        { term: "Cut-off", means: "the score from which on the model raises the alarm. Also called threshold." },
      ],
    },
    intuition: [
      "“Our test is 99% accurate!” For an illness that 1 in 100 people has, a test that always says “healthy” is also 99% accurate. So one number is rarely enough. You must ask **which** mistakes it makes.",
      "There are two kinds: missing someone who is ill, and alarming someone who is healthy. You can nearly always have fewer of one by accepting more of the other.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[90, 10], [40, 860]], rows: ["ill", "healthy"], cols: ["alarm", "no alarm"], name: "1,000 people" }] }, say: "The **confusion matrix**. Here, 90 of 100 ill people were found (recall 90%). But of 130 alarms only 90 were right (precision 69%)." },
    ],
    bench: "Two groups of people and the score the model gives them. Drag the green line.",
    experiments: [
      { try: "Miss almost nobody.", set: { cut: -1.5, gap: 2, sick: 0.5, curve: "roc" }, see: "Recall is near 100%, and so many healthy people are alarmed that precision falls. This is right for a first screening, if a better test follows." },
      { try: "Make the illness rare: 1 in 100.", set: { cut: 0, gap: 2, sick: 0.01, curve: "pr" }, see: "Same model, same cut-off. Yet now only about one alarm in twenty is real. The accuracy did not change at all, and the ROC curve would look the same as before. The precision–recall curve shows the trouble." },
      { try: "In the rare case, build a much better model.", set: { cut: 2, gap: 4, sick: 0.01, curve: "pr" }, see: "Now every alarm is real and half of the ill people are found. The old model could not do that with any cut-off. Moving the line only trades one mistake for the other. Better separation reduces both." },
    ],
    hood: [
      "**1. Take data that the model has never seen**, with known answers.",
      "**2. Let the model give a score** to each case.",
      "**3. Choose a cut-off.** Everything above it is an alarm.",
      "**4. Count the four kinds:** found, missed, alarmed for nothing, rightly left alone.",
      "**5. Calculate precision and recall.**",
      "**6. Move the cut-off** until the two fit your problem. A lower one finds more and alarms more.",
      "**Which one matters more?** Ask what each mistake costs. A missed illness can cost a life, so recall comes first. A letter lost in the spam folder is worse than one piece of spam, so there precision comes first.",
      "**How sure is the number?** With $n$ cases and a share of $p$, the typical error is about $\\sqrt{p(1-p)/n}$. A recall of 80% that was measured on 100 ill people means 80 ± 4.",
    ],
    maths: [
      { say: "Of all alarms, how many were right?", tex: "\\text{precision} = \\frac{TP}{TP+FP}", where: [["TP", "alarms that are right, 90 in the example"], ["FP", "alarms for nothing, 40"]] },
      { say: "Of all ill people, how many were found?", tex: "\\text{recall} = \\frac{TP}{TP+FN}", where: [["FN", "real cases that were missed, 10"]] },
      { say: "One number for both, which is low as soon as either is low:", tex: "F_1 = \\frac{2\\cdot\\text{precision}\\cdot\\text{recall}}{\\text{precision}+\\text{recall}}", where: [["F_1", "in the example 2 · 0.69 · 0.90 / (0.69 + 0.90) = 0.78"]] },
      { say: "With many classes, average the F1 of each class (**macro**, where rare ones count fully), or count all cases together (**micro**, where the large ones rule):", tex: "F_1^{\\text{macro}} = \\tfrac1K\\sum_{k=1}^{K} F_1^{(k)}", where: [["K", "the number of classes"], ["F_1^{(k)}", "the F1 of class $k$ alone"]] },
    ],
    code: `from sklearn.metrics import confusion_matrix, precision_score, recall_score

truth = [1, 1, 1, 0, 0, 0, 0, 0]
score = [0.9, 0.7, 0.3, 0.8, 0.4, 0.2, 0.1, 0.1]

for cutoff in (0.5, 0.25):
    alarm = [int(s >= cutoff) for s in score]
    print(cutoff, precision_score(truth, alarm), recall_score(truth, alarm))
    print(confusion_matrix(truth, alarm))      # rows: truth, columns: alarm`,
    detail: {
      use: ["**Precision** if an alarm costs a lot: blocking a card, hiding a letter.", "**Recall** if a miss costs a lot: illness, fraud, safety.", "**F1** if you need one number and both mistakes are equally bad."],
      avoid: ["Accuracy when one class is rare.", "F1 when one mistake is much worse than the other. Set a lowest value for one, and improve the other."],
      mistakes: [
        { see: "Good precision in the test, bad precision in use.", fix: "The case is rarer in real life than in your test. Use the real share." },
        { see: "Two models differ by one point.", fix: "Look at the typical error first. With 100 cases, one point means nothing." },
        { see: "The average is good, and one group complains.", fix: "Calculate both numbers for each group." },
      ],
    },
    practice: ["Keep a table of the four counts, not only the percentages. It answers most questions of your colleagues.", "Choose the cut-off on the validation data and measure on the test data. Otherwise the result is too good."],
    quiz: [
      { q: "A spam filter should never hide a real letter from you. What matters most?", options: ["Precision: whatever it calls spam should really be spam", "Recall: it should catch as much of the incoming spam as possible", "Accuracy: it should be right about most mail overall, either way"], answer: 0, why: "Whatever it calls spam should really be spam. Some spam getting through is less bad." },
      { q: "A new model beats all others on a public benchmark, but your users see no difference. What is a likely reason?", options: ["The benchmark leaked into training, or it measures something else", "Your users are wrong; the benchmark is the objective measure here", "The new model needs a week to warm up before users notice gains"], answer: 0, why: "Both happen often. This is why you need your own test cases." },
    ],
    deeper: ["With many classes, you can average the F1 of each class (**macro**). Rare classes then count as much as common ones. Or you count all cases together (**micro**), and the common classes decide. Choose macro if the rare ones matter.", "For ordered lists, such as search results, use **NDCG**. A hit at the top counts for more than one further down."],
  },
  {
    slug: "roc-curves", title: "ROC curves and AUC", chapter, minutes: 13, also: ["roc", "auc", "area under the curve", "precision-recall curve", "average precision", "true positive rate", "false positive rate", "threshold", "receiver operating characteristic"],
    summary: "One curve that shows a model at every possible cut-off, and one number for all of it.",
    idea: {
      what: "A ROC curve is a line that shows how many real cases a model finds for every number of false alarms. The area under it is called AUC and sums up the curve in one number.",
      problem: "Precision and recall belong to one cut-off. Move it, and both change. If model A was measured at one cut-off and model B at another, you cannot compare them. You want to see all cut-offs at once.",
      example: {
        say: "Two ill people have the scores 0.9 and 0.6, three healthy ones 0.7, 0.3 and 0.1. We lower the cut-off step by step.",
        table: { head: ["Cut-off", "Ill people found", "Healthy people alarmed"], rows: [["0.8", "1 of 2", "0 of 3"], ["0.65", "1 of 2", "1 of 3"], ["0.5", "2 of 2", "1 of 3"], ["0.2", "2 of 2", "2 of 3"]] },
        then: "Each row is one point of the curve. There are 2 × 3 = 6 pairs of an ill and a healthy person. In 5 of them the ill person has the higher score, so the AUC is 5 / 6 = 0.83.",
      },
      words: [
        { term: "True positive rate", means: "share of the real cases that are found. The same as recall." },
        { term: "False positive rate", means: "share of the healthy who are alarmed." },
        { term: "AUC", means: "area under the ROC curve. 1 is perfect, 0.5 is guessing." },
        { term: "Average precision", means: "the area under the precision-recall curve." },
      ],
    },
    intuition: ["A metal detector has a knob. Turned up, it finds every coin and beeps at every nail. Turned down, it is silent for both. One setting says little about the machine. The curve shows what you get at every position of the knob, and a better detector has a better curve."],
    picture: [
      { d: { kind: "curve", x: [0, 1], y: [0, 1], xName: "healthy people alarmed", lines: [{ f: (x) => x ** 0.2, name: "good model", tone: "goal" }, { f: (x) => x ** 0.6, name: "weak model", tone: "neg" }, { f: (x) => x, name: "guessing", tone: "pos" }] }, say: "The closer to the upper left corner, the better: many found, few alarmed." },
    ],
    bench: "Two models with nearly the same AUC. The dots show what each finds at the same number of false alarms.",
    experiments: [
      { try: "Compare the areas.", set: { show: "roc", allow: 0.4, rare: 0.5, gap: 1.4 }, see: "Both have an AUC of 0.84. If 40% of the healthy may be alarmed, model A finds a little more: 87% against 83%." },
      { try: "Now allow only 1% false alarms.", set: { show: "roc", allow: 0.01, rare: 0.5, gap: 1.4 }, see: "Model B finds 47%, model A only 18%. The same area, and a huge difference where it counts. Look at the part of the curve that you will use." },
      { try: "Make the illness rare, 1 in 100, and look at the other curve.", set: { show: "pr", allow: 0.1, rare: 0.01, gap: 1.4 }, see: "The ROC curves have not changed. But only 5% of A's alarms and 6% of B's are right. This curve shows the trouble with rare cases." },
      { try: "Make model A worthless.", set: { show: "roc", allow: 0.1, rare: 0.5, gap: 0 }, see: "Its curve lies on the dashed line and the area is 0.50. It finds 10% of the ill and alarms 10% of the healthy, which is what a coin would do." },
    ],
    hood: [
      "**1. Sort all cases by their score**, highest first.",
      "**2. Start at the lower left:** a cut-off so high that nobody is alarmed.",
      "**3. Go through the list.** A real case moves you one step up, a healthy one a step to the right.",
      "**4. End at the upper right:** everybody is alarmed.",
      "**5. Measure the area** under the line.",
      "**What the area means.** It is the chance that a random real case scores higher than a random other one. So it measures the order and not whether the scores themselves are right.",
      "**The other curve.** Precision against recall uses the same cut-offs. Unlike ROC, it depends on how rare the case is. Its lowest line is the share of real cases, not 0.5.",
    ],
    maths: [
      { say: "The two axes:", tex: "\\text{TPR} = \\frac{TP}{TP+FN}, \\qquad \\text{FPR} = \\frac{FP}{FP+TN}", where: [["TP, FN", "real cases: found and missed"], ["FP, TN", "other cases: alarmed and left alone"]] },
      { say: "The area is a chance about pairs:", tex: "\\text{AUC} = P(s_{\\text{ill}} > s_{\\text{healthy}})", where: [["s", "the score of a randomly chosen person. 5 of 6 pairs in the example"]] },
      { say: "Precision depends on how rare the case is:", tex: "\\text{precision} = \\frac{\\pi\\,\\text{TPR}}{\\pi\\,\\text{TPR} + (1-\\pi)\\,\\text{FPR}}", where: [["\\pi", "the share of real cases. With 1%, even a small FPR makes many false alarms"]] },
    ],
    code: `from sklearn.metrics import average_precision_score, roc_auc_score, roc_curve

truth = [1, 1, 0, 0, 0]
score = [0.9, 0.6, 0.7, 0.3, 0.1]

print(roc_auc_score(truth, score))             # 0.833
print(average_precision_score(truth, score))   # 0.833
alarmed, found, cutoffs = roc_curve(truth, score)

# recall at 1% false alarms: often the only point you care about
print(max(f for a, f in zip(alarmed, found) if a <= 0.01))`,
    detail: {
      use: ["**ROC and AUC** to compare models before the cut-off is fixed.", "**Precision-recall curve** when the cases are rare: fraud, illness, faults.", "**Recall at a fixed number of false alarms** when your team can check only so many."],
      avoid: ["AUC to judge the final decision. That happens at one cut-off.", "AUC if the scores are used as chances. It looks only at the order. The next lesson measures the rest."],
      mistakes: [
        { see: "AUC of 0.95, and still most alarms are wrong.", fix: "The case is rare. Look at the precision-recall curve." },
        { see: "AUC of 0.2.", fix: "Worse than guessing usually means that the classes are swapped. Turn the score around." },
        { see: "The better AUC does worse in use.", fix: "The curves cross. Compare them where you will work." },
      ],
    },
    practice: ["Banks look at the left edge of the curve, since they can call only a few customers a day.", "Draw the curves of both models in one picture. If one lies above the other everywhere, the choice is easy. If they cross, you have to say what a mistake costs."],
    quiz: [
      { q: "You add 1 to every score. What happens to the AUC?", options: ["It rises, since every score is now higher than it was before", "It stays the same, since the order of scores has not changed", "It falls, since false alarms now score above the old threshold"], answer: 1, why: "The order has not changed, and the AUC only looks at the order." },
      { q: "One transaction in 10,000 is fraud. Which curve do you show?", options: ["ROC, which shows the trade-off across every possible threshold", "Precision and recall, which expose how many alarms are wrong", "Accuracy over time, which shows whether fraud is getting rarer"], answer: 1, why: "With so few cases, a tiny share of false alarms still means that nearly all alarms are wrong. Only this curve shows it." },
    ],
    deeper: ["With few cases, the curve is a rough staircase and the area is uncertain. Draw new samples from your test cases a thousand times, with repetition, and note the area each time (**bootstrap**). The middle 95% of the results are a fair interval.", "If only a part of the curve matters, use the **partial AUC**, for example up to 5% false alarms."],
  },
  {
    slug: "calibration", title: "Calibration (chances you can trust)", chapter, minutes: 12, also: ["reliability diagram", "expected calibration error", "ece", "temperature scaling", "platt scaling", "isotonic regression", "overconfidence", "brier score", "probability calibration"],
    summary: "Check whether a model that says “90% sure” is right nine times out of ten.",
    idea: {
      what: "Calibration is the match between what a model says and what comes true. If it says 80% for a hundred cases, about eighty of them should happen.",
      problem: "A model can put cases in the right order and still exaggerate. If it says 99% and is right in 80% of such cases, people trust it too much, and every calculation with these chances goes wrong.",
      example: {
        say: "A weather model on twenty days.",
        table: { head: ["It said", "Days", "It rained", "Came true", "Gap"], rows: [["90%", "10", "7", "70%", "20 points"], ["60%", "10", "6", "60%", "0 points"]] },
        then: "The average gap, weighted by the number of days, is (10 × 20 + 10 × 0) / 20 = 10 points. This is the calibration error.",
      },
      words: [
        { term: "Reliability diagram", means: "a picture of what was said against what came true. On the diagonal, both agree." },
        { term: "Overconfident", means: "surer than it should be." },
        { term: "Calibration error", means: "the average gap between said and true. Also called ECE." },
        { term: "Temperature scaling", means: "dividing all scores by one number, so that the chances become more careful." },
      ],
    },
    intuition: ["One friend says “I'm certain” about everything and is wrong every third time. Another says “probably” and is right about as often as that word suggests. Both may know equally much. But only the second one helps you to decide whether to take an umbrella."],
    picture: [
      { d: { kind: "bars", items: [{ t: "Said", v: 0.9, tone: "neg", note: "90%" }, { t: "Came true", v: 0.7, tone: "pos", note: "70%" }, { t: "Said", v: 0.6, tone: "neg", note: "60%" }, { t: "Came true", v: 0.6, tone: "pos", note: "60%" }] }, say: "The two groups of days from the example. The first pair does not match." },
      { d: { kind: "flow", nodes: [{ t: "Scores" }, { t: "Divide by T", s: "one number for all", tone: "goal" }, { t: "Softmax" }, { t: "Honest chances", tone: "pos" }] }, say: "Temperature scaling changes how sure the model is. It never changes which answer comes first." },
    ],
    bench: "A model gives chances for 5,000 cases. Each dot is a group of similar chances. On the dashed line, it is honest.",
    experiments: [
      { try: "Look at a model that is too sure.", set: { over: 2.5, temp: 1, n: 5000 }, see: "The dots bend away from the line. The calibration error is 12.4%. It is right in 73% of the cases and thinks that it is right in far more." },
      { try: "Set the temperature to 2.35, the best value for these cases.", set: { over: 2.5, temp: 2.35, n: 5000 }, see: "The dots move onto the line, and the error falls to about 2%. The share of right answers is still 73%. The model has not become cleverer, only more honest." },
      { try: "Take a model that is too shy.", set: { over: 0.5, temp: 1, n: 5000 }, see: "Now the dots bend the other way. A temperature below 1 would repair this." },
      { try: "Check an honest model with only 50 cases.", set: { over: 1, temp: 1, n: 50 }, see: "The error seems to be 20%, although the model is honest. With a handful of cases per group, the measurement itself is mostly noise." },
    ],
    hood: [
      "**1. Take cases that the model has not been trained on.**",
      "**2. Sort them into ten groups** by what the model said: 0 to 10%, 10 to 20%, and so on.",
      "**3. In each group, compare** the average of what was said with the share that came true.",
      "**4. Average the gaps**, weighted by the size of the groups.",
      "**5. To repair it**, look for the temperature with the smallest cross-entropy on these cases.",
      "**6. Divide all scores by it** before the softmax, from now on.",
      "**Why networks exaggerate.** Cross-entropy goes on rewarding higher chances after every training example is right. So large networks that train for a long time tend to become too sure.",
    ],
    maths: [
      { say: "The calibration error over all groups:", tex: "\\text{ECE} = \\sum_{b} \\frac{n_b}{n}\\,\\big|\\text{said}_b - \\text{true}_b\\big|", where: [["n_b", "cases in group $b$, 10 in the example"], ["n", "all cases, 20"], ["\\text{said}_b,\\ \\text{true}_b", "average chance, and the share that came true"]] },
      { say: "Temperature scaling, with one number for the whole model:", tex: "p_i = \\frac{e^{z_i/T}}{\\sum_j e^{z_j/T}}", where: [["z_i", "the score of class $i$"], ["T", "above 1 makes the model more careful"]] },
      { say: "The **Brier score** measures order and honesty in one number. Lower is better:", tex: "\\frac1n\\sum_i (p_i - y_i)^2", where: [["y_i", "1 if it happened, otherwise 0"]] },
    ],
    code: `import numpy as np
from scipy.optimize import minimize_scalar

rng = np.random.default_rng(0)
true_score = rng.normal(size=5000)
happened = rng.random(5000) < 1 / (1 + np.exp(-true_score))
score = 2.5 * true_score                       # a model that exaggerates

def surprise(T):
    p = np.clip(1 / (1 + np.exp(-score / T)), 1e-9, 1 - 1e-9)
    return -np.mean(np.where(happened, np.log(p), np.log(1 - p)))

best = minimize_scalar(surprise, bounds=(0.1, 10), method="bounded").x
print(round(best, 2))                          # 2.39, close to the 2.5`,
    detail: {
      use: ["The chance itself is used: prices, medicine, insurance.", "A person takes over when the model is unsure.", "Several models are combined."],
      avoid: ["You only need the order, for example the best ten results.", "You have fewer than a few hundred cases. Then the repair is a guess too."],
      mistakes: [
        { see: "Honest in the test, too sure in use.", fix: "The data has changed. Measure again on recent cases." },
        { see: "Good on average, bad for one group of people.", fix: "Draw the diagram for each group." },
        { see: "One temperature is not enough.", fix: "The bend has another form. Use isotonic regression, if you have some thousand cases." },
      ],
    },
    practice: ["Weather services have checked their calibration for decades. When they say 30% rain, it rains on about three days in ten.", "If a language model writes “I am 95% sure”, this is text and not a measurement. Check it in the same way: collect such answers and count."],
    quiz: [
      { q: "You divide all scores by a temperature of 2. What happens to the accuracy?", options: ["It falls, since softer chances make the model less decisive", "It stays the same; only the stated chances become more careful", "It rises, since dividing by 2 removes overconfident mistakes"], answer: 1, why: "The class with the highest score is still the highest. Only the chances become more careful." },
      { q: "A model says 50% for every coin toss. Is it calibrated?", options: ["Yes, and it is useless, since it tells no toss from another", "No; a calibrated model must say 100% when it is sure of itself", "Yes, and it is ideal, since 50% is the honest answer for coins"], answer: 0, why: "What it says comes true. But it does not tell one toss from another. You want both: honest and informative." },
    ],
    deeper: ["**Isotonic regression** fits any rising staircase instead of one number. It is better than a temperature when the bend has an odd form, and needs more data.", "**Conformal prediction** gives a set of answers instead of a chance, such as “cat or fox”. With a small check set, it can promise that the right answer is in the set in 90% of all cases, on average and as long as new cases resemble the old ones. Use it if you need a guarantee and not a feeling."],
  },
  {
    slug: "regression-errors", title: "MAE, RMSE and R² (errors for numbers)", chapter, minutes: 12, also: ["mean absolute error", "root mean squared error", "mape", "r squared", "coefficient of determination", "regression metrics", "quantile loss", "baseline"],
    summary: "How to measure a model that predicts a number, such as minutes or a price.",
    idea: {
      what: "MAE is the average distance between prediction and truth. RMSE is a similar average that punishes large errors more, and R² says how much better the model is than always guessing the mean.",
      problem: "A model predicts how many minutes a delivery takes. It is never exactly right, so you cannot count right and wrong answers. You need to know how far off it is, and whether one terrible miss is worse than many small ones.",
      example: {
        say: "Three deliveries. The errors are 2, −1 and 12 minutes.",
        table: { head: ["Truth", "Prediction", "Distance", "Squared"], rows: [["20", "22", "2", "4"], ["30", "29", "1", "1"], ["40", "52", "12", "144"]] },
        then: "MAE = 15 / 3 = 5 minutes. RMSE = √(149 / 3) = 7.0 minutes. The one large miss pulls the RMSE up. Always guessing the mean, 30, would give a squared sum of 200, so R² = 1 − 149 / 200 = 0.26.",
      },
      words: [
        { term: "Error", means: "prediction minus truth. Also called residual." },
        { term: "MAPE", means: "the average error in percent of the truth." },
        { term: "Baseline", means: "the simplest guess that a model has to beat, such as the mean." },
        { term: "Outlier", means: "a single case that is very different from the rest." },
      ],
    },
    intuition: ["Two bus lines are each five minutes late on average. The first is always five minutes late, and you get used to it. The second is on time for eleven days and one hour late on the twelfth, and you miss your flight. The MAE calls them equal. The RMSE does not."],
    picture: [
      { d: { kind: "curve", x: [-10, 10], y: [0, 100], xName: "error in minutes", lines: [{ f: (x) => x * x, name: "squared, as in RMSE", tone: "pos" }, { f: (x) => Math.abs(x), name: "distance, as in MAE", tone: "goal" }] }, say: "An error of 10 counts ten times as much as an error of 1 in the MAE, and a hundred times as much when it is squared." },
    ],
    bench: "Eleven deliveries. The blue line is the model, the orange lines are its errors.",
    experiments: [
      { try: "Begin with a good line.", set: { how: "line", base: 10, slope: 4, late: 0 }, see: "MAE 1.6 minutes, RMSE 1.8. They are close together, so no error stands out. R² is 0.97." },
      { try: "Let one driver get lost for 60 minutes.", set: { how: "line", base: 10, slope: 4, late: 60 }, see: "The MAE rises to 7.1 and the RMSE to 18.8. When the two are far apart, a few large errors are behind it. R² falls to 0.20, although ten of eleven predictions are as good as before." },
      { try: "Guess 27 minutes for all.", set: { how: "same", base: 27, slope: 4, late: 0 }, see: "This is the middle value, and no other single number gives a smaller MAE: 8.8. R² is slightly below zero, because the mean would have a smaller squared error." },
      { try: "Guess 29 for all, close to the mean.", set: { how: "same", base: 29, slope: 4, late: 0 }, see: "Now the RMSE is smallest, 10.4, and the MAE a little larger. So the measure that you choose decides what the best answer is." },
    ],
    hood: [
      "**1. Predict cases that the model has not seen.**",
      "**2. Subtract the truth** from each prediction.",
      "**3. Look at the errors before you average them.** Draw them. Are they larger for long distances? Always too high?",
      "**4. Average:** the distances for the MAE, the squares and then the root for the RMSE.",
      "**5. Compare with a baseline.** Five minutes sounds good, but not if always saying “25” is just as good.",
      "**What each one rewards.** A model trained on squares aims at the mean. A model trained on distances aims at the middle value, the median. If a few deliveries take very long, these two are far apart.",
    ],
    maths: [
      { say: "Mean absolute error, in the unit of the thing itself:", tex: "\\text{MAE} = \\frac1n\\sum_i |y_i-\\hat y_i|", where: [["y_i", "the truth"], ["\\hat y_i", "the prediction"], ["n", "the number of cases. In the example: 15 / 3 = 5"]] },
      { say: "Root mean squared error, never smaller than the MAE:", tex: "\\text{RMSE} = \\sqrt{\\frac1n\\sum_i (y_i-\\hat y_i)^2}", where: [["(y_i-\\hat y_i)^2", "4, 1 and 144 in the example"]] },
      { say: "The share of the variation that the model explains:", tex: "R^2 = 1 - \\frac{\\sum_i (y_i-\\hat y_i)^2}{\\sum_i (y_i-\\bar y)^2}", where: [["\\bar y", "the mean of the truth. 1 is perfect, 0 is as good as the mean, below 0 is worse"]] },
      { say: "The error in percent:", tex: "\\text{MAPE} = \\frac1n\\sum_i \\left|\\frac{y_i-\\hat y_i}{y_i}\\right|", where: [["y_i", "must not be close to 0, or the result explodes"]] },
    ],
    code: `import numpy as np
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error

truth = np.array([20, 30, 40])
guess = np.array([22, 29, 52])

print(mean_absolute_error(truth, guess))        # 5.0
print(root_mean_squared_error(truth, guess))    # 7.05
print(r2_score(truth, guess))                   # 0.255

always_the_mean = np.full(3, truth.mean())      # the baseline
print(mean_absolute_error(truth, always_the_mean))   # 6.67`,
    detail: {
      use: ["**MAE** to tell people how far off you usually are.", "**RMSE** when a large miss is much worse than several small ones, as with power supply.", "**R²** to compare with the simplest guess."],
      avoid: ["MAPE if the truth can be near zero, or if too high and too low are not equally bad. It favours predictions that are too low.", "R² to compare different data sets. It depends on how much the truth varies."],
      mistakes: [
        { see: "The RMSE is several times the MAE.", fix: "Look at the ten largest errors. Often the data is wrong there." },
        { see: "R² is high, and the model is no use.", fix: "Compare the MAE with what you need. If you need ±2 minutes, an R² of 0.9 does not help." },
        { see: "Too much stock on some days, too little on others.", fix: "Too high and too low cost different amounts. Predict a quantile, such as the value that is enough on 90% of the days." },
      ],
    },
    practice: ["Report the MAE in the unit that people know: “usually within 5 minutes”.", "For forecasts over time, compare with “the same as last week”. Many models do not beat it."],
    quiz: [
      { q: "MAE is 3 and RMSE is 3 as well. What does this say?", options: ["All errors are equally large, so squaring changes nothing", "The model is perfect, since the two measures agree exactly", "The errors cancel out, half too high and half too low overall"], answer: 0, why: "The RMSE is larger than the MAE as soon as the errors differ in size." },
      { q: "R² is −0.4 on new data. What does it mean?", options: ["An error in the program, since a square cannot be negative", "The model is worse than always guessing the mean"], answer: 1, why: "R² is not really a square. Below zero, the model's squared errors are larger than those of the mean." },
    ],
    deeper: ["The **quantile loss** counts errors that are too low and too high differently. With 9 to 1, the best prediction is the value that is enough in 90% of the cases. Use it for stock, staff and delivery promises.", "The **Huber loss** is squared for small errors and straight for large ones. It is a good choice for training when a few outliers are in the data."],
  },
  {
    slug: "llm-evaluation", title: "Evaluating language models", chapter, minutes: 14, also: ["llm as a judge", "benchmark", "elo", "chatbot arena", "human evaluation", "rubric", "contamination", "position bias", "length bias", "win rate", "evals"],
    summary: "How to find out which assistant is better when there is no single right answer.",
    idea: {
      what: "Evaluating a language model is testing it on a fixed set of real tasks, with a clear rule for what counts as good. The rule is a program where possible, and a person or another model where not.",
      problem: "Two assistants both write good English. One answer is short, the other friendly. You try three questions and like the second one. But three questions prove nothing, and you may have liked the length and not the content.",
      example: {
        say: "Four test tasks, each with its own way to check.",
        table: { head: ["Task", "Check", "By"], rows: [["What is 17 × 6?", "is it 102?", "program"], ["Take the date out of this letter", "is it 2026-03-05?", "program"], ["Summarise this page", "are the three main points in it, and nothing invented?", "judge with a list"], ["Reply to this complaint", "better than the old version?", "judge, two answers side by side"]] },
        then: "Now the new assistant wins 62 of 100 comparisons. The uncertainty is about ±10 points, so the true value is somewhere between 52% and 72%. It is probably better, and just barely proven.",
      },
      words: [
        { term: "Test set", means: "the fixed list of tasks. It must never be used for training." },
        { term: "Rubric", means: "a written list of what a good answer must contain." },
        { term: "Judge model", means: "a language model that grades the answers of others." },
        { term: "Win rate", means: "the share of comparisons that one side wins." },
      ],
    },
    intuition: ["A cooking contest. If the jury sees the names, always tastes the same dish first and loves large portions, the result says more about the jury than about the food. So you hide the names, change the order, and write down before the contest what counts."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Real tasks", s: "50 to 200" }, { t: "Both assistants answer", tone: "neg" }, { t: "Check", s: "program first, judge second", tone: "pos" }, { t: "Share and uncertainty", tone: "goal" }] }, say: "Decide how to check before you see any answer." },
    ],
    bench: "Assistant A gives better answers, and assistant B writes longer ones. A judge compares them. Can the test find the better one?",
    experiments: [
      { try: "Use a fair judge and 20 cases.", set: { n: 20, taste: 0, first: 0, order: "random", seed: 1 }, see: "A wins 70%, but the interval reaches from 50% to 90%. Of 400 such tests, 87% name the right one. In the others, luck decides." },
      { try: "Take 500 cases.", set: { n: 500, taste: 0, first: 0, order: "random", seed: 1 }, see: "The interval shrinks to about 59% to 67%, and every single test finds the better one." },
      { try: "Let the judge like long answers.", set: { n: 500, taste: 0.8, first: 0, order: "random", seed: 1 }, see: "Now B wins, every time, with a narrow interval. More cases do not help against a judge that looks at the wrong thing. They only make the wrong result look certain." },
      { try: "Take a judge that prefers whatever comes first, and always show B first.", set: { n: 100, taste: 0, first: 0.8, order: "fixed", seed: 1 }, see: "B wins nearly every test, only because of its place." },
      { try: "Ask the same judge twice, in both orders.", set: { n: 100, taste: 0, first: 0.8, order: "both", seed: 1 }, see: "The preference cancels out, and nearly every test names A." },
    ],
    hood: [
      "**1. Collect real tasks** from your application: common ones, hard ones, and those that went wrong before.",
      "**2. Write down what counts as good**, for each task, before you look at answers.",
      "**3. Let a program check** all that it can: numbers, dates, formats, tests.",
      "**4. For the rest, use a rubric or a comparison.** “Are these three points in it?” gives steadier results than “How good is it, from 1 to 10?”.",
      "**5. Check the judge.** Grade 50 answers yourself. If the judge agrees with you less often than a colleague would, improve the rubric.",
      "**6. Hide the names and change the order.**",
      "**7. Report a share with its interval.**",
      "**8. Read the failures.** The number says that something is wrong, and only the texts say what.",
    ],
    maths: [
      { say: "The 95% interval of a share:", tex: "p \\pm 1.96\\sqrt{\\frac{p(1-p)}{n}}", where: [["p", "the measured share, 0.62"], ["n", "the number of cases, 100. That gives ±0.095"]] },
      { say: "In arenas, where many models meet in pairs, each gets a rating. The expected share of wins follows from the difference:", tex: "P(A \\text{ wins}) = \\frac{1}{1 + 10^{(R_B-R_A)/400}}", where: [["R_A, R_B", "the ratings. 100 points more means about 64% wins"]] },
      { say: "To halve the interval, you need four times as many cases:", tex: "\\text{width} \\propto \\frac{1}{\\sqrt n}" },
    ],
    code: `import math, random

def compare(tasks, answer_a, answer_b, judge):
    """judge(task, first, second) returns 1 if the first answer is better."""
    wins = 0.0
    for task in tasks:
        a, b = answer_a(task), answer_b(task)
        wins += (judge(task, a, b) + 1 - judge(task, b, a)) / 2    # both orders
    share = wins / len(tasks)
    half = 1.96 * math.sqrt(share * (1 - share) / len(tasks))
    return share, half

random.seed(1)
fair = lambda task, x, y: int(x + random.gauss(0, 1) > y + random.gauss(0, 1))
share, half = compare(range(200), lambda t: 0.5, lambda t: 0.0, fair)
print(f"A wins {share:.0%} ± {half:.0%}")`,
    detail: {
      use: ["**Your own test set** for every decision: which model, which prompt, which version.", "**Public benchmarks** for a first selection of two or three models.", "**A judge model** for many answers, after you have checked it against people."],
      avoid: ["Choosing by a public list alone. The tasks may be in the training data.", "Letting a model judge its own answers. Judges tend to prefer their own style."],
      mistakes: [
        { see: "The new version is 2 points better.", fix: "Look at the interval. With 100 cases, 2 points are noise." },
        { see: "Great score, unhappy users.", fix: "The tasks are not those of your users. Take them from real requests." },
        { see: "The score rises for weeks, and nobody notices a difference.", fix: "You have adapted to the test. Keep a second set that you look at only rarely." },
      ],
    },
    practice: ["Start with 50 tasks and a table. This is one day of work and more useful than any public list.", "Run the test after each change of prompt, model or tools. The lesson on prompt testing shows how to build this into your releases."],
    quiz: [
      { q: "A judge model prefers long answers. You double the number of test cases. What happens?", options: ["The result gets fairer, since bias averages out over more cases", "The unfair result gets more certain, with a narrower interval", "The judge learns from the extra cases and stops preferring length"], answer: 1, why: "More cases remove chance, not bias." },
      { q: "On 50 cases, version 2 wins 54%. What do you conclude?", options: ["Version 2 is better", "You cannot tell yet"], answer: 1, why: "The interval is about ±14 points. Collect more cases, or look at which ones differ." },
    ],
    deeper: ["If you test both versions on the same tasks, compare them task by task (a **paired** test). Tasks that both solve or both fail cancel out, so you need far fewer cases.", "In a public **arena**, visitors compare two hidden models, and ratings come out. It measures what visitors like, which includes style and length. For facts and code, use tasks with checkable results."],
  },
];
