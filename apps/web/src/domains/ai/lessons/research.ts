import type { Lesson } from "../../types.ts";

export const research: Lesson[] = [
  {
    slug: "mechanistic-interpretability", title: "Looking inside a model", minutes: 14, also: ["mechanistic interpretability", "induction head", "circuits", "ablation", "activation patching", "reverse engineering", "explainability"],
    summary: "Train a small transformer to copy, then switch off its parts one by one until you know how it does it.",
    intuition: [
      "A trained model is like a machine found in a cellar. It works, and there is no manual. You can describe what it does. Or you can open it, pull out one cable at a time, and note what stops working.",
      "**Mechanistic interpretability** does the second with networks. It looks for the parts that do a job and for the way in which they work together. Such a team of parts is called a **circuit**.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "text", items: [{ t: "k" }, { t: "b", tone: "goal" }, { t: "f", tone: "pos" }, { t: "k" }, { t: "b", tone: "goal" }, { t: "?", tone: "pos" }] }] }, say: "What follows? You look for the last b and see that f came after it. A model has to find a way to do the same." },
      { d: { kind: "flow", nodes: [{ t: "Head in layer 1", s: "marks each letter with the one before it", tone: "neg" }, { t: "Head in layer 2", s: "looks for a letter marked with b", tone: "pos" }, { t: "Copies that letter", tone: "goal" }] }, say: "The circuit that researchers found for this. The second head is called an **induction head**. It needs the work of the first." },
    ],
    maths: [
      { say: "To see what head $h$ is needed for, set its output to zero and measure how much worse the model gets:", tex: "\\text{importance}(h) = \\text{score} - \\text{score}\\,\\big|_{\\,\\text{out}_h = 0}" },
      { say: "An induction head at place $i$ looks at the place after the last appearance of the same letter. If the text repeats after $n$ letters, that is:", tex: "j = i - n + 1" },
      { say: "Its **induction score** is the share of attention it puts there, on average:", tex: "\\frac{1}{N}\\sum_i a_{i,\\;i-n+1}" },
    ],
    bench: "A complete small transformer. It reads short phrases of random letters that repeat after 4 to 8 letters. Tap a letter to see where each head looks from there, and tap a head's name to switch it off.",
    experiments: [
      { try: "Train a model with two layers of one head each.", set: { layers: 2, heads: 1, seed: 1, muted: "", at: 11, every: 6, playing: true }, see: "For a while it only learns which letters exist. Then, within about a hundred steps, the score leaps to nearly 100%. Head 1.1 now looks above all at the letter before, and head 2.1 at what came next last time." },
      { try: "When it is trained, switch off head 1.1, the one that only looks one letter back.", set: { layers: 2, heads: 1, seed: 1, muted: "1.1", at: 11, every: 6, playing: true }, see: "The score collapses, although this head never copies anything itself. Without its marks, the second head does not know where to look. The two are one circuit." },
      { try: "Take away the second layer.", set: { layers: 1, heads: 2, seed: 1, muted: "", at: 11, every: 6, playing: true }, see: "With the same number of heads in a single layer, it stays far below. Heads side by side cannot use each other's results. This is a reason for depth that you can touch." },
      { try: "Give it two heads per layer and switch them off one at a time.", set: { layers: 2, heads: 2, seed: 1, muted: "1.2", at: 11, every: 6, playing: true }, see: "No single head is missed as badly as before, and some less than others, because the work is shared. So if switching a part off changes little, that does not prove that it does little." },
    ],
    hood: [
      "Everything is the real calculation. The model has positions, normalization and a feed-forward layer, and it trains on 16 new phrases per step. A silenced head writes zeros into the running sum of its layer, and all later parts work with what is left.",
      "Switching off with zeros is a rough tool, since the later parts have never seen a zero there. Researchers prefer to replace the output with one from another text (**activation patching**). Then you learn which part carries the difference between two texts.",
    ],
    code: "def ablate(model, layer, head):\n    def hook(module, inputs, out):\n        out = out.clone()\n        out[:, :, head] = 0          # (batch, place, head, dim)\n        return out\n    return model.blocks[layer].heads.register_forward_hook(hook)\n\nbase = score(model, texts)\nfor l, h in all_heads(model):\n    handle = ablate(model, l, h)\n    print(l, h, base - score(model, texts))\n    handle.remove()",
    practice: ["Induction heads were described in 2021 and 2022 and have been found in language models of many sizes. They appear in training at about the moment when models suddenly get better at learning from examples in the prompt. The same methods have been used to follow how a model adds numbers, resolves who “she” is, or plans a rhyme."],
    quiz: [
      { q: "Why does this copying trick need at least two layers?", options: ["The second head needs marks that an earlier head has made", "One layer cannot store 12 letters"], answer: 0, why: "Heads in one layer all read the same input. Only a later layer can use what an earlier one wrote." },
      { q: "You switch off a head and the score does not change. What do you know?", options: ["The head is useless", "This score does not need it, or others can stand in for it"], answer: 1, why: "It may matter for another task, or have a double. Switch off several together to find out." },
    ],
    deeper: ["A good explanation should let you predict something new: what happens on an odd text, or after an edit of one weight. Without that, it is easy to fool yourself with a pretty attention map. High attention also does not mean high influence, because the values passed on may be tiny. The next lesson deals with the harder question: what do the numbers between the layers mean?"],
  },
  {
    slug: "sparse-autoencoders", title: "Sparse autoencoders", minutes: 13, also: ["sae", "superposition", "dictionary learning", "features", "monosemantic", "polysemantic", "interpretability"],
    summary: "A model packs more ideas than it has numbers. Train a second network to unpack them again.",
    intuition: [
      "Look at a single unit in a language model and you may find that it reacts to Korean text, to DNA and to legal phrases. It seems to mean nothing. But perhaps you are looking at the wrong thing.",
      "A model knows far more ideas than it has units. Most ideas are absent from any given sentence, so it can afford to let them share. Each idea becomes a **direction**, not a unit. This is called **superposition**. A **sparse autoencoder** searches for those directions.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Numbers inside a model", s: "few, everything mixed", tone: "neg" }, { t: "Many units", s: "nearly all asleep", tone: "pos" }, { t: "The same numbers again", tone: "goal" }] }, say: "An ordinary autoencoder has a narrow middle. This one has a **wide** middle and is kept in check by a price for every unit that is awake." },
    ],
    maths: [
      { say: "A unit wakes if the input lies far enough along its reading arrow:", tex: "a_j = \\max(0,\\; \\mathbf{r}_j\\cdot\\mathbf{x} + b_j)" },
      { say: "The input is rebuilt from the writing arrows of the units that are awake. These arrows have length 1:", tex: "\\hat{\\mathbf{x}} = \\sum_j a_j\\,\\mathbf{w}_j" },
      { say: "The loss wants a good copy and quiet units. The price $\\lambda$ decides what matters more:", tex: "L = \\lVert \\hat{\\mathbf{x}} - \\mathbf{x}\\rVert^2 + \\lambda \\sum_j a_j" },
    ],
    bench: "Each grey dot is a moment inside a model: two numbers in which several hidden ideas are mixed. The dashed lines are the ideas. The autoencoder sees only the dots.",
    experiments: [
      { try: "Train with a price for being awake.", set: { ideas: 5, busy: 0.1, units: 8, price: 0.35, seed: 2, playing: true }, see: "The arrows settle on the dashed lines: all five ideas are found, though there are only two numbers per dot. Usually fewer than one unit is awake." },
      { try: "Make being awake free.", set: { ideas: 5, busy: 0.1, units: 8, price: 0, seed: 2, playing: true }, see: "The copy becomes perfect, but twice as many units are awake, and some of their arrows are not ideas at all. Many different sets of arrows can rebuild two numbers, and without the price nothing favours the true ones." },
      { try: "Raise the price a lot.", set: { ideas: 5, busy: 0.1, units: 8, price: 1.5, seed: 2, playing: true }, see: "The units are quiet, but much of the input is lost, and most ideas with it. The price is always a compromise between a clear and a complete description." },
      { try: "Let ideas be present half of the time.", set: { ideas: 5, busy: 0.5, units: 8, price: 0.35, seed: 2, playing: true }, see: "The dots fill the plane, since several ideas are nearly always mixed. Now the directions are harder to find. Superposition can only be undone if ideas are rare." },
      { try: "Offer only three units for five ideas.", set: { ideas: 5, busy: 0.1, units: 3, price: 0.35, seed: 2, playing: true }, see: "They have to share. One arrow ends up between two ideas and stands for both or neither." },
    ],
    hood: ["Here you know the right answer, because we made the data. In a real model nobody can draw the dashed lines, so people look at the texts that wake a unit most, give it a name, and test the name on new texts. The arrows for writing are set back to length 1 after each step. Otherwise the model could cheat the price with tiny activations and long arrows."],
    code: "class SAE(nn.Module):\n    def __init__(self, d, units):\n        super().__init__()\n        self.enc = nn.Linear(d, units)\n        self.dec = nn.Linear(units, d)\n    def forward(self, x):\n        a = F.relu(self.enc(x))\n        return self.dec(a), a\n\nout, a = sae(x)\nloss = (out - x).pow(2).sum(-1).mean() + price * a.sum(-1).mean()\nloss.backward(); opt.step()\nwith torch.no_grad():\n    sae.dec.weight /= sae.dec.weight.norm(dim=0, keepdim=True)",
    practice: ["In 2024, Anthropic trained sparse autoencoders with up to 34 million units on a production language model. They found units for places, for errors in program code and for flattery. When the unit for the Golden Gate Bridge was turned up, the model brought the bridge into nearly every answer. So the directions do not only describe, they also act."],
    quiz: [
      { q: "What is superposition?", options: ["More ideas than numbers, stored as directions that overlap a little", "Two models that run at the same time"], answer: 0, why: "It works because only a few ideas are present at a time, so they seldom disturb each other." },
      { q: "Why must the units pay for being awake?", options: ["To save electricity", "Because otherwise many meaningless solutions copy the input equally well"], answer: 1, why: "The price picks, among all perfect copies, the one that uses few units. That one tends to match the real ideas." },
    ],
    deeper: ["Open questions remain. With more units, one idea often splits into finer ones, and it is not clear when to stop. Some units never wake, and the penalty also makes the active ones smaller than they should be. Variants such as **top-k** or **JumpReLU** autoencoders avoid that shrinking. And the part of the signal that is not rebuilt may contain exactly what you were looking for."],
  },
  {
    slug: "continual-learning", title: "Continual learning", minutes: 12, also: ["catastrophic forgetting", "ewc", "elastic weight consolidation", "replay", "rehearsal", "lifelong learning", "stability plasticity", "machine unlearning"],
    summary: "Teach one network three jobs in a row and find out what it takes to keep the first.",
    intuition: [
      "You learn to drive, and later to cycle, and you can still drive. For a neural network that is not a matter of course. It stores everything in the same weights. When it learns something new, it simply overwrites them.",
      "This is **catastrophic forgetting**. Two ideas help: **practise the old** now and then, or **hold on to** the weights that the old job depends on.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "can change", v: 0.9, tone: "pos", note: "learns fast, forgets fast" }, { t: "balance", v: 0.6, tone: "goal", note: "what we want" }, { t: "holds on", v: 0.25, tone: "neg", note: "keeps all, learns little" }] }, say: "Every method has to choose a place on this scale between change and memory." },
    ],
    maths: [
      { say: "**Rehearsal**: add a few stored examples $M$ of the old jobs to every round:", tex: "L = L_{\\text{new}} + L_{M}" },
      { say: "**Elastic weights** (EWC): tie each weight to its old value with a spring. Important weights get strong springs:", tex: "L = L_{\\text{new}} + \\frac{\\lambda}{2}\\sum_i F_i\\,(w_i - w_i^{\\text{old}})^2" },
      { say: "How important a weight is follows from how strongly the old answers react to it:", tex: "F_i = \\text{mean}\\left[\\left(\\frac{\\partial \\ln p}{\\partial w_i}\\right)^2\\right]" },
    ],
    bench: "One network, three jobs side by side in one map. It learns them one after the other, 90 passes each, and sees only the points of the current job.",
    experiments: [
      { try: "Learn all three without protection.", set: { keep: "nothing", seed: 1, playing: true }, see: "Each job is learned well while it is taught. But look at the record: the first column falls as soon as the second job begins. In the end job 1 is answered worse than by tossing a coin." },
      { try: "Rehearse 20 old points per job.", set: { keep: "replay", memory: 20, seed: 1, playing: true }, see: "All three jobs stay above 80%. Twenty points are enough to remind the network of the shape of the old job." },
      { try: "Only five old points.", set: { keep: "replay", memory: 5, seed: 1, playing: true }, see: "Some of it holds and some does not. Whether five points describe a job is a matter of luck." },
      { try: "Use strong springs instead of old data.", set: { keep: "anchor", hold: 3, seed: 1, playing: true }, see: "Job 1 is kept without storing a single point. But jobs 2 and 3 are learned badly, because the weights are no longer free. That is the price at the other end of the scale." },
      { try: "Loosen the springs.", set: { keep: "anchor", hold: 1, seed: 1, playing: true }, see: "The new jobs go better, and the first is lost again. Somewhere between lies the best compromise, and it is still worse than rehearsal here." },
    ],
    hood: ["The network has two layers of 24 units. After each job, the springs are measured once on that job's own points and then stay fixed. The jobs lie side by side in the same plane and the network is not told where one ends. That is a hard version of the problem. If it is told which job it faces, it can keep a separate output for each and forgets much less."],
    code: "# after job 1\nold = {n: p.detach().clone() for n, p in model.named_parameters()}\nfisher = {n: torch.zeros_like(p) for n, p in model.named_parameters()}\nfor x, y in data1:\n    model.zero_grad()\n    F.cross_entropy(model(x[None]), y[None]).backward()\n    for n, p in model.named_parameters():\n        fisher[n] += p.grad ** 2 / len(data1)\n\n# while learning job 2\nspring = sum((fisher[n] * (p - old[n]) ** 2).sum() for n, p in model.named_parameters())\nloss = F.cross_entropy(model(x2), y2) + lam / 2 * spring",
    practice: ["Fine-tuning a language model on one narrow task can damage its general skills in just this way. The usual cures are the same: mix in some general examples, use a small learning rate, or leave the old weights alone and train an add-on such as LoRA. And test the old skills after each round, since the loss of the new task will not tell you."],
    quiz: [
      { q: "The loss on the new task falls nicely. Does the model still know the old one?", options: ["Yes, or the loss would rise", "You cannot tell without testing the old task"], answer: 1, why: "The loss only looks at the new data. Forgetting is invisible in it." },
      { q: "What is the drawback of very strong springs?", options: ["The network can hardly learn anything new", "They need all the old data"], answer: 0, why: "Holding every weight in place protects the past and blocks the future." },
    ],
    deeper: [
      "If keeping old data is not allowed, for example for privacy, a generative model can invent examples of the old job (**generative replay**). Another family grows the network: new units for new jobs, old ones frozen. And for facts that change daily, not learning at all is often best. Put them into a searchable store, as in RAG, and leave the weights alone.",
      "The opposite is wanted as well: a person demands that their data be removed. To train again without it is the clean way, and an expensive one. **Unlearning** tries to undo the effect afterwards. How to prove that something was really forgotten, and not only hidden, is an open question.",
    ],
  },
  {
    slug: "planning-search", title: "Planning and reasoning", minutes: 13, also: ["mcts", "monte carlo tree search", "alphago", "tree search", "test-time compute", "reasoning model", "chain of thought", "self-consistency", "lookahead", "thinking tokens", "best of n", "reasoning effort"],
    summary: "Play against a program that knows only the rules, and give it more or less time to think.",
    intuition: [
      "A chess beginner plays the first move that looks good. A master asks: and then what? Planning means trying things **in your head** first, where mistakes cost nothing.",
      "But you cannot follow every line to its end. You need a feeling for which ones deserve more attention. **Monte Carlo tree search** gets that feeling from play itself: it plays many quick games in its head and looks more often at moves that went well.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Choose", s: "a promising line", tone: "goal" }, { t: "Add", s: "one new move" }, { t: "Play on", s: "to the end, at random", tone: "neg" }, { t: "Note the result", s: "in every move of the line", tone: "pos" }], back: "hundreds of times" }, say: "One round of the search. The more rounds, the better the notes." },
    ],
    maths: [
      { say: "Each move collects its number of games $n$ and its average result $\\bar v$. The search follows the move with the largest value of:", tex: "\\bar v + c\\,\\sqrt{\\frac{\\ln N}{n}}" },
      { say: "The first part says “it went well”. The second says “I hardly know it”: it is large for moves with few games. $N$ is the number of games for all moves together, and $c$ is the curiosity." , tex: "n \\to \\infty \\;\\Rightarrow\\; \\sqrt{\\tfrac{\\ln N}{n}} \\to 0" },
      { say: "The same idea without a tree: ask a model several times and vote. If one answer is right with chance $p > \\tfrac12$ and the attempts are independent, the majority is right more often:", tex: "P(\\text{majority of 3}) = p^3 + 3p^2(1-p) > p" },
    ],
    bench: "Noughts and crosses. The computer plays × and knows only the rules. It has no table of good moves. The orange level shows where its imagined games went.",
    experiments: [
      { try: "Let it think 200 games in a position where it must block.", set: { start: "block", games: 200, curious: 1, seed: 1, playing: false }, see: "Most of its games go to the square that stops your row of three. Nobody told it about blocking. Lines without the block kept ending badly." },
      { try: "Give it only 5 games on the empty board.", set: { start: "empty", games: 5, curious: 1, seed: 1, playing: true }, see: "Its choice is mostly luck. Against an opponent that never errs, it loses most of the 40 games. Try to beat it yourself." },
      { try: "Let it think 1,000 games.", set: { start: "empty", games: 1000, curious: 1, seed: 1, playing: true }, see: "Same rules, same program, only more thinking. Now it hardly ever loses, and that is the best possible against such an opponent." },
      { try: "Take away its curiosity.", set: { start: "empty", games: 200, curious: 0, seed: 1, playing: true }, see: "Nearly all games go to the first move that happened to go well. It loses much more often. Looking only at what already seems good is a way to stay wrong." },
    ],
    hood: ["Every new line is played to the end with random moves. This is a crude judgement, but the average over many games is useful. Each result is counted from the view of the player who made the move, so the search assumes that the opponent plays well too. For the question “does it keep the best result?”, the bench works out the perfect answer by trying all games to the end. That is possible here and hopeless in chess or Go."],
    code: "def search(root, games, c=1.0):\n    for _ in range(games):\n        path, node = [root], root\n        while node.fully_expanded() and node.children:\n            node = max(node.children, key=lambda k:\n                       k.value / k.n + c * sqrt(log(node.n) / k.n))\n            path.append(node)\n        if not node.is_end():\n            node = node.expand()\n            path.append(node)\n        result = play_randomly(node.state)\n        for k in path:\n            k.n += 1\n            k.value += result * k.sign      # seen by the player who moved\n    return max(root.children, key=lambda k: k.n)",
    practice: [
      "AlphaGo beat the best Go players with this search, but with two changes: a network suggested which moves to look at, and another judged positions, so that fewer random games were needed. Afterwards the search taught the networks, and the better networks improved the search.",
      "Reasoning language models also spend more calculation on hard questions. They write long intermediate steps, notice errors and try again. The principle is the same as on the bench: with the same knowledge, more thinking gives better answers, up to a point.",
      "Thinking costs time and money, so choose the amount. For reading a form, none is needed. For a proof or a stubborn bug, a lot pays off. And keep in mind that the written thoughts are not always the real reasons. In experiments, models used a hint and did not mention it.",
    ],
    quiz: [
      { q: "What is curiosity good for in the search?", options: ["It makes the games more fun", "It gives a move with a bad start a second chance"], answer: 1, why: "A few random games can mislead. Without further tries the mistake would never be noticed." },
      { q: "You ask a model five times and take the majority. When does that not help?", options: ["If it makes the same mistake every time", "If each attempt is right 70% of the time and independent"], answer: 0, why: "Voting removes random slips. A shared misunderstanding wins the vote." },
    ],
    deeper: ["Search needs two things: a way to know what an action leads to, and a way to judge the result. In games both come from the rules. In the real world you often have neither. The next lesson learns the first from experience. For the second, reasoning models use answers that can be checked, such as mathematics and program tests. That is one reason why progress has been fastest there."],
  },
  {
    slug: "world-models", title: "World models", minutes: 13, also: ["model-based reinforcement learning", "dreamer", "model predictive control", "mpc", "imagination", "simulation", "robotics", "dynamics model"],
    summary: "Let a puck explore a draughty room, learn how it moves, and find its goal by dreaming ahead.",
    intuition: [
      "Close your eyes and imagine pushing a glass over the edge of a table. You know what happens without trying. You carry a small model of the world in your head, and it saves you many glasses.",
      "A **world model** is a network that has learned just that: given the present and an action, what comes next? With it, a machine can try out plans in imagination and carry out only the best.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Try things out", s: "in the real world", tone: "neg" }, { t: "Learn", s: "what follows from what" }, { t: "Dream", s: "many plans", tone: "goal" }, { t: "Do", s: "the first step of the best", tone: "pos" }], back: "look again and plan anew" }, say: "Planning again after each step is called **model predictive control**. It forgives small errors of the model, because each new look corrects them." },
    ],
    maths: [
      { say: "The model $f$ learns from recorded steps to predict the next state $s$ after an action $a$:", tex: "L = \\lVert f(s_t, a_t) - s_{t+1} \\rVert^2" },
      { say: "To look further ahead, it is fed with its own predictions:", tex: "\\hat s_{t+2} = f\\big(f(s_t, a_t),\\, a_{t+1}\\big)" },
      { say: "Of many random plans it takes the one that stays closest to the goal $g$ on the whole way:", tex: "\\min_{a_1 \\dots a_H} \\; \\sum_{t=1}^{H} \\lVert \\hat s_t - g \\rVert" },
    ],
    bench: "A room with a puck that slides and a fan in the middle that blows it round. The puck is never told about the fan. It learns from random pushes, then drives to the goal.",
    experiments: [
      { try: "Learn from 600 pushes, then drive.", set: { tries: 600, ahead: 4, fan: 3, today: 3, real: false, seed: 1, playing: true }, see: "It goes almost straight to the goal in about a dozen moves, although it never practised this journey. It learned how the room works, not a route." },
      { try: "Learn from only 20 pushes.", set: { tries: 20, ahead: 4, fan: 3, today: 3, real: false, seed: 1, playing: true }, see: "It has seen one small part of the room and believes the rest is alike. The dream strays far from the truth, and the puck does not find the goal." },
      { try: "Think 15 steps ahead.", set: { tries: 600, ahead: 15, fan: 3, today: 3, real: false, seed: 1, playing: true }, see: "Now it wanders about and does not arrive within 60 moves. Errors of the model add up along a long dream, and 60 random plans are too few to find a good one among so many possibilities." },
      { try: "Switch the fan on only after it has learned.", set: { tries: 600, ahead: 4, fan: 0, today: 3, real: false, seed: 1, playing: true }, see: "Its dreams are now wrong near the fan. It still arrives, because it looks again after every step. Frequent looking makes up for a poor model, up to a point." },
      { try: "Let it plan with the true laws.", set: { tries: 20, ahead: 4, fan: 3, today: 3, real: true, seed: 1, playing: true }, see: "The planning was never the problem. With the right model of the room, the same planner needs no experience at all." },
    ],
    hood: ["The network has 24 units and predicts only the change of speed. The walls are given to it. It trains 1,500 steps on the recorded pushes. In each step of the drive it draws 60 random plans, runs all of them through the network, and keeps the best. Large systems learn from camera pictures. They first squeeze each picture into a summary, as in the JEPA lesson, and dream in summaries."],
    code: "def act(state, goal, model, H=4, plans=60):\n    a = random_plans(plans, H)               # (plans, H, action)\n    s = state.expand(plans, -1)\n    cost = torch.zeros(plans)\n    for t in range(H):\n        s = model(s, a[:, t])                # one step of the dream\n        cost += (s[:, :2] - goal).norm(dim=1)\n    return a[cost.argmin(), 0]               # do only the first action\n\nwhile not done:\n    state = env.step(act(state, goal, model))",
    practice: ["Experience in the real world is slow and expensive: a robot wears out, and a car must not learn by crashing. In imagination, practice is cheap. DreamerV3 learned to find diamonds in Minecraft from scratch by practising in its own dreams. Makers of self-driving cars use learned simulators for rare and dangerous situations."],
    quiz: [
      { q: "Why does it plan anew after every step?", options: ["Looking again corrects the errors of the dream", "To use more electricity"], answer: 0, why: "Errors grow with the length of the dream. A fresh look sets them back to zero." },
      { q: "A plan looks wonderful in the dream and fails in reality. What is a typical reason?", options: ["The planner found a flaw in the model and made use of it", "Reality is wrong"], answer: 0, why: "A search looks for the best score, and errors of the model can look like opportunities. It is reward hacking against your own imagination." },
    ],
    deeper: ["Against that last problem, people train several models and distrust plans on which they disagree. The same disagreement tells an explorer where to look next. Is a language model a world model? It can predict what follows from many actions described in words, and some studies find maps and board positions inside such models. How reliable these are for planning is an open question."],
  },
  {
    slug: "ai-chips", title: "Inside an AI chip", minutes: 11, also: ["tpu", "npu", "systolic array", "hardware", "accelerator", "dataflow", "neural engine", "asic", "hardware-aware"],
    summary: "Run a matrix product through a grid of multipliers, one clock tick at a time.",
    intuition: [
      "Imagine a bucket chain. Nobody runs to the well with an own bucket. Each person takes one from the left and hands it on to the right. The water moves, the people stand still.",
      "The heart of many AI chips works like this. Numbers are fetched from memory once and then handed from multiplier to multiplier. Such a grid is called a **systolic array**, because the data pulses through it like blood.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[1, 2], [3, 4]], name: "X marches in from the left" }, "·", { m: [[2, 0], [1, 3]], name: "W sits in the cells" }, "=", { m: [[4, 6], [10, 12]], name: "totals leave below" }] }, say: "The weights stay in place, so they need to be loaded only once for a whole batch." },
      { d: { kind: "bars", items: [{ t: "multiply 8-bit", v: 0.03, tone: "goal", note: "0.2 pJ" }, { t: "read from a small store on the chip", v: 0.12, note: "about 10 pJ" }, { t: "read from main memory", v: 1, tone: "pos", note: "640 pJ or more" }] }, say: "Energy for a single operation, as measured for an older chip generation. The bars are not to scale: the last is thousands of times the first. **Fetching** is what costs." },
    ],
    maths: [
      { say: "Each cell takes a number $x$ from its left and a running total $s$ from above. It passes both on:", tex: "s_{\\text{down}} = s_{\\text{above}} + w\\,x, \\qquad x_{\\text{right}} = x" },
      { say: "For a grid of side $n$ and a batch of $k$ rows, the last total leaves after:", tex: "k + 2n - 1 \\text{ ticks}" },
      { say: "So the share of busy cells grows with the batch:", tex: "\\frac{k\\,n^2}{(k+2n-1)\\,n^2} = \\frac{k}{k+2n-1}" },
    ],
    bench: "A grid of multipliers with one weight each. The rows of X enter from the left. Each row has its own colour, and the finished product collects on the right.",
    experiments: [
      { try: "Step through a small product.", set: { size: 3, rows: 4, seed: 1, playing: true }, see: "The rows enter slanted, one tick later per line. So each number arrives exactly when the matching total passes by. No cell ever asks the memory for anything." },
      { try: "A batch with a single row.", set: { size: 6, rows: 1, seed: 1, playing: true }, see: "Twelve ticks for one row, and only 8% of the cells are busy on average. The grid is big and mostly waits. That is what happens when a chatbot serves a single person." },
      { try: "A batch of 40 rows.", set: { size: 6, rows: 40, seed: 1, playing: true }, see: "Now it is busy 78% of the time. 1,440 multiplications take 51 ticks. This is why servers collect requests into batches." },
    ],
    hood: ["What you see is the real calculation, and the result is the true product. Each number of X is fetched once and used $n$ times on its way, which is what “sums per number fetched” counts. A real chip also has to load the weights, apply the activation function and store results. If a matrix is larger than the grid, it is cut into tiles. If it is smaller, cells stay idle."],
    code: "# choose shapes that fill the hardware\nGRID = 128\n\ndef busy(rows, cols, batch):\n    tiles = ceil(rows / GRID) * ceil(cols / GRID)\n    ticks = tiles * (batch + 2 * GRID - 1)\n    return rows * cols * batch / (ticks * GRID * GRID)\n\nprint(busy(128, 128, 512))   # 0.67\nprint(busy(129, 128, 512))   # 0.34, one row too many",
    practice: [
      "Google's first TPU had a grid of 256 × 256 cells for 8-bit numbers. Phones and laptops contain smaller relatives, often called **NPU** or neural engine. A GPU is more flexible: thousands of small cores, with special units for matrix products inside.",
      "For your own model this means: use layer sizes that are multiples of 64 or 128, collect requests into batches, and use 8-bit numbers where you can. A small multiplier needs less space and energy, so more of them fit on the chip. And check which operations the target chip supports. A single one that it does not know can send the data back and forth to the main processor and cost more than all the rest.",
    ],
    quiz: [
      { q: "Why does each line of X enter one tick later than the line above?", options: ["So that it meets the running total that comes down", "To save memory"], answer: 0, why: "The total needs one tick per line on its way down. The delay keeps both in step." },
      { q: "A layer has 129 inputs and the grid 128 lines. What happens?", options: ["Almost nothing changes", "It needs a second tile that is nearly empty"], answer: 1, why: "The second tile takes as long as the first. Trimming one input could nearly double the speed." },
    ],
    deeper: ["There are other ways to let data flow: the totals can stay in place while weights and inputs move, or the inputs can stay. Which one fetches least depends on the shapes. **Sparse** weights are hard for such a grid, since a zero still occupies a cell for a tick. That is why removing whole rows or units speeds up a model and scattered zeros often do not."],
  },
  {
    slug: "benchmarking", title: "Benchmarks you can trust", minutes: 11, also: ["leaderboard", "contamination", "confidence interval", "statistical significance", "bootstrap", "mmlu", "test set leakage", "best of n"],
    summary: "Let two models sit the same exam 400 times and see how often the worse one wins.",
    intuition: [
      "Two pupils take one test with ten questions. One gets 8 right, the other 7. Is the first one better? You would want to see more tests. With AI models, a table with one number each is often all you get.",
      "A result can be wrong for three reasons: **luck**, because there are too few questions; **leaks**, because a model has seen the questions before; and **picking**, because only the best of many attempts is shown.",
    ],
    picture: [
      { d: { kind: "curve", x: [0, 1000], y: [0, 12], xName: "questions", yName: "uncertainty in points", lines: [{ f: (x) => (x < 65 ? NaN : 196 * Math.sqrt(0.21 / x)), tone: "pos", name: "± points at 70% right" }], dots: [{ x: 100, y: 8.98, tone: "goal", name: "100: ± 9" }, { x: 400, y: 4.49, tone: "goal", name: "400: ± 4.5" }] }, say: "Four times as many questions only halve the uncertainty." },
    ],
    maths: [
      { say: "With $n$ questions and a share $p$ right, 95 of 100 results lie within:", tex: "p \\pm 1.96\\,\\sqrt{\\frac{p(1-p)}{n}}" },
      { say: "To tell two models apart, look at the difference per question. If both answer the **same** questions, what they have in common cancels:", tex: "\\text{Var}(A-B) = \\text{Var}(A) + \\text{Var}(B) - 2\\,\\text{Cov}(A,B)" },
      { say: "Showing only the best of $k$ attempts lifts the result without any skill. For a spread of $\\sigma$ per attempt:", tex: "E[\\max] \\approx \\text{skill} + \\sigma\\sqrt{2\\ln k}\\quad\\text{(for large } k)" },
    ],
    bench: "Two models whose true skill you set yourself. They sit an exam of random questions, 400 times. In real life you would see only one exam.",
    experiments: [
      { try: "A lead of 3 points on 100 questions.", set: { a: 0.7, b: 0.73, questions: 100, leak: 0, tries: 1, paired: true, draw: 0 }, see: "B is better, but it tops the table only about two times out of three. Press “Sit another exam” and watch the leader change." },
      { try: "The same with 1,000 questions.", set: { a: 0.7, b: 0.73, questions: 1000, leak: 0, tries: 1, paired: true, draw: 0 }, see: "The bars are narrow, and B is in front in about 95 of 100 exams. Small differences need long exams." },
      { try: "Two equal models, but B shows only its best of 10 attempts.", set: { a: 0.7, b: 0.7, questions: 100, leak: 0, tries: 10, paired: true, draw: 0 }, see: "B now looks about 6 points better, and tops the table in nine of ten exams. Nothing about it improved. It just had more tickets in the lottery." },
      { try: "A weaker model that has seen 30% of the questions.", set: { a: 0.7, b: 0.65, questions: 500, leak: 0.3, tries: 1, paired: true, draw: 0 }, see: "The worse model wins almost every time. More questions do not help here. Only new questions would." },
    ],
    hood: ["Half of the questions are easy and half are hard, for both models alike. Each answer is drawn at random with the resulting chance. For a leaked question, B is always right. In your own tests you cannot repeat the exam 400 times. But you can draw new exams out of the one you have, by picking questions at random with repetition. This is called the **bootstrap**, and it gives nearly the same spread."],
    code: "import numpy as np\n\n# right[m][i]: 1 if model m answered question i correctly\ndiff = right[\"B\"] - right[\"A\"]              # same questions\nn = len(diff)\nboot = [diff[np.random.randint(0, n, n)].mean() for _ in range(5000)]\nlow, high = np.percentile(boot, [2.5, 97.5])\nprint(f\"B leads by {diff.mean():.3f}, between {low:.3f} and {high:.3f}\")\n# if the range contains 0, you do not know who is better",
    practice: [
      "A trustworthy report says how many questions there were, gives a range and not just a number, names the prompt and all settings, and says how many variants were tried. For speed it gives the median and the slow 5%, the hardware and the batch size.",
      "To reduce leaks, use questions that are newer than the training data, or keep them private. A 2025 study of a well-known public leaderboard criticised that some companies had tested many private variants and published only the best.",
    ],
    quiz: [
      { q: "Model B leads by 2 points on 100 questions. What should you do?", options: ["Switch to B", "Use more questions, or treat them as equal for now"], answer: 1, why: "The uncertainty is about ± 9 points for each. Two points mean nothing yet." },
      { q: "Why should both models answer the same questions?", options: ["Then a hard paper hurts both equally and does not decide", "It is cheaper"], answer: 0, why: "Shared difficulty cancels in the difference. How much this helps depends on how alike the models are." },
    ],
    deeper: ["If you compare twenty models at once, some difference will look convincing by chance. Demand stronger evidence, or repeat the test for the winner on new questions. Then ask what the exam measures at all. A model can be excellent at multiple choice and poor at your task. When a measure becomes a target, it stops being a good measure. That is known as **Goodhart's law**, and it closes the circle to reward hacking."],
  },
];
