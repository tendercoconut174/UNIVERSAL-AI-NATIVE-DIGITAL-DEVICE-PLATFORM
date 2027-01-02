import type { Lesson } from "../../../types.ts";

const chapter = "Smaller models (less memory, nearly the same skill)";

export const SMALLER: Lesson[] = [
  {
    slug: "distillation", title: "Knowledge distillation", chapter, minutes: 12, also: ["teacher student", "soft labels", "dark knowledge", "model compression", "self-distillation", "on-policy distillation"],
    summary: "Train a small model to imitate a large one.",
    idea: {
      what: "Knowledge distillation is a way to train a small model, the student, on the answers of a large one, the teacher. The student learns not only what the teacher says but also how sure it is.",
      problem: "The large model is good, but too slow and too expensive for a phone. A small model trained on the same labels stays clearly worse, because a label such as “dog” says very little. The large model knows more than its last word, and you want to pass that on.",
      example: {
        say: "A photo shows a dog that looks a bit like a wolf. The teacher's scores are 4 for dog, 2 for wolf and −1 for truck.",
        table: { head: ["Class", "Label", "Teacher, T = 1", "Teacher, T = 2"], rows: [["dog", "1", "0.88", "0.69"], ["wolf", "0", "0.12", "0.25"], ["truck", "0", "0.01", "0.06"]] },
        then: "The label treats wolf and truck as equally wrong. The teacher says that wolf is close and truck is not. A higher temperature makes this easier to see.",
      },
      words: [
        { term: "Teacher", means: "the large trained model." },
        { term: "Student", means: "the small model that imitates it." },
        { term: "Soft labels", means: "the teacher's chances for all classes, instead of one right answer." },
        { term: "Temperature", means: "a number that makes small chances more visible." },
      ],
    },
    intuition: [
      "A label says: “This is a dog.” A good teacher says: “A dog, quite sure, though it does look a bit like a wolf, and nothing like a truck.” The second sentence teaches much more.",
      "Distillation trains a small **student** on a large **teacher's** full opinion. The student picks up not only the answers but how sure to be, and what resembles what.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "dog", v: 0.86, tone: "goal", note: "label: 1, teacher: 0.86" }, { t: "wolf", v: 0.13, tone: "pos", note: "label: 0, teacher: 0.13" }, { t: "truck", v: 0.01, tone: "neg", note: "label: 0, teacher: 0.01" }] }, say: "A hard label treats wolf and truck as equally wrong. The teacher does not." },
    ],
    bench: "Two identical small students. One gets ten true labels, the other gets the teacher's opinion on unlabelled points.",
    experiments: [
      { try: "Train all three.", set: { temp: 2, playing: true }, see: "The taught student ends up close to the teacher, with about a twentieth of its parameters. Its twin guesses the border from ten points and gets it wrong in places." },
      { try: "Make the teacher very sure of itself.", set: { temp: 0.2, playing: true }, see: "At low temperature the opinions turn into plain yes or no. It still works here, since there are 120 of them, but the shades that show how close each call was are gone." },
      { try: "Soften a lot.", set: { temp: 10, playing: true }, see: "Now every opinion is close to 50 : 50. The student still leans the right way, because even a faint opinion on 120 points says a lot. Being taught beats ten hard facts over a wide range of temperatures." },
    ],
    hood: [
      "**1. Take a trained teacher.** Its weights stay fixed.",
      "**2. Collect inputs.** They need no labels, so there is no shortage of them.",
      "**3. Ask the teacher** and divide its scores by a temperature before the softmax.",
      "**4. Ask the student** the same, with the same temperature.",
      "**5. Reduce the difference** between the two. If you have true labels, let them count as well.",
      "**6. Use the student** at temperature 1.",
      "**What gets passed on.** The student cannot learn what the teacher does not know, but it does inherit the teacher's mistakes.",
    ],
    maths: [
      { say: "Soften the teacher's scores $z$ with a temperature, so that small chances become visible:", tex: "q_i = \\frac{e^{z_i/T}}{\\sum_j e^{z_j/T}}", where: [["z_i", "the teacher's score for class $i$"], ["T", "the temperature, often 2 to 5"]] },
      { say: "The student is trained to match them, and, where labels exist, those too:", tex: "L = \\alpha\\,T^2\\,\\text{CE}(q^{teacher},\\,q^{student}) + (1-\\alpha)\\,\\text{CE}(y,\\,p^{student})", where: [["\\text{CE}", "cross-entropy"], ["\\alpha", "how much the teacher counts, compared with the labels"], ["T^2", "makes up for the smaller gradients at high temperature"], ["y", "the true label"]] },
    ],
    code: "with torch.no_grad():\n    t = teacher(x) / T\ns = student(x) / T\nloss = F.kl_div(s.log_softmax(-1), t.softmax(-1), reduction=\"batchmean\") * T**2",
    detail: {
      use: ["A good large model exists, and you need a small fast one for the same task.", "Plenty of inputs without labels."],
      avoid: ["No model is good enough to be the teacher.", "The student is so small that it cannot represent the task. Soft labels do not help then."],
      mistakes: [
        { see: "The student is no better than without a teacher.", fix: "Check that the teacher sees the same input, and try other temperatures." },
        { see: "The student makes the same strange mistakes as the teacher.", fix: "It copied them. Check a sample of the teacher's answers, and let true labels count as well." },
        { see: "The licence of the teacher forbids it.", fix: "Read the terms first. Some providers do not allow their output to be used for training competing models." },
      ],
    },
    practice: ["DistilBERT kept about 97% of BERT's performance at 60% of the size.", "Many small language models are trained on texts written by larger ones. This is distillation too, with whole answers instead of chances."],
    quiz: [
      { q: "Why can soft answers beat true labels?", options: ["They are always more accurate than the true labels are", "Each one carries more information than a single label", "They are cheaper to store than one-hot label vectors"], answer: 1, why: "A label is one bit. A distribution also says how close the call was and what the alternatives are." },
      { q: "Could a student be better than its teacher?", options: ["Never; a copy cannot beat the original it copied from", "Sometimes, a little, thanks to the smoothing effect", "Often by a lot, since smaller models generalise better"], answer: 1, why: "Learning from smoothed answers acts as regularization. Repeated self-distillation has produced small gains." },
    ],
    deeper: [
      "For language models you can match the teacher's distribution at every token, or simply train on texts the teacher has written. The second needs only access to its output. Reasoning models are often distilled this way: a small model learns from the long worked solutions of a large one and becomes surprisingly good at mathematics.",
      "A student that only reads the teacher's texts never sees what to do after a mistake of its own. In **on-policy** distillation the student writes and the teacher grades each of its words. This needs access to the teacher's chances, and gives more for the same number of examples.",
    ],
  },
  {
    slug: "quantization", title: "Quantization", chapter, minutes: 13, also: ["int8", "4-bit", "gptq", "precision", "low bit", "awq", "per-channel", "zero point", "kv cache quantization", "gguf"],
    summary: "Store the weights with fewer bits, so that a model is smaller and faster.",
    idea: {
      what: "Quantization is storing the numbers of a model with fewer bits by rounding them to a coarse scale. With 4 bits instead of 16, the model needs only a quarter of the memory.",
      problem: "A model with 8 billion weights needs 16 GB at 16 bits per weight. That does not fit into most laptops, and reading so much data for each word is slow. But the exact value of a single weight hardly matters.",
      example: {
        say: "Four weights, stored with 4 bits. That gives whole numbers from −7 to 7. The largest weight is 1.4, so one mark on the ruler is 1.4 / 7 = 0.2.",
        table: { head: ["Weight", "÷ 0.2", "Stored", "Used as", "Error"], rows: [["1.40", "7.0", "7", "1.4", "0"], ["−0.53", "−2.65", "−3", "−0.6", "0.07"], ["0.31", "1.55", "2", "0.4", "0.09"], ["0.04", "0.2", "0", "0", "0.04"]] },
        then: "No weight moves by more than half a mark, which is 0.1. Stored are four small whole numbers and one scale.",
      },
      words: [
        { term: "Bit", means: "a 0 or a 1. With 4 bits you can write 16 different values, with 8 bits 256." },
        { term: "Scale", means: "the distance between two marks on the ruler." },
        { term: "Outlier", means: "a single very large weight that stretches the ruler for all the others." },
        { term: "Group", means: "32 or 64 weights that share one scale." },
      ],
    },
    intuition: [
      "You do not need to know the temperature as 21.3847 degrees. “About 21” is good enough. Networks feel the same about their weights: mostly it matters that a weight is roughly right.",
      "Quantization puts all weights on a coarse ruler. Instead of 16 bits per weight you keep 8, or 4. The model gets four times smaller, and also faster, since less has to be moved around.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[0.31, -0.87], [0.05, 0.62]], name: "weights" }, "÷ 0.3 →", { m: [[1, -3], [0, 2]], name: "stored as small integers" }, "× 0.3 →", { m: [[0.3, -0.9], [0, 0.6]], name: "used" }] }, say: "Store small integers and one scale. Multiply back when needed." },
    ],
    bench: "Above: every weight of a small trained network, before and after rounding. Below: what the network then decides.",
    experiments: [
      { try: "Go down to 4 bits.", set: { bits: 4, outlier: false, split: false }, see: "Fifteen possible values per weight, and the map has hardly changed." },
      { try: "Go to 2 bits.", set: { bits: 2, outlier: false, split: false }, see: "Only −, 0 and + are left. Nearly every weight falls to zero, no signal gets through any more, and the network answers 50 : 50 to everything." },
      { try: "At 4 bits, add one very large weight.", set: { bits: 4, outlier: true, split: false }, see: "One outlier stretches the ruler, and the ordinary weights collapse onto a few marks around zero. Large language models really do have such outliers." },
      { try: "Give each row its own ruler.", set: { bits: 4, outlier: true, split: true }, see: "Now only the outlier's own row suffers, and most of the picture comes back. Nearly all practical methods use many small rulers." },
    ],
    hood: [
      "**1. Take a group of weights**, for example 64.",
      "**2. Find the largest** in absolute terms, and divide it by the highest whole number you can store. That is the scale.",
      "**3. Divide each weight by the scale, and round.** Store the whole numbers and the one scale.",
      "**4. When calculating**, multiply back.",
      "**Why it gets faster.** The speed of a language model is limited by how quickly weights can be read from memory. Half the bits means nearly twice the speed.",
      "**Why many small rulers.** One ruler for a whole matrix is spoiled by a single large weight. So each row or each small group gets its own.",
      "**Numbers inside the calculation** can be rounded too, but they have worse outliers. Methods such as **AWQ** look at which weights meet large values and treat those with more care. The key-value cache can be rounded as well, which matters more than the weights for long texts.",
    ],
    maths: [
      { say: "With $b$ bits the ruler has $2^{b-1}-1$ marks on each side of zero:", tex: "s = \\frac{\\max|w|}{2^{b-1}-1}", where: [["b", "number of bits. For 4 bits: $2^3-1 = 7$"], ["s", "the scale. In the example: 1.4 / 7 = 0.2"]] },
      { say: "Round to the nearest mark:", tex: "q = \\text{round}(w/s), \\qquad \\hat w = s\\,q", where: [["q", "the stored whole number"], ["\\hat w", "the weight as it is used"]] },
      { say: "No weight moves by more than half a mark. Each bit you remove doubles that:", tex: "|w-\\hat w| \\le s/2", where: [["s/2", "half a mark. In the example: 0.1"]] },
      { say: "If the values do not lie evenly around zero, shift the ruler by a **zero point** $z$:", tex: "q = \\text{round}\\!\\left(\\frac{w}{s}\\right) + z, \\qquad \\hat w = s\\,(q - z)", where: [["z", "the whole number that stands for zero"]] },
    ],
    code: "scale = w.abs().max() / 7                      # 4 bits: -7 ... 7\nq = torch.clamp(torch.round(w / scale), -7, 7).to(torch.int8)\nw_hat = q * scale",
    detail: {
      use: ["Running a model on a laptop or phone: 4 bits.", "Saving costs on servers: 8 bits, practically without loss.", "Fine-tuning a large model on one card, together with LoRA."],
      avoid: ["Fewer than 4 bits, unless the model was trained for it.", "Ordinary training with rounded weights. The small steps of learning vanish in the rounding."],
      mistakes: [
        { see: "The small version is clearly worse at mathematics or rare languages.", fix: "These suffer first. Test your own task, not only general ones, and take 5, 6 or 8 bits if needed." },
        { see: "The file is a quarter of the size, but the memory in use is not.", fix: "The key-value cache comes on top and is usually not rounded." },
        { see: "It became smaller but not faster.", fix: "The hardware or library has no fast path for this format. Choose one that it supports." },
      ],
    },
    practice: ["Files for local use have names such as “Q4_K_M”: 4 bits, in groups, with a few important parts kept at higher precision.", "As a rule of thumb, 8 bits cost practically nothing, 4 bits cost a little, and below that quality drops quickly."],
    quiz: [
      { q: "A model with 8 billion weights is stored in 4 bits. How big is it?", options: ["32 GB", "8 GB", "4 GB"], answer: 2, why: "8 billion × 4 bits = 32 billion bits = 4 billion bytes." },
      { q: "Which is hurt more by rounding to 4 bits?", options: ["A small model with 1 billion weights, with less redundancy", "A large one with 100 billion weights, with more to lose", "Both equally, since rounding error per weight is the same"], answer: 0, why: "Large models have more redundancy, so errors average out better." },
    ],
    deeper: ["Rounding each weight on its own is not the best you can do. **GPTQ** rounds weights one after another and adjusts the remaining ones to make up for the error made so far. **Quantization-aware training** goes further: it rounds in the forward pass during training and pretends in the backward pass that it did not (the straight-through estimator), so the network learns to live with its ruler."],
  },
];
