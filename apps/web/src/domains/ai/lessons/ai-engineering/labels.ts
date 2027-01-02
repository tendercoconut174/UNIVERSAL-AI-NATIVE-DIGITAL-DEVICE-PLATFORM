import type { Lesson } from "../../../types.ts";

const chapter = "Learning without labels (from the data itself)";

export const LABELS: Lesson[] = [
  {
    slug: "self-supervised-learning", title: "Self-supervised learning", chapter, minutes: 13, also: ["masked language modelling", "representation learning", "pretext task", "foundation model", "unlabelled data", "bert", "linear probe"],
    summary: "Learn from data without labels by hiding a part and predicting it.",
    idea: {
      what: "Self-supervised learning is a way to train a model on data without labels. A part of each example is hidden, and the model learns to predict it from the rest.",
      problem: "Labels are expensive, because a person has to look at every example. But there are billions of sentences, photos and recordings that nobody has labelled. You want to learn from those first, so that a few labels are enough later.",
      example: {
        say: "One sentence without any label becomes several questions with known answers.",
        table: { head: ["Question", "Answer"], rows: [["the ? sat on the throne", "queen"], ["the queen ? on the throne", "sat"], ["the queen sat on the ?", "throne"]] },
        then: "Nobody had to write the answers. They were in the sentence. To fill the gaps well, the model must learn that queens and thrones belong together.",
      },
      words: [
        { term: "Pretraining", means: "the long first training on data without labels." },
        { term: "Representation", means: "the vector that a model makes of an input. Similar things should get similar vectors." },
        { term: "Encoder", means: "the part of the model that makes this vector." },
        { term: "Fine-tuning", means: "the short second training on a few labelled examples." },
      ],
    },
    intuition: [
      "Labels are expensive. Somebody has to look at each photo and type “cat”. But the world is full of puzzles that contain their own solution. Cover a word in a newspaper and guess it. To check yourself, lift your thumb.",
      "**Self-supervised learning** makes such puzzles by the billion. Nobody really cares about the puzzle. What we want is what the model must learn to solve it: a good **representation**, a way of describing things in which similar things look similar.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "hide a word", items: [{ t: "the" }, { t: "?", tone: "goal" }, { t: "sat" }, { t: "on" }, { t: "the" }, { t: "throne", tone: "neg" }] }, { name: "predict the next", items: [{ t: "the" }, { t: "queen" }, { t: "sat" }, { t: "on" }, { t: "?", tone: "goal" }] }] }, say: "Two popular puzzles. BERT learned from the first kind, GPT from the second." },
      { d: { kind: "flow", nodes: [{ t: "Lots of raw data", tone: "neg" }, { t: "Puzzle", s: "no labels needed" }, { t: "Representation", tone: "pos" }, { t: "A few labels", s: "for your real task", tone: "goal" }] }, say: "The expensive part is done once. Afterwards, many tasks need only a handful of labels." },
    ],
    bench: "Tap a word to hide it. Move the slider to let the model read more unlabelled sentences.",
    experiments: [
      { try: "Let it read only 5 sentences.", set: { step: 0, s: 0, hide: 1 }, see: "It is mostly guessing. It has never even met some of the words." },
      { try: "Let it read 600.", set: { step: 6, s: 0, hide: 1 }, see: "It now leans towards a princess, a queen, a king: words that live in palaces. It cannot know which one was hidden, because the sentence does not say. That is why the blue score never comes near 100%." },
      { try: "Watch the orange line on the way.", set: { step: 3, s: 1, hide: 1 }, see: "With one labelled word for each group, it can sort the other words into people, animals, food and cities. The labels did not get better. The representation did." },
    ],
    hood: [
      "**1. Collect raw data**, as much and as varied as possible.",
      "**2. Hide a part of each example:** a word, the next word, or a block of a picture.",
      "**3. Let the model predict it**, and correct the weights when it is wrong.",
      "**4. Repeat** over all the data. This is the expensive part, and it is done once.",
      "**5. Keep the encoder** and throw away the part that guessed.",
      "**6. Add a small layer for your real task** and train it with the few labels you have.",
      "**What makes a good question?** There must be no cheap trick. If you hide a single pixel, the model copies its neighbour and learns nothing about objects. If you hide a large block, it has to understand the scene.",
      "**About the bench.** It counts which words share a sentence. Large models use transformers, but the bargain is the same: a lot of reading, very few labels.",
    ],
    maths: [
      { say: "Split each example into a visible part and a hidden part, and learn to predict one from the other:", tex: "\\min_{\\mathbf{w}}\\ -\\log p_{\\mathbf{w}}(\\mathbf{x}_{hidden} \\mid \\mathbf{x}_{visible})", where: [["\\mathbf{x}_{hidden}", "the part that is covered"], ["\\mathbf{x}_{visible}", "the part that the model sees"], ["\\mathbf{w}", "the weights that are learned"]] },
      { say: "Then keep the encoder $f$ and put a tiny classifier on top of it for the real task:", tex: "\\hat y = \\sigma\\big(\\mathbf{v}\\cdot f(\\mathbf{x}) + b\\big)", where: [["f(\\mathbf{x})", "the vector from the encoder, which stays as it is"], ["\\mathbf{v}, b", "the few weights that are trained with labels"], ["\\sigma", "the sigmoid, which makes a chance of it"]] },
    ],
    code: "# mask 15% of the tokens and predict them (as in BERT)\nmask = torch.rand(tokens.shape) < 0.15\ninputs = tokens.masked_fill(mask, MASK_ID)\nloss = F.cross_entropy(model(inputs)[mask], tokens[mask])",
    detail: {
      use: ["You have many raw examples and few labels.", "You want one model as the start for many tasks."],
      avoid: ["A model that was pretrained on similar data already exists. Fine-tune that one.", "You have a small table with labels. Gradient boosting is quicker and usually better."],
      mistakes: [
        { see: "The model solves its question almost perfectly but is useless for your task.", fix: "The question was too easy. Hide larger parts." },
        { see: "It works on web text and fails on your documents.", fix: "Continue the pretraining for a while on your own raw data, then fine-tune." },
      ],
    },
    practice: ["Hospitals have millions of scans and few that an expert has marked. Pretrain on all of them, then fine-tune on the marked few. The same recipe works for speech in languages with little transcribed audio, and for sensor data from machines."],
    quiz: [
      { q: "Where do the correct answers come from?", options: ["From human annotators", "From the data itself"], answer: 1, why: "The hidden part is the answer." },
      { q: "A pretrained model scores badly at the puzzle but gives excellent features. Is that a problem?", options: ["No; the features are the goal, and the puzzle is only a means", "Yes; a model that fails its puzzle has learned nothing useful", "Only if the downstream task resembles the puzzle closely"], answer: 0, why: "The puzzle is only a means. You judge a representation by the tasks you use it for." },
    ],
    deeper: ["To compare two encoders, use a **linear probe**: freeze the encoder and train only a linear classifier on top. If that works, the information is there and easy to reach.", "There are three large families. Models that fill gaps or predict the next step are covered here. Contrastive learning is the next lesson. Models that predict the vector of the hidden part, not the part itself, are in the lesson on JEPA."],
  },
  {
    slug: "contrastive-learning", title: "Contrastive learning", chapter, minutes: 13, also: ["simclr", "infonce", "triplet loss", "negatives", "representation collapse", "byol", "dino", "vicreg"],
    summary: "Learn by pulling matching pairs together and pushing others apart.",
    idea: {
      what: "Contrastive learning is training a model with pairs. Two versions of the same thing must get similar vectors, and different things must get different ones.",
      problem: "You want to find photos that show the same object. Comparing pixels does not work: a dog seen from the left has other pixels than the same dog seen from the right. The model has to learn what matters and what is only light or angle, without anybody labelling photos.",
      example: {
        say: "One photo of a dog and one of a cat, each altered twice. The model has made vectors, and their similarity is a number between −1 and 1. We look at the first dog, with a temperature of 0.5.",
        table: { head: ["Compared with", "Similarity", "e^(s / 0.5)", "Share"], rows: [["the other dog", "0.8", "4.95", "0.65"], ["first cat", "0.1", "1.22", "0.16"], ["second cat", "0.2", "1.49", "0.19"]] },
        then: "The partner gets 65%. The loss is −ln 0.65 = 0.43. It falls when the dogs move closer together or the cats move further away.",
      },
      words: [
        { term: "Augmentation", means: "a changed copy: cropped, turned, recoloured." },
        { term: "Positive pair", means: "two versions of the same thing." },
        { term: "Negative", means: "any other example in the batch." },
        { term: "Collapse", means: "everything gets the same vector, and the vectors say nothing." },
      ],
    },
    intuition: [
      "Show a child two photos of the same dog, one from the front and one from behind: “same”. Then a photo of a cat: “different”. After enough of this the child knows what matters about a dog, and what is only lighting or angle.",
      "Contrastive learning plays this game without a teacher. It takes one photo and makes two versions of it: cropped, turned, recoloured. These **must** be the same thing. Any other photo is assumed to be something else.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "One photo" }, { t: "Two altered versions", tone: "neg" }, { t: "Encoder", s: "same for both" }, { t: "Pull together", tone: "goal" }], back: "and push away from all other photos" }, say: "The alterations tell the model what to ignore. Choosing them well is most of the art." },
    ],
    bench: "Twenty pictures: five photos in four versions each, as points on a ball.",
    experiments: [
      { try: "Train it.", set: { temp: 0.3, push: true, playing: true }, see: "The colours gather, and the five groups spread out over the ball as far from each other as they can. The model was never told that there are five." },
      { try: "Only pull, never push.", set: { temp: 0.3, push: false, playing: true }, see: "The versions agree perfectly, but look at the colours: cake and boat share a spot, and so do dog and tree. Nothing in the loss forbids it. In large networks, often everything ends up at a single point. This is called **collapse**." },
      { try: "Raise the temperature to 2.", set: { temp: 2, push: true, playing: true }, see: "At a high temperature all other photos push with nearly the same force. At a low one, the push comes mostly from the few that look most similar right now: the hard cases." },
    ],
    hood: [
      "**1. Take a batch of photos.**",
      "**2. Alter each one twice.** The alterations decide what the model learns to ignore.",
      "**3. Make vectors** with the same encoder, and scale them to length 1.",
      "**4. Compare every vector with every other** in the batch.",
      "**5. Ask each one to pick its partner.** This is a softmax with cross-entropy, as in classification.",
      "**6. Update the weights** and take the next batch.",
      "**Why large batches help.** More negatives make the question harder and the vectors better. SimCLR used batches of thousands of photos.",
      "**The catch.** In a large batch, some negatives show the same kind of thing. The model is then told to push two dogs apart. These are called false negatives.",
    ],
    maths: [
      { say: "Vectors are scaled to length 1, so similarity is a dot product:", tex: "s_{ij} = \\mathbf{z}_i\\cdot\\mathbf{z}_j", where: [["\\mathbf{z}_i, \\mathbf{z}_j", "two vectors of length 1"]] },
      { say: "The **InfoNCE** loss asks: among all others, can you pick out your partner?", tex: "L_i = -\\log\\frac{e^{s_{i,\\,partner}/\\tau}}{\\sum_{k\\ne i} e^{s_{ik}/\\tau}}", where: [["s_{i,\\,partner}", "similarity to the partner, 0.8 in the example"], ["\\tau", "the temperature, 0.5 in the example"], ["\\sum_{k\\ne i}", "over all others in the batch, partner included"]] },
      { say: "It is the familiar softmax and cross-entropy. The first part pulls, the second pushes:", tex: "L_i = -\\frac{s_{i,\\,partner}}{\\tau} + \\log\\sum_{k\\ne i} e^{s_{ik}/\\tau}" },
    ],
    code: "z1, z2 = encoder(augment(x)), encoder(augment(x))\nz1, z2 = F.normalize(z1, dim=-1), F.normalize(z2, dim=-1)\nlogits = z1 @ z2.T / 0.1                 # every version 1 against every version 2\nloss = F.cross_entropy(logits, torch.arange(len(x)))",
    detail: {
      use: ["Search for similar pictures, faces, products or texts.", "New classes appear all the time. You compare vectors and need no new training.", "You know pairs that belong together, such as pictures and captions, or questions and answers."],
      avoid: ["You cannot say which changes leave the meaning untouched.", "Only small batches fit into memory. Use a method without negatives."],
      mistakes: [
        { see: "All vectors are nearly the same.", fix: "Collapse. Check that the negatives really count, and lower the temperature." },
        { see: "Colours are ignored although they matter.", fix: "You used recolouring as an alteration. Remove it." },
        { see: "It finds only the very same photo.", fix: "The alterations are too weak. Crop more strongly." },
      ],
    },
    practice: ["Face unlock on a phone learned like this: photos of the same person together, all others apart. You can then add a new person without any retraining. Text search works in the same way, with questions and matching passages as pairs, and CLIP does it with pictures and captions."],
    quiz: [
      { q: "You use strong recolouring as an alteration. For which task might the features be bad?", options: ["Telling cats from dogs in ordinary colour photographs", "Telling ripe from unripe tomatoes, where colour is the signal", "Telling day scenes from night scenes in street photographs"], answer: 1, why: "You have taught the model that colour does not matter. For tomatoes, it does." },
      { q: "Loss is zero for a method without negatives, after a minute. What is the likely reason?", options: ["Collapse", "Excellent data"], answer: 0, why: "If every output is the same vector, all pairs match." },
    ],
    deeper: ["**BYOL** and **DINO** need no negatives. They learn from a slowly moving copy of themselves. They are a good choice for small batches.", "**VICReg** has a penalty for features that stop varying or copy each other. That prevents collapse directly.", "Contrastive losses balance two aims: partners close together (**alignment**), and everything spread evenly (**uniformity**). You can see both on the bench."],
  },
  {
    slug: "synthetic-data", title: "Synthetic data", chapter, minutes: 12, also: ["model collapse", "generated data", "self-instruct", "simulation", "differential privacy"],
    summary: "Training data made by a program or a model, and what can go wrong with it.",
    idea: {
      what: "Synthetic data is training data that a program or a model has made, instead of being collected from the world.",
      problem: "Real data can be rare, private or dangerous to get. Nobody wants to cause a thousand accidents to train a car. But a model that learns only from what a model wrote slowly loses everything unusual.",
      example: {
        say: "In real texts, a rare word has a share of 1%. Each new model learns from 100 words that the last one wrote. How likely is it that the word is still there?",
        table: { head: ["After", "Chance that it has survived"], rows: [["1 round", "1 − 0.99¹⁰⁰ = 63%"], ["2 rounds", "about 47%"], ["10 rounds", "about 16%"]] },
        then: "Once it is missing from a sample, the next model has never seen it and can never write it again. Adding some real data in every round brings it back.",
      },
      words: [
        { term: "Generator", means: "the program or model that makes the examples." },
        { term: "Model collapse", means: "the loss of rare things when models learn from the output of models." },
        { term: "Filter", means: "a check that lets only good examples through, such as running the tests of a program." },
      ],
    },
    intuition: [
      "Photocopy a photocopy of a photocopy. Each copy looks fine next to the last one. After twenty rounds the fine lines are gone. The rare details vanish first, the bold shapes last.",
      "Still, invented data can be very useful. A pilot learns emergencies in a simulator, because nobody wants to wait for real ones. The difference: the simulator is **checked against reality**. The photocopier is not.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Real data", tone: "neg" }, { t: "Model" }, { t: "Generated data", tone: "pos" }, { t: "Checked?", s: "run it, prove it, rate it", tone: "goal" }], back: "only what passes goes back into training" }, say: "The check is what separates useful synthetic data from an echo." },
    ],
    bench: "Thirty kinds of things, common and rare. Each generation learns only from what the previous one wrote.",
    experiments: [
      { try: "Run thirty generations on nothing but its own output.", set: { real: 0, safe: 1.1, n: 1000, playing: true }, see: "The right side empties. A small preference for the typical is enough, and models do have it, since we usually sample them at a low temperature. This is called **model collapse**." },
      { try: "Give it no preference at all.", set: { real: 0, safe: 1, n: 1000, playing: true }, see: "Much slower, but rare kinds still die now and then by pure chance, and none ever returns." },
      { try: "Mix in 10% real data each time.", set: { real: 0.1, safe: 1.1, n: 1000, playing: true }, see: "The rare kinds stay alive. The model still leans towards the common ones, but it settles and does not collapse." },
    ],
    hood: [
      "**1. Decide what is missing:** rare cases, private data, or more variety.",
      "**2. Generate many examples** with a simulator, with rules or with a language model.",
      "**3. Check each one from outside.** Run the program, verify the proof, calculate the sum. This is the step that decides.",
      "**4. Remove repetitions.** Generators like to say the same thing again.",
      "**5. Mix with real data**, and mark which is which.",
      "**6. Test on real data only.**",
      "**Where it works best.** Where checking is cheaper than writing. A model can then try a thousand times, keep the correct attempts and learn something that it could not do reliably before.",
    ],
    maths: [
      { say: "A kind with share $p$ is missed completely in $n$ samples with probability", tex: "(1-p)^n \\approx e^{-pn}", where: [["p", "the share of the rare kind, 0.01 in the example"], ["n", "the size of the sample. $e^{-1} = 0.37$, so 63% survive"]] },
      { say: "Once its count is zero, the next model gives it probability zero, and that is final:", tex: "p_{t}=0 \\ \\Rightarrow\\ p_{t+1}=0" },
      { say: "Mixing in a share $\\alpha$ of real data removes this trap:", tex: "p_{t+1} = (1-\\alpha)\\,\\hat p_t + \\alpha\\, p_{real}", where: [["\\alpha", "the share of real data"], ["\\hat p_t", "what the last model wrote"]] },
    ],
    code: "examples = []\nfor task in tasks:\n    for _ in range(20):\n        solution = model.generate(task)\n        if run_tests(solution, task.tests):      # the part that matters\n            examples.append((task, solution))\ntrain(model, dedupe(examples) + real_data)",
    detail: {
      use: ["Answers can be checked by a program: mathematics, code, formats.", "Rare or dangerous situations that a simulator can show.", "A large model writes examples for a small one."],
      avoid: ["Measuring quality. A test set must be real.", "Learning facts about the world. The generator cannot know what it was never told."],
      mistakes: [
        { see: "The model works in the simulator and fails outside.", fix: "Vary the simulator more than reality does, and add real examples." },
        { see: "All generated questions sound alike.", fix: "Give the generator different topics, roles and levels, and remove near copies." },
        { see: "Personal data turns up in the synthetic copy.", fix: "The generator has memorised it. Use differential privacy or leave out rare cases." },
      ],
    },
    practice: ["Self-driving cars train on simulated accidents. Banks share artificial transactions, so that no customer is exposed. Small language models are trained on explanations written by larger ones. In every case, keep a **test set of real data** that no generated example has touched."],
    quiz: [
      { q: "Which kind of generated data is the safest to train on?", options: ["Essays that sound good to the model that wrote them itself", "Programs that pass their tests, checked from outside the model", "Dialogues that a second model rates as fluent and natural"], answer: 1, why: "The tests bring in information from outside the model. “Sounds good” is only the model's own taste." },
      { q: "You must share patient data and make a synthetic copy. Is privacy guaranteed?", options: ["Yes; no row is real, so no patient can be recognised in it", "No; a model can repeat rare cases it has memorised from training", "Yes, as long as names and addresses are removed from every row"], answer: 1, why: "An unusual patient may be reproduced almost exactly. Guarantees need extra methods, such as differential privacy." },
    ],
    deeper: ["Does the growing amount of AI text on the web doom future models? Studies that **replace** real data in each round see collapse. Studies that let real data **accumulate** next to the synthetic data mostly do not. The practical lesson is dull and important: know where your data came from."],
  },
];
