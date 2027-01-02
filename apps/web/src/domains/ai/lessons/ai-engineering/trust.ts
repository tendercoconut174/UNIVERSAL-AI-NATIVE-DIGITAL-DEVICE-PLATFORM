import type { Lesson } from "../../../types.ts";

const chapter = "Trust (explanations, fairness and attacks)";

export const TRUST: Lesson[] = [
  {
    slug: "explaining-predictions", title: "Explaining predictions with SHAP", chapter, minutes: 13, also: ["explainability", "shap", "shapley values", "lime", "feature importance", "permutation importance", "counterfactual", "interpretable", "xai", "partial dependence", "saliency map"],
    summary: "Work out how much each input contributed to one decision.",
    idea: {
      what: "Explaining a prediction means saying how much each input moved the answer. SHAP is a method that divides the difference between this answer and the average answer fairly among the inputs.",
      problem: "A model refuses a loan, and the person asks why. The model is made of 500 trees, and nobody can read them. You also want to know it yourself: perhaps the model relies on something that it should not use.",
      example: {
        say: "A model with two inputs. We ask what it says if it knows only some of them. Unknown inputs are averaged over all customers.",
        table: { head: ["The model knows", "It says"], rows: [["nothing", "50%"], ["only the income", "60%"], ["only the debt", "30%"], ["both", "35%"]] },
        then: "Income first, then debt: +10 and −25. Debt first, then income: −20 and +5. The averages are +7.5 for the income and −22.5 for the debt. Together that is −15, exactly the way from 50% to 35%.",
      },
      words: [
        { term: "Shapley value", means: "the share of one input, averaged over all orders in which the inputs can be revealed." },
        { term: "Base value", means: "what the model says on average, with nothing known." },
        { term: "Permutation importance", means: "how much worse the model gets when one column is shuffled." },
        { term: "Counterfactual", means: "the smallest change that would have led to another decision." },
      ],
    },
    intuition: [
      "Three friends share a taxi. Alone, each trip would have cost something else. How do you split the fare fairly? One answer: let them get in one after the other, in every possible order, and note each time how much the fare grows. Everybody pays their average.",
      "A model that refuses a loan can be taken apart in the same way. The inputs “get in” one after another, and we note how much the answer moves each time. The averages are called **Shapley values**. They come from game theory, and they add up exactly to the difference between this person and the average.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "Income", v: 6, tone: "pos", note: "+6" }, { t: "Debt", v: -32, tone: "neg", note: "−32" }, { t: "Years", v: 0, note: "0" }, { t: "Late payments", v: -19, tone: "neg", note: "−19" }] }, say: "Beginning at 51% for an average person, these four steps lead to 5% for this one." },
    ],
    bench: "A model that decides on loans, one person, and the share of each input. All values are worked out exactly, over all 16 sets of inputs.",
    experiments: [
      { try: "Look at a person with high debt and late payments.", set: { income: 6, debt: 8, years: 4, late: 4 }, see: "Debt moves the answer most, and late payments come second. The good income helps, but not enough." },
      { try: "Take away the debt and leave the rest.", set: { income: 6, debt: 1, years: 4, late: 4 }, see: "The bar for late payments shrinks although nobody touched them. In this model, late payments weigh more if the debt is high. The share of an input depends on the others." },
      { try: "Make this person average.", set: { income: 5, debt: 4, years: 4, late: 1 }, see: "All bars are nearly flat. An explanation always answers “compared with whom?”. Here it is the average customer." },
    ],
    hood: [
      "**1. Start with the base value:** the average answer over many customers.",
      "**2. Reveal the inputs one after the other** and note how much the answer moves.",
      "**3. Do this for every possible order.**",
      "**4. Average the moves of each input.** These are its Shapley values.",
      "**5. Check the sum.** Base value plus all shares gives the answer of the model, without a remainder.",
      "**What it costs.** With $n$ inputs there are $2^n$ sets. For 4 that is nothing, for 100 it is hopeless. The SHAP library draws a sample, or uses the structure of trees, for which there is a fast exact method.",
      "**For the whole model**, average the size of the shares over many people. A simpler test is permutation importance: shuffle one column and see how much worse the model gets. If two columns say nearly the same, both look unimportant, because each can stand in for the other.",
    ],
    maths: [
      { say: "What the model says if only the inputs in the set $S$ are known, and the others are drawn from the crowd:", tex: "v(S) = \\mathbb{E}\\big[f(x_S,\\,X_{\\text{rest}})\\big]", where: [["S", "the inputs that are known"], ["X_{\\text{rest}}", "the unknown inputs, taken from other customers"]] },
      { say: "The value of input $i$ is what it adds, averaged over all orders:", tex: "\\varphi_i = \\sum_{S\\,\\not\\ni\\, i} \\frac{|S|!\\,(n-|S|-1)!}{n!}\\,\\big[v(S\\cup\\{i\\}) - v(S)\\big]", where: [["n", "the number of inputs"], ["v(S\\cup\\{i\\})-v(S)", "how far input $i$ moves the answer. In the example +10 and +5 for the income"]] },
      { say: "The parts add up, without a remainder:", tex: "f(x) = v(\\varnothing) + \\sum_i \\varphi_i", where: [["v(\\varnothing)", "the base value, 50% in the example"], ["\\varphi_i", "+7.5 and −22.5"]] },
    ],
    code: `import shap

explain = shap.TreeExplainer(model)       # exact and fast for boosted trees
values = explain(X_test)
shap.plots.waterfall(values[0])           # one person, step by step
shap.plots.beeswarm(values)               # all people at once`,
    detail: {
      use: ["A single decision has to be explained to a person.", "You suspect that the model relies on the wrong thing.", "Trees and boosted trees, where the exact method is fast."],
      avoid: ["To find causes in the world. A share says what the model used, and not what would help.", "Inputs that belong closely together. The method then asks about people who cannot exist."],
      mistakes: [
        { see: "“If I pay back my debt, will I get the loan?”", fix: "The share does not promise that. Change the input and ask the model again." },
        { see: "An unimportant column gets a large share.", fix: "Check whether it gives away the answer or stands in for another column." },
        { see: "Explanations change from run to run.", fix: "The sample is too small. Use more background customers, or the exact method for trees." },
      ],
    },
    practice: ["In many countries, somebody who is refused a loan has a right to the main reasons.", "Data teams use the same tool to find faults. If the most important input for detecting pneumonia is the hospital's stamp on the X-ray, the model has learned the wrong thing.", "For the person concerned, a counterfactual is often more useful: “with a debt of 4 instead of 8, you would have got it”."],
    quiz: [
      { q: "“Late payments” has a large negative share. What does this say?", options: ["If the person pays on time from now on, they will get the loan", "The model relied on it here, compared with an average customer", "Late payments cause refusals for everybody with a similar record"], answer: 1, why: "The explanation is about the model and not about the world. It does not even promise what the model says after a change, since the shares depend on each other." },
      { q: "How do you explain a single decision of a boosted model with 500 trees?", options: ["Read all 500 trees and follow the path this customer took", "Work out how much each input moved this particular answer", "Ask the model to describe its reasoning in plain words instead"], answer: 1, why: "Nobody can read 500 trees. Shapley values need only the answers of the model." },
    ],
    deeper: ["If inputs belong together, drawing them independently creates people who do not exist: a 20-year-old with 30 years in the job. The model is then asked about cases it has never seen. For pictures and text, one uses slopes (**saliency**, integrated gradients), but some of these maps hardly change if the network is replaced by a random one. When a decision matters a lot, consider a model that needs no explanation: a small tree, or a sum of simple curves. On tables, it is often almost as good."],
  },
  {
    slug: "fairness", title: "Fairness in machine learning", chapter, minutes: 14, also: ["bias", "discrimination", "responsible ai", "ai ethics", "equal opportunity", "demographic parity", "disparate impact", "eu ai act", "model card"],
    summary: "Check whether a model treats groups of people differently, and what “fair” can mean.",
    idea: {
      what: "Fairness means that a model does not treat groups of people worse without a good reason. There are several ways to measure it, and they often contradict each other.",
      problem: "A bank uses a model for loans. On average it is good. But of the reliable customers in one group, far fewer get a loan than in the other. The average hides this, and those who are refused can never prove the model wrong.",
      example: {
        say: "Two groups of 100 people each. The model gives loans to those with a high score.",
        table: { head: ["", "Group A", "Group B"], rows: [["would pay back", "60", "30"], ["of these, get a loan", "54", "21"], ["chance of a reliable person", "90%", "70%"], ["loans in total", "62", "26"]] },
        then: "Equal shares would mean equally many loans in both groups. Equal opportunity would mean the same chance for reliable people, 90% and 90%. If the groups differ, you cannot have both with one rule for all.",
      },
      words: [
        { term: "Base rate", means: "the share of people in a group for whom the answer is really yes." },
        { term: "Demographic parity", means: "equal shares of positive decisions in all groups." },
        { term: "Equal opportunity", means: "the same chance for all who deserve a yes." },
        { term: "Proxy", means: "a column that gives away another one, such as a postcode that gives away the origin." },
      ],
    },
    intuition: [
      "Two schools send pupils to the same exam. In one of them, fewer had good teachers. Is it fair to use the same pass mark for all? To admit equally many from both? To make sure that every talented pupil has the same chance? Each of these sounds right. Together, they contradict each other.",
      "A model learns from the past, with everything that was unfair in it. Even an honest score can treat groups differently. Arithmetic cannot say what is fair. But it can show **what each choice costs, and whom**.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "History", s: "who was given a chance", tone: "neg" }, { t: "Data" }, { t: "Model" }, { t: "Decision", s: "who gets one now", tone: "pos" }], back: "becomes tomorrow's data" }, say: "Whoever is refused can never prove the model wrong. So mistakes can feed themselves." },
    ],
    bench: "4,000 people in each group. Orange would pay the loan back, blue would not. The score is an honest chance in both groups.",
    experiments: [
      { try: "Use the same limit for all.", set: { cut: 0.5, rate: 0.3, rule: "cut" }, see: "Of the good customers in group A, 87% get a loan, in group B only about 69%. The score is honest, and yet it is harder for a good person from group B to be recognised." },
      { try: "Give both groups equally many loans.", set: { cut: 0.5, rate: 0.3, rule: "share" }, see: "The limit for group B falls far down. Many of these loans will not be paid back, and that harms the people who took them as well." },
      { try: "Give good customers the same chance.", set: { cut: 0.5, rate: 0.3, rule: "chance" }, see: "A middle way. The groups now have different limits, and somebody will ask why two people with the same score are treated differently." },
      { try: "Make the groups alike.", set: { cut: 0.5, rate: 0.6, rule: "cut" }, see: "All three demands are met at once, nearly to the digit. The conflict comes from the difference in the world, not from the model." },
    ],
    hood: [
      "**1. Ask who can be harmed**, and by which mistake.",
      "**2. Choose the kind of fairness** that fits, and write down why. This is a decision for people, not for a formula.",
      "**3. Measure for each group:** share of positive decisions, recall, precision, calibration.",
      "**4. Look at combinations**, such as older women. A model can be fair to each group alone and unfair to a combination.",
      "**5. Look for the cause.** Too few examples? A crooked label? A proxy?",
      "**6. Change something** and measure again.",
      "**Leaving out the group does not help much.** The postcode, the first name or the school give it away. And without the group you cannot even check. So many teams keep it apart from the model and use it only for tests.",
      "**The label itself can be crooked.** “Was arrested” is not “committed a crime”. In one well-known case, a health programme chose patients by past costs and overlooked sick Black patients, on whom less had been spent. The repair was a better label.",
    ],
    maths: [
      { say: "Three demands for groups $A$ and $B$, with the decision $\\hat Y$ and the truth $Y$. **Equal shares** (demographic parity):", tex: "P(\\hat Y=1\\mid A) = P(\\hat Y=1\\mid B)", where: [["\\hat Y", "the decision of the model, 1 for yes"], ["A, B", "the groups"]] },
      { say: "**Equal opportunity**: those who deserve it have the same chance.", tex: "P(\\hat Y=1\\mid Y=1, A) = P(\\hat Y=1\\mid Y=1, B)", where: [["Y", "the truth, 1 if the person would pay back. 90% and 70% in the example"]] },
      { say: "**Calibration**: the same score $s$ means the same in both groups.", tex: "P(Y=1\\mid s, A) = P(Y=1\\mid s, B) = s", where: [["s", "the score"]] },
      { say: "If the groups have different base rates and the score is not perfect, these cannot all hold at once:", tex: "P(Y=1\\mid A)\\ne P(Y=1\\mid B)\\ \\Rightarrow\\ \\text{choose}" },
    ],
    code: `import numpy as np

group = np.array(["A"] * 5 + ["B"] * 5)
truth = np.array([1, 1, 1, 0, 0, 1, 1, 0, 0, 0])
loan = np.array([1, 1, 1, 1, 0, 1, 0, 0, 0, 0])

for g in ("A", "B"):
    me = group == g
    share = loan[me].mean()                      # demographic parity compares this
    chance = loan[me & (truth == 1)].mean()      # equal opportunity compares this
    right = truth[me & (loan == 1)].mean()       # precision for each group
    print(g, round(share, 2), round(chance, 2), round(right, 2))`,
    detail: {
      use: ["**Equal opportunity** when the yes is a benefit that people have earned: loans, jobs, places at a university.", "**Equal shares** when the label itself comes from an unfair past.", "**Calibration for each group** when people read the score as a chance, as in medicine."],
      avoid: ["Reporting one average for everybody.", "Setting different limits per group without legal advice. In some countries and areas it is not allowed."],
      mistakes: [
        { see: "“We do not store the gender, so we are fair.”", fix: "Other columns give it away. Measure the results." },
        { see: "One group has far more mistakes.", fix: "Count its examples in the training data. Often there are too few. Collect more." },
        { see: "The numbers get worse from year to year.", fix: "The model creates its own data. Give a small random part of the refused a chance, if you can." },
      ],
    },
    practice: ["Write a **model card**: what the model is for, who was in the data, and the numbers for each group. Give people a way to object to a human being.", "The EU's AI Act treats uses such as credit, hiring and education as high risk and links them to duties of this kind. Its dates have been moved, so look up the present state."],
    quiz: [
      { q: "Two people have the same score but belong to different groups with different limits. Which demand is behind this?", options: ["The same limit for all, whatever group a person belongs to", "The same chance for those who deserve it, across both groups", "The same average score for both groups, by adjusting the model"], answer: 1, why: "If the scores of the groups are distributed differently, equal chances for the good ones need different limits." },
      { q: "You remove the column “gender”. Is the model fair now?", options: ["Yes; without the column, the model cannot know anybody's gender", "Not necessarily, since other columns can give the gender away instead", "Yes, if the remaining columns are all about money and payments"], answer: 1, why: "Such stand-ins are called proxies. You have to measure the results per group." },
    ],
    deeper: ["You can act at three places. **Before** training: collect more data from the group that is missing, or weigh the rows. **During** training: add the demand to the loss. **After** it: set the limits per group, as here. The last is the easiest, and in some countries it is not allowed. For language models, fairness has further sides: whose language is understood, how people are described, and who appears in a story about a doctor."],
  },
  {
    slug: "adversarial-examples", title: "Adversarial examples", chapter, minutes: 13, also: ["adversarial attack", "fgsm", "pgd", "robustness", "adversarial training", "data poisoning", "backdoor", "security", "evasion", "randomised smoothing"],
    summary: "Tiny changes to an input that make a model give a wrong answer.",
    idea: {
      what: "Adversarial examples are inputs that somebody has changed on purpose, so slightly that people do not notice, to make a model give a wrong answer.",
      problem: "A model that makes no mistake in your test can still be fooled. Your test contains ordinary pictures. An attacker does not send ordinary pictures but looks for the one change that hurts the model most.",
      example: {
        say: "A model adds up four points with the weights 2, −1, 3 and −2. Above 0 it says “ring”. No point may change by more than 0.1.",
        table: { head: ["Point", "Weight", "Chosen change", "Effect on the score"], rows: [["0.5", "2", "−0.1", "−0.2"], ["0.4", "−1", "+0.1", "−0.1"], ["0.2", "3", "−0.1", "−0.3"], ["0.3", "−2", "+0.1", "−0.2"]] },
        then: "The score was 1.0 − 0.4 + 0.6 − 0.6 = 0.6. The four changes add up to −0.8, so it is now −0.2 and the model says “cross”. Random changes would mostly have cancelled each other.",
      },
      words: [
        { term: "Perturbation", means: "the small change that is added to the input." },
        { term: "ε (epsilon)", means: "the largest change allowed for a single point." },
        { term: "Adversarial training", means: "training on attacked examples, so that the attack loses its effect." },
        { term: "Poisoning", means: "an attack on the training data instead of the input." },
      ],
    },
    intuition: [
      "A hundred people push a car. One of them alone would not move it by a millimetre. But if all push in the same direction at the same moment, it rolls.",
      "A picture has thousands of points. Change each of them by a tiny amount, too little to see. If the changes are random, they cancel out. But if each goes in exactly the direction that pushes the model's score, they add up, and a ring becomes a cross.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Picture", s: "clearly a ring" }, { t: "+ tiny change", s: "chosen for each point", tone: "neg" }, { t: "Looks the same", s: "to you" }, { t: "“Cross”", s: "to the model", tone: "pos" }] }, say: "The change is not noise. It is aimed." },
    ],
    bench: "A model that tells rings from crosses in noisy pictures of 256 points. It was trained in your browser a moment ago and makes no mistakes.",
    experiments: [
      { try: "Change no point by more than 0.06.", set: { eps: 0.06, hard: false, one: 1 }, see: "To the eye, the first and the last picture are the same. The noise in the picture is twice as strong. Of 200 pictures, the model now gets fewer than a quarter right." },
      { try: "Take a third of that.", set: { eps: 0.02, hard: false, one: 1 }, see: "Here the model holds. Networks for real photos have far more points, and there changes of about 0.03 (8 of 255 steps) are usually enough to fool an unprotected model." },
      { try: "Train on attacked pictures as well.", set: { eps: 0.06, hard: true, one: 1 }, see: "About twice as many pictures now survive the attack. The model has learned to trust the points that really matter and to ignore the rest. It is better and still far from safe." },
    ],
    hood: [
      "**1. Take an input that the model gets right.**",
      "**2. Calculate the slope of the loss with respect to the input.** Backpropagation gives it for free. In training you use the slope for the weights, here the one for the points.",
      "**3. Move each point by ε** in the direction that makes the loss larger.",
      "**4. For deep networks, repeat** with many small steps and stay within ε. This is called **PGD** and is much stronger than a single step.",
      "**5. To defend yourself**, do this during training and learn from the attacked pictures.",
      "**The attacker does not need your model.** An attack made for one model often fools another that was trained on similar data. It is also possible to feel the way by asking many questions and watching the answers.",
    ],
    maths: [
      { say: "Training changes the weights so that the loss falls. An attack changes the **input** so that the loss rises. No point may move by more than $\\epsilon$ (the **fast gradient sign method**):", tex: "x_{\\text{adv}} = x + \\epsilon\\cdot\\text{sign}\\big(\\nabla_x L(x,y)\\big)", where: [["\\nabla_x L", "the slope of the loss for each point of the input"], ["\\text{sign}", "only the direction, +1 or −1"], ["\\epsilon", "0.1 in the example"]] },
      { say: "Why so little is enough: for a score $\\mathbf{w}\\cdot\\mathbf{x}$, all changes add up. With $n$ points, the push grows with $n$:", tex: "\\mathbf{w}\\cdot(\\mathbf{x}_{\\text{adv}}-\\mathbf{x}) = \\epsilon\\sum_i|w_i| \\approx \\epsilon\\,n\\,\\overline{|w|}", where: [["\\sum_i|w_i|", "2 + 1 + 3 + 2 = 8 in the example, so the score moves by 0.8"]] },
      { say: "Random changes of the same size only grow with the root:", tex: "\\approx \\epsilon\\,\\sqrt n\\;\\overline{|w|}" },
      { say: "The defence is to train on the worst case (**adversarial training**):", tex: "\\min_{\\mathbf{w}} \\mathbb{E}\\Big[\\max_{\\lVert\\delta\\rVert_\\infty\\le\\epsilon} L(x+\\delta,\\,y)\\Big]", where: [["\\delta", "the change that hurts most"], ["\\lVert\\delta\\rVert_\\infty", "the largest change of a single point"]] },
    ],
    code: `import numpy as np

w = np.array([2.0, -1.0, 3.0, -2.0])
x = np.array([0.5, 0.4, 0.2, 0.3])

def attack(x, w, eps):
    """For a linear score, the best attack can be written down directly."""
    return x - eps * np.sign(w)

print(w @ x)                          # 0.6: "ring"
print(w @ attack(x, w, 0.1))          # -0.2: "cross"

noise = np.random.default_rng(0).choice([-0.1, 0.1], size=(1000, 4))
print(np.mean((x + noise) @ w > 0))   # random changes rarely matter`,
    detail: {
      use: ["Test this when somebody gains from a wrong answer: spam, fraud, face recognition, content filters.", "Adversarial training, if the same small changes will really be tried."],
      avoid: ["Spending on it before the ordinary mistakes are repaired.", "Relying on a defence that only hides the slope. Such defences were broken again and again."],
      mistakes: [
        { see: "The defence stops every attack that you tried.", fix: "You tried weak ones. Attack it with many steps, and with full knowledge of the defence." },
        { see: "After adversarial training, normal accuracy falls.", fix: "This is the usual price. Allow smaller changes, or use more data." },
        { see: "Strange behaviour with one particular word or sticker.", fix: "Perhaps the training data was poisoned. Check where the examples with it come from." },
      ],
    },
    practice: ["Printed stickers have fooled classifiers of road signs, and patterned glasses have fooled face recognition.", "For most teams, the greater dangers are nearer: spam that is worded to slip through, poisoned examples from the web, and **prompt injection**, the same idea with words. Let nothing important depend on one model alone."],
    quiz: [
      { q: "Why does random noise of the same size do so little?", options: ["Its pushes point in all directions and largely cancel each other out", "It is smaller than the chosen noise, even at the same measured size", "Random noise is removed by the first layer of the network entirely"], answer: 0, why: "The size is the same. What counts is that the chosen changes all push the score the same way." },
      { q: "What does adversarial training usually cost?", options: ["Nothing; robustness comes free once the attacks are understood", "Several times the computing time, and often some normal accuracy", "A larger model, since small models cannot be made robust at all"], answer: 1, why: "Every step needs an attack first, and a model that ignores fragile hints loses some that were useful." },
    ],
    deeper: ["Why does this exist at all? One view is that such hints are not faults. Fine patterns really do go along with the class in the data, so a model that wants to be right uses them, although people do not see them. Many defences have been published and broken soon after, often because they only hid the slope. A few methods give a **proof** for small changes, for example by averaging over many noisy copies (randomised smoothing)."],
  },
];
