import type { Lesson } from "../../../types.ts";

const chapter = "Looking inside a model";

export const INSIDE: Lesson[] = [
  {
    slug: "mechanistic-interpretability", title: "Mechanistic interpretability", chapter, minutes: 15, also: ["induction head", "circuits", "ablation", "reverse engineering", "explainability", "transformer circuits"],
    summary: "Find out which parts of a model do what.",
    idea: {
      what: "Mechanistic interpretability is the search for the parts inside a trained model that do a certain job, and for the way they work together. You take the model apart, as you would a clock.",
      problem: "A language model continues a text correctly, and nobody has told it how. Its two hundred attention heads all do something. If one day it fails, or does something dangerous, you want to know which part did it and why.",
      example: {
        say: "A small model with two attention heads continues repeated texts such as “k b f k b ?”. You switch one head off at a time and measure again.",
        table: { head: ["Switched off", "Right", "Importance"], rows: [["nothing", "96%", ""], ["head 1.1", "14%", "82 points"], ["head 2.1", "12%", "84 points"]] },
        then: "Importance is the loss of points: 96 − 14 = 82. Without either head the model only guesses. So the two do the job together, and neither can do it alone.",
      },
      words: [
        { term: "Attention head", means: "a part of a transformer that looks back at earlier places and fetches something from there." },
        { term: "Ablation", means: "switching a part off to see what it was needed for." },
        { term: "Circuit", means: "a few parts that do one job together." },
        { term: "Induction head", means: "a head that finds the last place with the same letter and copies what came next." },
      ],
    },
    intuition: [
      "A trained model is like a machine found in a cellar. It works, and there is no manual. You can describe what it does. Or you can open it, pull out one cable at a time, and note what stops working.",
      "**Mechanistic interpretability** does the second with networks. It looks for the parts that do a job and for the way in which they work together. Such a team of parts is called a **circuit**.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "text", items: [{ t: "k" }, { t: "b", tone: "goal" }, { t: "f", tone: "pos" }, { t: "k" }, { t: "b", tone: "goal" }, { t: "?", tone: "pos" }] }] }, say: "What follows? You look for the last b and see that f came after it. A model has to find a way to do the same." },
      { d: { kind: "flow", nodes: [{ t: "Head in layer 1", s: "marks each letter with the one before it", tone: "neg" }, { t: "Head in layer 2", s: "looks for a letter marked with b", tone: "pos" }, { t: "Copies that letter", tone: "goal" }] }, say: "The circuit that researchers found for this. The second head is called an **induction head**. It needs the work of the first." },
    ],
    bench: "A complete small transformer. It reads short phrases of random letters that repeat after 4 to 8 letters. Tap a letter to see where each head looks from there, and tap a head's name to switch it off.",
    experiments: [
      { try: "Train a model with two layers of one head each.", set: { layers: 2, heads: 1, seed: 1, muted: "", at: 11, every: 6, playing: true }, see: "For a while it only learns which letters exist. Then, within about a hundred steps, the score leaps to nearly 100%. Head 1.1 now looks above all at the letter before, and head 2.1 at what came next last time." },
      { try: "When it is trained, switch off head 1.1, the one that only looks one letter back.", set: { layers: 2, heads: 1, seed: 1, muted: "1.1", at: 11, every: 6, playing: true }, see: "The score collapses, although this head never copies anything itself. Without its marks, the second head does not know where to look. The two are one circuit." },
      { try: "Take away the second layer.", set: { layers: 1, heads: 2, seed: 1, muted: "", at: 11, every: 6, playing: true }, see: "With the same number of heads in a single layer, it stays far below. Heads side by side cannot use each other's results. This is a reason for depth that you can touch." },
      { try: "Give it two heads per layer and switch them off one at a time.", set: { layers: 2, heads: 2, seed: 1, muted: "1.2", at: 11, every: 6, playing: true }, see: "No single head is missed as badly as before, and some less than others, because the work is shared. So if switching a part off changes little, that does not prove that it does little." },
    ],
    hood: [
      "**1. Choose one skill** that you can measure, such as continuing a repeated text.",
      "**2. Measure the whole model** on many examples.",
      "**3. Switch off one part**, by writing zeros where its output would be.",
      "**4. Measure again.** The difference is how much this skill needs the part.",
      "**5. Repeat for every part**, and look at what the important ones attend to.",
      "**6. Guess how they work together**, and predict what happens on a new text. Only if that comes true do you understand the circuit.",
      "**About the bench.** Everything is the real calculation. The model has positions, normalization and a feed-forward layer, and it trains on 16 new phrases per step.",
    ],
    maths: [
      { say: "To see what head $h$ is needed for, set its output to zero and measure how much worse the model gets:", tex: "\\text{importance}(h) = \\text{score} - \\text{score}\\,\\big|_{\\,\\text{out}_h = 0}", where: [["h", "one attention head"], ["\\text{out}_h = 0", "its output is replaced by zeros"]] },
      { say: "An induction head at place $i$ looks at the place after the last appearance of the same letter. If the text repeats after $n$ letters, that is:", tex: "j = i - n + 1", where: [["i", "the place that is looking, here the last letter"], ["n", "after how many letters the text repeats"]] },
      { say: "Its **induction score** is the share of attention it puts there, on average:", tex: "\\frac{1}{N}\\sum_i a_{i,\\;i-n+1}", where: [["a_{i,j}", "the share of its attention that place $i$ gives to place $j$"], ["N", "how many places are counted"]] },
    ],
    code: "def ablate(model, layer, head):\n    def hook(module, inputs, out):\n        out = out.clone()\n        out[:, :, head] = 0          # (batch, place, head, dim)\n        return out\n    return model.blocks[layer].heads.register_forward_hook(hook)\n\nbase = score(model, texts)\nfor l, h in all_heads(model):\n    handle = ablate(model, l, h)\n    print(l, h, base - score(model, texts))\n    handle.remove()",
    detail: {
      use: ["To check whether a model solves a task in the way you hope.", "To find the cause of one strange behaviour.", "In research on safety: does a model plan something that it does not say?"],
      avoid: ["If you only need to know which inputs mattered for a decision. Then use Shapley values, which need no look inside.", "On a huge model without a clear question. There are too many parts to look at them all."],
      mistakes: [
        { see: "You switch a head off, nothing changes, and you call it useless.", fix: "Another head may stand in for it. Switch off both." },
        { see: "Everything collapses when you write zeros.", fix: "The later parts have never seen a zero there. Use the average output instead, or a patch, as in the next lesson." },
        { see: "A nice attention picture is taken as proof.", fix: "High attention does not mean high influence. Change the part and measure." },
      ],
      compare: { head: ["", "What you do", "What you learn"], rows: [["Ablation", "switch a part off", "is it needed?"], ["Patching", "swap in a value from another text", "does it carry the difference?"], ["Probe", "read a value", "is it stored there?"]] },
    },
    practice: ["Induction heads were described in 2021 and 2022 and have been found in language models of many sizes. They appear in training at about the moment when models suddenly get better at learning from examples in the prompt. The same methods have been used to follow how a model adds numbers, resolves who “she” is, or plans a rhyme."],
    quiz: [
      { q: "Why does this copying trick need at least two layers?", options: ["The second head needs marks that an earlier head has made first", "One layer cannot store all 12 letters in its heads at once", "Copying needs one layer to read and one layer to write out"], answer: 0, why: "Heads in one layer all read the same input. Only a later layer can use what an earlier one wrote." },
      { q: "You switch off a head and the score does not change. What do you know?", options: ["The head is useless and can be removed from the model safely", "This score does not need it, or others can stand in for it", "The head only matters when the model is being trained"], answer: 1, why: "It may matter for another task, or have a double. Switch off several together to find out." },
    ],
    deeper: ["A good explanation should let you predict something new: what happens on an odd text, or after one weight has been changed. Without that, it is easy to fool yourself with a pretty picture."],
  },
  {
    slug: "activation-patching", title: "Activation patching", chapter, minutes: 13, also: ["causal tracing", "path patching", "interchange intervention", "causal mediation", "attribution patching"],
    summary: "Copy one inner value from another text, and see whether the answer changes.",
    idea: {
      what: "Activation patching is an experiment in which you replace one value inside a model by the value it had on another text. If the answer changes, that value carried the difference.",
      problem: "A model says that the Eiffel Tower is in Paris. Somewhere on the way it has found out “Paris”. In which layer, and at which word? Switching parts off breaks too much to tell.",
      example: {
        say: "Two texts differ in a single letter. After text A the model says f, after text B it says m. Now read text A, but take one place from B.",
        table: { head: ["Place taken from B", "Chance of f", "Answer moved"], rows: [["none", "99%", "0%"], ["place 2", "99%", "0%"], ["place 3", "0%", "100%"]] },
        then: "Only place 3 matters here. Whatever decides between f and m is stored there at this moment.",
      },
      words: [
        { term: "Activation", means: "a number that a model works out on the way to its answer." },
        { term: "Clean run", means: "the model reads the text you want to understand, here text A." },
        { term: "Patch", means: "a value from the other run, put in the place of the original." },
        { term: "Stage", means: "how far the calculation has come: before layer 1, after it, after layer 2." },
      ],
    },
    intuition: ["Two radios of the same type stand side by side. One plays and the other is silent. Swap one part at a time. When the silent one starts to play, you hold the part that made the difference.", "This says more than pulling parts out. A radio without a part is silent for many reasons. A radio with a part from its twin is still a complete radio."],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "A", items: [{ t: "k" }, { t: "b" }, { t: "f", tone: "goal" }, { t: "d" }, { t: "k" }, { t: "b" }, { t: "f", tone: "goal" }] }, { name: "B", items: [{ t: "k" }, { t: "b" }, { t: "m", tone: "pos" }, { t: "d" }, { t: "k" }, { t: "b" }, { t: "m", tone: "pos" }] }] }, say: "The texts should differ in one thing only. Then every change in the answer has one cause." },
      { d: { kind: "flow", nodes: [{ t: "Read B", s: "keep all inner values", tone: "pos" }, { t: "Read A", s: "but put one value of B in" }, { t: "Look at the answer", s: "nearer to A or to B?", tone: "goal" }], back: "the next value" }, say: "Repeated for every place and every layer, this gives a map." },
    ],
    bench: "A tiny transformer reads two texts that differ in one letter. The map shows for every place and every layer whether it carries the difference.",
    experiments: [
      { try: "Take place 3 from text B, before the first layer.", set: { which: "answer", stage: 0, place: 3 }, see: "The answer moves completely, of course: this is the letter that was changed. Every other place in this row does nothing." },
      { try: "Take the last place instead, after layer 2.", set: { which: "answer", stage: 2, place: 6 }, see: "Now the last place carries everything, and place 3 nothing. Between the two rows, layer 2 has carried the letter from place 3 to place 6. You have watched information move." },
      { try: "Change the letter in place 2, and patch it after layer 1.", set: { which: "before", stage: 1, place: 2 }, see: "Nothing happens, although this is the letter that differs. Its job is already done." },
      { try: "Patch place 3 at the same stage.", set: { which: "before", stage: 1, place: 3 }, see: "There it is. Layer 1 has written “before me stood a b” into place 3. Layer 2 needs that note, and the letter itself no longer." },
    ],
    hood: [
      "**1. Write two texts** that differ in one thing and lead to different answers.",
      "**2. Run the model on text B** and keep every inner value.",
      "**3. Run it on text A**, but overwrite one value with the one from B.",
      "**4. Measure how far the answer moves** towards that of B.",
      "**5. Repeat for each place and each layer**, and draw the map.",
      "**6. Read the map from top to bottom.** Where the bright cell jumps from one place to another, a layer has moved information.",
      "**About the bench.** The two layers are set by hand and not trained: the first notes the letter before, the second looks for the matching note and copies. In a trained model the map looks the same, only less clean.",
    ],
    maths: [
      { say: "How far does the patch move the answer?", tex: "\\text{moved} = \\frac{p_A - p_{\\text{patch}}}{p_A - p_B}", where: [["p_A", "chance of A's answer when it reads A, here 0.99"], ["p_B", "chance of the same answer when it reads B, here nearly 0"], ["p_{\\text{patch}}", "the chance with the patch. If it is also nearly 0, the answer has moved by 1, that is all the way"]] },
      { say: "The number of runs for a complete map:", tex: "\\text{runs} = 2 + \\text{layers}\\times\\text{places}", where: [["\\text{places}", "with 32 layers and 20 words that makes 642 runs. For large models people therefore estimate the map from the gradient"]] },
    ],
    code: `import torch

def run_with_patch(model, tokens, layer, place, value):
    def swap(module, inputs, out):
        out = out.clone()
        out[:, place] = value            # one place, taken from the other text
        return out
    handle = model.layers[layer].register_forward_hook(swap)
    logits = model(tokens)
    handle.remove()                      # or the patch stays in for ever
    return logits

# saved[layer]: what the layer gave for text B
for layer in range(len(model.layers)):
    for place in range(len(tokens_a[0])):
        logits = run_with_patch(model, tokens_a, layer, place, saved[layer][:, place])
        print(layer, place, logits[0, -1, answer_a] - logits[0, -1, answer_b])`,
    detail: {
      use: ["To find where a model keeps a fact or a decision.", "To test a guess about a circuit.", "Before you edit a model: change only what carries the difference."],
      avoid: ["Texts of different length. Then place 5 means something else in each.", "Texts that differ in several things at once."],
      mistakes: [
        { see: "Nearly every cell is bright.", fix: "The texts differ too much. Change a single word." },
        { see: "A cell does nothing, and you conclude that the place is unimportant.", fix: "It is only unimportant for this difference. What is the same in both texts stays invisible." },
        { see: "Two places have to be patched together before anything happens.", fix: "The information is stored twice. Patch groups of places." },
      ],
      compare: { head: ["", "Ablation", "Patching"], rows: [["Replaces a value by", "zero", "a value from another text"], ["Can break the model", "yes", "hardly"], ["Shows", "what is needed", "what makes the difference"]] },
    },
    practice: ["In 2022, researchers followed facts such as “The Space Needle is in Seattle” through a language model in this way. The middle layers at the last word of the name turned out to be decisive.", "Tools such as TransformerLens and nnsight keep and replace inner values with a few lines."],
    quiz: [
      { q: "You patch a place and the answer does not change at all. What does that show?", options: ["The model never uses this place for any text at all", "This place does not carry the difference between these two texts", "The patch has failed and should be applied more strongly"], answer: 1, why: "For another pair of texts the same place can be decisive." },
      { q: "In one row place 3 is bright, in the next row place 6. What happened between them?", options: ["A layer moved the information from place 3 to place 6", "Place 3 was deleted, so its brightness moved to place 6", "The two rows show different texts, so nothing moved at all"], answer: 0, why: "After that layer the last place holds what is needed for the answer." },
    ],
    deeper: ["You can also patch in the other direction: read B and put in values from A until the answer of A comes back. The first way shows what is enough to break the answer, the second what is enough to restore it. The two maps need not agree.", "**Path patching** goes further. It changes what one part sends to one other part only, and so draws the wires between them."],
  },
  {
    slug: "sparse-autoencoders", title: "Sparse autoencoders", chapter, minutes: 14, also: ["sae", "superposition", "dictionary learning", "features", "monosemantic", "polysemantic", "interpretability"],
    summary: "Split the activity inside a model into single ideas that people can name.",
    idea: {
      what: "Sparse autoencoders are small networks that split the mixed numbers inside a large model into single ideas, of which only a few are present at a time.",
      problem: "You look at one unit of a language model to see what it stands for. It reacts to Korean text, to DNA and to legal phrases. It has no single meaning, so you cannot read the model this way.",
      example: {
        say: "A model has only two numbers, but it has to store three ideas. Each idea is a direction. A sentence about a bridge gives (2, 0). Here is what each idea adds:",
        table: { head: ["Idea", "Direction", "Strength"], rows: [["bridge", "(1, 0)", "2"], ["France", "(−0.5, 0.87)", "0"], ["joke", "(−0.5, −0.87)", "0"]] },
        then: "2 × (1, 0) = (2, 0). One idea explains both numbers. You could also mix France and joke in odd amounts, but the simplest description, with the fewest ideas, is usually the true one.",
      },
      words: [
        { term: "Superposition", means: "storing more ideas than there are numbers, as directions that overlap a little." },
        { term: "Sparse", means: "nearly all values are zero." },
        { term: "Autoencoder", means: "a network that has to rebuild its own input." },
        { term: "Feature", means: "one of the ideas that it finds, such as “this is about a bridge”." },
      ],
    },
    intuition: ["A band plays, and you hear one mixed sound. You still recognise the drum and the violin, because you know how each of them sounds alone and because rarely all of them play at once.", "A sparse autoencoder learns the sound of each instrument from the mixture. The rule that helps is: explain every moment with as few instruments as possible."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Numbers inside a model", s: "few, everything mixed", tone: "neg" }, { t: "Many units", s: "nearly all asleep", tone: "pos" }, { t: "The same numbers again", tone: "goal" }] }, say: "An ordinary autoencoder has a narrow middle. This one has a **wide** middle and is kept in check by a price for every unit that is awake." },
    ],
    bench: "Each grey dot is a moment inside a model: two numbers in which several hidden ideas are mixed. The dashed lines are the ideas. The autoencoder sees only the dots.",
    experiments: [
      { try: "Train with a price for being awake.", set: { ideas: 5, busy: 0.1, units: 8, price: 0.35, seed: 2, playing: true }, see: "The arrows settle on the dashed lines: all five ideas are found, though there are only two numbers per dot. Usually fewer than one unit is awake." },
      { try: "Make being awake free.", set: { ideas: 5, busy: 0.1, units: 8, price: 0, seed: 2, playing: true }, see: "The copy becomes perfect, but twice as many units are awake, and some of their arrows are not ideas at all. Many different sets of arrows can rebuild two numbers, and without the price nothing favours the true ones." },
      { try: "Raise the price a lot.", set: { ideas: 5, busy: 0.1, units: 8, price: 1.5, seed: 2, playing: true }, see: "The units are quiet, but much of the input is lost, and most ideas with it. The price is always a compromise between a clear and a complete description." },
      { try: "Let ideas be present half of the time.", set: { ideas: 5, busy: 0.5, units: 8, price: 0.35, seed: 2, playing: true }, see: "The dots fill the plane, since several ideas are nearly always mixed. Now the directions are harder to find. Superposition can only be undone if ideas are rare." },
      { try: "Offer only three units for five ideas.", set: { ideas: 5, busy: 0.1, units: 3, price: 0.35, seed: 2, playing: true }, see: "They have to share. One arrow ends up between two ideas and stands for both or neither." },
    ],
    hood: [
      "**1. Let the large model read many texts** and note the numbers in one of its layers.",
      "**2. Build a wide network**: far more units than numbers, for example 30 times as many.",
      "**3. Each unit has a reading arrow.** It wakes if the input points far enough along it.",
      "**4. Each unit has a writing arrow.** The input is rebuilt from the arrows of the units that are awake.",
      "**5. Train for two wishes**: rebuild well, and keep few units awake.",
      "**6. Set the writing arrows back to length 1** after each step. Otherwise the network could cheat the price with tiny values and long arrows.",
      "**7. Name the units.** Read the texts that wake a unit most, give it a name, and test the name on new texts.",
      "**About the bench.** Here you know the right answer, because we made the data. In a real model nobody can draw the dashed lines.",
    ],
    maths: [
      { say: "A unit wakes if the input lies far enough along its reading arrow:", tex: "a_j = \\max(0,\\; \\mathbf{r}_j\\cdot\\mathbf{x} + b_j)", where: [["\\mathbf{r}_j", "the reading arrow of unit $j$"], ["b_j", "a threshold: how far the input must reach before the unit wakes"]] },
      { say: "The input is rebuilt from the writing arrows of the units that are awake. These arrows have length 1:", tex: "\\hat{\\mathbf{x}} = \\sum_j a_j\\,\\mathbf{w}_j", where: [["\\mathbf{w}_j", "the writing arrow, in the example (1, 0) for bridge"], ["a_j", "how strongly the unit is awake, in the example 2"]] },
      { say: "The loss wants a good copy and quiet units. The price $\\lambda$ decides what matters more:", tex: "L = \\lVert \\hat{\\mathbf{x}} - \\mathbf{x}\\rVert^2 + \\lambda \\sum_j a_j", where: [["\\lambda", "the price for being awake. On the bench 0.35 works well"]] },
    ],
    code: "class SAE(nn.Module):\n    def __init__(self, d, units):\n        super().__init__()\n        self.enc = nn.Linear(d, units)\n        self.dec = nn.Linear(units, d)\n    def forward(self, x):\n        a = F.relu(self.enc(x))\n        return self.dec(a), a\n\nout, a = sae(x)\nloss = (out - x).pow(2).sum(-1).mean() + price * a.sum(-1).mean()\nloss.backward(); opt.step()\nwith torch.no_grad():\n    sae.dec.weight /= sae.dec.weight.norm(dim=0, keepdim=True)",
    detail: {
      use: ["To list the ideas in a layer when you do not yet know what to look for.", "To turn one idea up or down and watch the behaviour.", "To find what a model reacts to that you had not expected."],
      avoid: ["If you already know the idea you are looking for. A linear probe finds it with far less work.", "If every detail counts. What the network fails to rebuild may be what you needed."],
      mistakes: [
        { see: "Many units never wake.", fix: "Start them again with inputs that are rebuilt badly, and lower the price a little." },
        { see: "One idea is split over ten units.", fix: "There are too many units, or the idea really has parts. Compare several sizes." },
        { see: "A unit gets a name after five examples.", fix: "Test the name: does it wake on new texts with this idea, and stay silent on others?" },
      ],
      compare: { head: ["", "Ordinary", "Sparse"], rows: [["The middle", "narrow", "very wide"], ["Awake at a time", "all units", "a few"], ["Good for", "making data smaller", "reading ideas"]] },
    },
    practice: ["In 2024, Anthropic trained sparse autoencoders with up to 34 million units on a production language model. They found units for places, for errors in program code and for flattery. When the unit for the Golden Gate Bridge was turned up, the model brought the bridge into nearly every answer. So the directions do not only describe, they also act."],
    quiz: [
      { q: "What is superposition?", options: ["More ideas than numbers, stored as directions that overlap a little", "Two models that run at the same time and share their outputs", "One idea stored in several places so it cannot be lost"], answer: 0, why: "It works because only a few ideas are present at a time, so they seldom disturb each other." },
      { q: "Why must the units pay for being awake?", options: ["To save electricity, since awake units draw power on the chip", "Otherwise many meaningless solutions copy the input equally well", "So that rare ideas are never represented by any unit at all"], answer: 1, why: "The price picks, among all perfect copies, the one that uses few units. That one tends to match the real ideas." },
    ],
    deeper: ["Open questions remain. With more units, one idea often splits into finer ones, and it is not clear when to stop. Some units never wake, and the penalty also makes the active ones smaller than they should be. Variants such as **top-k** or **JumpReLU** autoencoders avoid that shrinking. And the part of the signal that is not rebuilt may contain exactly what you were looking for."],
  },
  {
    slug: "linear-probes", title: "Linear probes", chapter, minutes: 13, also: ["probing classifier", "probing", "representation", "concept vector", "steering vector", "diagnostic classifier", "tcav"],
    summary: "Read a fact out of a layer with a straight line, to see whether it is stored there.",
    idea: {
      what: "Linear probes are very simple models that try to read one fact from the numbers inside a network. If a straight line can do it, the fact is there and easy to use.",
      problem: "A model checks loan applications. You never told it the sex of a person. Does it know all the same? You cannot see this in its answers, but you can look for it in its layers.",
      example: {
        say: "A layer has two numbers per text. A probe should tell questions from statements. It uses the rule: first number minus second number, above 0 means question.",
        table: { head: ["Text", "Numbers", "Probe", "Right?"], rows: [["Is it raining?", "0.9, 0.2", "+0.7", "yes"], ["It is raining.", "0.1, 0.8", "−0.7", "yes"], ["Why?", "0.6, 0.4", "+0.2", "yes"], ["Go home.", "0.5, 0.3", "+0.2", "no"]] },
        then: "3 of 4 are right, which is 75%. Guessing gives 50%. With only four texts that proves nothing yet, so a real probe is tested on hundreds of new ones.",
      },
      words: [
        { term: "Layer", means: "one stage of a network. After each, the input is described by new numbers." },
        { term: "Representation", means: "these numbers together: how the network describes an input at this stage." },
        { term: "Linear", means: "it only adds up the numbers with weights. Its border is a straight line." },
        { term: "Control task", means: "a question whose answer cannot be in the network, such as the toss of a coin." },
      ],
    },
    intuition: ["A probe is like a thermometer in a pan. It does not cook, and it does not change the soup. It only tells you what is there at this spot.", "The thermometer has to be simple. If you put a clever cook in the pan instead, you would no longer know whether the taste came from the soup or from the cook."],
    picture: [
      { d: { kind: "net", layers: [{ n: 2, name: "input" }, { n: 5, name: "layer 1" }, { n: 5, name: "layer 2" }, { n: 1, name: "answer" }] }, say: "The network is finished and stays as it is. A probe is a small extra output that you fix to one of the layers." },
      { d: { kind: "bars", items: [{ t: "input", v: 0.69, tone: "neg", note: "69%" }, { t: "layer 1", v: 1, tone: "goal", note: "100%" }, { t: "layer 2", v: 1, tone: "goal", note: "100%" }] }, say: "How often a probe tells inside from outside of a ring, on the bench. The network has turned a curved border into a straight one." },
    ],
    bench: "A network has learned to tell points inside a ring from points outside. You fix a probe to one of its layers and ask it a question.",
    experiments: [
      { try: "Ask for the ring, and read from the input.", set: { asked: "ring", layer: 0, n: 50, trained: true, seed: 1 }, see: "Only 69% are right. A straight line cannot cut out a ring, although the two numbers contain everything one needs to know." },
      { try: "Read from layer 1.", set: { asked: "ring", layer: 1, n: 50, trained: true, seed: 1 }, see: "100%. Nothing has been added, but the layer has bent the plane so that a straight line is now enough. That is the work of a hidden layer." },
      { try: "Do the same with a network that was never trained.", set: { asked: "ring", layer: 1, n: 50, trained: false, seed: 1 }, see: "68%, no better than the input. So it was the training that made the ring readable, and not the layer as such." },
      { try: "Ask for the toss of a coin, with 20 points to learn from.", set: { asked: "coin", layer: 2, n: 20, trained: true, seed: 1 }, see: "80% on its own points and 52% on new ones. The coin is nowhere in the network. A probe with many numbers and few examples learns by heart, so only new points count." },
      { try: "Ask for the right half, and read from layer 2, with 200 points.", set: { asked: "right", layer: 2, n: 200, trained: true, seed: 1 }, see: "89% on new points, while the input gives 98%. The network does not need left and right for its job, and is about to lose them." },
    ],
    hood: [
      "**1. Take a finished network** and do not change it any more.",
      "**2. Send examples through it** and note the numbers in one layer.",
      "**3. Write the fact you look for next to each example**, for example question or statement.",
      "**4. Fit a straight line** from the numbers to the fact.",
      "**5. Test it on new examples.** What it gets right on its own means nothing.",
      "**6. Compare** with guessing, with the plain input, and with a control task.",
      "**7. Do it for each layer.** You see where the fact appears and where it is lost.",
      "**About the bench.** The network has two hidden layers of 12 units and learned from 160 points. The probe is a linear regression to +1 and −1.",
    ],
    maths: [
      { say: "The probe adds up the numbers of the layer with weights:", tex: "z = \\mathbf{w}\\cdot\\mathbf{h} + b", where: [["\\mathbf{h}", "the numbers of the layer, here 0.9 and 0.2"], ["\\mathbf{w}", "the weights that the probe learns, here 1 and −1"], ["z", "above 0 means yes. Here $0.9 - 0.2 = 0.7$"]] },
      { say: "What counts is how much better it is than the control task:", tex: "\\text{selectivity} = \\text{right}_{\\text{fact}} - \\text{right}_{\\text{control}}", where: [["\\text{right}_{\\text{control}}", "on the bench about 50% for the coin. The ring reaches 100 − 50 = 50 points"]] },
    ],
    code: `import numpy as np
from sklearn.linear_model import LogisticRegression

# H: numbers of one layer, one row per text. y: the fact you look for.
rng = np.random.default_rng(0)
y = rng.integers(0, 2, 400)
H = rng.normal(size=(400, 64))
H[:, :8] += 0.6 * (2 * y[:, None] - 1)        # the fact is spread over 8 numbers

probe = LogisticRegression().fit(H[:200], y[:200])
print("fact   ", probe.score(H[200:], y[200:]))

coin = rng.integers(0, 2, 400)                 # control: it cannot be in H
probe = LogisticRegression().fit(H[:200], coin[:200])
print("control", probe.score(H[200:], coin[200:]))   # about 0.5`,
    detail: {
      use: ["To test whether a model stores something it should not use, such as sex or age.", "To choose the layer from which you take embeddings.", "To watch a language model for signs of a wrong or harmful answer while it writes."],
      avoid: ["As proof that the model uses the fact. A probe shows that it is there. For use you need patching.", "Large networks as probes. They work the fact out by themselves."],
      mistakes: [
        { see: "The probe is perfect on its own examples.", fix: "Test on new ones. With more numbers than examples, any probe is perfect there." },
        { see: "The probe reaches 90%, but 90% of the texts are statements.", fix: "Always saying “statement” gives the same. Use as many of both." },
        { see: "It fails, and you conclude that the fact is not there.", fix: "It may be there in a bent form. You only know that a straight line cannot read it." },
      ],
      compare: { head: ["", "Linear probe", "Sparse autoencoder"], rows: [["You know what you look for", "yes", "no"], ["Needs labels", "yes", "no"], ["Effort", "seconds", "days"]] },
    },
    practice: ["Probes on a model that had only read lists of moves in the board game Othello could tell the state of every square. So it had built a board in its numbers, although nobody had shown it one.", "The weights of a probe are a direction. If you add this direction to the numbers of the layer, you can push a model towards the idea. This is called **steering**."],
    quiz: [
      { q: "A probe reads the sex of applicants from layer 5 with 95%. What do you know?", options: ["The model decides by sex, since it clearly stores the information", "The model stores it, but whether it uses it is still open", "The probe invented the signal from noise in layer 5 alone"], answer: 1, why: "To find out, change that direction in the layer and see whether the decisions change." },
      { q: "Why should a probe be simple?", options: ["So that what it finds is the work of the network, not its own", "Because simple models are always better than complex ones", "So the probe trains quickly enough to try on every layer"], answer: 0, why: "A large probe could work out the ring from the raw input all by itself." },
    ],
    deeper: ["Probes find what is there, and models store a lot that they never use. To test the use, remove the direction from the layer and look at the answers.", "Companies test probes as cheap guards: a line that reads one layer costs almost nothing, compared with a second model that checks every answer."],
  },
];
