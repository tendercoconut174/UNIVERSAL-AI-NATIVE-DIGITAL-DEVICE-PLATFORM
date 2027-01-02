import type { Lesson } from "../../../types.ts";

const chapter = "Learning from samples (statistics)";
const bits = "Information (surprise in bits)";

export const STATISTICS: Lesson[] = [
  {
    slug: "maximum-likelihood", title: "Maximum likelihood", chapter, minutes: 10, also: ["mle", "likelihood", "log-likelihood", "negative log-likelihood", "map estimate", "parameter estimation", "fitting a distribution"],
    summary: "Choose the explanation under which the data you saw is most probable.",
    idea: {
      what: "Maximum likelihood is a method for choosing the numbers inside a model: take the ones that make the data you really saw as probable as possible. The **likelihood** is the probability of the data, seen as a score for each possible choice.",
      problem: "A coin showed 7 heads in 10 tosses. How often does it really show heads: 50%, 70%, 90%? You cannot look inside the coin. But you can ask of every candidate how well it explains what happened, and take the best.",
      example: {
        say: "For each candidate, work out how probable exactly 7 heads in 10 tosses would be. This uses the binomial distribution from the last chapter.",
        table: { head: ["Chance of heads", "Probability of 7 in 10"], rows: [["0.5", "11.7%"], ["0.6", "21.5%"], ["0.7", "26.7%"], ["0.8", "20.1%"], ["0.9", "5.7%"]] },
        then: "0.7 explains the tosses best, so it is the maximum likelihood estimate. It is simply the share of heads, 7 ÷ 10. A fair coin is not ruled out, though: it would do this in 11.7% of all experiments. How sure you may be is the question of the next lesson.",
      },
      words: [
        { term: "Parameter", means: "a number inside a model that has to be chosen, such as the chance of heads." },
        { term: "Likelihood", means: "how probable the seen data would be for a given parameter." },
        { term: "Log-likelihood", means: "its logarithm. Products become sums, and the best parameter stays the same." },
        { term: "Estimate", means: "your best guess for a parameter, made from data. Written with a hat: p̂." },
      ],
    },
    intuition: ["You come home and find the floor wet and the window open. Rain explains this well. A burst pipe would explain the floor, but not the window. You choose the story under which everything you see is least surprising. Maximum likelihood does this with numbers."],
    picture: [{ d: { kind: "curve", x: [0, 1], y: [0, 0.3], xName: "chance of heads", yName: "probability of 7 in 10", lines: [{ f: (p) => 120 * p ** 7 * (1 - p) ** 3, tone: "goal" }], dots: [{ x: 0.7, y: 0.2668, name: "best: 0.7" }, { x: 0.5, y: 0.1172, tone: "neg", name: "a fair coin" }] }, say: "The likelihood as a curve. Its top is the estimate. A wide hill means that many values explain the data almost as well." }],
    bench: "Six measured heights on the bottom line, and a bell curve that you can move and stretch. The orange lines show how likely each height is under it.",
    experiments: [
      { try: "Start with the middle at 160 cm.", set: { mu: 160, sd: 6 }, see: "The log-likelihood is −23.4. The bell stands too far to the left, and the tall people are nearly impossible under it." },
      { try: "Move the middle to 167.", set: { mu: 167, sd: 6 }, see: "The score rises to −19.29, and no other bell is better. 167 is the mean of the six heights, and 6 is their standard deviation." },
      { try: "Make the bell very narrow.", set: { mu: 167, sd: 3 }, see: "The people in the middle fit better now, but those at 158 and 177 fit so badly that the total falls to −24.2. One nearly impossible value costs more than several good ones earn." },
      { try: "Make it very wide.", set: { mu: 167, sd: 15 }, see: "Nobody is impossible, but nobody is likely either: −22.2. The best width lies in between." },
    ],
    hood: [
      "**1. Choose a pattern** that could have made the data: coin tosses, a bell curve, a neural network.",
      "**2. Write the probability of the whole data** for given parameters. For independent examples, multiply the probabilities.",
      "**3. Take the logarithm.** The product becomes a sum, and the numbers do not shrink to zero in the computer.",
      "**4. Find the top.** For simple patterns there is a formula. For a neural network, walk uphill in small steps, or turn the sign around and walk downhill.",
      "**This is how networks are trained.** The usual losses are negative log-likelihoods: the squared error belongs to bell-shaped noise, and the cross-entropy to choosing among classes.",
    ],
    maths: [
      { say: "For independent data, the likelihood is a product over all examples:", tex: "L(\\theta) = \\prod_{i} p(x_i\\mid\\theta)", where: [["\\theta", "the parameters to choose (theta)"], ["x_i", "example number $i$"], ["\\prod_i", "multiply over all examples"]] },
      { say: "Its logarithm is a sum and has its top at the same place:", tex: "\\hat\\theta = \\arg\\max_\\theta \\sum_i \\log p(x_i\\mid\\theta)", where: [["\\hat\\theta", "the estimate"], ["\\arg\\max_\\theta", "“the θ for which this is largest”"]] },
      { say: "For $k$ heads in $n$ tosses, the slope is zero at the share of heads:", tex: "\\frac{k}{p}-\\frac{n-k}{1-p} = 0 \\;\\Rightarrow\\; \\hat p = \\frac{k}{n}" },
      { say: "For a bell curve, the answers are the mean and the variance of the data:", tex: "\\hat\\mu = \\frac1n\\sum_i x_i, \\qquad \\hat\\sigma^2 = \\frac1n\\sum_i (x_i-\\hat\\mu)^2" },
    ],
    code: "import numpy as np\nfrom scipy.stats import binom, norm\n\np = np.linspace(0.01, 0.99, 99)\np[binom.pmf(7, 10, p).argmax()]            # 0.7\n\nheights = np.array([158, 163, 165, 168, 171, 177])\nnorm.logpdf(heights, 160, 6).sum()         # -23.4\nmu, sd = norm.fit(heights)                 # 167.0, 6.03\nnorm.logpdf(heights, mu, sd).sum()         # -19.3   the best possible",
    detail: {
      use: ["You have data and a pattern with a few unknown numbers.", "You want to compare how well different settings explain the same data.", "You train a model that gives out probabilities."],
      avoid: ["There is very little data. Three heads in three tosses would give a chance of 100%.", "You know something beforehand that the data does not show. Then include it as a prior belief."],
      mistakes: [
        { see: "The estimate is exactly 0% or 100%.", fix: "Something was never or always seen in a small sample. Add a small count to every case (smoothing)." },
        { see: "“The likelihood of 0.7 is 27%, so p = 0.7 with 27%.”", fix: "The likelihood is the probability of the data, not of the parameter. For the second you need a prior and Bayes' rule." },
        { see: "The likelihood is 0 for a long text.", fix: "Thousands of small factors were multiplied. Add logarithms." },
      ],
    },
    practice: ["A language model is trained to give the words of real texts the highest possible probability. That is maximum likelihood with billions of parameters. Weather services fit patterns to old rainfall in the same way to estimate how high a dam must be."],
    quiz: [
      { q: "You see 3 heads in 12 tosses. What is the maximum likelihood estimate for heads?", options: ["50%", "25%", "3%"], answer: 1, why: "It is the share: 3 ÷ 12 = 0.25." },
      { q: "Why do programs add logarithms instead of multiplying probabilities?", options: ["To avoid numbers so small that they become zero", "Because it gives a different best parameter value", "Because probabilities cannot be multiplied"], answer: 0, why: "The place of the top stays the same. Only the arithmetic gets safe." },
    ],
    deeper: ["**With a prior belief.** Multiply the likelihood by how plausible each parameter was beforehand, and take the top of the product. This is the maximum a posteriori estimate (MAP). If you believe that weights are probably small, you get exactly the penalty for large weights that is known as regularization."],
  },
  {
    slug: "estimation", title: "Confidence intervals and standard error", chapter, minutes: 11, also: ["confidence interval", "standard error", "margin of error", "sampling error", "statistical power", "bootstrap", "inference", "wilson interval"],
    summary: "How far a result from a small sample may be from the truth.",
    idea: {
      what: "A confidence interval is a range around a measured value, wide enough to contain the truth in most cases, usually in 95 of 100 experiments. Its width comes from the **standard error**, which says how much the result would jump about if you repeated the experiment.",
      problem: "You ask 100 people whether they like your app, and 60 say yes. Would it be 60% if you asked everybody? Another 100 people might give 55 or 66. A bare “60%” hides this. “60%, give or take 10” is an honest answer.",
      example: {
        say: "The standard error of a share is √(share × (1 − share) ÷ number of people). For 95%, take about two of them to each side: 1.96, to be exact.",
        table: { head: ["People asked", "Said yes", "Standard error", "95% interval"], rows: [["100", "60%", "√(0.6 × 0.4 ÷ 100) = 4.9%", "50% to 70%"], ["400", "60%", "2.4%", "55% to 65%"], ["10,000", "60%", "0.5%", "59% to 61%"]] },
        then: "Four times as many people only halve the width. With 100 answers you cannot even be sure that more than half like the app. With 400 you can.",
      },
      words: [
        { term: "Sample", means: "the part that you looked at, such as the 100 people." },
        { term: "Population", means: "everybody that you want to know about." },
        { term: "Standard error", means: "the standard deviation of the result, if the whole experiment were repeated many times." },
        { term: "95% interval", means: "a range made by a method that catches the truth in 95 of 100 experiments." },
      ],
    },
    intuition: ["You throw a ring at a peg in the dark. You never see the peg, but you know from practice that 95 of 100 rings land around it. After one throw, you say: “it is probably inside this ring”. The peg is the truth and does not move. The ring is the interval, and it lands somewhere else each time."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "The world", s: "true value, unknown", tone: "neg" }, { t: "A sample", s: "what you happened to see" }, { t: "An estimate", s: "best guess", tone: "pos" }, { t: "An interval", s: "how far off it may be", tone: "goal" }] }, say: "The sample is all you have. The last step is the one people forget." },
    ],
    bench: "A coin is tossed. The orange curve shows how well each possible coin explains the tosses. The green band is the 95% interval, and the blue line the truth, which you never see in real life.",
    experiments: [
      { try: "Take a loaded coin and 20 tosses.", set: { truth: 0.6, n: 20, seed: 1 }, see: "14 heads look uneven, but the band is wide and still contains 0.5. Only about 13% of such experiments expose this coin. The sample is too small to see the effect." },
      { try: "Toss it 200 times.", set: { truth: 0.6, n: 200, seed: 1 }, see: "The band gets narrow, and nearly four in five experiments now expose the coin. This share is called the **power**. It is worth working out before you collect anything." },
      { try: "Repeat the experiment a few times.", set: { truth: 0.6, n: 60, seed: 4 }, see: "The band jumps around while the blue line stays. The 95% belong to the method: about 95 of 100 bands made this way contain the truth." },
      { try: "Make the coin fair.", set: { truth: 0.5, n: 200, seed: 1 }, see: "About 5% of the experiments still “rule out” a fair coin. That is no fault. It is what 95% means: one miss in twenty tries." },
    ],
    hood: [
      "**1. Work out the estimate:** a share or a mean.",
      "**2. Work out the standard error.** For a mean, it is the standard deviation divided by the root of the number of values.",
      "**3. Go 1.96 standard errors** to each side. The number comes from the bell curve, since averages of many values follow it.",
      "**4. Report both.** “60% (50 to 70)”.",
      "**No formula at hand?** Use the **bootstrap**: draw new samples from your own data, with repetition, and see how much the estimate moves. The middle 95% of the results are your interval.",
      "The bench uses Wilson's interval, which also behaves well for small samples and for shares near 0 or 1.",
    ],
    maths: [
      { say: "The standard error of a mean and of a share:", tex: "SE = \\frac{\\sigma}{\\sqrt n}, \\qquad SE = \\sqrt{\\frac{\\hat p(1-\\hat p)}{n}}", where: [["\\sigma", "the standard deviation of single values"], ["n", "the size of the sample"], ["\\hat p", "the share that you measured"]] },
      { say: "The 95% interval:", tex: "\\hat p \\;\\pm\\; 1.96\\cdot SE" },
      { say: "How many you need for a margin $m$ in the worst case, $p=0.5$:", tex: "n \\approx \\frac{1}{m^2}, \\qquad m = 3\\% \\;\\Rightarrow\\; n \\approx 1100", where: [["m", "the margin to each side"]] },
    ],
    code: "import numpy as np\n\np, n = 0.6, 100\nse = np.sqrt(p * (1 - p) / n)              # 0.049\np - 1.96 * se, p + 1.96 * se               # (0.504, 0.696)\n\n# Bootstrap: works for almost any number you can compute\nanswers = np.array([1] * 60 + [0] * 40)\ndraws = [np.random.choice(answers, n).mean() for _ in range(10_000)]\nnp.percentile(draws, [2.5, 97.5])          # about [0.50 0.70]",
    detail: {
      use: ["You report a number that was measured on a sample: a poll, a test score, a click rate.", "You compare two models on a test with a limited number of questions.", "You plan how much data you need."],
      avoid: ["You looked at everybody. Then there is no sampling error.", "The sample was not random. An interval says nothing about people you never could have reached."],
      mistakes: [
        { see: "“The truth lies in this range with 95%.”", fix: "Strictly, 95% is how often the method succeeds. This one range either contains the truth or not. For everyday use the difference is small." },
        { see: "A huge online poll with a tiny interval is far off.", fix: "Only people who care took part. Size does not cure a one-sided sample." },
        { see: "0 of 20 failed, and the formula gives an interval of width 0.", fix: "The simple formula breaks at 0% and 100%. Use Wilson's interval. As a rule of thumb, the true rate may still be up to 3 ÷ 20 = 15%." },
      ],
    },
    practice: ["If one language model solves 71% of 200 test questions and another 74%, each interval reaches about 6 points to both sides. The headline “new model is better” is not supported. Serious rankings show the interval next to each score."],
    quiz: [
      { q: "You ask four times as many people. What happens to the interval?", options: ["A quarter of the width", "Half the width", "No change"], answer: 1, why: "The width shrinks with the square root: √4 = 2." },
      { q: "Model A scores 80% and model B 82% on 100 questions. What can you say?", options: ["B is better, by two full points", "The difference may well be luck alone", "A is better on harder questions"], answer: 1, why: "Each score has a margin of about 8 points on 100 questions." },
    ],
    deeper: ["**The Bayesian way.** Start with a belief about the unknown value, update it with the data, and you get a whole distribution over it. The middle 95% of that is called a credible interval. Of it you may really say: “with a probability of 95%, the value lies in here”, as long as you accept the belief you began with."],
  },
  {
    slug: "hypothesis-tests", title: "Hypothesis tests and p-values", chapter, minutes: 12, also: ["hypothesis testing", "p-value", "statistical significance", "null hypothesis", "a/b test", "type i error", "type ii error", "permutation test", "t-test", "bonferroni"],
    summary: "Decide whether a difference is real or could just be luck.",
    idea: {
      what: "A hypothesis test is a check of whether luck alone could explain what you see. It gives a **p-value**: how often a difference at least this large would appear if there were no real effect. A small p-value means that luck is a poor explanation.",
      problem: "Your website gets a new button. In the test, visitors with the new button bought a little more. Is the button better, or did a few eager buyers happen to land in that group? If you decide by feeling, you will celebrate a lot of luck.",
      example: {
        say: "Three plants got no fertiliser and grew 5, 6 and 7 cm. Three got some and grew 7, 8 and 9 cm. The means are 6 and 8, so the difference is 2. If the fertiliser did nothing, the labels “with” and “without” would be random. So mix them up in every possible way. There are 20 ways.",
        table: { head: ["Difference after mixing", "In how many of 20 ways"], rows: [["2 or more", "2"], ["between −2 and 2", "16"], ["−2 or less", "2"]] },
        then: "In 4 of 20 ways, pure mixing gives a difference of at least 2 in one direction or the other. The p-value is 4 ÷ 20 = 0.2. That is not rare. With only six plants, luck remains a good explanation, and you need more plants.",
      },
      words: [
        { term: "Null hypothesis", means: "the dull explanation: nothing is going on, and the difference is luck. Written H₀." },
        { term: "p-value", means: "how often luck alone gives a result at least this extreme." },
        { term: "Significant", means: "the p-value is below a limit that was fixed beforehand, usually 0.05. It does not mean “important”." },
        { term: "False alarm", means: "the test says “effect”, but there is none. Also called a type I error." },
      ],
    },
    intuition: ["In court, a person counts as innocent until the evidence says otherwise. The null hypothesis is the accused. A small p-value is strong evidence against it. A large one does not prove innocence. It only means that the evidence was not enough."],
    picture: [{ d: { kind: "flow", nodes: [{ t: "Assume luck", s: "H₀: no effect", tone: "neg" }, { t: "What would luck do?", s: "shuffle the labels" }, { t: "How rare is my result?", s: "the p-value", tone: "pos" }, { t: "Decide", s: "below 0.05: luck is unlikely", tone: "goal" }] }, say: "A test never asks “is my idea right?”. It asks “how well does luck explain this?”." }],
    bench: "Two groups learn with an old and a new method. The bars show the differences that appear when 2,000 times people are assigned to groups by chance. Orange bars are at least as extreme as the measured one.",
    experiments: [
      { try: "The new method does nothing. 20 people per group.", set: { effect: 0, n: 20, seed: 1 }, see: "There is a difference of 2.2 points anyway, because people differ. The p-value is about 0.49: luck does this all the time." },
      { try: "Now it is really 5 points better, but the test misses it.", set: { effect: 5, n: 20, seed: 3 }, see: "The measured difference is 2.3 and the p-value about 0.47. The effect exists, and this small experiment cannot see it. “Not significant” does not mean “no effect”." },
      { try: "Take 100 people per group.", set: { effect: 5, n: 100, seed: 3 }, see: "The blue hill gets narrow, because luck averages out. Now a difference of 5 points is far outside, and the p-value is about 0.001." },
      { try: "Go back to no effect, and look at experiment number 13.", set: { effect: 0, n: 20, seed: 13 }, see: "The p-value is about 0.02: “significant”, although nothing is there. Among 20 useless experiments, about one looks like this. Of the 20 on this bench, it is exactly this one." },
    ],
    hood: [
      "**1. Before you begin**, write down the question, the limit (usually 0.05) and the number of people.",
      "**2. Measure the difference** between the groups.",
      "**3. Ask what luck would do.** Mix all people, split them at random into two groups, and note the difference. Repeat a few thousand times.",
      "**4. Count** how many of these differences are at least as large as yours. Their share is the p-value.",
      "**5. Decide**, and report the size of the effect with its interval and not only the p-value.",
      "The method with mixing is called a **permutation test**. The well-known t-test replaces the mixing by a formula and gives nearly the same answer for most data.",
    ],
    maths: [
      { say: "The p-value is a conditional probability, and the condition is that nothing is going on:", tex: "p = P(\\text{at least as extreme} \\mid H_0)", where: [["H_0", "the null hypothesis"], ["\\mid", "“given”"]] },
      { say: "For two means, count the difference in standard errors:", tex: "t = \\frac{\\bar b-\\bar a}{\\sqrt{\\sigma_a^2/n_a + \\sigma_b^2/n_b}}", where: [["\\bar a, \\bar b", "the two means"], ["\\sigma^2/n", "variance divided by the number of people, for each group"], ["t", "above about 2, the p-value falls below 0.05"]] },
      { say: "If you test $m$ things, luck gets $m$ chances. Demand more of each (Bonferroni):", tex: "\\text{limit per test} = \\frac{0.05}{m}" },
    ],
    code: "import numpy as np\nfrom scipy.stats import ttest_ind, permutation_test\n\nwithout = np.array([5, 6, 7])\nwith_ = np.array([7, 8, 9])\n\ndiff = lambda a, b: b.mean() - a.mean()\npermutation_test((without, with_), diff).pvalue    # 0.2\nttest_ind(without, with_).pvalue                   # 0.07  too few plants to rely on",
    detail: {
      use: ["You compare two versions and people were assigned at random.", "A wrong “yes” would be expensive.", "You can fix the plan before you see the data."],
      avoid: ["You already know that there is a difference and want its size. Give a confidence interval.", "You looked at the data first and then chose the question. The p-value is then worthless. Test it on fresh data."],
      mistakes: [
        { see: "“p = 0.03, so the effect is real with 97%.”", fix: "The p-value is about the data if there is no effect. How likely the effect is also depends on how plausible it was before." },
        { see: "You check every day and stop as soon as p is below 0.05.", fix: "Every look is another chance for luck. Fix the number of visitors beforehand, or use a method made for repeated looks." },
        { see: "A tiny difference is “highly significant”.", fix: "With a million visitors, everything is. Ask whether the size of the effect matters to anybody." },
      ],
    },
    practice: ["Every A/B test of a website works like this bench. Decide beforehand how large a difference matters, work out how many visitors you need to see it, and look at the result once, at the end. New medicines need two such experiments with a clear result before they are allowed."],
    quiz: [
      { q: "A test gives a p-value of 0.03. What does that mean?", options: ["The effect is real, with a 97% chance of being so", "With no effect, this extreme in 3% of cases", "The effect itself is 3% large in size"], answer: 1, why: "It is a statement about the data, given that nothing is going on." },
      { q: "You test 20 useless ideas at a limit of 5%. What should you expect?", options: ["No idea passes the test", "About one passes by luck", "All twenty pass by luck"], answer: 1, why: "20 × 0.05 = 1. Whoever tries many things must demand stronger evidence from each of them." },
    ],
    deeper: ["**Two ways to be wrong.** A false alarm sees an effect that is not there, and its rate is your limit. A miss overlooks a real effect. The share of real effects that you do find is the **power**, and 80% is a common goal. For a fixed number of people, a stricter limit means more misses. Only more data improves both."],
  },
  {
    slug: "information-theory", title: "Entropy", chapter: bits, minutes: 10, also: ["information theory", "bits", "surprise", "self-information", "huffman code", "compression", "shannon", "uncertainty"],
    summary: "How uncertain something is, measured in bits.",
    idea: {
      what: "Entropy is a number that says how uncertain the outcome of something is. It is measured in **bits**, and one bit is the uncertainty of a fair coin toss. It also tells you how short a message about the outcome can be on average.",
      problem: "You send the weather of a desert town every day: nearly always sun. Sending the whole word “sunny” each time is a waste. How short can your messages get on average, without losing anything? Entropy gives the exact limit, for weather, for text and for files.",
      example: {
        say: "The surprise of an event is the number of times you must halve 1 to get its probability. A chance of 1/2 is 1 bit, 1/4 is 2 bits, 1/8 is 3 bits. Entropy is the average surprise.",
        table: { head: ["Weather", "Probability", "Surprise", "Probability × surprise"], rows: [["Sun", "1/2", "1 bit", "0.5"], ["Cloud", "1/4", "2 bits", "0.5"], ["Rain", "1/8", "3 bits", "0.375"], ["Snow", "1/8", "3 bits", "0.375"]] },
        then: "Together: 1.75 bits a day. The code sun = 1, cloud = 01, rain = 001, snow = 000 reaches exactly this. With four equally long codes you would need 2 bits. Frequent things get short codes, just as we say “hi” more often than “congratulations”.",
      },
      words: [
        { term: "Bit", means: "one yes-or-no answer: a 0 or a 1." },
        { term: "Surprise", means: "how unexpected one event is. Rare events carry more of it." },
        { term: "Entropy", means: "the average surprise. Written H." },
        { term: "Code", means: "a fixed sequence of 0s and 1s for each outcome." },
      ],
    },
    intuition: ["“The sun rose this morning” tells you nothing. “It snowed in Chennai” tells you a lot. Or play twenty questions: if your friend always thinks of a cat, you need no questions at all. The more equally likely animals there are, the more yes-or-no questions you need. That number of questions is the entropy."],
    picture: [
      { d: { kind: "curve", x: [0.01, 1], y: [0, 7], xName: "chance", yName: "surprise in bits", lines: [{ f: (x) => -Math.log2(x), tone: "goal" }], dots: [{ x: 0.5, y: 1, name: "coin" }, { x: 0.125, y: 3, name: "1 in 8" }] }, say: "Half as likely means one bit more surprise. A certain event carries none." },
    ],
    bench: "Set how often each kind of weather comes. The table shows its surprise and the shortest possible code.",
    experiments: [
      { try: "Take the weather of the example.", set: { p0: 8, p1: 4, p2: 2, p3: 2 }, see: "Entropy 1.75 bits, and the codes need 1.75 on average. They match, because every probability is a half, a quarter or an eighth." },
      { try: "Make all four equally likely.", set: { p0: 4, p1: 4, p2: 4, p3: 4 }, see: "Entropy 2 bits, the highest value for four outcomes. Nothing is frequent, so no code can be shorter than two digits on average." },
      { try: "Move to the desert.", set: { p0: 13, p1: 1, p2: 1, p3: 1 }, see: "Entropy 0.99 bits, and the best codes need 1.31. A code cannot be shorter than one digit, so there is a gap. Coding several days in one go closes it." },
      { try: "Let the sun shine every day.", set: { p0: 16, p1: 0, p2: 0, p3: 0 }, see: "Entropy 0. You know the weather already, and no message is needed." },
    ],
    hood: [
      "**1. Find the probability** of every outcome, for example by counting.",
      "**2. Work out each surprise:** the logarithm to base 2 of 1 divided by the probability.",
      "**3. Multiply each surprise by its probability** and add everything up.",
      "**Building the codes (Huffman).** Take the two rarest outcomes and join them into one pile. Repeat until there is one pile. Going back down, each split adds a 0 or a 1. So rare outcomes, which were joined early, get long codes. ZIP and JPEG do this.",
    ],
    maths: [
      { say: "The surprise of an event with probability $p$:", tex: "-\\log_2 p = \\log_2\\frac1p", where: [["\\log_2", "how often you must double 1 to get this number: $\\log_2 8 = 3$"]] },
      { say: "Entropy is the average surprise:", tex: "H(p) = -\\sum_i p_i \\log_2 p_i", where: [["p_i", "the probability of outcome $i$"]] },
      { say: "With $n$ equally likely outcomes it reaches its highest value:", tex: "H = \\log_2 n, \\qquad 4 \\text{ outcomes} \\Rightarrow 2 \\text{ bits}" },
      { say: "No code without loss can be shorter on average (Shannon, 1948). A good one is at most 1 bit longer:", tex: "H \\;\\le\\; \\text{average length} \\;<\\; H + 1" },
    ],
    code: "import numpy as np\n\ndef entropy(p):\n    p = np.array(p, dtype=float)\n    p = p[p > 0]                       # something impossible adds nothing\n    return -(p * np.log2(p)).sum()\n\nentropy([1/2, 1/4, 1/8, 1/8])          # 1.75\nentropy([1/4] * 4)                     # 2.0\nentropy([0.99, 0.01])                  # 0.08   almost certain",
    detail: {
      use: ["You want to know how unsure a model is. A flat list of probabilities has high entropy.", "You want to know how far a file can be compressed.", "You choose the best question to ask next. Decision trees do this."],
      avoid: ["The size of the values matters. Entropy only sees probabilities: a loss of 1 rupee and of 1 million look the same.", "You compare two beliefs. That is the job of cross-entropy, in the next lesson."],
      mistakes: [
        { see: "The program returns NaN.", fix: "The logarithm of 0 is minus infinity. Leave out outcomes with a probability of 0." },
        { see: "Your number differs from the one in a paper by a factor of 1.44.", fix: "They used the natural logarithm, which measures in nats. One nat is about 1.44 bits." },
        { see: "Compressing a ZIP file again does not make it smaller.", fix: "Its bits already look random, so the entropy is at its maximum. There is nothing left to save." },
      ],
    },
    practice: ["English text needs about 1 bit per letter once you know what came before, and far less than the 8 bits in which a letter is usually stored. That is why text files shrink so well, and why a program can guess the next word at all. Password strength is given in bits of entropy too."],
    quiz: [
      { q: "A model gives the right word a chance of 1 in 16. How large is its surprise?", options: ["4 bits", "16 bits", "1/16 bit"], answer: 0, why: "Halving four times gets you from 1 to 1/16, and each halving is one bit." },
      { q: "Which has the higher entropy?", options: ["A fair coin, hardest to predict", "A coin that shows heads 9 times in 10", "Both have exactly the same entropy"], answer: 0, why: "The loaded coin is easier to predict. Its entropy is only 0.47 bits, against 1 bit for the fair one." },
    ],
    deeper: ["**Mutual information.** How much does knowing Y tell you about X? Take the entropy of X and subtract what is left of it once Y is known. The difference, $I(X;Y) = H(X) - H(X\\mid Y)$, is 0 only if the two are independent. Unlike correlation, it also notices curved relations."],
  },
  {
    slug: "cross-entropy", title: "Cross-entropy and KL divergence", chapter: bits, minutes: 11, also: ["cross-entropy", "kl divergence", "relative entropy", "perplexity", "log loss", "nats", "kullback-leibler"],
    summary: "The price you pay for believing the wrong probabilities.",
    idea: {
      what: "Cross-entropy is the average surprise you feel when the world follows one set of probabilities and you believe another. The **KL divergence** is the part of it that you could have avoided: the extra surprise that comes from being wrong.",
      problem: "Two weather forecasters give probabilities, not just “rain” or “sun”. Both are sometimes surprised. Who is better? You need a score that rewards honest probabilities, and that punishes being sure and wrong. Every language model is trained with exactly this score.",
      example: {
        say: "In reality, it rains on half of the days. Forecaster A says 50% every day. Forecaster B says 25%. The surprise at a day is log₂(1 ÷ the probability that was given to what happened).",
        table: { head: ["Forecaster", "Surprise at rain", "Surprise at dry", "Average"], rows: [["A: 50% rain", "1 bit", "1 bit", "1.00"], ["B: 25% rain", "2 bits", "0.415 bits", "½ × 2 + ½ × 0.415 = 1.21"]] },
        then: "A's cross-entropy is 1 bit. That is also the entropy of the weather, so nobody can do better. B pays 1.21 bits. The difference of 0.21 bits is the KL divergence: the price of B's wrong belief.",
      },
      words: [
        { term: "p", means: "how the world really is." },
        { term: "q", means: "what you, or a model, believe." },
        { term: "Cross-entropy", means: "the average surprise with the belief q in a world p. Written H(p, q)." },
        { term: "KL divergence", means: "cross-entropy minus entropy. Zero only if the belief is right." },
      ],
    },
    intuition: ["You pack for a trip. If you know the weather there, you still cannot avoid every surprise, because weather is uncertain. That part is the entropy. If you packed for the wrong country, you are cold on top of it. That extra trouble is the KL divergence. The cross-entropy is all of your trouble together."],
    picture: [{ d: { kind: "bars", items: [{ t: "Entropy", v: 1, note: "1.00 bit: cannot be avoided", tone: "pos" }, { t: "+ KL divergence", v: 0.21, note: "0.21 bits: the price of being wrong", tone: "neg" }, { t: "= Cross-entropy", v: 1.21, note: "1.21 bits: what you feel", tone: "goal" }] }, say: "Training a model can only shrink the middle bar." }],
    bench: "The weather follows the orange shares. A forecaster believes the blue ones.",
    experiments: [
      { try: "Start with a forecaster who thinks all four are equally likely.", set: { p0: 8, p1: 4, p2: 3, p3: 1, q0: 4, q1: 4, q2: 4, q3: 4 }, see: "Every day costs exactly 2 bits, because each of four equal options does. The weather's own entropy is only 1.70 bits, so 0.30 bits a day are wasted." },
      { try: "Give the forecaster the right belief.", set: { p0: 8, p1: 4, p2: 3, p3: 1, q0: 8, q1: 4, q2: 3, q3: 1 }, see: "The extra cost is zero. The remaining 1.70 bits cannot be removed by anyone who sees only these shares." },
      { try: "Let the forecaster be sure that it never snows.", set: { p0: 8, p1: 4, p2: 3, p3: 1, q0: 8, q1: 4, q2: 4, q3: 0 }, see: "One snowy day is infinitely surprising. This is why language models never give any word a chance of exactly zero." },
      { try: "Make the weather certain: sun every day.", set: { p0: 16, p1: 0, p2: 0, p3: 0, q0: 8, q1: 4, q2: 3, q3: 1 }, see: "Entropy falls to zero, since there is nothing left to learn from a day. All of the forecaster's 1 bit is now waste." },
    ],
    hood: [
      "**1. The model gives a probability** to every possible answer.",
      "**2. Look at the right answer** and take the probability that the model gave it. All others are ignored.",
      "**3. Take minus the logarithm.** A probability near 1 costs almost nothing, a small one costs a lot.",
      "**4. Average over all examples.** This is the number that training makes smaller.",
      "**Why this and not the KL divergence?** The entropy belongs to the data and does not depend on the model. So making one smaller makes the other smaller by the same amount, and cross-entropy is easier to compute. Libraries use the natural logarithm, which measures in **nats**.",
    ],
    maths: [
      { say: "The average surprise when the world follows $p$ but you believe $q$:", tex: "H(p,q) = -\\sum_i p_i \\log_2 q_i", where: [["p_i", "how often outcome $i$ really happens"], ["q_i", "the probability that you gave it"]] },
      { say: "The avoidable part. It is never negative:", tex: "D_{KL}(p\\,\\|\\,q) = H(p,q) - H(p) = \\sum_i p_i \\log_2\\frac{p_i}{q_i}", where: [["H(p)", "the entropy, from the last lesson"], ["\\|", "separates reality from belief"]] },
      { say: "For one example with a known right answer, a single term is left:", tex: "\\text{loss} = -\\log q_{\\text{right answer}}" },
      { say: "Perplexity turns the bits back into a number of options:", tex: "\\text{perplexity} = 2^{H(p,q)}" },
    ],
    code: "import numpy as np\n\np = np.array([8, 4, 3, 1]) / 16\nq = np.full(4, 0.25)\n\nentropy = -(p * np.log2(p)).sum()        # 1.70 bits\ncross   = -(p * np.log2(q)).sum()        # 2.00 bits\nkl      = cross - entropy                # 0.30 bits\n\n# In PyTorch: give it the raw scores, not probabilities\n# loss = torch.nn.functional.cross_entropy(scores, right_answers)",
    detail: {
      use: ["You train a model that chooses among classes or words.", "You compare forecasts that are given as probabilities.", "You want one distribution to stay close to another, as in distillation."],
      avoid: ["The answer is a number such as a price. Use the squared error.", "You need a real distance. KL from p to q is not the same as from q to p."],
      mistakes: [
        { see: "The loss is infinite.", fix: "The model gave the right answer a probability of 0. Use the library function that works on raw scores, or limit probabilities to a tiny minimum." },
        { see: "The loss is stuck at 2.30 with 10 classes.", fix: "That is the natural logarithm of 10: the model guesses blindly. Check the labels and the learning rate." },
        { see: "Accuracy rises, but the cross-entropy gets worse.", fix: "The model is right more often, but much too sure when it is wrong. Look at its calibration." },
      ],
    },
    practice: ["Language models are compared by **perplexity**, which is 2 to the power of the cross-entropy in bits. A perplexity of 8 means that the model is as unsure as if it chose among 8 equally likely words."],
    quiz: [
      { q: "Can cross-entropy be lower than entropy?", options: ["Yes, with a confident model", "No, never: entropy is the floor", "Yes, if the model is perfect"], answer: 1, why: "The difference is the KL divergence, which is zero for a perfect belief and positive for any other." },
      { q: "A model gives the right answer 90%, then 50%, then 1%. Which costs the most?", options: ["The first", "The second", "The third"], answer: 2, why: "Surprise at 1% is 6.6 bits, against 1 bit and 0.15 bits. Being sure and wrong is expensive." },
    ],
    deeper: ["**The direction matters.** $D_{KL}(p\\,\\|\\,q)$ punishes q for missing something that happens. $D_{KL}(q\\,\\|\\,p)$ punishes q for inventing something that does not. Distillation, variational autoencoders and preference optimization each contain one of the two. The choice shapes what the model does when it cannot get everything right: cover everything vaguely, or do one part well."],
  },
];
