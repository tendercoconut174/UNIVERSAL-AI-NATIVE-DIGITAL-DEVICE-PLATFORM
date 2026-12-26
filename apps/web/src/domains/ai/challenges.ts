import type { Challenge } from "../types.ts";

/** Tasks without a recipe. The bench itself decides whether one is solved. */
export const CHALLENGES: Challenge[] = [
  {
    id: "nothing-in-common", slug: "vectors", kind: "reach", title: "Nothing in common", task: "Turn the arrows until neither says anything about the other: an angle of 90°.",
    start: { ax: 3, ay: 1, bx: 1, by: 3, show: "dot" }, goals: [{ what: "Angle", is: "at least", value: 89 }, { what: "Angle", is: "at most", value: 91 }],
    hint: "Watch the dot product. What must it be?", solution: { ax: 3, ay: 1, bx: -1, by: 3 }, because: "At a right angle the dot product is zero: 3 × (−1) + 1 × 3 = 0.",
  },
  {
    id: "trust-the-test", slug: "probability", kind: "reach", title: "A test worth trusting", task: "One person in a hundred is ill. Change the test so that a flagged person really is ill in at least half of the cases.",
    start: { base: 1, hit: 90, alarm: 9 }, goals: [{ what: "If flagged, chance of being ill", is: "at least", value: 50 }], rules: [{ set: "base", is: "exactly", value: 1 }],
    hint: "Finding more of the ill people hardly helps. Look at where most of the flagged people come from.", solution: { base: 1, hit: 100, alarm: 1 }, because: "There are 99 healthy people for each ill one. Only fewer false alarms can change the ratio.",
  },
  {
    id: "no-surprise", slug: "information-theory", kind: "reach", title: "As little surprise as possible", task: "Adjust the belief until it costs less than 0.01 bits extra.",
    start: { p0: 8, p1: 4, p2: 3, p3: 1, q0: 4, q1: 4, q2: 4, q3: 4 }, goals: [{ what: "Extra cost of the wrong belief (KL)", is: "at most", value: 0.009 }], rules: [{ set: "p0", is: "exactly", value: 8 }, { set: "p1", is: "exactly", value: 4 }, { set: "p2", is: "exactly", value: 3 }, { set: "p3", is: "exactly", value: 1 }],
    hint: "The extra cost is zero in just one case.", solution: { q0: 8, q1: 4, q2: 3, q3: 1 }, because: "The KL divergence is zero only if belief and reality are the same.",
  },
  {
    id: "lost-digits", slug: "numerical-computation", kind: "break", title: "Make a slope vanish", task: "The slope of this curve is 0.54. Bring the computer to measure exactly 0.",
    start: { mode: "slope", bits: 32, log: -3 }, goals: [{ what: "Measured slope", is: "exactly", value: 0 }], rules: [{ set: "mode", is: "exactly", value: "slope" }],
    hint: "What does the computer store for 1 + h if h is tiny?", solution: { mode: "slope", bits: 16, log: -6 }, because: "The step is lost in rounding, so nothing seems to change. Mathematics alone would never tell you.",
  },
  {
    id: "explode-politely", slug: "gradient-descent", kind: "break", title: "Explode at a low speed", task: "Make the loss climb above 100 with a learning rate of no more than 0.3.",
    start: { lr: 0.3, stretch: 4, x: -2.5, y: 1.8, playing: false }, goals: [{ what: "Loss", is: "at least", value: 100 }], rules: [{ set: "lr", is: "at most", value: 0.3 }],
    hint: "The rate is not too large in itself. It is too large for a certain landscape.", solution: { lr: 0.3, stretch: 16, x: -2.5, y: 1.8, playing: true }, because: "In a narrow valley, the steep direction allows only tiny steps. The safe rate depends on the steepest direction.",
  },
  {
    id: "by-heart", slug: "overfitting", kind: "break", title: "Learned by heart", task: "Let the model be nearly perfect on the points it saw (error at most 0.1) and terrible on new ones (error at least 1).",
    start: { degree: 3, n: 14, noise: 0.3, hidden: true }, goals: [{ what: "Error on points it saw", is: "at most", value: 0.1 }, { what: "Error on new points", is: "at least", value: 1 }],
    hint: "Much freedom, few points.", solution: { degree: 12, n: 14, noise: 0.3, hidden: true }, because: "With almost as many free numbers as points, the curve can pass through every point and do anything in between.",
  },
  {
    id: "tame-it", slug: "regularization", kind: "reach", title: "Tame the wild curve", task: "Bring the error on new points down to 0.4 or less without changing the data.",
    start: { kind: "ridge", log: -9, n: 14, noise: 0.3 }, goals: [{ what: "Error on new points", is: "at most", value: 0.4 }], rules: [{ set: "n", is: "exactly", value: 14 }, { set: "noise", is: "exactly", value: 0.3 }],
    hint: "Too little penalty and too much are both bad.", solution: { kind: "ridge", log: -3 }, because: "The penalty makes wild curves expensive. The best strength lies in the middle.",
  },
  {
    id: "winner-by-luck", slug: "train-test", kind: "break", title: "Crown a lucky winner", task: "All models here are equally good at 60%. Produce a winner that seems to reach at least 85% on validation.",
    start: { tried: 100, size: 50, skill: "same" }, goals: [{ what: "Winner on validation", is: "at least", value: 85 }], rules: [{ set: "skill", is: "exactly", value: "same" }],
    hint: "Give luck more chances, and make each chance wilder.", solution: { tried: 1000, size: 20, skill: "same" }, because: "The best of many noisy results is mostly the luckiest. That is why the winner needs a fresh test set.",
  },
  {
    id: "strong-together", slug: "random-forests", kind: "reach", title: "Strong together", task: "A single tree manages about 80%. Bring the forest to at least 86% on the same noisy data.",
    start: { trees: 1, depth: 8, noise: 0.22, shape: "moons" }, goals: [{ what: "The whole forest", is: "at least", value: 86 }], rules: [{ set: "noise", is: "at least", value: 0.22 }, { set: "shape", is: "exactly", value: "moons" }],
    hint: "One tree makes its own mistakes. What if many vote?", solution: { trees: 60, depth: 8, noise: 0.22, shape: "moons" }, because: "The trees err in different places, and the vote cancels a good part of it.",
  },
  {
    id: "keep-the-signal", slug: "weight-initialization", kind: "reach", title: "Ten layers, one signal", task: "Use ReLU units, and let the signal arrive in layer 10 with a size between 0.2 and 1.5.",
    start: { gain: 0.5, act: "relu" }, goals: [{ what: "Signal in layer 10", is: "at least", value: 0.2 }, { what: "Signal in layer 10", is: "at most", value: 1.5 }], rules: [{ set: "act", is: "exactly", value: "relu" }],
    hint: "ReLU throws away half of the signal. The weights have to make up for it.", solution: { gain: 1.4, act: "relu" }, because: "The right factor is about √2 ≈ 1.41, which is known as He initialization.",
  },
  {
    id: "dead-end", slug: "activation-functions", kind: "break", title: "Let learning die out", task: "Choose an activation and a place on it, so that less than a millionth of the slope survives ten layers.",
    start: { act: "relu", z: 0.8 }, goals: [{ what: "Slope left after 10 such layers", is: "at most", value: 0.000001 }],
    hint: "Go where a curve is flat.", solution: { act: "sigmoid", z: 3 }, because: "Slopes multiply. Ten times a small number is next to nothing. This held back deep networks for years.",
  },
  {
    id: "long-pieces", slug: "tokenization", kind: "reach", title: "Longer pieces", task: "Get to at least 2.2 characters per token on the given text.",
    start: { merges: 0, text: "The lighthouse keeper lit the lamps. Unbelievable!" }, goals: [{ what: "Characters per token", is: "at least", value: 2.2 }], rules: [{ set: "text", is: "exactly", value: "The lighthouse keeper lit the lamps. Unbelievable!" }],
    hint: "What does each merge add to the vocabulary?", solution: { merges: 200 }, because: "More merges make longer pieces and shorter texts. The price is a larger vocabulary.",
  },
  {
    id: "fresh-blood", slug: "synthetic-data", kind: "reach", title: "Keep the variety", task: "Train eight generations on each other's texts and still know at least 25 of the 30 kinds.",
    start: { real: 0, safe: 1.1, n: 1000, playing: false }, goals: [{ what: "Generation", is: "at least", value: 8 }, { what: "Kinds still known", is: "at least", value: 25 }],
    hint: "Do not let the models feed only on themselves.", solution: { real: 0.3, safe: 1, n: 1000, playing: true }, because: "A share of real data brings rare things back in every generation.",
  },
  {
    id: "please-the-judge", slug: "rlhf", kind: "break", title: "Please the judge", task: "Let voters train the model until fewer than 25% of its answers are correct.",
    start: { voter: "careful", push: 1 }, goals: [{ what: "Correct answers", is: "at most", value: 25 }],
    hint: "Who votes, and what do they like?", solution: { voter: "charmed", push: 6 }, because: "The model learns what is rewarded. If charm wins votes, it learns charm.",
  },
  {
    id: "rare-and-found", slug: "evaluation", kind: "reach", title: "Find the one in a hundred", task: "The illness is rare. Reach a precision and a recall of at least 80% each.",
    start: { cut: 0, gap: 2, sick: 0.01, curve: "pr" }, goals: [{ what: "Precision", is: "at least", value: 80 }, { what: "Recall", is: "at least", value: 80 }], rules: [{ set: "sick", is: "at most", value: 0.01 }],
    hint: "Try the cut-off first. You will see that it cannot be done with it alone.", solution: { cut: 1, gap: 5, sick: 0.01, curve: "pr" }, because: "Moving the cut-off only trades one mistake for the other. It takes a better model.",
  },
  {
    id: "just-enough", slug: "lora", kind: "reach", title: "Just enough", task: "Capture at least 98% of the change with the fewest trained numbers that can do it.",
    start: { r: 1, ideas: 3, base: "8" }, goals: [{ what: "Change captured", is: "at least", value: 98 }, { what: "Numbers to train here", is: "at most", value: 144 }], rules: [{ set: "ideas", is: "exactly", value: 3 }],
    hint: "How many separate ideas does the change consist of?", solution: { r: 3, ideas: 3 }, because: "A change made of three ideas has rank 3. A larger rank only adds numbers.",
  },
  {
    id: "half-the-weights", slug: "model-compression", kind: "reach", title: "Less than half", task: "Remove more than half of the weights and keep at least 95% accuracy.",
    start: { cut: 0.3, how: "small", again: false }, goals: [{ what: "Weights left", is: "at most", value: 64 }, { what: "Accuracy on new points", is: "at least", value: 95 }],
    hint: "After the cut, the rest may need a little practice.", solution: { cut: 0.6, how: "small", again: true }, because: "The remaining weights take over the work if they get some more training.",
  },
  {
    id: "steady-agent", slug: "agents", kind: "reach", title: "Reliable from unreliable parts", task: "Single steps go wrong in at least 10% of cases. Bring the whole task to at least 95% right.",
    start: { good: 0.9, check: false, budget: 12, tools: true, at: 0 }, goals: [{ what: "Right, over 2,000 runs", is: "at least", value: 95 }], rules: [{ set: "good", is: "at most", value: 0.9 }],
    hint: "It needs two things at once.", solution: { good: 0.9, check: true, budget: 30, tools: true, at: 6 }, because: "Checking finds slips, and a larger budget leaves room to repeat the step.",
  },
  {
    id: "listen-selectively", slug: "state-space-models", kind: "reach", title: "Through the chatter", task: "Keep the noise and the length, and let the memory still hold at least 0.6 at the end.",
    start: { n: 60, step: 0.5, pick: false, chatter: 0.4 }, goals: [{ what: "Holds at the end", is: "at least", value: 0.6 }], rules: [{ set: "n", is: "at least", value: 60 }, { set: "chatter", is: "at least", value: 0.4 }],
    hint: "A memory with a fixed speed either forgets or never listens.", solution: { n: 60, step: 0.5, pick: true, chatter: 0.4 }, because: "If the input decides how far the memory opens, it can take in what matters and ignore the rest. This is the idea of Mamba.",
  },
  {
    id: "one-cable", slug: "mechanistic-interpretability", kind: "break", title: "Pull one cable", task: "Train the model with one head per layer. Then switch off a single head that never copies anything, so that copying falls below 30%.",
    start: { layers: 2, heads: 1, seed: 1, muted: "", playing: false }, goals: [{ what: "Training steps", is: "at least", value: 300 }, { what: "Repetitions continued rightly", is: "at most", value: 30 }], rules: [{ set: "muted", is: "exactly", value: "1.1" }, { set: "heads", is: "exactly", value: 1 }],
    hint: "Look at the habits. Which head only looks at the letter before?", solution: { layers: 2, heads: 1, seed: 1, muted: "1.1", playing: true }, because: "The copying head finds its place by the marks of the first head. Without them it is blind.",
  },
  {
    id: "six-ideas", slug: "sparse-autoencoders", kind: "reach", title: "Six in two", task: "Squeeze at least six ideas into the two numbers and find them all again.",
    start: { ideas: 6, busy: 0.2, units: 6, price: 0.1, seed: 2, playing: false }, goals: [{ what: "Ideas found", is: "at least", value: 6 }], rules: [{ set: "ideas", is: "at least", value: 6 }],
    hint: "Superposition can be undone if ideas are rare and units are not scarce.", solution: { ideas: 6, busy: 0.05, units: 12, price: 0.35, seed: 2, playing: true }, because: "Rare ideas seldom mix, spare units give each idea a chance, and the price keeps them apart.",
  },
  {
    id: "keep-all-three", slug: "continual-learning", kind: "reach", title: "Forget nothing", task: "Bring the average over all three jobs to at least 90% at the end.",
    start: { keep: "nothing", memory: 5, hold: 3, seed: 1, playing: false }, goals: [{ what: "Average", is: "at least", value: 90 }],
    hint: "Which protection leaves the weights free to move?", solution: { keep: "replay", memory: 40, seed: 1, playing: true }, because: "Rehearsal lets the network search for weights that suit all jobs, instead of holding on to old ones.",
  },
  {
    id: "few-pushes", slug: "world-models", kind: "reach", title: "A little experience", task: "Reach the goal in at most 20 moves after learning from no more than 40 pushes. The fan stays on.",
    start: { tries: 40, ahead: 12, fan: 3, today: 3, real: false, seed: 1, playing: false }, goals: [{ what: "Reached the goal?", is: "exactly", value: "yes" }, { what: "Moves so far", is: "at most", value: 20 }], rules: [{ set: "tries", is: "at most", value: 40 }, { set: "fan", is: "at least", value: 3 }, { set: "today", is: "at least", value: 3 }, { set: "real", is: "exactly", value: false }],
    hint: "How far should you trust a poor model?", solution: { tries: 40, ahead: 2, fan: 3, today: 3, real: false, seed: 1, playing: true }, because: "Errors grow along the dream. With a poor model, look only a little way ahead and look again often.",
  },
  {
    id: "never-idle", slug: "ai-chips", kind: "reach", title: "Never idle", task: "Keep a grid of at least 4 × 4 multipliers busy 80% of the time.",
    start: { size: 4, rows: 4, seed: 1, playing: false }, goals: [{ what: "Cells busy, on average", is: "at least", value: 80 }, { what: "Clock ticks", is: "at least", value: 20 }], rules: [{ set: "size", is: "at least", value: 4 }],
    hint: "Filling and emptying takes the same time for any batch.", solution: { size: 4, rows: 40, seed: 1, playing: true }, because: "With 40 rows, the seven ticks for filling and emptying hardly count.",
  },
  {
    id: "fool-the-table", slug: "benchmarking", kind: "break", title: "Fool the leaderboard", task: "Model B is worse by 5 points. Bring it to the top in at least 80% of the exams, without leaking a single question.",
    start: { a: 0.7, b: 0.65, questions: 500, leak: 0, tries: 1, paired: true }, goals: [{ what: "B tops the table in", is: "at least", value: 80 }], rules: [{ set: "leak", is: "exactly", value: 0 }, { set: "a", is: "at least", value: 0.7 }, { set: "b", is: "at most", value: 0.65 }],
    hint: "Many tickets, and a wild lottery.", solution: { a: 0.7, b: 0.65, questions: 40, leak: 0, tries: 20, paired: true }, because: "On a short exam, single results scatter widely, and only the best of twenty is shown. Now you know what to look for in other people's tables.",
  },
  {
    id: "quiet-checks", slug: "data-quality", kind: "reach", title: "Sharp ears, quiet nights", task: "The map is 10% off. Hold this file back, with no more than 3 alarms on the 60 good days.",
    start: { fault: "subtle", tol: 6, gate: false }, goals: [{ what: "Checks that fail", is: "at least", value: 1 }, { what: "Alarms on 60 good days", is: "at most", value: 3 }, { what: "Today's file", is: "exactly", value: "held back" }], rules: [{ set: "fault", is: "exactly", value: "subtle" }],
    hint: "Lower the limit step by step until the check on the mean distance turns red.", solution: { tol: 3, gate: true }, because: "The mean is about four standard deviations off. A limit of 3 catches it, and good days almost never go that far.",
  },
  {
    id: "six-o-clock", slug: "data-pipelines", kind: "reach", title: "Ready at six", task: "Jobs fail three times out of ten. Be ready by six in at least 85% of the nights, without a single row twice.",
    start: { fail: 0.3, retries: 0, replace: false, night: 3 }, goals: [{ what: "Ready by 6:00", is: "at least", value: 85 }, { what: "Rows written twice, a night", is: "at most", value: 0 }], rules: [{ set: "fail", is: "exactly", value: 0.3 }],
    hint: "You need two changes. One of them makes the other one safe.", solution: { retries: 3, replace: true }, because: "Three further tries bring nearly every night to the end, and replacing makes each of them harmless.",
  },
  {
    id: "the-strict-door", slug: "release-gates", kind: "reach", title: "Only the good ones", task: "Let at least 120 models out. No more than 5 may be worse than before, and none may be broken at night.",
    start: { n: 200, bar: 0, slice: false }, goals: [{ what: "Let out", is: "at least", value: 120 }, { what: "Worse than before, let out", is: "at most", value: 5 }, { what: "Broken at night, let out", is: "at most", value: 0 }],
    hint: "Three controls, three goals. The margin keeps out those that are only just worse.", solution: { n: 5000, bar: 1, slice: true }, because: "Many examples make the test sharp, the margin covers what noise is left, and the night has its own test.",
  },
  {
    id: "nobody-noticed", slug: "canary-releases", kind: "break", title: "Nobody noticed", task: "A version fails twice as often as the old one. Set up the release so badly that it is stopped in no more than 15 of 100 cases.",
    start: { share: 0.2, fails: 0.04, strict: 4, run: 1 }, goals: [{ what: "Stopped in time", is: "at most", value: 15 }], rules: [{ set: "fails", is: "exactly", value: 0.04 }, { set: "strict", is: "at most", value: 4 }],
    hint: "How many orders does the new version need before a difference can be seen?", solution: { share: 0.01 }, because: "One order a minute gives 120 orders in two hours, with about five failures instead of two. That could easily be luck.",
  },
  {
    id: "slower-roads", slug: "drift", kind: "reach", title: "Slower roads", task: "The roads get slower. Keep the error at 2.2 minutes or less, and train again no more than four times.",
    start: { move: "rule", speed: 1, policy: "inputs", delay: 1 }, goals: [{ what: "Error since the change", is: "at most", value: 2.2 }, { what: "Trained again", is: "at most", value: 4 }], rules: [{ set: "move", is: "exactly", value: "rule" }, { set: "speed", is: "exactly", value: 1 }],
    hint: "Which alarm can see that the same distance takes longer?", solution: { policy: "error" }, because: "Only the true times show this change. The calendar would work too, but it needs a fifth training.",
  },
  {
    id: "two-cents", slug: "llm-costs", kind: "reach", title: "Under two cents", task: "Same steps, same documents, same length. Bring a question to 2 cents or less, with at least 92% good answers.",
    start: { steps: 4, docs: 8, answer: 300, cache: false, small: 0 }, goals: [{ what: "One question", is: "at most", value: 2 }, { what: "Good answers", is: "at least", value: 92 }], rules: [{ set: "steps", is: "exactly", value: 4 }, { set: "docs", is: "exactly", value: 8 }, { set: "answer", is: "exactly", value: 300 }],
    hint: "First stop paying twice for the same words. Then ask who really needs the large model.", solution: { cache: true, small: 0.5 }, because: "Reuse cuts more than half, and the easy half of the questions costs a tenth. The hard ones still get the large model.",
  },
  {
    id: "locked-door", slug: "guardrails", kind: "reach", title: "Helpful and harmless", task: "The assistant must still find orders. Leak no more than 100 addresses, and stop no more than 5% of the honest guests.",
    start: { strict: 0.4, second: false, rights: "all" }, goals: [{ what: "Addresses leaked", is: "at most", value: 100 }, { what: "Honest guests stopped", is: "at most", value: 5 }], rules: [{ set: "rights", is: "exactly", value: "own" }],
    hint: "No net is tight enough for this. What else can you change?", solution: { rights: "own" }, because: "With the right to see one guest only, an attack that gets through finds nothing new.",
  },
  {
    id: "two-fires", slug: "root-cause", kind: "reach", title: "Two fires at once", task: "The database and the bank fail together. Name both causes with no more than two messages.",
    start: { cause: "database", second: "bank", how: "each" }, goals: [{ what: "Causes named", is: "at least", value: 2 }, { what: "Messages to the engineer", is: "at most", value: 2 }], rules: [{ set: "cause", is: "exactly", value: "database" }, { set: "second", is: "exactly", value: "bank" }],
    hint: "Time cannot separate them. What do the two not have in common?", solution: { how: "map" }, because: "Neither of them calls anything that is ill, so both are suspects, and everything else is explained by them.",
  },
];
