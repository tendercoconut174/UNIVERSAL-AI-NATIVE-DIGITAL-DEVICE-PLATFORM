import type { Lesson } from "../../../types.ts";

const chapter = "Training you can repeat";

export const REPEAT: Lesson[] = [
  {
    slug: "feature-consistency", title: "Training-serving skew and feature stores", chapter, minutes: 13, also: ["feature store", "feast", "training-serving skew", "point-in-time join", "leakage", "feature", "mlops"],
    summary: "What happens when the app feeds a model different numbers than it was trained on.",
    idea: {
      what: "Training-serving skew is a difference between the numbers a model was trained on and the numbers it gets in the app. A feature store is a system that keeps both the same.",
      problem: "In the notebook the model is right 77% of the time, and in the app only 68%. Nothing has crashed. The notebook knew things that the app cannot know yet, or the app writes 34 where the model expects 0.34.",
      example: {
        say: "Will this order be late? A hint is how often the shop was late before. The order is from 10 March.",
        table: { head: ["Orders of the shop", "Late", "Share"], rows: [["before 10 March", "2 of 10", "20%"], ["all until today, with this one", "8 of 20", "40%"]] },
        then: "On 10 March, only the 20% were known. If you train with 40%, the model learns from the future, and even from the answer itself. In the app there is no future.",
      },
      words: [
        { term: "Feature", means: "a number that goes into the model." },
        { term: "Point-in-time value", means: "the value as it was known at that moment." },
        { term: "Leakage", means: "the training data contains something that gives away the answer." },
        { term: "Feature store", means: "a system with the history for training and the newest values for the app." },
      ],
    },
    intuition: [
      "You study for an exam with last year's questions, and by mistake the answers are printed on the back. Your practice results are wonderful. In the exam, there is no back of the page.",
      "Our model is to say whether an order will be late. A good hint is how often this restaurant was late before. But which number do you take for an order from March? If you ask the database today, you get the share of **all** orders, including the later ones and the order itself. In March, nobody knew that.",
      "And there is a second trap. The notebook works out a number in one program, and the app in another. If one says 0.34 and the other 34, the model gets something it has never seen.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "Known in March", items: [{ t: "Jan", tone: "goal" }, { t: "Feb", tone: "goal" }, { t: "this order", tone: "pos" }] }, { name: "Asked today", items: [{ t: "Jan", tone: "goal" }, { t: "Feb", tone: "goal" }, { t: "this order", tone: "neg" }, { t: "Apr", tone: "neg" }, { t: "May", tone: "neg" }] }] }, say: "Blue is what the model must not see. It contains the answer." },
    ],
    bench: "2,600 orders from 260 shops. A model learns from the first 70 days and then serves for 30 more.",
    experiments: [
      { try: "Train with each shop's late share as it is today.", set: { join: "today", service: "same", shop: 6 }, see: "77% right in the notebook, 68% in the app. In the picture, late orders sit on the same line as the others, and that line already includes them." },
      { try: "Use the share as it was at the time of each order.", set: { join: "then", service: "same", shop: 6 }, see: "The notebook falls to 69%, and the app rises to 69%. The model has not got worse. You have stopped fooling yourself." },
      { try: "The app sends a percentage where the model expects a share.", set: { join: "then", service: "percent", shop: 6 }, see: "34% right. Always saying “on time” would give 66%. There is no crash and no error message, only wrong answers." },
      { try: "The app uses numbers that are 30 days old.", set: { join: "then", service: "stale", shop: 6 }, see: "Hardly any difference. A shop does not change much in a month. Age is not always a fault, so measure before you pay for fresher data." },
    ],
    hood: [
      "**1. Write each feature once**, as one piece of code for both places.",
      "**2. Keep its history**, with the time from which each value was known.",
      "**3. For training, look up the past:** for each order, the newest value before the order.",
      "**4. For the app, keep the newest value** in a fast store.",
      "**5. Let the app log what it gave the model.**",
      "**6. Compare the log with training.** Same mean, same spread, same unit?",
      "**About the bench.** The model is a logistic regression with two inputs: the late share of the shop, and how busy the evening is. It is trained here on three quarters of the days 10 to 70. The notebook tests it on the rest.",
    ],
    maths: [
      { say: "For an order at time $t$, use only what happened before $t$. This is a **point-in-time** value:", tex: "x_i = \\frac{\\text{late orders of the shop before } t_i}{\\text{all its orders before } t_i}", where: [["t_i", "when order $i$ was made. In the example 2 / 10 and not 8 / 20"]] },
      { say: "A new shop with one late order is not late 100% of the time. Pull small numbers towards the usual share $\\bar p$:", tex: "x = \\frac{\\text{late} + 2\\bar p}{n + 2}", where: [["\\bar p", "the late share of all shops together, for example 0.3"], ["n", "the orders of this shop so far. With 1 late order of 1 you get (1 + 0.6) / 3 = 0.53 instead of 1"]] },
    ],
    code: "import pandas as pd\n\n# for every order, the newest value that was known before it\ntrain = pd.merge_asof(\n    orders.sort_values(\"time\"),\n    shop_stats.sort_values(\"time\"),\n    on=\"time\", by=\"shop_id\",\n    direction=\"backward\", allow_exact_matches=False,\n)",
    detail: {
      use: ["The same feature is needed for training and in the app.", "Several models share features.", "The model is good in the notebook and disappointing from the first day in the app."],
      avoid: ["One model whose inputs all come with the request. There is nothing to look up.", "A large system for three features. A table with a time column is enough."],
      mistakes: [
        { see: "Good in the notebook, bad in the app from day one.", fix: "Log what the app sends, and compare it with the training data column by column." },
        { see: "One feature is far stronger than all others.", fix: "Ask when it is known. It may contain the answer." },
        { see: "New shops get strange forecasts.", fix: "Decide what the value is if nothing is known yet, and use the same rule in both places." },
      ],
    },
    practice: ["Write each feature once and use the same code in both places. A **feature store** such as Feast does this for whole teams: it keeps the history for training, and the newest value for the app. Also let the app log what it gave the model. Then you can compare these numbers with those from training, which finds this fault in minutes."],
    quiz: [
      { q: "A model has 96% in the notebook and 71% in the app from the first day on. What do you suspect first?", options: ["The world has changed since the notebook was run last week", "It saw something in training that the app cannot know at the time", "The model is too small for the variety the app now sends it"], answer: 1, why: "The world does not change overnight. A gap from the first day points to leakage, or to a feature that is computed differently." },
      { q: "Which feature may be used to forecast, at the time of ordering, whether an order will be late?", options: ["When the courier finally arrived at the guest's door that evening", "How many orders the shop has open right now, at ordering time", "Whether the guest complained about the order afterwards"], answer: 1, why: "The two others are only known when it is too late." },
    ],
    deeper: ["Leakage has many faces: filling gaps with the mean of all rows, choosing features before splitting the data, the same guest in training and test. One test finds most of them. Split by **time**, train on the past, test on what came after, and be suspicious of any feature that is much stronger than the rest."],
  },
  {
    slug: "reproducibility", title: "Reproducible training and experiment tracking", chapter, minutes: 13, also: ["mlops", "mlflow", "dvc", "experiment tracking", "model registry", "versioning", "seed", "lineage", "git", "docker", "lock file", "infrastructure as code", "terraform", "environment"],
    summary: "Record code, data and settings, so that you can train the same model again.",
    idea: {
      what: "Reproducible training means that you can make the same model again from what you wrote down. Experiment tracking is the habit of recording every run with its inputs and results.",
      problem: "Half a year ago somebody trained the model that is now in use. A guest complains, and you have to find out why it decided as it did. The colleague has left, there are 14 notebooks called “final”, and none of them gives the same model.",
      example: {
        say: "Three runs from the notes of a team.",
        table: { head: ["Run", "Data", "Code", "Settings", "Seed", "Right"], rows: [["17", "1 March", "a3f9", "rate 0.05", "1", "84%"], ["18", "1 March", "a3f9", "rate 0.5", "1", "71%"], ["19", "1 March", "a3f9", "rate 0.05", "1", "84%"]] },
        then: "17 and 19 have the same four inputs and give the same model, down to the last digit. 17 and 18 differ in one thing, so you know what made the difference.",
      },
      words: [
        { term: "Seed", means: "the starting number of the random numbers. The same seed gives the same numbers." },
        { term: "Hash", means: "a short fingerprint of a file. One changed digit gives another one." },
        { term: "Model registry", means: "the list of all models: what they were made of, and which one is in use." },
        { term: "Lineage", means: "the way back from a forecast to the model, and from there to the data." },
      ],
    },
    intuition: [
      "Grandmother's curry was the best. She is asked for the recipe and says: a bit of this, some of that, until it is right. Twelve grandchildren cook it, and there are twelve curries.",
      "A model is made of four things: the **data**, the **code**, the **settings** and the **random numbers** it began with. If one of them is missing in your notes, nobody can make it again. Not even you, half a year later, when somebody asks why it turned down their order.",
      "This is the first step of **MLOps**: every model gets a label that says exactly what it was made of.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Data", s: "a version" }, { t: "Code", s: "a commit", tone: "neg" }, { t: "Settings", s: "a file", tone: "pos" }, { t: "Model", s: "a fingerprint", tone: "goal" }] }, say: "Four inputs, one result. The same inputs must give the same fingerprint." },
    ],
    bench: "Twelve colleagues train a small network from your notes. What is missing, they have to guess.",
    experiments: [
      { try: "Write nothing down.", set: { data: false, code: false, settings: false, seed: false }, see: "Twelve different models. The worst gets 60% right, the best 84%. All of them would be called “the model with six neurons” in a meeting." },
      { try: "Write down data, code and settings, but not the random numbers.", set: { data: true, code: true, settings: true, seed: false }, see: "Still twelve different models, but they are all about equally good, 83% to 86%. For many purposes this is enough. For finding a fault, it is not." },
      { try: "Write down everything.", set: { data: true, code: true, settings: true, seed: true }, see: "One fingerprint, twelve times. From now on, any difference has a reason that you can find." },
      { try: "Forget only the settings.", set: { data: true, code: true, settings: false, seed: true }, see: "Three hit the original by luck. The others land anywhere between 75% and 88%, and nobody can say why. A learning rate that somebody “just tried” is part of the model." },
    ],
    hood: [
      "**1. Freeze the data** under a name with a date, and never change it afterwards.",
      "**2. Save the code** and note its version.",
      "**3. Put all settings into one file**, and none of them into your head.",
      "**4. Fix the seed.**",
      "**5. Note the versions of all libraries** in a lock file, or pack everything into a container.",
      "**6. Train, and record** inputs, result and fingerprint of the model together.",
      "**7. Test it:** let a colleague repeat a run from the notes alone.",
      "**On graphics cards even this may not be enough.** Thousands of additions run at once in changing order, and rounding makes the last digits differ. There are settings that force a fixed order, and they cost speed.",
      "**About the bench.** Each point is a network that was really trained in your browser: 2 inputs, 6 neurons, 25 rounds over 60 points. The fingerprint is computed from all its weights.",
    ],
    maths: [
      { say: "Training is a function. With the same inputs, it returns the same weights:", tex: "w = \\text{train}(\\text{data},\\ \\text{code},\\ \\text{settings},\\ \\text{seed})", where: [["w", "the weights, which are the finished model"], ["\\text{seed}", "decides the first weights and the order of the examples"]] },
      { say: "A **hash** turns any amount of data into a short code. If one digit of one weight changes, the code is a different one:", tex: "h(w) = h(w') \\ \\Rightarrow\\ w = w' \\quad \\text{(almost certainly)}", where: [["h", "the hash, for example SHA-256. Two different files with the same hash practically never happen"]] },
    ],
    code: "import mlflow, subprocess\n\nwith mlflow.start_run():\n    mlflow.log_params({\"lr\": 0.05, \"epochs\": 25, \"seed\": 1})\n    mlflow.set_tag(\"code\", subprocess.check_output([\"git\", \"rev-parse\", \"HEAD\"], text=True).strip())\n    mlflow.set_tag(\"data\", \"orders@2026-03-01\")\n    model, score = train()\n    mlflow.log_metric(\"right\", score)\n    mlflow.sklearn.log_model(model, name=\"eta\")",
    detail: {
      use: ["Every model that others rely on.", "Comparing ideas: change one thing at a time.", "Where the law asks how a decision came about."],
      avoid: ["Forcing the last digit to be equal on many graphics cards. It is slow, and equally good is usually enough.", "Recording by hand. After two weeks nobody does it any more."],
      mistakes: [
        { see: "The same code gives another score.", fix: "Compare data version, settings, seed and library versions, in this order." },
        { see: "The best run cannot be repeated with another seed.", fix: "It was luck. Judge a setting by the mean of several seeds." },
        { see: "Nobody knows which model is running.", fix: "Let the app write the number of the model next to each forecast." },
      ],
    },
    practice: [
      "Code goes into Git. Data does not fit there, so keep it unchanged under a name with a date, or use a tool such as DVC. A tracker such as MLflow stores settings and scores of each run, and a **model registry** says which model is in use and what it was made of. With it, going back to the version before takes a minute instead of a day.",
      "Even the same code gives other results with other libraries. Write down the exact version of each one in a **lock file**, and pack the whole into a **container** that is kept with the model. Describe the servers and databases in files as well (**infrastructure as code**). Then a new copy of the entire system is a command and not a week of clicking, and Git shows who changed what.",
    ],
    quiz: [
      { q: "Two runs with the same code give different scores. What do you check first?", options: ["The computer it ran on, since hardware changes the arithmetic", "Data version, settings and seed, the ingredients people forget", "The graphics driver, which silently reorders every calculation"], answer: 1, why: "One of the four ingredients differs, and these three are the ones that people forget." },
      { q: "Why store the code version with the model, if the code is in Git anyway?", options: ["To save space, since Git would otherwise keep every version twice", "Otherwise nobody knows which of thousands of versions made this model", "Git deletes old code versions once a model has been released"], answer: 1, why: "Git keeps all versions. The label says which one it was." },
    ],
    deeper: ["Some want to know more than how to repeat it. **Lineage** means that you can follow a forecast back to the model, the model to its data, and the data to its source. If a supplier's file turns out to be wrong, lineage gives you a list of all models that ate from it. In medicine and banking, the law often asks for this."],
  },
];
