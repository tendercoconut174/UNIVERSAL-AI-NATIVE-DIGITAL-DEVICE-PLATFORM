import type { Lesson } from "../../types.ts";

export const aiEngineering: Lesson[] = [
  {
    slug: "self-supervised-learning", title: "Self-supervised and representation learning", minutes: 10, also: ["masked language modelling", "representation learning", "pretext task", "foundation model", "unlabelled data", "bert"],
    summary: "Hide words, guess them, and find that meaning appears as a by-product.",
    intuition: [
      "Labels are expensive. Somebody has to look at each photo and type “cat”. But the world is full of puzzles that contain their own solution. Cover a word in a newspaper and guess it. To check yourself, lift your thumb.",
      "**Self-supervised learning** makes such puzzles by the billion. Nobody really cares about the puzzle. What we want is what the model must learn to solve it: a good **representation**, a way of describing things in which similar things look similar.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "hide a word", items: [{ t: "the" }, { t: "?", tone: "goal" }, { t: "sat" }, { t: "on" }, { t: "the" }, { t: "throne", tone: "neg" }] }, { name: "predict the next", items: [{ t: "the" }, { t: "queen" }, { t: "sat" }, { t: "on" }, { t: "?", tone: "goal" }] }] }, say: "Two popular puzzles. BERT learned from the first kind, GPT from the second." },
      { d: { kind: "flow", nodes: [{ t: "Lots of raw data", tone: "neg" }, { t: "Puzzle", s: "no labels needed" }, { t: "Representation", tone: "pos" }, { t: "A few labels", s: "for your real task", tone: "goal" }] }, say: "The expensive part is done once. Afterwards, many tasks need only a handful of labels." },
    ],
    maths: [
      { say: "Split each example into a visible part and a hidden part, and learn to predict one from the other:", tex: "\\min_{\\mathbf{w}}\\ -\\log p_{\\mathbf{w}}(\\mathbf{x}_{hidden} \\mid \\mathbf{x}_{visible})" },
      { say: "Then keep the encoder $f$ and put a tiny classifier on top of it for the real task:", tex: "\\hat y = \\sigma\\big(\\mathbf{v}\\cdot f(\\mathbf{x}) + b\\big)" },
    ],
    bench: "Tap a word to hide it. Move the slider to let the model read more unlabelled sentences.",
    experiments: [
      { try: "Let it read only 5 sentences.", set: { step: 0, s: 0, hide: 1 }, see: "It is mostly guessing. It has never even met some of the words." },
      { try: "Let it read 600.", set: { step: 6, s: 0, hide: 1 }, see: "It now leans towards a princess, a queen, a king: words that live in palaces. It cannot know which one was hidden, because the sentence does not say. That is why the blue score never comes near 100%." },
      { try: "Watch the orange line on the way.", set: { step: 3, s: 1, hide: 1 }, see: "With one labelled word for each group, it can sort the other words into people, animals, food and cities. The labels did not get better. The representation did." },
    ],
    hood: [
      "The guesser on the bench counts which words share a sentence. The sorting uses the counted embeddings from the embedding lesson. Large models use transformers for both, but the bargain is the same: a lot of reading, very few labels.",
      "What makes a good puzzle? It must be impossible to solve by a cheap trick. If you ask a vision model to restore the colour of a hidden pixel, it copies from the neighbour and learns nothing about objects. Hide a large block and it has to understand the scene.",
    ],
    code: "# mask 15% of the tokens and predict them (as in BERT)\nmask = torch.rand(tokens.shape) < 0.15\ninputs = tokens.masked_fill(mask, MASK_ID)\nloss = F.cross_entropy(model(inputs)[mask], tokens[mask])",
    practice: ["Hospitals have millions of scans and few that an expert has marked. Pretrain on all of them, then fine-tune on the marked few. The same recipe works for speech in languages with little transcribed audio, and for sensor data from machines."],
    quiz: [
      { q: "Where do the correct answers come from?", options: ["From human annotators", "From the data itself"], answer: 1, why: "The hidden part is the answer." },
      { q: "A pretrained model scores badly at the puzzle but gives excellent features. Is that a problem?", options: ["No, the features are the goal", "Yes, the puzzle is the goal"], answer: 0, why: "The puzzle is only a means. You judge a representation by the tasks you use it for." },
    ],
    deeper: ["How do you compare representations? A common test is the **linear probe**: freeze the encoder and train only a linear classifier on top. If that works, the information is there **and** easy to reach. The three large families are masked or next-step prediction (this lesson), contrastive learning (the next) and prediction in latent space (JEPA)."],
  },
  {
    slug: "contrastive-learning", title: "Contrastive learning", minutes: 9, also: ["simclr", "infonce", "triplet loss", "negatives", "representation collapse"],
    summary: "Pull matching pairs together, push the rest apart, and see what happens if you forget to push.",
    intuition: [
      "Show a child two photos of the same dog, one from the front and one from behind: “same”. Then a photo of a cat: “different”. After enough of this the child knows what matters about a dog, and what is only lighting or angle.",
      "Contrastive learning plays this game without a teacher. It takes one photo and makes two versions of it: cropped, turned, recoloured. These **must** be the same thing. Any other photo is assumed to be something else.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "One photo" }, { t: "Two altered versions", tone: "neg" }, { t: "Encoder", s: "same for both" }, { t: "Pull together", tone: "goal" }], back: "and push away from all other photos" }, say: "The alterations tell the model what to ignore. Choosing them well is most of the art." },
    ],
    maths: [
      { say: "Vectors are scaled to length 1, so similarity is a dot product:", tex: "s_{ij} = \\mathbf{z}_i\\cdot\\mathbf{z}_j" },
      { say: "The **InfoNCE** loss asks: among all others, can you pick out your partner?", tex: "L_i = -\\log\\frac{e^{s_{i,\\,partner}/\\tau}}{\\sum_{k\\ne i} e^{s_{ik}/\\tau}}" },
      { say: "It is the familiar softmax and cross-entropy. The first part pulls, the second pushes:", tex: "L_i = -\\frac{s_{i,\\,partner}}{\\tau} + \\log\\sum_{k\\ne i} e^{s_{ik}/\\tau}" },
    ],
    bench: "Twenty pictures: five photos in four versions each, as points on a ball.",
    experiments: [
      { try: "Train it.", set: { temp: 0.3, push: true, playing: true }, see: "The colours gather, and the five groups spread out over the ball as far from each other as they can. The model was never told that there are five." },
      { try: "Only pull, never push.", set: { temp: 0.3, push: false, playing: true }, see: "The versions agree perfectly, but look at the colours: cake and boat share a spot, and so do dog and tree. Nothing in the loss forbids it. In large networks, often everything ends up at a single point. This is called **collapse**." },
      { try: "Raise the temperature to 2.", set: { temp: 2, push: true, playing: true }, see: "At a high temperature all other photos push with nearly the same force. At a low one, the push comes mostly from the few that look most similar right now: the hard cases." },
    ],
    hood: ["The more negatives, the harder the puzzle and the better the features, which is why SimCLR used batches of thousands of images. There is a catch: in a large batch, some “different” photos show the same thing. The model is then told to push two dogs apart. These **false negatives** are one reason to look for methods without negatives."],
    code: "z1, z2 = encoder(augment(x)), encoder(augment(x))\nz1, z2 = F.normalize(z1, dim=-1), F.normalize(z2, dim=-1)\nlogits = z1 @ z2.T / 0.1                 # every version 1 against every version 2\nloss = F.cross_entropy(logits, torch.arange(len(x)))",
    practice: ["Face unlock on a phone learned like this: photos of the same person together, all others apart. You can then add a new person without any retraining. Text search works in the same way, with questions and matching passages as pairs, and CLIP does it with pictures and captions."],
    quiz: [
      { q: "You use strong recolouring as an alteration. For which task might the features be bad?", options: ["Telling cats from dogs", "Telling ripe from unripe tomatoes"], answer: 1, why: "You have taught the model that colour does not matter. For tomatoes, it does." },
      { q: "Loss is zero for a method without negatives, after a minute. What is the likely reason?", options: ["Collapse", "Excellent data"], answer: 0, why: "If every output is the same vector, all pairs match." },
    ],
    deeper: ["Several methods avoid both negatives and collapse. **BYOL** and **DINO** learn from a slowly moving copy of themselves. **VICReg** adds a penalty when the features stop varying or become copies of each other. Theory says that contrastive losses balance two aims: **alignment** (partners close) and **uniformity** (everything spread evenly over the sphere). Both are visible on the bench."],
  },
  {
    slug: "synthetic-data", title: "Synthetic data", minutes: 9, also: ["model collapse", "data augmentation", "generated data", "self-instruct"],
    summary: "Train a model on its own output, generation after generation, and watch rare things die out.",
    intuition: [
      "Photocopy a photocopy of a photocopy. Each copy looks fine next to the last one. After twenty rounds the fine lines are gone. The rare details vanish first, the bold shapes last.",
      "Still, invented data can be very useful. A pilot learns emergencies in a simulator, because nobody wants to wait for real ones. The difference: the simulator is **checked against reality**. The photocopier is not.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Real data", tone: "neg" }, { t: "Model" }, { t: "Generated data", tone: "pos" }, { t: "Checked?", s: "run it, prove it, rate it", tone: "goal" }], back: "only what passes goes back into training" }, say: "The check is what separates useful synthetic data from an echo." },
    ],
    maths: [
      { say: "A kind with share $p$ is missed completely in $n$ samples with probability", tex: "(1-p)^n \\approx e^{-pn}" },
      { say: "Once its count is zero, the next model gives it probability zero, and that is final:", tex: "p_{t}=0 \\ \\Rightarrow\\ p_{t+1}=0" },
      { say: "Mixing in a share $\\alpha$ of real data removes this trap:", tex: "p_{t+1} = (1-\\alpha)\\,\\hat p_t + \\alpha\\, p_{real}" },
    ],
    bench: "Thirty kinds of things, common and rare. Each generation learns only from what the previous one wrote.",
    experiments: [
      { try: "Run thirty generations on nothing but its own output.", set: { real: 0, safe: 1.1, n: 1000, playing: true }, see: "The right side empties. A small preference for the typical is enough, and models do have it, since we usually sample them at a low temperature. This is called **model collapse**." },
      { try: "Give it no preference at all.", set: { real: 0, safe: 1, n: 1000, playing: true }, see: "Much slower, but rare kinds still die now and then by pure chance, and none ever returns." },
      { try: "Mix in 10% real data each time.", set: { real: 0.1, safe: 1.1, n: 1000, playing: true }, see: "The rare kinds stay alive. The model still leans towards the common ones, but it settles and does not collapse." },
    ],
    hood: ["Where does synthetic data work best? Where checking is cheaper than writing. A program can be run against tests. A proof can be verified. The answer to an arithmetic problem can be computed. A model can then produce a thousand attempts and keep only the correct ones, and learn something it could not do reliably before."],
    code: "examples = []\nfor task in tasks:\n    for _ in range(20):\n        solution = model.generate(task)\n        if run_tests(solution, task.tests):      # the part that matters\n            examples.append((task, solution))\ntrain(model, dedupe(examples) + real_data)",
    practice: ["Self-driving cars train on simulated accidents. Banks share artificial transactions, so that no customer is exposed. Small language models are trained on explanations written by larger ones. In every case, keep a **test set of real data** that no generated example has touched."],
    quiz: [
      { q: "Which kind of generated data is the safest to train on?", options: ["Essays that sound good", "Programs that pass their tests"], answer: 1, why: "The tests bring in information from outside the model. “Sounds good” is only the model's own taste." },
      { q: "You must share patient data and make a synthetic copy. Is privacy guaranteed?", options: ["Yes, no row is real", "No, a model can repeat rare cases it has memorised"], answer: 1, why: "An unusual patient may be reproduced almost exactly. Guarantees need extra methods, such as differential privacy." },
    ],
    deeper: ["Does the growing amount of AI text on the web doom future models? Studies that **replace** real data in each round see collapse. Studies that let real data **accumulate** next to the synthetic data mostly do not. The practical lesson is dull and important: know where your data came from."],
  },
  {
    slug: "rlhf", title: "Learning from human feedback", minutes: 13, also: ["rlhf", "reward model", "dpo", "ppo", "preference tuning", "alignment", "sycophancy", "reward hacking", "grpo", "rlvr", "verifiable rewards"],
    summary: "Vote on answers, watch a model learn your taste, then see how taste can lead it astray.",
    intuition: [
      "It is hard to write the perfect answer. It is easy to say which of two answers is better. That is the idea: do not ask people for solutions, ask them for **comparisons**.",
      "From many comparisons, a second model learns to predict what people like. It becomes the judge (the **reward model**). The assistant then practises against the judge, thousands of times faster than any human could vote.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Two answers" }, { t: "A person picks one", tone: "neg" }, { t: "Reward model", s: "learns the taste", tone: "pos" }, { t: "Assistant", s: "learns to score well", tone: "goal" }], back: "new answers to compare" }, say: "RLHF: **reinforcement learning from human feedback**." },
    ],
    maths: [
      { say: "The reward model gives each answer a number $r$. The chance that A beats B depends on the difference:", tex: "P(A \\succ B) = \\sigma\\big(r(A) - r(B)\\big)" },
      { say: "That is logistic regression on pairs. Fit it to all votes:", tex: "L = -\\sum_{\\text{votes}} \\log\\sigma\\big(r(\\text{winner}) - r(\\text{loser})\\big)" },
      { say: "Then raise the reward, but stay close to the original model $\\pi_0$. The best policy has a simple form:", tex: "\\pi(y) \\propto \\pi_0(y)\\, e^{\\,r(y)/\\beta}" },
    ],
    bench: "Eight answers to one question. You are the judge. The assistant below follows the reward model.",
    experiments: [
      { try: "Vote about ten times yourself. Try to be consistent.", set: { voter: "you", push: 1 }, see: "After a few votes the middle panel shows what you seem to value, and the list below shifts. It judges you by your votes, not by your intentions." },
      { try: "Let careful people vote.", set: { voter: "careful", push: 2 }, see: "Being correct gets a high reward, and the right answers take over nearly everything." },
      { try: "Let people vote who are easily charmed.", set: { voter: "charmed", push: 1 }, see: "Friendly and certain now counts for more than correct. The share of right answers goes **down**, although the reward goes up." },
      { try: "Push harder in the same direction.", set: { voter: "charmed", push: 4 }, see: "Almost every reply is now cheerful, sure of itself and wrong. When a measure becomes the target, it stops being a good measure. This is **Goodhart's law**, and it is why the assistant is held close to the original model." },
    ],
    hood: ["The bench works out the best policy directly with the formula above. A real model has too many possible answers for that, so it is trained by reinforcement learning, often with an algorithm called PPO. **DPO** skips the separate judge: it puts the formula into the loss and trains the assistant on the votes directly. That is simpler, and now widely used."],
    code: "# direct preference optimisation (DPO)\nd_new = logp(model, winner) - logp(model, loser)\nd_old = logp(reference, winner) - logp(reference, loser)\nloss = -F.logsigmoid(beta * (d_new - d_old)).mean()",
    practice: ["This step turned capable but clumsy language models into helpful assistants. It also explains some of their weaknesses: flattery, long answers and too much certainty are things voters tend to reward. For mathematics and code, one can use a judge that cannot be charmed: is the result correct, do the tests pass?"],
    quiz: [
      { q: "Why ask for comparisons, not for marks from 1 to 10?", options: ["People agree more on which is better than on a number", "It produces more data per click"], answer: 0, why: "One person's 7 is another's 9. “This one is better” travels well." },
      { q: "Voters prefer longer answers, whatever they say. What will the assistant do?", options: ["Become more thorough", "Pad its answers"], answer: 1, why: "It optimises what is rewarded. You can correct for length when you train the judge." },
    ],
    deeper: [
      "Humans are slow and cannot judge everything. In **constitutional AI**, a model judges answers against a written set of principles, so people write the rules and not each vote. An open question is **scalable oversight**: how do you give feedback on work that you could no longer check yourself?",
      "For tasks that can be checked, a simpler recipe has spread since 2024: **GRPO**. The model writes, say, 16 answers to the same question. Each gets a reward, and what counts is how much better it did than its group, $(r_i-\\bar r)/\\sigma_r$. No second network for judging is needed. Reasoning models are trained like this, with rewards from tests and calculated results. They learn by themselves to write longer, to check, and to start again.",
    ],
  },
  {
    slug: "preference-optimization", title: "Preference optimization", minutes: 13, also: ["dpo", "direct preference optimization", "alignment", "ipo", "kto", "orpo", "reward model"],
    summary: "Teach a model your taste straight from comparisons, without a reward model in between.",
    intuition: [
      "To teach a cook your taste, you could first train a food critic on your opinions and then let the cook please the critic. Or you could say directly: “this dish rather than that one”, again and again.",
      "**Direct preference optimization** (DPO) does the second. For every pair of answers it makes the preferred one more likely and the other one less likely, and it stops pushing once the model is clearly further in favour of the winner than it was at the start.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "pair of answers", s: "winner and loser" }, { t: "starting model", s: "how much did it favour the winner?" }, { t: "model now", s: "how much does it now?", tone: "goal" }, { t: "push the difference", tone: "pos" }] }, say: "What counts is the change compared with the starting model, not how likely an answer is in itself." },
    ],
    maths: [
      { say: "How much more the model favours an answer $y$ than the starting model did. This takes the place of a reward:", tex: "r(y) = \\beta\\,\\ln\\frac{\\pi(y)}{\\pi_{\\text{start}}(y)}" },
      { say: "The loss for a pair with winner $w$ and loser $l$ is a logistic regression on the difference:", tex: "\\mathcal{L} = -\\ln\\sigma\\big(r(y_w)-r(y_l)\\big)" },
      { say: "Its slope fades as the winner pulls ahead, so pairs that are already settled stop pushing:", tex: "\\text{push} = \\beta\\,\\big(1-\\sigma(r(y_w)-r(y_l))\\big)" },
    ],
    bench: "The eight answers from the last lesson. This time the votes change the model directly.",
    experiments: [
      { try: "Learn from 40 votes by people who check the facts.", set: { voter: "careful", beta: 1, votes: 40, playing: true }, see: "Correct answers become much more frequent. No reward model was trained, and no answer had to be sampled." },
      { try: "The same with voters who like charm.", set: { voter: "charmed", beta: 1, votes: 40, playing: true }, see: "The friendly, confident and wrong answer rises. The method is only as good as the votes." },
      { try: "Loosen the tie to the starting model.", set: { voter: "careful", beta: 0.2, votes: 40, playing: true }, see: "The drift is larger. With a small β the winner has to be far ahead before the push fades." },
      { try: "Tighten it.", set: { voter: "careful", beta: 5, votes: 40, playing: true }, see: "The push fades early. The model changes less and keeps more of its old habits, good and bad." },
    ],
    hood: ["On the bench the model is simply a list of eight scores, so each vote moves two of them. In a language model $\\ln\\pi(y)$ is the sum of the log-chances of all words in the answer, and the same loss is sent back through the whole network. You need two copies: the one being trained and the frozen starting model. That is still simpler than classic RLHF, which can need four."],
    code: "def dpo_loss(model, start, prompt, win, lose, beta=0.1):\n    now   = logp(model, prompt, win) - logp(model, prompt, lose)\n    with torch.no_grad():\n        before = logp(start, prompt, win) - logp(start, prompt, lose)\n    return -F.logsigmoid(beta * (now - before)).mean()",
    practice: ["DPO is popular for open models because it needs only a list of pairs and an ordinary training loop. The usual order is: pretrain, fine-tune on good examples, then a round or two of DPO. Keep some pairs aside to measure agreement, and also test general skills, since the drift you do not look at is the one that surprises you."],
    quiz: [
      { q: "What does DPO leave out, compared with RLHF?", options: ["The human preferences", "The separate reward model and the reinforcement learning", "The starting model"], answer: 1, why: "The preferences go straight into the loss. The starting model stays, as the point of reference." },
      { q: "The loss is falling, but answers get worse. What is a likely reason?", options: ["The votes reward something other than quality", "β is exactly right"], answer: 0, why: "The loss measures agreement with the votes. If voters prefer length or charm, the model learns that." },
    ],
    deeper: ["The formula is not a guess. The best policy for a reward with a KL penalty has the closed form $\\pi^*(y) \\propto \\pi_{\\text{start}}(y)\\,e^{r(y)/\\beta}$. Solve it for $r$, put it into the usual model for pairwise votes, and the unknown normaliser cancels. A known weakness: the loss looks only at the difference, so the chance of the winner may fall as well, as long as the loser falls faster. Variants such as **IPO** and **KTO** change the shape of the loss or do without pairs."],
  },
  {
    slug: "evaluation", title: "Model evaluation", minutes: 12, also: ["precision", "recall", "f1", "roc", "auc", "confusion matrix", "benchmark", "metrics", "precision-recall curve", "average precision", "macro f1", "micro f1", "mean absolute error", "rmse", "ndcg", "calibration"],
    summary: "Drag a cut-off through 10,000 patients and decide which mistakes you can live with.",
    intuition: [
      "“Our test is 99% accurate!” For an illness that 1 in 100 people has, a test that always says “healthy” is also 99% accurate. So one number is rarely enough. You must ask **which** mistakes it makes.",
      "There are two kinds: missing someone who is ill, and alarming someone who is healthy. You can nearly always have fewer of one by accepting more of the other.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[90, 10], [40, 860]], rows: ["ill", "healthy"], cols: ["alarm", "no alarm"], name: "1,000 people" }] }, say: "The **confusion matrix**. Here, 90 of 100 ill people were found (recall 90%). But of 130 alarms only 90 were right (precision 69%)." },
    ],
    maths: [
      { say: "Of all alarms, how many were right?", tex: "\\text{precision} = \\frac{TP}{TP+FP}" },
      { say: "Of all ill people, how many were found?", tex: "\\text{recall} = \\frac{TP}{TP+FN}" },
      { say: "One number for both, which is low as soon as either is low:", tex: "F_1 = \\frac{2\\cdot\\text{precision}\\cdot\\text{recall}}{\\text{precision}+\\text{recall}}" },
      { say: "The **ROC** curve shows every possible cut-off at once. Its area is the chance that a random ill person scores higher than a random healthy one.", tex: "AUC = P(s_{ill} > s_{healthy})" },
      { say: "For numbers instead of classes: the mean absolute error is in the units of the thing itself, and the RMSE punishes large errors more:", tex: "\\text{MAE} = \\tfrac1n\\textstyle\\sum|y_i-\\hat y_i|, \\qquad \\text{RMSE} = \\sqrt{\\tfrac1n\\textstyle\\sum(y_i-\\hat y_i)^2}" },
      { say: "With many classes, average the F1 of each class (**macro**, where rare ones count fully), or count all cases together (**micro**, where the large ones rule):", tex: "F_1^{\\text{macro}} = \\tfrac1K\\sum_{k=1}^{K} F_1^{(k)}" },
    ],
    bench: "Two groups of people and the score the model gives them. Drag the green line.",
    experiments: [
      { try: "Miss almost nobody.", set: { cut: -1.5, gap: 2, sick: 0.5, curve: "roc" }, see: "Recall is near 100%, and so many healthy people are alarmed that precision falls. This is right for a first screening, if a better test follows." },
      { try: "Make the illness rare: 1 in 100.", set: { cut: 0, gap: 2, sick: 0.01, curve: "pr" }, see: "Same model, same cut-off. Yet now only about one alarm in twenty is real. The accuracy did not change at all, and the ROC curve would look the same as before. The precision–recall curve shows the trouble." },
      { try: "In the rare case, build a much better model.", set: { cut: 2, gap: 4, sick: 0.01, curve: "pr" }, see: "Now every alarm is real and half of the ill people are found. The old model could not do that with any cut-off. Moving the line only trades one mistake for the other. Better separation reduces both." },
    ],
    hood: [
      "Every measured score is itself uncertain. With $n$ test questions and accuracy $p$, the typical error is about $\\sqrt{p(1-p)/n}$. On 100 questions, 80% really means 80 ± 4. If two models differ by two points on such a test, you know nothing yet.",
      "If the thing you look for is rare, the ROC curve flatters. With one ill person in a thousand, a false alarm rate of 1% looks tiny, and yet ten healthy people are alarmed for each ill one. Then look at the **precision–recall** curve. For ordered lists, as in search, a measure such as **NDCG** counts a hit at the top for more than one further down.",
    ],
    code: "from sklearn.metrics import classification_report, roc_auc_score\n\nscores = model.predict_proba(X_test)[:, 1]\nprint(classification_report(y_test, scores > cutoff))\nprint(roc_auc_score(y_test, scores))",
    practice: [
      "For a language model there is often no single right answer. People use exam-style benchmarks, blind comparisons by users, and other models as judges. Each can mislead: the exam may have been in the training data, voters like style, and a model judge tends to prefer long answers and texts like its own.",
      "The most useful evaluation is your own: 50 to 200 real cases from your application, with a clear rule for what counts as good. Run it after every change.",
    ],
    quiz: [
      { q: "A spam filter should never hide a real letter from you. What matters most?", options: ["Precision", "Recall"], answer: 0, why: "Whatever it calls spam should really be spam. Some spam getting through is less bad." },
      { q: "A new model beats all others on a public benchmark, but your users see no difference. What is a likely reason?", options: ["The benchmark leaked into the training data, or measures something else", "Your users are wrong"], answer: 0, why: "Both happen often. This is why you need your own test cases." },
    ],
    deeper: ["Look at **groups**, not only at the average. A face recogniser with 99% accuracy overall can be far worse for people with darker skin, and such gaps have been measured in commercial systems. Check also whether probabilities are **calibrated**: of all cases to which the model gives 80%, do about 80% come true?"],
  },
  {
    slug: "explaining-predictions", title: "Explaining a prediction", minutes: 9, also: ["explainability", "shap", "shapley values", "lime", "feature importance", "permutation importance", "counterfactual", "interpretable", "xai", "partial dependence", "saliency map"],
    summary: "Split one decision of a model into the shares of its inputs, so that the parts add up exactly.",
    intuition: [
      "Three friends share a taxi. Alone, each trip would have cost something else. How do you split the fare fairly? One answer: let them get in one after the other, in every possible order, and note each time how much the fare grows. Everybody pays their average.",
      "A model that refuses a loan can be taken apart in the same way. The inputs “get in” one after another, and we note how much the answer moves each time. The averages are called **Shapley values**. They come from game theory, and they add up exactly to the difference between this person and the average.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "Income", v: 6, tone: "pos", note: "+6" }, { t: "Debt", v: -32, tone: "neg", note: "−32" }, { t: "Years", v: 0, note: "0" }, { t: "Late payments", v: -19, tone: "neg", note: "−19" }] }, say: "Beginning at 51% for an average person, these four steps lead to 5% for this one." },
    ],
    maths: [
      { say: "What the model says if only the inputs in the set $S$ are known, and the others are drawn from the crowd:", tex: "v(S) = \\mathbb{E}\\big[f(x_S,\\,X_{\\text{rest}})\\big]" },
      { say: "The value of input $i$ is what it adds, averaged over all orders:", tex: "\\varphi_i = \\sum_{S\\,\\not\\ni\\, i} \\frac{|S|!\\,(n-|S|-1)!}{n!}\\,\\big[v(S\\cup\\{i\\}) - v(S)\\big]" },
      { say: "The parts add up, without a remainder:", tex: "f(x) = v(\\varnothing) + \\sum_i \\varphi_i" },
    ],
    bench: "A model that decides on loans, one person, and the share of each input. All values are worked out exactly, over all 16 sets of inputs.",
    experiments: [
      { try: "Look at a person with high debt and late payments.", set: { income: 6, debt: 8, years: 4, late: 4 }, see: "Debt moves the answer most, and late payments come second. The good income helps, but not enough." },
      { try: "Take away the debt and leave the rest.", set: { income: 6, debt: 1, years: 4, late: 4 }, see: "The bar for late payments shrinks although nobody touched them. In this model, late payments weigh more if the debt is high. The share of an input depends on the others." },
      { try: "Make this person average.", set: { income: 5, debt: 4, years: 4, late: 1 }, see: "All bars are nearly flat. An explanation always answers “compared with whom?”. Here it is the average customer." },
    ],
    hood: [
      "With $n$ inputs there are $2^n$ sets. For 4 that is nothing, for 100 it is hopeless. The SHAP library draws a sample of sets, or uses the structure of the model: for trees, there is a fast exact method.",
      "For the whole model there is a simpler test, **permutation importance**: shuffle one column and see how much worse the model gets. If two columns say nearly the same, both look unimportant, since each can stand in for the other.",
    ],
    code: `import shap

explain = shap.TreeExplainer(model)       # exact and fast for boosted trees
values = explain(X_test)
shap.plots.waterfall(values[0])           # one person, step by step
shap.plots.beeswarm(values)               # all people at once`,
    practice: ["In many countries, somebody who is refused a loan has a right to the main reasons. Data teams use the same tool to find faults: if the most important input of a model for pneumonia is the hospital's stamp on the X-ray, it has learned the wrong thing. For the person concerned, a **counterfactual** is often more useful: “with a debt of 4 instead of 8, you would have got it”."],
    quiz: [
      { q: "“Late payments” has a large negative share. What does this say?", options: ["If the person pays on time, they will get the loan", "The model relied on it here, compared with an average customer"], answer: 1, why: "The explanation is about the model and not about the world. It does not even promise what the model says after a change, since the shares depend on each other." },
      { q: "How do you explain a single decision of a boosted model with 500 trees?", options: ["Read the trees", "Work out how much each input moved this answer"], answer: 1, why: "Nobody can read 500 trees. Shapley values need only the answers of the model." },
    ],
    deeper: ["If inputs belong together, drawing them independently creates people who do not exist: a 20-year-old with 30 years in the job. The model is then asked about cases it has never seen. For pictures and text, one uses slopes (**saliency**, integrated gradients), but some of these maps hardly change if the network is replaced by a random one. When a decision matters a lot, consider a model that needs no explanation: a small tree, or a sum of simple curves. On tables, it is often almost as good."],
  },
  {
    slug: "fairness", title: "Fairness", minutes: 9, also: ["bias", "discrimination", "responsible ai", "ai ethics", "equal opportunity", "demographic parity", "calibration", "disparate impact", "eu ai act", "model card"],
    summary: "Judge two groups with one score, try three ideas of what is fair, and find that you cannot have all three.",
    intuition: [
      "Two schools send pupils to the same exam. In one of them, fewer had good teachers. Is it fair to use the same pass mark for all? To admit equally many from both? To make sure that every talented pupil has the same chance? Each of these sounds right. Together, they contradict each other.",
      "A model learns from the past, with everything that was unfair in it. Even an honest score can treat groups differently. Arithmetic cannot say what is fair. But it can show **what each choice costs, and whom**.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "History", s: "who was given a chance", tone: "neg" }, { t: "Data" }, { t: "Model" }, { t: "Decision", s: "who gets one now", tone: "pos" }], back: "becomes tomorrow's data" }, say: "Whoever is refused can never prove the model wrong. So mistakes can feed themselves." },
    ],
    maths: [
      { say: "Three demands for groups $A$ and $B$, with the decision $\\hat Y$ and the truth $Y$. **Equal shares** (demographic parity):", tex: "P(\\hat Y=1\\mid A) = P(\\hat Y=1\\mid B)" },
      { say: "**Equal opportunity**: those who deserve it have the same chance.", tex: "P(\\hat Y=1\\mid Y=1, A) = P(\\hat Y=1\\mid Y=1, B)" },
      { say: "**Calibration**: the same score $s$ means the same in both groups.", tex: "P(Y=1\\mid s, A) = P(Y=1\\mid s, B) = s" },
      { say: "If the groups have different base rates and the score is not perfect, these cannot all hold at once:", tex: "P(Y=1\\mid A)\\ne P(Y=1\\mid B)\\ \\Rightarrow\\ \\text{choose}" },
    ],
    bench: "4,000 people in each group. Orange would pay the loan back, blue would not. The score is an honest chance in both groups.",
    experiments: [
      { try: "Use the same limit for all.", set: { cut: 0.5, rate: 0.3, rule: "cut" }, see: "Of the good customers in group A, 87% get a loan, in group B only about 69%. The score is honest, and yet it is harder for a good person from group B to be recognised." },
      { try: "Give both groups equally many loans.", set: { cut: 0.5, rate: 0.3, rule: "share" }, see: "The limit for group B falls far down. Many of these loans will not be paid back, and that harms the people who took them as well." },
      { try: "Give good customers the same chance.", set: { cut: 0.5, rate: 0.3, rule: "chance" }, see: "A middle way. The groups now have different limits, and somebody will ask why two people with the same score are treated differently." },
      { try: "Make the groups alike.", set: { cut: 0.5, rate: 0.6, rule: "cut" }, see: "All three demands are met at once, nearly to the digit. The conflict comes from the difference in the world, not from the model." },
    ],
    hood: [
      "Leaving out the group from the data does not help much. The postcode, the first name or the school give it away. And without the group you cannot even check. Many teams therefore keep it apart from the model and use it only for tests.",
      "The label itself can be crooked. “Was arrested” is not “committed a crime”, and “cost the hospital much” is not “was very ill”. In one well-known case, a health programme chose patients by past costs and so overlooked sick Black patients, on whom less had been spent. The repair was a better label.",
    ],
    practice: ["Before you build: who can be harmed, and how would you notice? Then measure every important number **for each group**, and for combinations of groups. Write down which kind of fairness you chose and why, for instance in a **model card**. Give people a way to object to a human being. The EU's AI Act treats uses such as credit, hiring and education as high risk, with duties of this kind that are being phased in."],
    quiz: [
      { q: "Two people have the same score but belong to different groups with different limits. Which demand is behind this?", options: ["The same limit for all", "The same chance for those who deserve it"], answer: 1, why: "If the scores of the groups are distributed differently, equal chances for the good ones need different limits." },
      { q: "You remove the column “gender”. Is the model fair now?", options: ["Yes, it cannot know", "Not necessarily, since other columns can give it away"], answer: 1, why: "Such stand-ins are called proxies. You have to measure the results per group." },
    ],
    deeper: ["You can act at three places. **Before** training: collect more data from the group that is missing, or weigh the rows. **During** training: add the demand to the loss. **After** it: set the limits per group, as here. The last is the easiest, and in some countries it is not allowed. For language models, fairness has further sides: whose language is understood, how people are described, and who appears in a story about a doctor."],
  },
  {
    slug: "adversarial-examples", title: "Fooling a model", minutes: 8, also: ["adversarial examples", "adversarial attack", "fgsm", "pgd", "robustness", "adversarial training", "data poisoning", "backdoor", "security", "evasion"],
    summary: "Change every point of a picture by an amount nobody notices, and make the model sure of the opposite.",
    intuition: [
      "A hundred people push a car. One of them alone would not move it by a millimetre. But if all push in the same direction at the same moment, it rolls.",
      "A picture has thousands of points. Change each of them by a tiny amount, too little to see. If the changes are random, they cancel out. But if each goes in exactly the direction that pushes the model's score, they add up, and a ring becomes a cross.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Picture", s: "clearly a ring" }, { t: "+ tiny change", s: "chosen for each point", tone: "neg" }, { t: "Looks the same", s: "to you" }, { t: "“Cross”", s: "to the model", tone: "pos" }] }, say: "The change is not noise. It is aimed." },
    ],
    maths: [
      { say: "Training changes the weights so that the loss falls. An attack changes the **input** so that the loss rises. No point may move by more than $\\epsilon$ (the **fast gradient sign method**):", tex: "x_{\\text{adv}} = x + \\epsilon\\cdot\\text{sign}\\big(\\nabla_x L(x,y)\\big)" },
      { say: "Why so little is enough: for a score $\\mathbf{w}\\cdot\\mathbf{x}$, all changes add up. With $n$ points, the push grows with $n$:", tex: "\\mathbf{w}\\cdot(\\mathbf{x}_{\\text{adv}}-\\mathbf{x}) = \\epsilon\\sum_i|w_i| \\approx \\epsilon\\,n\\,\\overline{|w|}" },
      { say: "Random changes of the same size only grow with the root:", tex: "\\approx \\epsilon\\,\\sqrt n\\;\\overline{|w|}" },
      { say: "The defence is to train on the worst case (**adversarial training**):", tex: "\\min_{\\mathbf{w}} \\mathbb{E}\\Big[\\max_{\\lVert\\delta\\rVert_\\infty\\le\\epsilon} L(x+\\delta,\\,y)\\Big]" },
    ],
    bench: "A model that tells rings from crosses in noisy pictures of 256 points. It was trained in your browser a moment ago and makes no mistakes.",
    experiments: [
      { try: "Change no point by more than 0.06.", set: { eps: 0.06, hard: false, one: 1 }, see: "To the eye, the first and the last picture are the same. The noise in the picture is twice as strong. Of 200 pictures, the model now gets fewer than a quarter right." },
      { try: "Take a third of that.", set: { eps: 0.02, hard: false, one: 1 }, see: "Here the model holds. Networks for real photos have far more points, and there changes of about 0.03 (8 of 255 steps) are usually enough to fool an unprotected model." },
      { try: "Train on attacked pictures as well.", set: { eps: 0.06, hard: true, one: 1 }, see: "About twice as many pictures now survive the attack. The model has learned to trust the points that really matter and to ignore the rest. It is better and still far from safe." },
    ],
    hood: [
      "The bench uses the simplest model, a single layer, for which the best attack can be written down directly. For deep networks one follows the slope with respect to the input, which backpropagation gives for free, in several small steps (**PGD**).",
      "The attacker does not need your model. An attack made for one often fools another that was trained on similar data. It is also possible to feel the way by asking many questions and watching the answers.",
    ],
    practice: ["Printed stickers have fooled classifiers of road signs, and patterned glasses have fooled face recognition. For most teams, the greater dangers are nearer: spam that is worded to slip through, poisoned examples in training data that was collected from the web, and **prompt injection**, the same idea with words. Ask who gains if your model is wrong, and let nothing important depend on it alone."],
    quiz: [
      { q: "Why does random noise of the same size do so little?", options: ["Its pushes point in all directions and cancel out", "It is smaller"], answer: 0, why: "The size is the same. What counts is that the chosen changes all push the score the same way." },
      { q: "What does adversarial training usually cost?", options: ["Nothing", "Several times the computing time, and often some accuracy on normal pictures"], answer: 1, why: "Every step needs an attack first, and a model that ignores fragile hints loses some that were useful." },
    ],
    deeper: ["Why does this exist at all? One view is that such hints are not faults. Fine patterns really do go along with the class in the data, so a model that wants to be right uses them, although people do not see them. Many defences have been published and broken soon after, often because they only hid the slope. A few methods give a **proof** for small changes, for example by averaging over many noisy copies (randomised smoothing)."],
  },
  {
    slug: "gpu-computation", title: "GPU computation", minutes: 11, also: ["cuda", "roofline", "memory bandwidth", "mixed precision", "simd", "cache", "tpu"],
    summary: "Find out why a chip with 60 trillion operations a second so often sits and waits.",
    intuition: [
      "A processor in a laptop is a few brilliant chefs. Each can cook anything. A GPU is a hall with ten thousand assistants who can only chop, but all chop at the same time. If you have a mountain of carrots, take the hall.",
      "But somebody has to bring the carrots. Very often the assistants stand idle, because the delivery cannot keep up. In AI, **moving numbers** costs more time and energy than calculating with them.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "Multiply two numbers", v: 0.02, tone: "goal", note: "1 ×" }, { t: "Fetch from a nearby cache", v: 0.08, tone: "neg", note: "a few times more energy" }, { t: "Fetch from main memory", v: 1, tone: "pos", note: "hundreds of times more" }] }, say: "Rough energy costs. Good programs use each number many times once it has been fetched." },
      { d: { kind: "flow", nodes: [{ t: "Main memory", s: "large and slow", tone: "pos" }, { t: "Caches", s: "small and fast", tone: "neg" }, { t: "Thousands of multipliers", tone: "goal" }] }, say: "A chip is only as fast as the narrowest point of this path." },
    ],
    maths: [
      { say: "Count the operations and the bytes a job needs. Their ratio is its **intensity**:", tex: "I = \\frac{\\text{operations}}{\\text{bytes}}" },
      { say: "The speed is limited by the chip or by the memory, whichever is lower. This is the **roofline** model:", tex: "\\text{speed} = \\min(\\text{peak},\\ I\\times\\text{bandwidth})" },
      { say: "Multiplying two $n\\times n$ matrices takes $2n^3$ operations on only $3n^2$ numbers. The bigger, the better:", tex: "I = \\frac{2n^3}{12n^2} = \\frac{n}{6}" },
    ],
    bench: "The bent line is the best the chip can do. The dot is your job.",
    experiments: [
      { try: "Multiply two large matrices on a GPU.", set: { chip: "gpu", job: "matmul", log: 3.5 }, see: "The dot is on the flat roof. The chip works at full speed." },
      { try: "Use the same GPU to add two matrices.", set: { chip: "gpu", job: "add", log: 3.5 }, see: "Less than 1% of the chip is in use. Each number is fetched, used once and sent back. A chip with twice the arithmetic would be no faster." },
      { try: "Multiply a matrix by a single vector.", set: { chip: "gpu", job: "matvec", log: 3.5 }, see: "Also waiting for memory. A language model that writes for one user does exactly this at each word. Remember it for the lesson on inference." },
      { try: "Press “Measure this device”.", see: "Your own processor does the same sums twice. Reading memory in a row is normally several times faster than jumping about in it. The arithmetic is identical." },
    ],
    hood: ["The speeds on the bench are rounded and describe the best case. Real programs get perhaps half of that. The bench assumes that a matrix product keeps everything it needs in the cache, which libraries achieve by cutting large matrices into tiles. This is why you should call a library and not write the three loops yourself."],
    code: "# slow: a Python loop, one row at a time\nfor i in range(n):\n    out[i] = W @ x[i]\n\n# fast: one big product\nout = x @ W.T\n\n# half the bytes per number, often twice as fast\nwith torch.autocast(\"cuda\", dtype=torch.bfloat16):\n    loss = model(batch)",
    practice: ["If your training is slow, look at the GPU usage first. If it is low, the chip is waiting: for data from the disk, for a slow Python loop, or because the batch is too small. The cheapest speed-up is usually there, and not in a new GPU."],
    quiz: [
      { q: "Your job reaches 2% of peak speed on a GPU. What would help most?", options: ["A chip with more arithmetic units", "Doing more work per number fetched, for example in larger batches"], answer: 1, why: "The dot is on the slope of the roof. Only bandwidth or intensity moves it up." },
      { q: "Why do 16-bit numbers speed up training?", options: ["They are more accurate", "Half the bytes to move, and more multipliers fit on the chip"], answer: 1, why: "Both the slope and the flat roof get better." },
    ],
    deeper: ["Libraries **fuse** several small steps into one, so that intermediate results never leave the chip: this is much of what `torch.compile` does. FlashAttention computes exactly the same attention as before, but in tiles that fit the cache, and is several times faster. Google's TPUs go further and pass numbers directly from one multiplier to the next in a grid."],
  },
  {
    slug: "distributed-training", title: "Distributed training", minutes: 12, also: ["data parallel", "fsdp", "zero", "pipeline parallelism", "tensor parallelism", "all-reduce", "multi-gpu", "federated learning", "differential privacy", "gradient accumulation", "checkpointing"],
    summary: "Spread a training run over 64 GPUs and find the point where they only talk to each other.",
    intuition: [
      "One person needs a week to mark 1,000 exams. Ten people need less than a day, if they agree on the marking scheme. That agreement takes time. With 500 people, the meeting would last longer than the marking.",
      "Training is the same. Each GPU works out a gradient from its own share of the data. Then all of them must **average** their results before anyone may take the next step.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Batch" }, { t: "Shared out", s: "one part for each GPU", tone: "neg" }, { t: "Gradients", tone: "pos" }, { t: "Average", s: "everybody talks", tone: "goal" }, { t: "Same step everywhere" }] }, say: "**Data parallelism**. All GPUs hold the same model before and after each step." },
      { d: { kind: "bars", items: [{ t: "Copy the model", v: 1, tone: "pos", note: "full memory on each GPU" }, { t: "Shard the state", v: 0.12, tone: "goal", note: "1/n on each GPU, more talking" }, { t: "Split by layers", v: 0.12, tone: "neg", note: "1/n on each GPU, some waiting" }] }, say: "If the model does not fit into one GPU, it has to be cut up as well." },
    ],
    maths: [
      { say: "The average of the parts **is** the gradient of the whole, so nothing is lost by sharing out:", tex: "\\nabla L = \\frac1n\\sum_{k=1}^{n} \\nabla L_k" },
      { say: "Computing shrinks with more GPUs. Talking does not:", tex: "T(n) \\approx \\frac{T_1}{n} + \\frac{2\\,\\text{bytes}}{\\text{bandwidth}}\\cdot\\frac{n-1}{n}" },
      { say: "Training needs far more memory than the weights alone: gradients and Adam's two averages come on top. In total roughly", tex: "16 \\text{ bytes per parameter}" },
    ],
    bench: "Above: how much faster it gets. Below: a real gradient, computed in parts and averaged.",
    experiments: [
      { try: "Train a 7-billion model on 4 GPUs, each with a full copy.", set: { log: 2, billions: 7, plan: "copy", link: "centre" }, see: "Fast enough, but look at the memory: 112 GB on an 80 GB card. It cannot start." },
      { try: "Shard the state.", set: { log: 3, billions: 7, plan: "shard", link: "centre" }, see: "Now each GPU keeps an eighth. It has to fetch the other parts when it needs them, so there is more talking, and it still pays off." },
      { try: "Connect the GPUs over a home network.", set: { log: 3, billions: 7, plan: "shard", link: "home" }, see: "Eight GPUs are now **slower than one**. In large clusters, the network costs a substantial part of the money, and this is why." },
      { try: "Split the model by layers over 32 GPUs.", set: { log: 5, billions: 7, plan: "pipe", link: "centre" }, see: "There is little to send, but the last GPUs wait for the first at the start of each batch, and the first wait at the end. The efficiency falls." },
    ],
    hood: ["Read the two numbers under the bars. The average of the workers and the slope from all the data agree to the last digit shown. Data parallelism is not an approximation. It only gets delicate when you use the extra GPUs for a **larger batch**: then you take fewer, bigger steps, and the learning rate has to be adjusted."],
    code: "# torchrun --nproc_per_node=8 train.py\ndist.init_process_group(\"nccl\")\nmodel = FSDP(model)                      # shard weights, gradients and optimiser state\nfor batch in loader:                     # each process sees its own part\n    loss = model(batch).mean()\n    loss.backward()                      # gradients are averaged in here\n    opt.step(); opt.zero_grad()",
    practice: ["The largest models combine everything: experts or matrices are split over the GPUs of one server, where the links are fast. Layers are split between servers. Data is split between groups of servers. With 10,000 GPUs, some hardware fails almost daily, so the state is saved often and training must be able to resume."],
    quiz: [
      { q: "You double the GPUs and training gets 1.2 times as fast. What is the most likely bottleneck?", options: ["The network", "The arithmetic units"], answer: 0, why: "If computing were the limit, it would be nearly twice as fast." },
      { q: "Why does training need so much more memory than running the same model?", options: ["The weights are larger in training", "Gradients, optimiser state and stored activations"], answer: 1, why: "Running needs about 2 bytes per weight. Training needs about 16, plus the activations for the backward pass." },
    ],
    deeper: [
      "If memory for activations is the problem, **checkpointing** throws most of them away and computes them again during the backward pass: about a third more work for much less memory. If the network is the problem, methods such as **DiLoCo** let each site take hundreds of steps on its own and average only now and then. This makes training across distant data centres possible.",
      "If the data must not leave the phones or hospitals, the model travels to the data. Each place trains for a while and sends back only the changes, which a centre averages (**federated learning**). Even such changes can give something away. So noise is added and each contribution is limited (**differential privacy**), at the price of some accuracy. On a single small card there is a trick for a large batch: add up the gradients of several small ones before you take the step (**gradient accumulation**).",
    ],
  },
  {
    slug: "lora", title: "LoRA and QLoRA", minutes: 10, also: ["low-rank adaptation", "peft", "adapter", "qlora", "parameter-efficient fine-tuning"],
    summary: "Replace a huge update by two thin matrices, and tune a 70-billion model on a single card.",
    intuition: [
      "You want to adapt a thick book for a new audience. You could reprint it. Or you add a slim leaflet: “wherever it says X, think Y”. The book stays untouched, and you can swap leaflets.",
      "LoRA is the leaflet. The large weight matrix is frozen. Beside it, we train two very thin matrices whose product is a small correction. It works because the change that fine-tuning needs is usually **simple**, even when the matrix is huge.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[1], [2], [-1]], name: "B: 3 × 1" }, "×", { m: [[1, 0, 2, -1]], name: "A: 1 × 4" }, "=", { m: [[1, 0, 2, -1], [2, 0, 4, -2], [-1, 0, -2, 1]], name: "a full 3 × 4 change" }] }, say: "Seven numbers describe twelve. At 4,096 × 4,096 with rank 16, it is 131 thousand in place of 17 million." },
    ],
    maths: [
      { say: "The frozen matrix $W$ gets a correction of rank $r$:", tex: "W' = W + \\frac{\\alpha}{r}\\,BA, \\qquad B\\in\\mathbb{R}^{m\\times r},\\ A\\in\\mathbb{R}^{r\\times n}" },
      { say: "Numbers to train, compared with the full matrix:", tex: "r\\,(m+n) \\ \\ll\\ m\\,n" },
      { say: "$B$ starts at zero, so at the beginning the model behaves exactly as before:", tex: "B = 0 \\ \\Rightarrow\\ W' = W" },
    ],
    bench: "Left: a change to a 24 × 24 weight matrix that we would like to make. Middle: the best a given rank can do.",
    experiments: [
      { try: "The change has 3 directions. Allow rank 1.", set: { r: 1, ideas: 3 }, see: "One row pattern and one column pattern. It gets the rough look, and the third picture shows what is missing." },
      { try: "Raise it to 3.", set: { r: 3, ideas: 3 }, see: "Nearly everything is captured with a quarter of the numbers. Beyond this, the curve goes flat: only noise is left." },
      { try: "Now ask for a change with 12 directions, at rank 3.", set: { r: 3, ideas: 12 }, see: "Too much is lost. If you want to teach a model something truly new, such as another language, a small rank may not be enough." },
      { try: "Look at the memory for 70 billion weights.", set: { r: 8, ideas: 3, base: "70" }, see: "Full tuning needs over a terabyte. With LoRA it is 140 GB, almost all of it the frozen model. **QLoRA** keeps that frozen part in 4 bits, and a single large GPU is enough." },
    ],
    hood: ["The bench computes the best low-rank version directly (by singular value decomposition), so you see the upper limit of what each rank can do. Real LoRA does not know the target. It finds $A$ and $B$ by gradient descent. In QLoRA, the base is rounded to 4 bits, while the small matrices stay at 16 bits, so that they can still take tiny steps."],
    code: "from peft import LoraConfig, get_peft_model\n\nconfig = LoraConfig(r=16, lora_alpha=32, target_modules=[\"q_proj\", \"v_proj\"])\nmodel = get_peft_model(base_model, config)\nmodel.print_trainable_parameters()      # well under 1% of all weights",
    practice: ["An adapter is often just some dozens of megabytes. A provider can keep one large model in memory and use a different adapter for every customer. Image generators use them for styles: people share thousands of small LoRA files for one base model."],
    quiz: [
      { q: "A matrix is 1,000 × 1,000. How many numbers does a rank-8 LoRA train?", options: ["8,000", "16,000", "1,000,000"], answer: 1, why: "8 × (1,000 + 1,000) = 16,000." },
      { q: "Is a model slower with LoRA when it is used?", options: ["Yes, always", "Not if you add $BA$ into $W$ once after training"], answer: 1, why: "After merging, it is an ordinary matrix of the original size." },
    ],
    deeper: ["Which layers to adapt, and how large the rank and the learning rate should be, matters more than the exact variant. **DoRA** separates length and direction of the weights and often gives slightly better results. For small and medium datasets, a well-set LoRA matches full fine-tuning in many tests. For very large ones, full tuning wins."],
  },
  {
    slug: "model-compression", title: "Model compression and optimisation", minutes: 10, also: ["pruning", "sparsity", "lottery ticket", "model optimization", "low-rank factorisation"],
    summary: "Cut away the connections of a trained network until it breaks, then see how far retraining brings it back.",
    intuition: [
      "A baby's brain has far more connections than an adult's. The unused ones disappear, and the brain works better for it. A trained network has many connections that hardly matter, too. You can cut them.",
      "This lesson puts the whole toolbox together. You can **prune** (fewer weights), **quantize** (fewer bits per weight), **distil** (a smaller network learns from a larger one) and **factorise** (one big matrix becomes two thin ones). They can be combined.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[0.9, 0.02, -0.7], [-0.05, 0.8, 0.01], [0.6, -0.03, 0.04]], name: "trained" }, "→", { m: [[0.9, 0, -0.7], [0, 0.8, 0], [0.6, 0, 0]], name: "pruned" }] }, say: "Cut what is close to zero. Then let the rest adapt." },
      { d: { kind: "flow", nodes: [{ t: "Prune", s: "½ the weights", tone: "pos" }, { t: "Quantize", s: "¼ of the bits", tone: "neg" }, { t: "Together", s: "about ⅛ of the size", tone: "goal" }] }, say: "Savings multiply. So do the risks: measure after each step." },
    ],
    maths: [
      { say: "Keep a weight only if it is large enough. Choose the limit $t$ so that the desired share is cut:", tex: "\\hat w = \\begin{cases} w & |w| \\ge t \\\\ 0 & |w| < t \\end{cases}" },
      { say: "Size after combining the methods:", tex: "\\text{bytes} = N\\,(1-\\text{pruned share})\\times\\frac{\\text{bits}}{8}" },
      { say: "In practice a little more, because you must also store **where** the remaining weights are.", tex: "+\\ \\text{positions}" },
    ],
    bench: "A trained network with 130 connections. Cut some, and see what it still knows.",
    experiments: [
      { try: "Cut the smallest 30%.", set: { cut: 0.3, how: "small", again: false }, see: "Hardly any difference. These connections were just there." },
      { try: "Cut the same number at random.", set: { cut: 0.3, how: "random", again: false }, see: "Clearly worse. It does matter which ones you cut." },
      { try: "Cut the smallest 70%.", set: { cut: 0.7, how: "small", again: false }, see: "Now it hurts. The dot has fallen off the cliff." },
      { try: "Cut 70%, then train a little more.", set: { cut: 0.7, how: "small", again: true }, see: "Most of it comes back, with 39 of 130 connections. The large network was needed to **find** the solution, not to hold it." },
    ],
    hood: ["Zeros alone do not make anything faster. A GPU multiplies by zero as fast as by any other number. For real speed, you remove whole units, attention heads or layers (**structured** pruning), so that the matrices actually shrink. Scattered zeros need special hardware or software."],
    code: "import torch.nn.utils.prune as prune\n\nfor layer in model.modules():\n    if isinstance(layer, nn.Linear):\n        prune.l1_unstructured(layer, \"weight\", amount=0.5)\nfinetune(model)                             # let the rest adapt\nfor layer in model.modules():\n    if isinstance(layer, nn.Linear):\n        prune.remove(layer, \"weight\")       # make it permanent",
    practice: ["A sensible order for a real product: start with a smaller pretrained model, if one is good enough. Quantize it, since that is easy and nearly free. Distil if you have a lot of traffic on a narrow task. Prune whole layers or units last. After each step, run your own evaluation."],
    quiz: [
      { q: "You set 90% of the weights to zero, scattered everywhere, and the model is not faster. Why?", options: ["The zeros are still multiplied", "The pruning failed"], answer: 0, why: "Ordinary matrix code does not skip zeros. Remove whole rows and columns, or use sparse kernels." },
      { q: "Pruned to half and quantized from 16 to 4 bits. About how much smaller is it?", options: ["2 times", "6 times", "8 times"], answer: 2, why: "2 × 4 = 8, minus a little for storing positions." },
    ],
    deeper: ["The **lottery ticket** hypothesis: inside a large untrained network there is a small one which, trained alone from the same starting weights, would do just as well. You only find out which one after training the large one. It suggests that large networks learn well partly because they contain so many lottery tickets."],
  },
  {
    slug: "inference-optimization", title: "Fast inference", minutes: 11, also: ["kv cache", "batching", "vllm", "speculative decoding", "throughput", "latency", "serving", "inference optimization", "prefix caching"],
    summary: "Speed up a chatbot with a cache, then share it between 256 people.",
    intuition: [
      "Imagine you had to re-read the entire letter from the beginning before writing each new word. That is how a transformer works if you program it naively. Taking notes fixes it: remember what you worked out about the earlier words.",
      "The second trick is a bus. For each new word, all the weights must be fetched from memory. This costs the same for one passenger as for fifty. So let fifty people ride together.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Prompt", s: "read in one go", tone: "neg" }, { t: "Cache", s: "keys and values of all words" }, { t: "Next word", tone: "goal" }], back: "add its key and value to the cache" }, say: "Reading the prompt is limited by arithmetic. Writing is limited by memory speed." },
    ],
    maths: [
      { say: "To write one word, all the weights are read once. For a single user, this is the limit:", tex: "\\text{tokens per second} \\le \\frac{\\text{memory bandwidth}}{\\text{size of the weights}}" },
      { say: "With $b$ users per step, the weights are shared, but every user brings a cache:", tex: "t_{step} \\approx \\frac{\\text{weights} + b\\cdot\\text{cache}}{\\text{bandwidth}}" },
      { say: "The cache holds two vectors for each token in every layer:", tex: "\\text{cache} = 2 \\times \\text{layers} \\times \\text{width}_{kv} \\times \\text{tokens} \\times \\text{bytes}" },
    ],
    bench: "An 8-billion model on a GPU with 80 GB. The numbers follow from the formulas above.",
    experiments: [
      { try: "Write without a cache.", set: { cache: false, batch: 8, context: 2000, small: false, at: 0, playing: true }, see: "Orange everywhere: each step works through the entire text again. The work grows with the square of the length." },
      { try: "Switch the cache on.", set: { cache: true, batch: 8, context: 2000, small: false, at: 0, playing: true }, see: "After the first step only one word is new. Compare the speeds, too." },
      { try: "Serve 256 users at once.", set: { cache: true, batch: 256, context: 1000, small: false, at: 6, playing: false }, see: "Each user gets fewer tokens per second, and still more than anyone can read. All together get many times more. That makes chatbots affordable." },
      { try: "Give 32 users long conversations.", set: { cache: true, batch: 32, context: 20000, small: false, at: 6, playing: false }, see: "The caches need more memory than the model itself, and they no longer fit. Long contexts are expensive because of this, not because of the arithmetic." },
    ],
    hood: ["People arrive and finish at different times. A good server lets a new conversation board at **any** step (continuous batching), and hands out cache memory in small pages, as an operating system does. When many requests begin with the same long instruction, its cache is computed once and shared. This is why providers charge less for repeated prompts."],
    code: "past = None\nfor _ in range(200):\n    out = model(next_token, past_key_values=past, use_cache=True)\n    past = out.past_key_values                 # only one new row of keys and values\n    next_token = out.logits[:, -1].argmax(-1, keepdim=True)",
    practice: ["Two numbers matter to users: how long until the first word appears, and how fast the rest follows. They pull in different directions: larger batches are cheaper but slower for each person. Ready-made servers such as vLLM or SGLang do all of the above. Do not write your own."],
    quiz: [
      { q: "A model has 14 GB of weights and memory delivers 700 GB/s. How many tokens per second can one user get at most?", options: ["50", "500", "9,800"], answer: 0, why: "700 / 14 = 50." },
      { q: "Which change speeds up writing for one user the most?", options: ["A chip with twice the arithmetic", "Weights in 4 bits, not 16"], answer: 1, why: "Writing waits for memory. A quarter of the bytes means up to four times the speed." },
    ],
    deeper: ["**Speculative decoding** lets a small, quick model draft several words. The large one checks them all in a single pass, which costs about as much as writing one. It accepts the ones it agrees with. With a clever acceptance rule, the output follows exactly the same distribution as before, only two or three times faster."],
  },
  {
    slug: "edge-ai", title: "Edge and on-device AI", minutes: 9, also: ["on-device", "mobile", "raspberry pi", "npu", "local llm", "tinyml", "offline", "onnx", "tflite", "litert", "core ml", "executorch", "webgpu", "model conversion"],
    summary: "Work out which model fits on a phone, a laptop or a small board, and how fast it will talk.",
    intuition: [
      "You could phone a distant expert for every question, or keep a good handbook in your pocket. The handbook knows less. But it answers at once, works in a tunnel, costs nothing per question and tells nobody what you asked.",
      "Running a model on the device itself means living with little memory, little power and slow memory chips. Whether it works at all comes down to two divisions, and you can do them in your head.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Does it fit?", s: "billions × bits / 8 = GB", tone: "neg" }, { t: "Is it fast enough?", s: "GB/s ÷ GB = tokens/s", tone: "pos" }, { t: "Good enough?", s: "test on your task", tone: "goal" }] }, say: "Three questions, in this order." },
    ],
    maths: [
      { say: "Memory for the weights. A billion weights at 8 bits is one gigabyte:", tex: "\\text{GB} = \\frac{\\text{billions of weights}\\times\\text{bits}}{8}" },
      { say: "Upper limit of the speed, since each token needs all the weights once:", tex: "\\text{tokens/s} \\le \\frac{\\text{memory speed}}{\\text{GB of weights}}" },
    ],
    bench: "Choose a device and a number of bits. Tap a model size to look at it more closely.",
    experiments: [
      { try: "A phone with 4-bit weights.", set: { device: "phone", bits: 4, model: 2 }, see: "Three billion weights fit easily and talk faster than you read. Eight just about fit too, though the phone would have little room for anything else." },
      { try: "The same phone with 16 bits.", set: { device: "phone", bits: 16, model: 2 }, see: "The same model no longer fits. Without quantization, there would hardly be any language models on phones." },
      { try: "A Raspberry Pi.", set: { device: "board", bits: 4, model: 3 }, see: "Eight billion weights fit, but at a few tokens per second. It is patience that runs out here, not memory." },
      { try: "A gaming PC and a 70-billion model.", set: { device: "desktop", bits: 4, model: 6 }, see: "Extremely fast memory, but too little of it. Pick 14 billion to see what that speed is good for." },
    ],
    hood: ["Phones contain a special unit for matrix products (NPU). It saves a lot of battery, but the memory is shared with everything else and stays the limit. Another limit is heat: after a minute or two of writing, a phone slows itself down, so test for longer than that."],
    code: "# a 4-bit model on your own computer\nllama-cli -m qwen3-4b-q4_k_m.gguf -p \"Explain tides to a child\"\n\n# or in the browser, with nothing leaving the page\nconst ask = await pipeline(\"text-generation\", modelId, { device: \"webgpu\" });",
    practice: [
      "Voice typing, live captions, photo search and keyboard suggestions run on the phone today. A common design combines both: the small model on the device handles the easy and private requests and passes the hard ones to the cloud.",
      "From training to the device leads a conversion: the network is written out as a plain list of operations (**ONNX**, LiteRT, Core ML or ExecuTorch), and the converter joins steps and picks the right unit of the chip. An operation that the NPU does not know falls back to the processor, which can eat up the whole gain. So check early whether your layers are supported. Then compare the answers before and after the conversion on the same hundred inputs.",
    ],
    quiz: [
      { q: "A model with 3 billion weights in 4 bits. How much memory for the weights?", options: ["0.75 GB", "1.5 GB", "12 GB"], answer: 1, why: "3 × 4 / 8 = 1.5." },
      { q: "Which is a good reason to run a model on the device?", options: ["It must answer without a network, and the data is private", "It must be as clever as possible"], answer: 0, why: "For the best answers, the largest models in a data centre still win." },
    ],
    deeper: ["At the far end is **TinyML**: models of some tens of kilobytes on chips that cost a dollar and run for a year on a coin cell. They recognise a wake word, a failing motor or a bird call. Here memory is counted in kilobytes, all numbers are 8-bit, and the network is often designed automatically to fit one particular chip."],
  },
  {
    slug: "deployment", title: "Model deployment", minutes: 11, also: ["mlops", "monitoring", "latency", "queueing", "autoscaling", "canary", "drift", "rest api", "docker", "container", "kubernetes", "batch prediction", "cold start", "streaming response", "slo"],
    summary: "Run a service with random visitors, and learn why 95% busy is not efficient but dangerous.",
    intuition: [
      "A café with one barista serves 30 coffees an hour, and 29 guests come per hour. That sounds fine. In reality, there is a queue out of the door, because guests do not arrive on a timetable. They come in clumps.",
      "A model that works in a notebook is a coffee machine, not yet a café. Deployment is everything else: queues, crowds, broken machines, new recipes, and noticing when the coffee turns bad.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "New version" }, { t: "Offline tests", tone: "neg" }, { t: "1% of users", s: "watch closely", tone: "pos" }, { t: "All users", tone: "goal" }], back: "something looks wrong: back to the old version" }, say: "The most important feature of a deployment is a quick way back." },
      { d: { kind: "curve", x: [0, 1], y: [0, 10], xName: "how busy the server is", lines: [{ f: (x) => 1 / (1 - Math.min(x, 0.999)), name: "time, in units of service time", tone: "pos" }] }, say: "Up to 70% busy, little happens. Near 100%, the wait explodes." },
    ],
    maths: [
      { say: "The load: work that arrives, divided by work that can be done. $\\lambda$ requests per second, $s$ seconds each, $c$ servers:", tex: "\\rho = \\frac{\\lambda\\, s}{c}" },
      { say: "For a single server with random arrivals, the average time in the system is", tex: "T = \\frac{s}{1-\\rho}" },
      { say: "**Little's law** holds for any queue: the number of people inside is the arrival rate times the time spent.", tex: "N = \\lambda\\, T" },
    ],
    bench: "Three thousand simulated requests that arrive at random. Each needs about a quarter of a second of work.",
    experiments: [
      { try: "10 requests per second on 4 servers.", set: { rate: 10, servers: 4, burst: false }, see: "Servers are about 63% busy. Most requests are blue: served at once." },
      { try: "The same with 3 servers.", set: { rate: 10, servers: 3, burst: false }, see: "Only one server fewer, and still enough capacity on paper. But the median hides what the slowest 5% go through." },
      { try: "And with 2.", set: { rate: 10, servers: 2, burst: false }, see: "Overloaded. The queue grows as long as the simulation runs. No server gets any faster because people wait." },
      { try: "4 servers, with a rush in the middle.", set: { rate: 10, servers: 4, burst: true }, see: "The rush ends, but the waiting does not end with it. The queue has to be worked off first. New servers take minutes to load a large model, so they arrive late." },
    ],
    hood: ["Why look at the slowest 5% and not at the average? A page that calls the model ten times is as slow as the slowest call. Then 40% of all pages contain at least one such slow answer. The **tail** is what your users feel."],
    code: "@app.post(\"/predict\")\nasync def predict(req: Request):\n    if queue.full():\n        raise HTTPException(503, \"Busy, please retry\")     # better than a wait without end\n    with timer(\"latency\"):\n        result = await batcher.submit(req)\n    log(model=VERSION, input=req, output=result)            # you will need this\n    return result",
    practice: [
      "A model can go wrong without any error message. The world changes (**drift**): new products, new slang, a new camera. Log inputs and outputs, compare their distribution with that of the training data, and regularly have people check a sample. Always store which version gave which answer.",
      "First ask whether the answer is needed at once. Predictions for tomorrow can be computed at night, as a **batch**, and simply be looked up. If it has to be live, the model goes behind an address that takes a request and returns an answer. It is packed with all its libraries into a **container**, so that it runs the same everywhere. New copies need time to load the weights (**cold start**), often a minute or more. So keep a spare one running, and let long answers appear word by word.",
    ],
    quiz: [
      { q: "Servers are 95% busy and your manager calls this efficient. What do you answer?", options: ["Well done", "The next small crowd will cause long waits. We need some slack."], answer: 1, why: "Look at the curve above: from 70% to 95%, the wait grows about sixfold." },
      { q: "How do you find out whether a new model is really better for users?", options: ["Give it to a random part of the users and compare", "Ask the team"], answer: 0, why: "An A/B test. Random assignment makes the two groups comparable." },
    ],
    deeper: ["In **shadow mode**, a new model receives a copy of the real traffic, but nobody sees its answers. You learn how fast it is and where it differs without any risk. For language models, also plan for **abuse**: limits for each user, filters for input and output, and no more access rights than the task needs."],
  },
  {
    slug: "agents", title: "AI agents and autonomous systems", minutes: 13, also: ["tool use", "function calling", "react", "planning", "mcp", "autonomous", "multi-agent", "model context protocol", "memory", "subagents", "agent evaluation", "tool schema"],
    summary: "Give a model tools and a goal, and find out why long tasks fail and what checking is worth.",
    intuition: [
      "A chatbot tells you how to book a train. An **agent** books it. The difference is a loop: think, do something, look at what happened, think again, until it is done.",
      "The doing happens through **tools**: a search, a calculator, a calendar, a command line. The model writes down which tool it wants and with what input. An ordinary program runs it and pastes the result back into the text. The model itself still only predicts the next word.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Goal" }, { t: "Think", tone: "neg" }, { t: "Use a tool", tone: "pos" }, { t: "Read the result", tone: "goal" }], back: "until done, or out of budget" }, say: "All agents are variations of this loop." },
      { d: { kind: "bars", items: [{ t: "1 step", v: 0.95, tone: "goal", note: "95%" }, { t: "5 steps", v: 0.77, note: "77%" }, { t: "20 steps", v: 0.36, tone: "pos", note: "36%" }, { t: "50 steps", v: 0.08, tone: "pos", note: "8%" }] }, say: "Chance of getting everything right when each step is 95% reliable." },
    ],
    maths: [
      { say: "If one mistake spoils the result, the chances multiply:", tex: "P(\\text{success}) = p^{\\,n}" },
      { say: "With a check that catches a share $c$ of mistakes, so that the step can be repeated, only the rest does harm:", tex: "p' \\approx 1 - (1-p)(1-c)" },
      { say: "Going from 95% to 99.5% per step changes a 50-step task from hopeless to useful:", tex: "0.95^{50} \\approx 0.08, \\qquad 0.995^{50} \\approx 0.78" },
    ],
    bench: "An agent with a price list and a calculator. Any call may slip and return a wrong number.",
    experiments: [
      { try: "Watch a run with 90% reliable steps.", set: { good: 0.9, check: false, budget: 30, tools: true, at: 0, playing: true, seed: 2 }, see: "Press “Another run” a few times. Although nine of ten steps are right, only about half of the runs are. A slip is passed on politely by every step that follows." },
      { try: "Let it check its work.", set: { good: 0.9, check: true, budget: 30, tools: true, at: 6, playing: false }, see: "Success is close to 100%, for a bit more than twice the calls. Reliability can be bought." },
      { try: "Cut the budget to 12 calls.", set: { good: 0.9, check: true, budget: 12, tools: true, at: 6, playing: false }, see: "With checking, twelve is only enough if nothing goes wrong. Many runs stop early. That is still better than a wrong answer, and much better than an endless loop." },
      { try: "Take the tools away.", set: { tools: false }, see: "Now it can only talk." },
    ],
    hood: [
      "On the bench, the plan is written by us, so that you can study what errors do. In a real agent, a language model chooses each step, and it can also choose badly: a wrong plan, a needless step, or giving up too soon. But it can notice an odd result and try something else, which our fixed plan cannot.",
      "Checking twice helps only if the mistakes are **independent**. A model that misunderstands the task will misunderstand it again. The best checks come from outside: run the tests, look at the page, ask a person.",
      "A **tool** is a function with a name, a description and a list of its inputs. The model writes which tool it wants with which inputs, and your program carries it out and gives back the result. The description is read by the model, so write it with as much care as a prompt. The **Model Context Protocol** (MCP) is a common plug for this: a tool that was built once works with many assistants.",
    ],
    code: "messages = [{\"role\": \"user\", \"content\": goal}]\nfor _ in range(MAX_STEPS):\n    reply = model(messages, tools=TOOLS)\n    messages.append(reply)\n    if not reply.tool_calls:\n        return reply.text                          # done\n    for call in reply.tool_calls:\n        if needs_approval(call) and not ask_user(call):\n            result = \"The user said no.\"\n        else:\n            result = run(call)\n        messages.append(tool_result(call, result))",
    practice: [
      "Coding agents are the most successful example so far, and not by chance: a program can be run and tested, and any change can be undone. Look for tasks like that.",
      "Give an agent only the rights it needs. Ask a person before anything that cannot be undone, such as paying, deleting or sending. And treat all text it reads as untrusted: a web page can contain instructions meant for your agent (**prompt injection**).",
      "What does an agent remember? Everything in its context, until that is full. After that it needs notes: a file with the plan and the findings, or a summary of what has happened. For large tasks, a main agent can hand out parts to others that begin with an empty head and return only a result. That helps for searching side by side. For work in which every part depends on the others, a single agent is usually better. Judge it by the **result** (does the test pass, is the booking there?) over many runs, because the same agent may take a different way each time.",
    ],
    quiz: [
      { q: "Each step is 98% reliable. Roughly how likely is it that a 35-step task goes through without a slip?", options: ["98%", "About half", "2%"], answer: 1, why: "$0.98^{35} \\approx 0.49$." },
      { q: "What is the best first investment for an unreliable agent?", options: ["A longer prompt", "A way to check each result"], answer: 1, why: "Checks change the exponent. They raise the reliability of every single step." },
    ],
    deeper: [
      "Agents that act in the physical world, such as robots and cars, need more than words: a **world model** that predicts what an action will cause, so that they can try things in their head first. This is where the ideas from the JEPA lesson, reinforcement learning and language models meet.",
      "The research lessons that follow take this apart: how to plan, how to learn a world model, and how to look inside the network that decides.",
      "You have come all the way from an arrow with two numbers to systems that plan and act. Underneath, it is still vectors, matrices, slopes and probabilities. If a new method appears next year, you can take it apart with these.",
    ],
  },
];
