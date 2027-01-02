import type { Lesson } from "../../../types.ts";

const chapter = "The basics (learning from examples)";

export const BASICS: Lesson[] = [
  {
    slug: "what-is-machine-learning", title: "What is machine learning?", chapter, minutes: 10, also: ["features and labels", "examples", "model", "generalisation", "data quality", "training", "inference"],
    summary: "Programs that find a rule from examples, instead of being told the rule.",
    idea: {
      what: "What people call machine learning is a way to make a program find a rule by itself, from examples. You show it cases with the right answer, and it adjusts a rule until the rule fits them. The rule that comes out is called a **model**.",
      problem: "You want to sort ripe mangoes from unripe ones by camera. Writing the rule down is surprisingly hard: how soft is soft enough, and how red? But it is easy to collect 100 mangoes and note for each one whether it was ripe. Machine learning turns those notes into the rule.",
      example: {
        say: "Four mangoes were pressed, on a scale from 0 (hard) to 10 (soft): 2 and 4 were unripe, 6 and 8 were ripe. The rule has the form “ripe if softer than some limit”. The program tries limits and counts its mistakes.",
        table: { head: ["Limit", "Softness 2", "Softness 4", "Softness 6", "Softness 8", "Mistakes"], rows: [["3", "unripe", "ripe ✗", "ripe", "ripe", "1"], ["5", "unripe", "unripe", "ripe", "ripe", "0"], ["7", "unripe", "unripe", "unripe ✗", "ripe", "1"], ["9", "unripe", "unripe", "unripe ✗", "unripe ✗", "2"]] },
        then: "The limit 5 makes no mistakes, so the program keeps it. Nobody told it the number 5. Now it can judge a mango that it has never seen: softness 7 means ripe.",
      },
      words: [
        { term: "Feature", means: "something you can measure about each case, such as softness or colour." },
        { term: "Label", means: "the answer you want to know, such as ripe or unripe." },
        { term: "Model", means: "the rule that was learned. Inside, it is a formula with some numbers in it." },
        { term: "Training", means: "adjusting those numbers until the rule fits the examples." },
        { term: "Generalising", means: "being right about new cases too. This is the real aim." },
      ],
    },
    intuition: ["You can tell a ripe mango by touch, yet you could hardly write down how. You learned it from the hundred mangoes you have held. Machine learning gives a program the same chance: plenty of examples, and time to adjust."],
    picture: [
      { d: { kind: "grids", items: [{ m: [[0.8, 0.7], [0.2, 0.9], [0.1, 0.2]], rows: ["mango 1", "mango 2", "mango 3"], cols: ["soft", "red"], name: "features" }, "→", { m: [[1], [1], [0]], cols: ["ripe"], name: "labels" }] }, say: "**Features** are what you can measure. The **label** is what you want to know. Each row is one example." },
      { d: { kind: "flow", nodes: [{ t: "Examples", s: "features and labels" }, { t: "Learning", s: "adjust the rule to fit", tone: "neg" }, { t: "A model", s: "the rule, as numbers", tone: "goal" }, { t: "New mango", s: "features only", tone: "pos" }] }, say: "The aim is never to be right about the examples. We know those answers already. The aim is to be right about the next mango." },
    ],
    bench: "Move the dashed line to split ripe from unripe. Then let the program learn its own.",
    experiments: [
      { try: "Do your best by hand, then press **Let it learn**.", set: { n: 30, wrong: 0, playing: true }, see: "The program does not see the picture as you do. It nudges three numbers to make fewer mistakes, about a hundred times." },
      { try: "Give it only four examples.", set: { n: 4, wrong: 0, playing: true }, see: "It does well, because these two crowds lie far apart. But look at how many different lines would split just four points. Which one it finds is mostly luck. Try 6 and 8 and watch the line jump." },
      { try: "Now label 40% of the examples wrongly.", set: { n: 120, wrong: 40, playing: true }, see: "It gets a good deal worse. Still, it scores better than the labels it was taught with, of which only 60% are right, because random mistakes partly cancel out. If someone always mislabelled the same kind of mango, the program would faithfully learn that mistake." },
    ],
    hood: [
      "**1. Collect examples.** Each one has its features and its label. Good examples look like the cases you will meet later.",
      "**2. Choose a kind of rule.** On the bench it is a straight line. It could be a tree of questions or a network. The kind fixes which rules are possible.",
      "**3. Say what a mistake costs.** The program needs one number for “how wrong am I?”. It is called the loss.",
      "**4. Train.** Change the numbers in the rule a little, so that the loss falls. Repeat until it stops falling.",
      "**5. Test on new cases.** Hold some examples back and check them at the end. Being right about examples that it was trained on proves nothing.",
      "**6. Use it, and keep watching.** The world changes, and then the rule no longer fits.",
      "**How large is a model?** On the bench it has three numbers. GPT-3 has 175 billion. The six steps are the same.",
    ],
    maths: [
      { say: "A model is a function with adjustable numbers. It turns features into a guess:", tex: "\\hat{y} = f(\\mathbf{x};\\ \\mathbf{w})", where: [["\\mathbf{x}", "the features of one case, as a list"], ["\\mathbf{w}", "the adjustable numbers, called parameters or weights"], ["\\hat{y}", "the guess (say “y hat”)"]] },
      { say: "On the bench the model is a straight line. Which side a mango falls on decides:", tex: "\\hat y = \\text{ripe} \\iff w_1\\,\\text{soft} + w_2\\,\\text{red} + b > 0", where: [["w_1, w_2", "how much softness and redness count"], ["b", "shifts the limit"]] },
      { say: "Training means choosing the numbers with the smallest total loss on the examples:", tex: "\\mathbf{w}^* = \\arg\\min_{\\mathbf{w}} \\sum_i \\text{loss}\\big(f(\\mathbf{x}_i;\\mathbf{w}),\\,y_i\\big)", where: [["y_i", "the label of example $i$"], ["\\arg\\min", "“the choice that makes this smallest”"]] },
    ],
    code: "from sklearn.linear_model import LogisticRegression\n\nfeatures = [[2, 3], [4, 2], [6, 7], [8, 6]]   # softness, redness\nlabels   = [0, 0, 1, 1]                       # 1 = ripe\n\nmodel = LogisticRegression().fit(features, labels)   # learn from examples\nmodel.predict([[7, 5]])                              # [1]: a mango it has never seen",
    detail: {
      use: ["The rule is hard to write down, but examples are easy to collect: pictures, speech, spam.", "The rule changes over time, and you can train again.", "Being right most of the time is good enough."],
      avoid: ["Somebody can write the exact rule. Tax on an invoice needs a formula, not a model.", "There are hardly any examples, or none that look like the cases you will meet.", "Every single decision must be explained and provably correct."],
      mistakes: [
        { see: "The model is excellent in tests and poor in real use.", fix: "The examples differ from real life: other cameras, other seasons, other people. Collect examples where the model will work." },
        { see: "It repeats a strange habit of the people who labelled the data.", fix: "It learned what it was shown. Let two people label the same cases and look at where they disagree." },
        { see: "Everybody argues about models, and nothing improves.", fix: "Look at 50 mistakes one by one. Usually the data is the problem, and better examples help more than a cleverer model." },
      ],
    },
    practice: ["Banks learn which payments look like fraud from past cases. Doctors' tools learn from labelled scans. In almost every real project, collecting and cleaning the examples takes far longer than the learning itself."],
    quiz: [
      { q: "You want to predict tomorrow's sales of ice cream. Which of these is the label?", options: ["The weather forecast", "The number sold", "The day of the week"], answer: 1, why: "The label is what you want to know. The other two are features you have in advance." },
      { q: "For which job is machine learning the wrong tool?", options: ["Recognising a cat in a photo", "Adding tax to an invoice", "Guessing the language of a sentence"], answer: 1, why: "Tax has an exact rule that someone can write down. A learned rule would only be a worse copy of it." },
    ],
    deeper: ["Why should a rule learned from past examples hold for new ones at all? Only because we assume both come from the same source. That assumption is easy to break: train on summer mangoes, use it in winter. When a model gets worse after launch, this **distribution shift** is the first thing to suspect."],
  },
  {
    slug: "supervised-unsupervised", title: "Supervised and unsupervised learning", chapter, minutes: 10, also: ["unsupervised learning", "supervised learning", "clustering", "self-supervised", "semi-supervised", "classification", "regression"],
    summary: "Learning from examples with the right answers, and from examples without them.",
    idea: {
      what: "Supervised learning means learning from examples that come with the right answer. **Unsupervised learning** means learning from examples without answers: the program looks for structure on its own, such as groups.",
      problem: "A shop has a list of customers. If it also knows who left last year, it can learn to predict who will leave next. If it only has the list, that question cannot be learned. But the program can still show which customers are alike. Which of the two you can do depends on whether you have the answers.",
      example: {
        say: "Four customers, with the hour of their visit and what they spend. The last column is the answer to the question “is this a big spender?”.",
        table: { head: ["Customer", "Visits at", "Spends", "Big spender?"], rows: [["Ana", "8:00", "100", "no"], ["Ben", "9:00", "900", "yes"], ["Chitra", "19:00", "100", "no"], ["Dev", "20:00", "800", "yes"]] },
        then: "**With** the last column, a program finds the rule “spends more than 500”. **Without** it, a program might group by hour: Ana with Ben, and Chitra with Dev. That is a sensible grouping, but it answers a different question. Without answers, nobody can tell the program which question you mean.",
      },
      words: [
        { term: "Label", means: "the right answer for an example, usually written down by a person." },
        { term: "Classification", means: "supervised learning in which the answer is a category, such as spam or not spam." },
        { term: "Regression", means: "supervised learning in which the answer is a number, such as a price." },
        { term: "Clustering", means: "the best known unsupervised task: sort items into groups that are alike." },
      ],
    },
    intuition: ["Give a child a box of photos with names on the back, and they learn who is who. That is supervised. Give them a box without names, and they can still make piles of people who look alike. That is unsupervised. But they cannot know that you wanted the cousins in one pile."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Supervised", s: "questions with answers", tone: "pos" }, { t: "learns to answer", tone: "goal" }] }, say: "Spam or not, tomorrow's price, which disease. You need labels, and labels cost money." },
      { d: { kind: "flow", nodes: [{ t: "Unsupervised", s: "questions only", tone: "neg" }, { t: "finds structure", s: "groups, directions, oddities", tone: "goal" }] }, say: "Customer groups, unusual transactions, themes in a pile of letters. Data is plentiful, but the result needs a human to say what it means." },
    ],
    bench: "Each dot is a customer. Decide whether the program gets to see the answers.",
    experiments: [
      { try: "Give it no answers and ask about morning or evening.", set: { mode: "unsup", ask: "group", k: 2 }, see: "It finds the two crowds without any help, and they happen to be exactly what you wanted." },
      { try: "Still without answers, ask about big spenders.", set: { mode: "unsup", ask: "spend", k: 2 }, see: "It makes the same two groups as before, and they are no better than guessing for your question." },
      { try: "Now give it the answers.", set: { mode: "sup", ask: "spend", k: 2 }, see: "Now it learns the split you care about. That is what the labels paid for." },
    ],
    hood: [
      "**1. Ask what you want to know.** Write it as one question with one kind of answer.",
      "**2. Check whether you have the answers.** Past sales, past diagnoses, past clicks: labels often exist already as a by-product.",
      "**3. If you do, learn supervised.** A category as the answer makes it classification, a number makes it regression.",
      "**4. If you do not, decide.** Pay people to label some examples, or go without and look for structure.",
      "**5. Without labels, choose what “alike” means.** Every such method contains a hidden opinion, usually a distance. If income is in rupees and age in years, income decides everything. So the choice was yours after all.",
      "**6. Judge the result.** Supervised results can be checked against held-back answers. Unsupervised ones need a person who looks at the groups and says whether they mean something.",
    ],
    maths: [
      { say: "Supervised learning models the answer, given the features:", tex: "p(y \\mid \\mathbf{x})", where: [["y", "the label"], ["\\mathbf{x}", "the features"], ["\\mid", "“given”"]] },
      { say: "Unsupervised learning models the data itself: which examples are common, and which are odd.", tex: "p(\\mathbf{x})" },
      { say: "Language models use a trick called self-supervised learning. They hide the next word and use it as the label, so nobody has to write labels:", tex: "p(x_{t+1} \\mid x_1, \\dots, x_t)", where: [["x_t", "word number $t$ of a text"]] },
    ],
    code: "from sklearn.cluster import KMeans\nfrom sklearn.linear_model import LogisticRegression\n\nX = [[8, 100], [9, 900], [19, 100], [20, 800]]   # hour, money\ny = [0, 1, 0, 1]                                 # big spender?\n\nLogisticRegression().fit(X, y)       # supervised: needs y\nKMeans(n_clusters=2).fit(X)          # unsupervised: no y anywhere",
    detail: {
      use: ["Supervised: you have a clear question and past cases with the answer.", "Unsupervised: you want a first overview, or to find oddities that nobody has named yet.", "Both together: learn structure from a million cases without labels, then the answer from the few hundred with labels."],
      avoid: ["Do not cluster if you already have labels for your question.", "Do not train on labels that you do not trust. The model copies their mistakes.", "Do not expect a grouping to answer a question that you never asked."],
      mistakes: [
        { see: "The groups are clear, but useless.", fix: "They follow whatever your columns and distance made visible. Choose the columns that belong to your question." },
        { see: "The label is not quite what you want to know.", fix: "“Was arrested” is not “committed a crime”, and “clicked” is not “was pleased”. The model learns the label, so say openly what it really measures." },
      ],
      compare: { head: ["Kind", "What it gets", "What it gives", "Example"], rows: [["Supervised", "examples with answers", "an answer for new cases", "spam filter"], ["Unsupervised", "examples only", "groups, directions, oddities", "customer groups"], ["Self-supervised", "data that supplies its own answers", "general knowledge", "language models"], ["Reinforcement", "rewards for actions", "a way to act", "game players, robots"]] },
    },
    practice: ["Shops group customers to decide which offers to print. Astronomers find new kinds of stars. Security teams look for logins that resemble no others. In each case the groups are a starting point for a person, not a final answer."],
    quiz: [
      { q: "A hospital has a million scans, but only 500 were checked by a doctor. What is a sensible plan?", options: ["Use only the 500 checked scans and ignore the rest", "Learn structure from the million, then answers from the 500", "Let clustering decide who is ill, without any labels"], answer: 1, why: "This is how most modern systems work: learn general structure without labels, then fine-tune on the few you have." },
      { q: "A clustering finds three clear groups of customers. What do you know?", options: ["There are three kinds of customers that matter to the business", "There are three crowds under the distance you chose", "The groups will raise sales if targeted"], answer: 1, why: "It found what your distance made visible. Whether that matters is a separate question." },
    ],
    deeper: ["Three more words you will meet. **Semi-supervised**: a few labels, a lot of unlabelled data. **Self-supervised**: labels made from the data itself, as in language models. **Reinforcement learning**: no answers, only rewards. The borders are blurry, and large systems often use all of them in turn."],
  },
];
