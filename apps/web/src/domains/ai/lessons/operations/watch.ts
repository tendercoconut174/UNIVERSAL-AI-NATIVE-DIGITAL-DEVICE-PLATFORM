import type { Lesson } from "../../../types.ts";

const chapter = "Watching a model (drift and feedback)";

export const WATCH: Lesson[] = [
  {
    slug: "drift", title: "Data drift and model drift", chapter, minutes: 14, also: ["mlops", "data drift", "concept drift", "monitoring", "retraining", "psi", "evidently", "model decay", "continuous training"],
    summary: "Why a good model gets worse over time, and how to notice.",
    idea: {
      what: "Data drift is a slow change of the inputs that a model gets. Model drift, also called concept drift, is a change of the rule itself: the same input now has another right answer.",
      problem: "The forecast was right to within two minutes. Half a year later it is off by six, and nobody has touched anything. The city has changed: there are new suburbs, and road works on the main street. The model still lives in the old city.",
      example: {
        say: "The model says: 12 minutes plus 4 minutes per kilometre.",
        table: { head: ["What happened", "Usual distance", "True time for 3 km", "Model says"], rows: [["at the beginning", "3 km", "24", "24"], ["inputs move: new suburbs", "7 km", "24", "24"], ["rule moves: road works", "3 km", "33", "24"]] },
        then: "In the second row you see something strange in the inputs. In the third the inputs look as always, and only the errors tell you.",
      },
      words: [
        { term: "Data drift", means: "the inputs look different than before." },
        { term: "Concept drift", means: "the rule between input and answer has changed." },
        { term: "PSI", means: "population stability index: one number for how much the shares of the inputs have moved." },
        { term: "Retraining", means: "training again on newer data." },
      ],
    },
    intuition: [
      "A city map from 1990 was perfect when it was printed. Nobody touched it since, and still it is wrong today. The map did not change. The city did.",
      "Two different things can happen to our forecast. The **inputs** move: the app now delivers to the suburbs, and distances are longer than any the model has seen. Or the **rule** moves: the distances are as always, but there are road works, and the same distance takes longer.",
      "The first you see at once by looking at the inputs. The second you only see when the true times come in, and that may take a while.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "Inputs move", v: 90, tone: "neg", note: "seen in the inputs" }, { t: "Rule moves", v: 12, tone: "pos", note: "seen only in the errors" }] }, say: "The same loss of quality with two causes. You need both alarms." },
      { d: { kind: "flow", nodes: [{ t: "Watch" }, { t: "Alarm", tone: "neg" }, { t: "Train again", tone: "pos" }, { t: "Gate" }, { t: "Release slowly", tone: "goal" }], back: "every week" }, say: "The circle of MLOps. Drift is why it never ends." },
    ],
    bench: "40 weeks with 150 orders each. From week 6 on, something changes slowly. Orange is the error, blue the shift of the distances.",
    experiments: [
      { try: "Distances get longer, and you never train again.", set: { move: "inputs", speed: 1, policy: "never", delay: 1 }, see: "The error more than doubles, from 1.7 to about 4 minutes. The blue line crosses 0.2 early, long before the error is large." },
      { try: "The roads get slower, and you train again when the inputs shift.", set: { move: "rule", speed: 1, policy: "inputs", delay: 1 }, see: "Never trained again, and the error more than triples. The distances look as always, so this alarm sleeps through everything." },
      { try: "The same, but train again when the error grows.", set: { move: "rule", speed: 1, policy: "error", delay: 1 }, see: "Three trainings keep the error at about 2 minutes. The error is the alarm that counts, if you get it soon enough." },
      { try: "Now the true times are known only after six weeks. Distances shift, and that is your alarm.", set: { move: "inputs", speed: 1, policy: "inputs", delay: 6 }, see: "The alarm rings week after week, 20 times. Each time you train on data that is six weeks old, so the new model is behind again. The error stays near 2 minutes, but you pay for 20 trainings that never catch up." },
    ],
    hood: [
      "**1. Keep the inputs of the training** as a reference.",
      "**2. Each week, compare the new inputs** with them, column by column.",
      "**3. As soon as true answers come in, measure the error.** This is the alarm that counts.",
      "**4. If one of them rings, look at the data first.** A sudden jump is usually a broken program and not the world.",
      "**5. Train again** on newer data.",
      "**6. Send the new model through the release tests** and release it slowly.",
      "**About the bench.** The model is a straight line, but the truth is slightly curved. That is why it fails for distances it has not seen. Each training uses the latest four weeks whose true times are known. Even without any change, the PSI is about 0.07, because shares of 150 orders scatter.",
    ],
    maths: [
      { say: "Cut the old inputs into ten equal parts. $p_i$ is the share in each part before, $q_i$ now. The **population stability index** adds up the differences:", tex: "\\text{PSI} = \\sum_i (q_i - p_i)\\ln\\frac{q_i}{p_i}", where: [["p_i", "the share before. With ten equal parts always 0.1"], ["q_i", "the share now. If a part grows from 0.1 to 0.2, it adds 0.1 · ln 2 = 0.07"]] },
      { say: "A common rule of thumb, no law of nature:", tex: "\\text{PSI} < 0.1\\ \\text{calm},\\qquad \\text{PSI} > 0.2\\ \\text{look into it}", where: [["0.2", "above this, somebody should look at the data"]] },
      { say: "It only looks at the inputs, $P(x)$. If the rule $P(y \\mid x)$ changes, it stays silent.", tex: "P(x,y) = P(y \\mid x)\\,P(x)", where: [["P(x)", "how often each input occurs. This is data drift"], ["P(y \\mid x)", "the right answer for an input. This is concept drift"]] },
    ],
    code: "import numpy as np\n\ndef psi(before, now, parts=10):\n    cuts = np.quantile(before, np.linspace(0, 1, parts + 1)[1:-1])\n    p = np.bincount(np.searchsorted(cuts, before), minlength=parts) / len(before)\n    q = np.bincount(np.searchsorted(cuts, now), minlength=parts) / len(now)\n    p, q = np.clip(p, 1e-3, None), np.clip(q, 1e-3, None)\n    return float(np.sum((q - p) * np.log(q / p)))",
    detail: {
      use: ["Every model that stays in use for more than a few weeks.", "When the true answers come late. Then watch the inputs in the meantime.", "Before you train again: is it the world, or a broken file?"],
      avoid: ["An alarm on each of 500 columns. Some always move by chance. Watch the important ones.", "Rules that do not change, such as physics."],
      mistakes: [
        { see: "Inputs are calm, and the forecasts get worse.", fix: "The rule has moved. Measure the error with true answers." },
        { see: "The PSI jumps overnight from 0.05 to 3.", fix: "Look for a changed unit or an empty column. Do not train on it." },
        { see: "Training again every week brings nothing.", fix: "The true answers are too old, or the model lacks an input that explains the change." },
      ],
      compare: { head: ["", "Inputs move", "Rule moves"], rows: [["Seen in the inputs", "yes", "no"], ["Seen in the errors", "often", "yes"], ["Example", "new suburbs", "road works"], ["Cure", "more data from there", "newer data, or a new input"]] },
    },
    practice: ["Begin with a plain calendar: train again every few weeks. In the experiment, it does surprisingly well with both kinds of change. Add alarms where the calendar is too slow."],
    quiz: [
      { q: "The PSI is calm, but complaints rise. Can the model be stale?", options: ["No; if the inputs are unchanged, the model cannot be stale", "Yes, the rule between inputs and result may have changed since", "No; complaints measure the interface, never the model itself"], answer: 1, why: "PSI looks only at the inputs." },
      { q: "The PSI of one input jumps from 0.05 to 3 overnight. What is most likely?", options: ["The world changed overnight", "A fault in the data", "The model forgot something"], answer: 1, why: "The world moves slowly. Jumps come from programs, for example a changed unit." },
    ],
    deeper: ["Some changes come back: summer, holidays, Ramadan, exam time. A model that is trained only on the last four weeks forgets last December. Keep a year of data, and give the model the season as an input.", "If true answers are missing entirely, let people check a small random sample each week. A hundred good labels say more than a thousand curves of inputs."],
  },
  {
    slug: "feedback-loops", title: "Feedback loops", chapter, minutes: 12, also: ["exploration", "exploitation", "bandit", "epsilon greedy", "filter bubble", "popularity bias", "self-fulfilling prophecy", "selection bias", "recommender", "thompson sampling", "cold start"],
    summary: "A model that chooses its own data confirms its own mistakes.",
    idea: {
      what: "A feedback loop is a circle in which the decisions of a model decide which data it will learn from next. What it does not choose, it never learns anything about.",
      problem: "The app shows the three restaurants that it thinks are best. Guests order there, and rate them. The other nine get no orders and no ratings. One of them had bad luck with its first two guests. It is excellent, and the app will never find out.",
      example: {
        say: "Two restaurants. The app shows the one with the better average and learns only from it.",
        table: { head: ["Day", "Anand (truth 80%)", "Bistro (truth 60%)", "Shown"], rows: [["at the start", "0 of 2 liked it", "2 of 2 liked it", ""], ["1 to 30", "still 0 of 2", "72 of 120", "always Bistro"], ["31", "0%", "60%", "Bistro again"]] },
        then: "Two unlucky guests decide for ever. More data does not help, because all the new data is about Bistro.",
      },
      words: [
        { term: "Exploitation", means: "choosing what seems best now." },
        { term: "Exploration", means: "sometimes choosing something else, in order to learn." },
        { term: "Popularity bias", means: "what is shown gets clicks, and what gets clicks is shown." },
        { term: "Bandit", means: "a method that balances both. The name comes from slot machines." },
      ],
    },
    intuition: ["You move to a new town and go to the first café that is decent. You go there every day for years, and you know it very well. When friends ask for the best café in town, you name it. But you have only ever seen one.", "If you tried a new one every other Sunday, some coffees would be bad. After a year you would really know."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Model decides", tone: "goal" }, { t: "Guests see it", tone: "neg" }, { t: "They click or not" }, { t: "New data", tone: "pos" }], back: "the model learns from it" }, say: "The data does not describe the world. It describes what the model has shown." },
    ],
    bench: "Twelve restaurants, and an app that shows three of them each day for 200 days. It learns only from the ratings of those it shows.",
    experiments: [
      { try: "Always show the three that seem best.", set: { chance: 0, improve: false, seed: 5 }, see: "75% of the guests like what they get. Perfect knowledge would give 80%. 8 of 12 restaurants are hardly ever shown, and their pale bars show what the app wrongly believes." },
      { try: "Restaurant 1 gets a new cook on day 40.", set: { chance: 0, improve: true, seed: 5 }, see: "It is now the best of all, and it is shown on 0% of the days. The app still believes what it learned from two guests. The world changed, and the loop cannot see it." },
      { try: "Leave 10% of the places to chance.", set: { chance: 0.1, improve: true, seed: 5 }, see: "82% of the guests are happy instead of 75%. Restaurant 1 is found in many of the runs, and shown on 55% of the days on average. The little that chance costs comes back many times over." },
      { try: "Leave everything to chance.", set: { chance: 1, improve: true, seed: 5 }, see: "The app now knows every restaurant exactly, and does nothing with it. Only 65% of the guests are happy. Knowledge that is not used is also a loss." },
    ],
    hood: [
      "**1. Draw the circle** for your own model: which decisions change which data?",
      "**2. Leave a small part of the decisions to chance**, for example 5%.",
      "**3. Write down for each decision** whether it came from the model or from chance, and how likely it was.",
      "**4. Learn from all of it, but weigh it:** something that had a small chance of being shown counts more.",
      "**5. Measure the model only on the part from chance.** Only there does the data show the world.",
      "**6. Lower the chance with care**, and never to zero, because the world goes on changing.",
      "**About the bench.** Each restaurant begins with two ratings. An estimate is (liked + 1) / (ratings + 2), so that a new one starts near one half. The numbers below the picture are averages of 200 such apps.",
    ],
    maths: [
      { say: "The simplest rule, called epsilon-greedy:", tex: "\\text{show} = \\begin{cases}\\text{one by lot} & \\text{with chance } \\varepsilon\\\\ \\text{the best so far} & \\text{otherwise}\\end{cases}", where: [["\\varepsilon", "the share left to chance, 0.1 in the third experiment"]] },
      { say: "What the app believes about a restaurant:", tex: "\\hat q = \\frac{\\text{liked}+1}{\\text{ratings}+2}", where: [["\\hat q", "with 0 of 2 it is 0.25, with 2 of 2 it is 0.75"]] },
      { say: "How data from a model is weighed so that it describes the world:", tex: "w = \\frac{1}{P(\\text{shown})}", where: [["P(\\text{shown})", "the chance with which it was shown. If it was 0, nothing helps: there is no data"]] },
    ],
    code: `import random

random.seed(3)
truth = {"Anand": 0.8, "Bistro": 0.6}

def app(chance, days=300):
    liked, seen = {"Anand": 0, "Bistro": 2}, {"Anand": 2, "Bistro": 2}       # an unlucky start
    happy = 0
    for _ in range(days):
        best = max(truth, key=lambda r: (liked[r] + 1) / (seen[r] + 2))
        shown = random.choice(list(truth)) if random.random() < chance else best
        ok = random.random() < truth[shown]
        liked[shown] += ok; seen[shown] += 1; happy += ok
    return round(happy / days, 2), seen

print(app(chance=0.0))
print(app(chance=0.1))`,
    detail: {
      use: ["Recommendations, search, advertising.", "Credit, fraud, job applications: whoever is refused gives no data.", "Whenever a model seems to be right more and more often about its own favourites."],
      avoid: ["Chance where a mistake does harm, such as medicine for a patient. There, a proper study is needed.", "Models that only forecast and change nothing, such as the weather."],
      mistakes: [
        { see: "The model gets better in the tests and worse for guests.", fix: "The tests contain only what it has shown itself. Test on a part from chance." },
        { see: "New items never appear.", fix: "Reserve some places for them until they have enough ratings." },
        { see: "The police go where the model sends them, and find crime there.", fix: "Where nobody looks, nothing is found. Compare with data that does not depend on the model." },
      ],
    },
    practice: ["A bank sometimes gives a small loan to people whom its model would refuse. This is expensive, and the only way to learn whether the model is right about them.", "Language models have a loop of their own. More and more texts on the web were written by models. Whoever trains on them learns from the echo, as in the lesson on synthetic data."],
    quiz: [
      { q: "A shop recommends 10 of 10,000 books. After a year, these 10 sell best. What does that prove?", options: ["That the choice was right; the best books rose to the top", "Little. They were the only ones that people ever saw offered", "That readers' taste changed towards exactly these ten books"], answer: 1, why: "The sales are partly a result of the recommendation itself." },
      { q: "You leave 5% to chance. What is this for?", options: ["To be fair to everybody, so each book gets some chance to sell", "To get data about what the model would not choose on its own", "To keep the catalogue fresh, so regulars see something new"], answer: 1, why: "Without it, a wrong belief is never tested." },
    ],
    deeper: ["Better methods do not choose blindly. **UCB** adds a bonus for whatever it knows little about. **Thompson sampling** draws a possible quality for each choice from what it knows, and takes the best of these. Both try the unknown often at first and less and less later.", "The same trade between trying and using appears in reinforcement learning, where an agent has to find its own way through a world."],
  },
];
