import type { Lesson } from "../../../types.ts";

const chapter = "Good data (checks and labels)";

/** One story runs through this course: an app delivers food, forecasts how long it takes and answers questions. First its data, then its models, its assistant, and the night shift. */
export const GOOD: Lesson[] = [
  {
    slug: "data-quality", title: "Data quality checks", chapter, minutes: 13, also: ["dataops", "data ops", "data validation", "great expectations", "data contract", "schema", "freshness", "ops", "data governance", "data catalogue", "gdpr", "pii"],
    summary: "Find missing, wrong or strange data before a model learns from it.",
    idea: {
      what: "Data quality checks are small tests that every new file must pass before anybody uses it. Each one is a question with yes or no as the answer, such as “is any distance above 50 km?”.",
      problem: "A wrong file causes no error message. One night a supplier sends metres instead of kilometres. The app learns from it, and the next day its forecasts are wrong for every guest. Nobody knows why.",
      example: {
        say: "Last night's file has four orders. Three checks look at it.",
        table: { head: ["Check", "What it finds", "Result"], rows: [["No order twice", "4 different numbers", "passed"], ["No distance above 50 km", "2.1, 3.4, 2800, 1.9", "failed"], ["Newest row under 6 hours old", "2 hours", "passed"]] },
        then: "2800 was meant in metres: 2.8 km. One check has failed, so the file is held back, and the app uses yesterday's. A person repairs it in the morning.",
      },
      words: [
        { term: "Schema", means: "the list of columns with their names and types." },
        { term: "Freshness", means: "how old the newest row is." },
        { term: "Data contract", means: "what the sender promises: names, units, how often, how fresh." },
        { term: "DataOps", means: "the habit of checking every delivery automatically, every day." },
      ],
    },
    intuition: [
      "This course follows one app. It brings food to people, forecasts how long that takes, and has an assistant that answers questions. Everything works. Now somebody has to keep it working, day after day. That is what **operations**, or “ops”, means.",
      "It begins in the kitchen. A good cook smells the fish before it goes into the pan, because later nobody can take it out again. Data is the same. A wrong file causes no error message. The app simply learns from it, and tomorrow its forecasts are wrong.",
      "**DataOps** is the habit of checking each delivery at the door, automatically, every time.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "DataOps", s: "is the data right?" }, { t: "MLOps", s: "is the model right?", tone: "neg" }, { t: "LLMOps", s: "is the answer right?", tone: "pos" }, { t: "AIOps", s: "is the system well?", tone: "goal" }] }, say: "The four parts of this course. Each one rests on the parts before it." },
      { d: { kind: "flow", nodes: [{ t: "New file" }, { t: "Checks", tone: "neg" }, { t: "App learns", tone: "goal" }], back: "failed: hold it back and use yesterday's" }, say: "A check without the way back is only a comment." },
    ],
    bench: "Last night's orders, six checks, and an app that learns the minutes per kilometre from this file.",
    experiments: [
      { try: "One supplier sends metres instead of kilometres. Let the file through.", set: { fault: "units", tol: 3, gate: false }, see: "Two checks turn red, but nobody listens to them. The forecast is now off by about 11 minutes, for every guest." },
      { try: "The same file, but now a failed check holds it back.", set: { fault: "units", tol: 3, gate: true }, see: "The app goes on with yesterday's file, and its forecast stays good to about a minute. You can repair the file in peace." },
      { try: "A new map service makes every distance 10% longer. Allow five standard deviations.", set: { fault: "subtle", tol: 5, gate: true }, see: "Everything is green, and the forecast is twice as bad as usual. Small faults slip through generous limits. Try 3 instead of 5." },
      { try: "Nothing is wrong today. Allow only one and a half standard deviations.", set: { fault: "none", tol: 1.5, gate: true }, see: "A good file is held back, and so are 20 of 60 other good days. After a week of false alarms, people switch the checks off. Too strict is not safe either." },
    ],
    hood: [
      "**1. Write fixed rules** for what can never be right: an order twice, a distance above 50 km.",
      "**2. Learn what is usual.** Take the last thirty days, and note the mean and the spread of each number.",
      "**3. Compare today's file** with both.",
      "**4. If a check fails, hold the file back.** Go on with the last good one.",
      "**5. Tell a person**, with the check that failed and some of the rows.",
      "**6. Repair and run again.** For this you need the raw file, unchanged.",
      "**About the bench.** The forecast is a straight line, fitted again to the file you see. An empty distance is read as 0 km, as many programs do without a word. That is why gaps bend the line.",
    ],
    maths: [
      { say: "Some rules are fixed: no order twice, no distance above 50 km. Others compare today's value $x$ with the mean $\\mu$ and the spread $\\sigma$ of the last thirty days:", tex: "|x - \\mu| \\le k\\,\\sigma", where: [["k", "how generous you are. In the experiments 1.5, 3 or 5"], ["\\sigma", "the usual spread of this number from day to day"]] },
      { say: "Every check can also be wrong. With $m$ checks, each raising a false alarm with probability $p$, the chance of at least one on a good day is", tex: "1 - (1-p)^m", where: [["m", "the number of checks"], ["p", "with 20 checks and 1% each, the result is 18%: a false alarm nearly every week"]] },
    ],
    code: "import pandas as pd\n\ndf = pd.read_parquet(\"orders.parquet\")\n\nassert df[\"order_id\"].is_unique\nassert df[\"distance_km\"].max() <= 50\nassert df[\"distance_km\"].isna().mean() < 0.05\nnewest = pd.to_datetime(df[\"created_at\"], utc=True).max()\nassert pd.Timestamp.now(\"UTC\") - newest < pd.Timedelta(hours=6)",
    detail: {
      use: ["Every file that comes from outside: suppliers, forms, other teams.", "Before each training, and before a table is published.", "After somebody changed a program that writes data."],
      avoid: ["Hundreds of rules that nobody has asked for. Each one can raise a false alarm.", "Checks that only send a mail while the file is used anyway."],
      mistakes: [
        { see: "Everything is green, and the forecasts are bad.", fix: "The fault is one that you did not think of. Add a check for it, and compare the mean with other days." },
        { see: "Alarms on good days.", fix: "Allow more standard deviations, or compare with the same day of the week." },
        { see: "The fault is found, but the raw file is gone.", fix: "Keep what came in, unchanged, for some weeks." },
      ],
    },
    practice: ["Write the checks together with those who send the data. Tools such as Great Expectations, Pandera or the tests in dbt run them, but four lines of your own are a good start.", "Decide who owns each table, who may read it, and when it is deleted. Leave out names and addresses at the door if nobody needs them later. This is called **governance**, and it is much cheaper at the beginning."],
    quiz: [
      { q: "A check fails, and an e-mail is sent. The app uses the file anyway. What is missing?", options: ["A second e-mail, sent to somebody who reads it faster", "The check should hold the file back until it passes", "More checks, so at least one of them is taken seriously"], answer: 1, why: "By the time somebody reads the e-mail, the app has already learned from the file." },
      { q: "Your checks raise an alarm on every third good day. What will happen?", options: ["The data gets better, since people fear the alarm sounding", "People will ignore the checks, including on the day they matter", "Nothing; a frequent alarm keeps everybody alert and careful"], answer: 1, why: "An alarm that is usually wrong is soon switched off, also on the day it is right." },
    ],
    deeper: ["Checks at the door find faults that you thought of. For the others, keep the raw files unchanged. If you discover after two weeks that a column was wrong, you can repair the program and work through those two weeks again. Whoever keeps only the finished table has lost them."],
  },
  {
    slug: "label-agreement", title: "Label agreement (Cohen's kappa)", chapter, minutes: 12, also: ["annotation", "label quality", "labelling", "inter-annotator agreement", "cohen's kappa", "krippendorff", "ground truth", "crowdsourcing", "labeling guide", "data labeling"],
    summary: "Do two people give the same label? If not, a model cannot learn it.",
    idea: {
      what: "Label agreement means how often two people give the same label to the same case. Cohen's kappa is the number for it that leaves out what luck alone would give.",
      problem: "You want a model that sorts complaints into “late”, “cold”, “wrong dish” and “rude”. People have to label a thousand examples first. If two people often disagree, the labels are partly guesses. The model learns the guesses, and nobody notices.",
      example: {
        say: "Asha and Ben each sort the same 100 complaints into two groups.",
        table: { head: ["", "Ben: late", "Ben: other"], rows: [["Asha: late", "40", "10"], ["Asha: other", "10", "40"]] },
        then: "They agree in 80 of 100 cases. But if both had thrown a coin, they would agree in 50. So luck leaves 50 open, and they reached 30 of these. Kappa = 30 / 50 = 0.6.",
      },
      words: [
        { term: "Label", means: "the right answer that a person writes next to an example." },
        { term: "Annotator", means: "a person who gives labels." },
        { term: "Labelling guide", means: "written rules with examples for the difficult cases." },
        { term: "Ground truth", means: "the labels that count as right." },
      ],
    },
    intuition: ["Two judges give marks at a dance contest. If they always agree, there is something to see that both of them see. If one gives a 9 where the other gives a 4, the mark says more about the judge than about the dance.", "But beware of easy contests. If 95 of 100 dancers are beginners, two judges who both always write “beginner” agree perfectly, even with closed eyes. So subtract what closed eyes would achieve."],
    picture: [
      { d: { kind: "bars", items: [{ t: "Luck", v: 50, tone: "neg", note: "50" }, { t: "Agreement", v: 80, tone: "goal", note: "80" }, { t: "Perfect", v: 100, note: "100" }] }, say: "From luck to perfect are 50 steps. The two people went 30 of them, so kappa is 0.6." },
      { d: { kind: "flow", nodes: [{ t: "100 cases" }, { t: "Two people", s: "each alone", tone: "neg" }, { t: "Compare", tone: "pos" }, { t: "Label the rest", tone: "goal" }], back: "low kappa: talk, improve the guide" }, say: "Do this before you pay for ten thousand labels." },
    ],
    bench: "Two people sort the same complaints into four groups. If the guide does not settle a case, both of them guess.",
    experiments: [
      { try: "Let the guide settle half of the cases.", set: { common: 0.25, clear: 0.5, n: 200, seed: 7 }, see: "They agree in 59% of the cases, and 25% would be luck. Kappa is 0.45. Four labels in ten would teach a model the taste of one person." },
      { try: "Make nine in ten complaints about “late”, without any guide.", set: { common: 0.9, clear: 0, n: 200, seed: 7 }, see: "They agree in about 80% of the cases, which sounds good. But luck alone gives as much. Kappa is about zero: these labels are worth nothing." },
      { try: "Write a good guide that settles 90% of the cases.", set: { common: 0.25, clear: 0.9, n: 200, seed: 7 }, see: "Agreement rises to 89% and kappa to 0.85. The people are the same. Only the rules are clear now." },
      { try: "Check with only 50 complaints, and press “Other complaints” a few times.", set: { common: 0.25, clear: 0.5, n: 50, seed: 7 }, see: "Kappa jumps from press to press, although nothing has changed. Fifty cases give a rough idea and not more." },
    ],
    hood: [
      "**1. Take about 100 cases** at random, not the easy ones.",
      "**2. Let two people label them, each alone.** They must not see the other's answers.",
      "**3. Count the pairs in a table.** On the diagonal both said the same.",
      "**4. Work out the luck.** For each label, multiply the shares with which both use it, and add up.",
      "**5. Work out kappa.**",
      "**6. Look at the cells beside the diagonal.** If “cold” and “late” are often mixed up, the guide lacks a rule for cold and late food.",
      "**7. Improve the guide and repeat** with new cases.",
      "**How good is good?** Below 0.4 is poor, and above 0.8 is very good. These limits are habits and not laws of nature.",
    ],
    maths: [
      { say: "The share of cases with the same label:", tex: "p_o = \\frac{\\text{same label}}{\\text{all cases}}", where: [["p_o", "80 / 100 = 0.8 in the example"]] },
      { say: "What luck gives if both use each label as often as they do:", tex: "p_e = \\sum_k a_k\\, b_k", where: [["a_k", "how often Asha uses label $k$, here 0.5 for both labels"], ["b_k", "how often Ben uses it, also 0.5. So $p_e = 0.25 + 0.25 = 0.5$"]] },
      { say: "How much of the rest was reached:", tex: "\\kappa = \\frac{p_o - p_e}{1 - p_e}", where: [["\\kappa", "(0.8 − 0.5) / (1 − 0.5) = 0.6"]] },
    ],
    code: `from sklearn.metrics import cohen_kappa_score, confusion_matrix

asha = ["late"] * 50 + ["other"] * 50
ben = ["late"] * 40 + ["other"] * 10 + ["late"] * 10 + ["other"] * 40

print(confusion_matrix(asha, ben))        # [[40 10] [10 40]]
print(cohen_kappa_score(asha, ben))       # 0.6`,
    detail: {
      use: ["Before you pay for many labels.", "Whenever a new person starts to label.", "To find out how good a model can get at all."],
      avoid: ["Labels with an order, such as 1 to 5 stars. There a small gap is better than a large one, so use weighted kappa.", "Very rare labels in a small sample. A single case then decides the result."],
      mistakes: [
        { see: "95% agreement, and the model is still useless.", fix: "Look at kappa. If nearly all cases have the same label, agreement is easy." },
        { see: "Kappa is low, although both people are careful.", fix: "The groups overlap or the guide is silent. Do not blame the people." },
        { see: "The model reaches more than the people agree on.", fix: "It has learned the habits of the person whose labels are in the test." },
      ],
      compare: { head: ["", "Agreement", "Kappa"], rows: [["Two people guess, all groups equally large", "25%", "0"], ["Two people guess, one group has 90%", "about 80%", "0"], ["Same label in 80 of 100, two equal groups", "80%", "0.6"]] },
    },
    practice: ["Medical pictures are often labelled by three doctors, and a fourth decides where they differ.", "Language models now give many of the labels. Treat such a model like a new colleague: compare it with people on 100 cases first."],
    quiz: [
      { q: "Two people agree in 90% of the cases. Luck alone would give 90%. What is kappa?", options: ["0.9", "0", "1"], answer: 1, why: "(0.9 − 0.9) / (1 − 0.9) = 0. They did no better than luck." },
      { q: "Kappa is 0.4. What do you do first?", options: ["Label ten times as many cases with the same guide as before", "Read the cases on which they differ, and improve the guide", "Train a larger model, which will average out the disagreement"], answer: 1, why: "More labels of the same kind contain the same guesses." },
    ],
    deeper: ["For more than two people, or if some labels are missing, use Fleiss' kappa or **Krippendorff's alpha**.", "Sometimes people differ because there is no single right answer: is this joke rude? Then keep all labels instead of a majority, and let the model learn that 3 of 5 people found it rude."],
  },
];
