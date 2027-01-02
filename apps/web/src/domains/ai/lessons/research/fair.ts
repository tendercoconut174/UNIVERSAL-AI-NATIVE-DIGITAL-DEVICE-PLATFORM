import type { Lesson } from "../../../types.ts";

const chapter = "Fair comparisons";

export const FAIR: Lesson[] = [
  {
    slug: "benchmarking", title: "Benchmarking models", chapter, minutes: 13, also: ["benchmark", "leaderboard", "contamination", "confidence interval", "statistical significance", "mmlu", "test set leakage", "best of n", "goodhart"],
    summary: "Compare models with tests, and tell a real difference from luck.",
    idea: {
      what: "Benchmarking means giving several models the same fixed set of questions and comparing how many each gets right.",
      problem: "A table says: model A 71%, model B 73%. You are about to move your product to B, which costs weeks. Is B really better, or was it lucky with the questions?",
      example: {
        say: "Both models answer the same 100 questions. Count how often they differ:",
        table: { head: ["", "B right", "B wrong"], rows: [["A right", "62", "9"], ["A wrong", "11", "18"]] },
        then: "A has 62 + 9 = 71 right, and B has 62 + 11 = 73. The whole lead comes from 20 questions on which they differ, and there it is 11 to 9. A coin would give that easily. You know nothing yet.",
      },
      words: [
        { term: "Benchmark", means: "a fixed set of questions with known answers." },
        { term: "Leaderboard", means: "a public table of results." },
        { term: "Contamination", means: "the model has seen the questions during training." },
        { term: "95% range", means: "in 95 of 100 such exams, the result lies in there." },
      ],
    },
    intuition: [
      "Two pupils take one test with ten questions. One gets 8 right, the other 7. Is the first one better? You would want to see more tests. With AI models, a table with one number each is often all you get.",
      "A result can be wrong for three reasons: **luck**, because there are too few questions; **leaks**, because a model has seen the questions before; and **picking**, because only the best of many attempts is shown.",
    ],
    picture: [
      { d: { kind: "curve", x: [0, 1000], y: [0, 12], xName: "questions", yName: "uncertainty in points", lines: [{ f: (x) => (x < 65 ? NaN : 196 * Math.sqrt(0.21 / x)), tone: "pos", name: "± points at 70% right" }], dots: [{ x: 100, y: 8.98, tone: "goal", name: "100: ± 9" }, { x: 400, y: 4.49, tone: "goal", name: "400: ± 4.5" }] }, say: "Four times as many questions only halve the uncertainty." },
    ],
    bench: "Two models whose true skill you set yourself. They sit an exam of random questions, 400 times. In real life you would see only one exam.",
    experiments: [
      { try: "A lead of 3 points on 100 questions.", set: { a: 0.7, b: 0.73, questions: 100, leak: 0, tries: 1, paired: true, draw: 0 }, see: "B is better, but it tops the table only about two times out of three. Press “Sit another exam” and watch the leader change." },
      { try: "The same with 1,000 questions.", set: { a: 0.7, b: 0.73, questions: 1000, leak: 0, tries: 1, paired: true, draw: 0 }, see: "The bars are narrow, and B is in front in about 95 of 100 exams. Small differences need long exams." },
      { try: "Two equal models, but B shows only its best of 10 attempts.", set: { a: 0.7, b: 0.7, questions: 100, leak: 0, tries: 10, paired: true, draw: 0 }, see: "B now looks about 6 points better, and tops the table in nine of ten exams. Nothing about it improved. It just had more tickets in the lottery." },
      { try: "A weaker model that has seen 30% of the questions.", set: { a: 0.7, b: 0.65, questions: 500, leak: 0.3, tries: 1, paired: true, draw: 0 }, see: "The worse model wins almost every time. More questions do not help here. Only new questions would." },
    ],
    hood: [
      "**1. Choose questions that resemble your task.** A test in law says little about a chatbot for a bakery.",
      "**2. Fix everything else**: the same prompt, the same settings, the same way of marking.",
      "**3. Let all models answer the same questions.**",
      "**4. Look at the difference per question**, and not only at the two totals.",
      "**5. Give a range** for the difference. If it contains 0, you do not know who is better.",
      "**6. Report everything you tried**, and not only the best attempt.",
      "**About the bench.** Half of the questions are easy and half are hard, for both models alike. Each answer is drawn at random with the resulting chance. For a leaked question, B is always right.",
    ],
    maths: [
      { say: "With $n$ questions and a share $p$ right, 95 of 100 results lie within:", tex: "p \\pm 1.96\\,\\sqrt{\\frac{p(1-p)}{n}}", where: [["p", "the share that is right, for example 0.7"], ["n", "the number of questions. With 100 it is ± 9 points, with 400 ± 4.5"]] },
      { say: "To tell two models apart, look at the difference per question. If both answer the **same** questions, what they have in common cancels:", tex: "\\text{Var}(A-B) = \\text{Var}(A) + \\text{Var}(B) - 2\\,\\text{Cov}(A,B)", where: [["\\text{Var}", "how much a result varies from exam to exam"], ["\\text{Cov}(A,B)", "how much both do well on the same questions. The more, the clearer the comparison"]] },
      { say: "Showing only the best of $k$ attempts lifts the result without any skill. For a spread of $\\sigma$ per attempt:", tex: "E[\\max] \\approx \\text{skill} + \\sigma\\sqrt{2\\ln k}\\quad\\text{(for large } k)", where: [["\\sigma", "how much one attempt varies by luck"], ["k", "how many attempts were made and not mentioned"]] },
    ],
    code: "import numpy as np\n\n# right[m][i]: 1 if model m answered question i correctly\ndiff = right[\"B\"] - right[\"A\"]              # same questions\nn = len(diff)\nboot = [diff[np.random.randint(0, n, n)].mean() for _ in range(5000)]\nlow, high = np.percentile(boot, [2.5, 97.5])\nprint(f\"B leads by {diff.mean():.3f}, between {low:.3f} and {high:.3f}\")\n# if the range contains 0, you do not know who is better",
    detail: {
      use: ["To choose between a few models for one task.", "To see whether a change made your own model better.", "To make sure that a new version has not become worse."],
      avoid: ["As the only reason for a decision. Cost, speed and your own examples count as well.", "Old public questions. Most new models have seen them."],
      mistakes: [
        { see: "A lead of 2 points on 100 questions is celebrated.", fix: "The uncertainty is about 9 points for each. Use more questions." },
        { see: "A model is brilliant in public tests and weak in yours.", fix: "It may have seen the public ones. Keep a private set, and never publish it." },
        { see: "Your numbers differ from the published ones.", fix: "Compare the prompt, the number of examples in it, and the way of marking. Each can shift a result by several points." },
      ],
      compare: { head: ["Type", "Good for", "Weak at"], rows: [["Multiple choice", "cheap and exact", "far from real use"], ["Programs with tests", "hard to fake", "only for code"], ["People vote", "real preferences", "like long, friendly answers"], ["Your own cases", "your task", "work to collect"]] },
    },
    practice: [
      "A trustworthy report says how many questions there were, gives a range and not just a number, names the prompt and all settings, and says how many variants were tried. For speed it gives the median and the slow 5%, the hardware and the batch size.",
      "To reduce leaks, use questions that are newer than the training data, or keep them private. A 2025 study of a well-known public leaderboard criticised that some companies had tested many private variants and published only the best.",
    ],
    quiz: [
      { q: "Model B leads by 2 points on 100 questions. What should you do?", options: ["Switch to B at once, before the lead disappears again", "Use more questions, or treat them as equal for now", "Ship B to everybody and watch whether complaints go down"], answer: 1, why: "The uncertainty is about ± 9 points for each. Two points mean nothing yet." },
      { q: "Why should both models answer the same questions?", options: ["Then a hard paper hurts both equally and does not decide", "It is cheaper to write one set of questions than two sets", "Models memorise questions they have seen, so sharing is fairer"], answer: 0, why: "Shared difficulty cancels in the difference. How much this helps depends on how alike the models are." },
    ],
    deeper: ["If you compare twenty models at once, some difference will look convincing by chance. Demand stronger evidence, or repeat the test for the winner on new questions. Then ask what the exam measures at all. A model can be excellent at multiple choice and poor at your task. When a measure becomes a target, it stops being a good measure. That is known as **Goodhart's law**, and it closes the circle to reward hacking."],
  },
  {
    slug: "bootstrap", title: "Bootstrap", chapter, minutes: 12, also: ["bootstrapping", "resampling", "confidence interval", "standard error", "percentile interval", "error bars"],
    summary: "Find out how uncertain a result is, by drawing new samples from your own data.",
    idea: {
      what: "The bootstrap is a way to find out how much a result could change by luck. You draw many new samples out of the data you already have, and measure each one.",
      problem: "You asked 50 people how long they waited, and the mean is 6.6 minutes. Your boss asks: how sure is that? You cannot ask a thousand other groups of 50 people. And for the median or for “95% wait less than” there is no simple formula.",
      example: {
        say: "Five people waited 2, 3, 3, 5 and 12 minutes. Draw five of these again and again. The same person may come twice.",
        table: { head: ["Draw", "Values", "Mean"], rows: [["real", "2, 3, 3, 5, 12", "5.0"], ["1", "3, 3, 5, 2, 3", "3.2"], ["2", "12, 5, 12, 3, 2", "6.8"], ["3", "3, 5, 2, 12, 3", "5.0"]] },
        then: "The means jump between 3.2 and 6.8 after only three draws. After a thousand, leave out the lowest 25 and the highest 25. What remains is your range.",
      },
      words: [
        { term: "Sample", means: "the people or cases that you have really measured." },
        { term: "With repetition", means: "after each draw the value goes back, so it can come again." },
        { term: "95% range", means: "the middle 95% of all results. Also called a confidence interval." },
        { term: "Median", means: "the value in the middle: half are below, half above." },
      ],
    },
    intuition: ["You have one bag with 50 marbles from a huge lake of marbles. You cannot go back to the lake. But the bag is a small picture of it. So pretend that the bag is the lake, and draw from it.", "How much these draws differ from each other tells you how much your bag may differ from the lake."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Your sample", s: "50 values", tone: "neg" }, { t: "Draw 50", s: "with repetition" }, { t: "Measure", s: "mean, median, anything", tone: "pos" }, { t: "Middle 95%", tone: "goal" }], back: "1,000 times" }, say: "No formula, and only one thing to know: how to measure." },
      { d: { kind: "tokens", rows: [{ name: "real", items: [{ t: "2" }, { t: "3" }, { t: "3" }, { t: "5" }, { t: "12", tone: "pos" }] }, { name: "draw 2", items: [{ t: "12", tone: "pos" }, { t: "5" }, { t: "12", tone: "pos" }, { t: "3" }, { t: "2" }] }] }, say: "In this draw the longest wait came twice, so its mean is high. In others it is missing." },
    ],
    bench: "You ask some people how long they waited. The bootstrap estimates how sure your result is. Below, you see what you never see in real life: the results of 1,000 other groups.",
    experiments: [
      { try: "The mean of 50 people.", set: { measure: "mean", n: 50, times: 1000, seed: 3 }, see: "The bootstrap says 4.7 to 9.0, and the truth is 4.8 to 8.0. That is close, although it only knew these 50 people." },
      { try: "Ask 200 people.", set: { measure: "mean", n: 200, times: 1000, seed: 3 }, see: "5.5 to 7.1. Four times as many people give a range that is about half as wide." },
      { try: "Take the median instead.", set: { measure: "median", n: 200, times: 1000, seed: 3 }, see: "3.8 to 5.0, and the truth is 3.9 to 5.2. The procedure is the same, without any new formula. That is its strength." },
      { try: "Only 20 people, and ask below which time 95% of them stay.", set: { measure: "slow", n: 20, times: 1000, seed: 3 }, see: "The bootstrap ends at 16.1, and real groups go beyond 50. It can only draw what is in the bag, and very long waits are not in it. For extremes it needs many people." },
    ],
    hood: [
      "**1. Take your sample** of n values.",
      "**2. Draw n values out of it**, and put each back before the next draw.",
      "**3. Measure this new sample** just as you measured the real one.",
      "**4. Repeat 1,000 times or more**, and write down the results.",
      "**5. Sort them, and cut off** the lowest 2.5% and the highest 2.5%.",
      "**6. Report the result with its range**: 6.6 minutes, between 4.7 and 9.0.",
      "**To compare two models**, take the difference per question as the value. If the range does not contain 0, the lead is hardly luck.",
      "**About the bench.** The waiting times come from a skewed distribution: most are short, and a few are very long.",
    ],
    maths: [
      { say: "Each draw gives a result, and the range lies between two of the sorted results:", tex: "\\left[\\,\\theta^*_{(0.025\\,B)},\\; \\theta^*_{(0.975\\,B)}\\,\\right]", where: [["\\theta^*", "the result of one draw, for example its mean"], ["B", "the number of draws. With 1,000 these are the results on places 25 and 975"]] },
      { say: "How much of the original sample is in one draw?", tex: "1 - \\left(1 - \\tfrac1n\\right)^n \\approx 0.632", where: [["n", "the size of the sample. About 63% of the people come at least once, and the rest are missing in this draw"]] },
    ],
    code: `import numpy as np

rng = np.random.default_rng(0)
waits = np.array([2, 3, 3, 5, 12, 4, 6, 2, 9, 5])

def bootstrap(values, measure, times=5000):
    n = len(values)
    results = [measure(rng.choice(values, n, replace=True)) for _ in range(times)]
    return np.percentile(results, [2.5, 97.5])

print(waits.mean(), bootstrap(waits, np.mean))
print(np.median(waits), bootstrap(waits, np.median))`,
    detail: {
      use: ["If there is no simple formula: the median, a ratio, the area under a ROC curve.", "To compare two models on the same questions.", "For every number in a report that others will act on."],
      avoid: ["With fewer than about 20 values. The bag is too poor a picture of the lake.", "For extremes, such as the longest wait of all.", "To repair a bad sample. If you only asked friends, every draw has only friends."],
      mistakes: [
        { see: "The range changes each time you run it.", fix: "Draw more often. For a 95% range take 1,000 or more." },
        { see: "The range is far too narrow.", fix: "The values belong together, such as ten answers from each person. Draw persons and not answers." },
        { see: "Drawing without putting back gives the same result each time.", fix: "Of course: it is always the same bag. Set replace=True." },
      ],
      compare: { head: ["", "Formula", "Bootstrap"], rows: [["Works for", "means and shares", "nearly everything"], ["Work", "none", "a thousand repeats"], ["Assumes", "a certain shape", "a good sample"]] },
    },
    practice: ["Serious comparisons of language models give bootstrap ranges next to each result, and some public leaderboards do so too.", "The name comes from the saying about pulling yourself up by your own bootstraps. It sounded impossible in 1979 as well, and it needed computers to become common."],
    quiz: [
      { q: "What does one draw of the bootstrap contain?", options: ["Half of the data, chosen at random without any repeats", "As many values as the sample, some twice and some not at all", "New data drawn from the population the sample came from"], answer: 1, why: "The size must stay the same, because the uncertainty depends on it." },
      { q: "You asked only people who came on Monday. Does the bootstrap correct this?", options: ["Yes, with enough draws the missing people are recreated", "No; it cannot know who is missing from the sample", "Yes, if you draw only from the Monday visitors many times"], answer: 1, why: "It shows how much luck there is in the sample. It cannot know who is missing." },
    ],
    deeper: ["If the results are skewed, the simple range is a little off. A corrected version called **BCa** is the default in SciPy.", "If you want to know whether two groups differ at all, you can shuffle the labels instead of drawing: a **permutation test**. The bootstrap asks how large the difference is, and the permutation test asks whether luck alone could have made it."],
  },
  {
    slug: "multiple-comparisons", title: "Multiple comparisons", chapter, minutes: 12, also: ["bonferroni", "benjamini-hochberg", "false discovery rate", "fdr", "p-hacking", "look-elsewhere effect", "family-wise error", "data dredging", "ablation study"],
    summary: "Test twenty ideas, and one will look good by luck. How to allow for that.",
    idea: {
      what: "Multiple comparisons means testing many ideas at once. Then some of them look good by luck alone, and you have to be stricter with each.",
      problem: "A team tries 20 changes to a model. One of them wins with “p = 0.03, significant”. They celebrate, build it in, and nothing gets better. Luck had twenty tickets in the lottery.",
      example: {
        say: "Five ideas are tested. The limit is 5%, so for five ideas each has to stay below 5% / 5 = 1%.",
        table: { head: ["Idea", "p", "Below 5%?", "Below 1%?"], rows: [["A", "0.004", "yes", "yes"], ["B", "0.03", "yes", "no"], ["C", "0.20", "no", "no"], ["D", "0.45", "no", "no"], ["E", "0.81", "no", "no"]] },
        then: "Tested alone, B would count as a success. As one of five, it does not: with five useless ideas, one of them falls below 5% on about every fourth occasion. Only A is left.",
      },
      words: [
        { term: "p-value", means: "how often luck alone would give a result at least this good." },
        { term: "False find", means: "an idea that counts as good and does nothing." },
        { term: "Bonferroni", means: "divide the limit by the number of tests." },
        { term: "False discovery rate", means: "the share of false ones among everything that counts as found." },
      ],
    },
    intuition: ["Somebody hits the bullseye with one arrow: impressive. Somebody else shoots a hundred arrows, hits once, and shows you only that one. You would want to know how many arrows there were.", "The number of arrows is part of the result. If it is missing, the result means little."],
    picture: [
      { d: { kind: "curve", x: [0, 60], y: [0, 1], xName: "ideas tested, none of them good", yName: "chance of a false find", lines: [{ f: (x) => 1 - 0.95 ** x, tone: "pos", name: "each below 5%" }, { f: () => 0.05, tone: "goal", name: "below 5% ÷ ideas" }], dots: [{ x: 20, y: 0.642, tone: "pos", name: "20: 64%" }] }, say: "With one test luck wins in 5% of the cases. With twenty it wins in 64%." },
      { d: { kind: "flow", nodes: [{ t: "Many ideas", s: "loose test" }, { t: "The best few", tone: "neg" }, { t: "New data", s: "test only these", tone: "pos" }, { t: "Believe it", tone: "goal" }] }, say: "The simplest cure needs no formula: test the winner again, on data it has not seen." },
    ],
    bench: "Each day you test a number of ideas. You decide how many of them are really good, and how strict you are. The bars show what happens on 1,000 such days.",
    experiments: [
      { try: "One idea that does nothing.", set: { ideas: 1, good: 0, rule: "each", seed: 29 }, see: "On about 5% of the days it still counts as found. This is the risk that the limit of 5% allows." },
      { try: "Twenty ideas that do nothing.", set: { ideas: 20, good: 0, rule: "each", seed: 29 }, see: "Now there is something to celebrate on about two of three days, and it is always false. Today it is one of them." },
      { try: "Divide the limit by the number of ideas.", set: { ideas: 20, good: 0, rule: "bonferroni", seed: 29 }, see: "Back to about 5% of the days, no matter how many ideas you test. The false find of today is gone." },
      { try: "Now 10 of 100 ideas are really good.", set: { ideas: 100, good: 10, rule: "bonferroni", seed: 29 }, see: "Being strict has a price: only 32% of the good ideas are found. The limit for each is now 0.05%." },
      { try: "Allow each idea a limit that fits its rank.", set: { ideas: 100, good: 10, rule: "bh", seed: 29 }, see: "51% of the good ideas are found, and about 5% of the finds are false. This is the usual choice when you search among many." },
    ],
    hood: [
      "**1. Count your tests.** Also those that you do not intend to mention.",
      "**2. Work out a p-value for each.**",
      "**3. Decide what would be worse**: one false find, or many missed good ideas.",
      "**4. If one false find is bad: Bonferroni.** Divide 5% by the number of tests.",
      "**5. If you are searching: Benjamini-Hochberg.** Sort the p-values. The smallest may be 1 × 5% ÷ n, the second 2 × 5% ÷ n, and so on. Find the last one that is below its limit. All up to there count.",
      "**6. Test the winners again** on new data.",
      "**About the bench.** A good idea shifts the measurement by three times its usual spread. The others do not shift it at all.",
    ],
    maths: [
      { say: "The chance of at least one false find among $n$ useless ideas:", tex: "1 - (1 - \\alpha)^n", where: [["\\alpha", "the limit for each test, usually 0.05"], ["n", "the number of ideas. With 5 it is 23%, with 20 it is 64%"]] },
      { say: "Bonferroni:", tex: "p_i < \\frac{\\alpha}{n}", where: [["p_i", "the p-value of idea $i$. For five ideas the limit is 0.01"]] },
      { say: "Benjamini-Hochberg: sort the p-values, and find the largest rank $k$ with", tex: "p_{(k)} \\le \\frac{k}{n}\\,\\alpha", where: [["p_{(k)}", "the p-value on rank $k$. In the example the limits are 0.01, 0.02, 0.03 and so on. Idea B on rank 2 has 0.03, which is above 0.02"]] },
    ],
    code: `import numpy as np

def benjamini_hochberg(p, limit=0.05):
    p = np.asarray(p)
    order = np.argsort(p)
    ranks = np.arange(1, len(p) + 1)
    below = np.nonzero(p[order] <= limit * ranks / len(p))[0]
    found = np.zeros(len(p), dtype=bool)
    if len(below):
        found[order[: below[-1] + 1]] = True      # everything up to the last one
    return found

p = [0.004, 0.03, 0.20, 0.45, 0.81]
print(np.array(p) < 0.05)              # A and B
print(np.array(p) < 0.05 / len(p))     # only A
print(benjamini_hochberg(p))           # only A`,
    detail: {
      use: ["If you compare many settings, prompts or models.", "If you look at many groups: by country, by age, by device.", "If you check many numbers after a release."],
      avoid: ["If you had one question from the beginning. Then 5% is 5%.", "As a cure for bad data. It only corrects for luck."],
      mistakes: [
        { see: "A paper reports one success and does not say how many were tried.", fix: "Ask for the number, or wait until somebody repeats it." },
        { see: "Nobody corrected, because each test was made on another day.", fix: "The day does not matter. Count all tests that could have led to the same announcement." },
        { see: "Bonferroni leaves nothing.", fix: "Test fewer ideas with more data each, or use Benjamini-Hochberg." },
      ],
      compare: { head: ["Rule", "Keeps low", "Good ideas found"], rows: [["Each below 5%", "the risk per test", "85%"], ["Bonferroni", "the risk of any false find", "32%"], ["Benjamini-Hochberg", "the share of false finds", "51%"]] },
    },
    practice: ["Studies of genes test 20,000 genes at once. Without a correction, a thousand would look important by luck.", "In machine learning the same happens quietly: you try fifty settings and report the best result on the test set. Choose on a validation set, and use the test set once."],
    quiz: [
      { q: "You test 100 ideas, and none of them is good. How many fall below 5% on average?", options: ["None at all", "About five", "About fifty"], answer: 1, why: "That is what the limit means: 5 of 100 by luck." },
      { q: "One of your 30 prompts wins with p = 0.02. What is the best next step?", options: ["Use it at once; p = 0.02 is strong evidence on its own", "Test it again on new questions, as the only candidate", "Try 30 more prompts and pick the best of all sixty"], answer: 1, why: "A single new test has no other tickets in the lottery." },
    ],
    deeper: ["Physicists know this as the **look-elsewhere effect**. A bump in one of a thousand places is no discovery. That is one reason why they demand five standard deviations.", "An **ablation study** takes the parts of a new method away, one at a time, to see which of them help. With ten parts these are ten comparisons, so repeat each run with several starting weights."],
  },
];
