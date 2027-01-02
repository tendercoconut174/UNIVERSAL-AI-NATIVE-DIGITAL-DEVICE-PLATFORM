import type { Lesson } from "../../../types.ts";

const chapter = "Changing a trained model";

export const CHANGING: Lesson[] = [
  {
    slug: "continual-learning", title: "Continual learning", chapter, minutes: 14, also: ["catastrophic forgetting", "ewc", "elastic weight consolidation", "replay", "rehearsal", "lifelong learning", "stability plasticity", "machine unlearning"],
    summary: "Teach a model new things without making it forget the old ones.",
    idea: {
      what: "Continual learning is training a model on one job after another, so that it learns the new one and still knows the old ones.",
      problem: "Your model sorts letters. Now it should sort parcels too, and the old letters have been deleted for privacy. You train it on parcels. It becomes good at parcels, and it can no longer sort letters.",
      example: {
        say: "One network learns three jobs, one after the other. After each it is tested on all jobs so far.",
        table: { head: ["After learning", "Job 1", "Job 2", "Job 3"], rows: [["job 1", "97%", "", ""], ["job 2", "61%", "95%", ""], ["job 3", "46%", "70%", "96%"]] },
        then: "Read down the first column: 97, 61, 46. Job 1 lost 51 points, although nobody touched it. At the end the average is (46 + 70 + 96) / 3 = 71%.",
      },
      words: [
        { term: "Catastrophic forgetting", means: "losing an old skill because new training overwrites the weights." },
        { term: "Replay", means: "mixing a few stored old examples into the new training." },
        { term: "Weight", means: "one of the numbers in a network that training changes." },
        { term: "Stability and plasticity", means: "keeping what you know, and being able to learn. More of one costs some of the other." },
      ],
    },
    intuition: ["You learn to drive, and later to cycle, and you can still drive. A network is more like a blackboard. Everything is written on the same surface, and who writes something new wipes out something old.", "Two things help. **Write the old down again** now and then. Or **protect** the parts of the board that matter most."],
    picture: [
      { d: { kind: "bars", items: [{ t: "can change", v: 0.9, tone: "pos", note: "learns fast, forgets fast" }, { t: "balance", v: 0.6, tone: "goal", note: "what we want" }, { t: "holds on", v: 0.25, tone: "neg", note: "keeps all, learns little" }] }, say: "Every method has to choose a place on this scale between change and memory." },
    ],
    bench: "One network, three jobs side by side in one map. It learns them one after the other, 90 passes each, and sees only the points of the current job.",
    experiments: [
      { try: "Learn all three without protection.", set: { keep: "nothing", seed: 1, playing: true }, see: "Each job is learned well while it is taught. But look at the record: the first column falls as soon as the second job begins. In the end job 1 is answered worse than by tossing a coin." },
      { try: "Rehearse 20 old points per job.", set: { keep: "replay", memory: 20, seed: 1, playing: true }, see: "All three jobs stay above 80%. Twenty points are enough to remind the network of the shape of the old job." },
      { try: "Only five old points.", set: { keep: "replay", memory: 5, seed: 1, playing: true }, see: "Some of it holds and some does not. Whether five points describe a job is a matter of luck." },
      { try: "Use strong springs instead of old data.", set: { keep: "anchor", hold: 3, seed: 1, playing: true }, see: "Job 1 is kept without storing a single point. But jobs 2 and 3 are learned badly, because the weights are no longer free. That is the price at the other end of the scale." },
      { try: "Loosen the springs.", set: { keep: "anchor", hold: 1, seed: 1, playing: true }, see: "The new jobs go better, and the first is lost again. Somewhere between lies the best compromise, and it is still worse than rehearsal here." },
    ],
    hood: [
      "**1. Learn job 1** as usual.",
      "**2. Keep something of it.** Either a few examples, or a note for each weight that says how much job 1 depends on it.",
      "**3. Learn job 2** with an addition to the loss: the error on the stored examples, or a spring that pulls each important weight back.",
      "**4. Test all jobs**, the old ones too.",
      "**5. Repeat for the next job.**",
      "**About the bench.** The network has two layers of 24 units. The jobs lie side by side in one plane, and the network is not told where one ends. That is a hard version of the problem. If it is told which job it faces, it can keep a separate output for each, and it forgets much less.",
    ],
    maths: [
      { say: "**Rehearsal**: add a few stored examples $M$ of the old jobs to every round:", tex: "L = L_{\\text{new}} + L_{M}", where: [["L_{\\text{new}}", "the error on the new job"], ["L_M", "the error on the stored examples of the old jobs"]] },
      { say: "**Elastic weights** (EWC): tie each weight to its old value with a spring. Important weights get strong springs:", tex: "L = L_{\\text{new}} + \\frac{\\lambda}{2}\\sum_i F_i\\,(w_i - w_i^{\\text{old}})^2", where: [["w_i^{\\text{old}}", "the value of weight $i$ after the old job"], ["F_i", "how important it was there"], ["\\lambda", "how strong all springs are"]] },
      { say: "How important a weight is follows from how strongly the old answers react to it:", tex: "F_i = \\text{mean}\\left[\\left(\\frac{\\partial \\ln p}{\\partial w_i}\\right)^2\\right]", where: [["p", "the chance that the network gave to the right answer. If it hardly reacts to $w_i$, the weight is free to change"]] },
    ],
    code: "# after job 1\nold = {n: p.detach().clone() for n, p in model.named_parameters()}\nfisher = {n: torch.zeros_like(p) for n, p in model.named_parameters()}\nfor x, y in data1:\n    model.zero_grad()\n    F.cross_entropy(model(x[None]), y[None]).backward()\n    for n, p in model.named_parameters():\n        fisher[n] += p.grad ** 2 / len(data1)\n\n# while learning job 2\nspring = sum((fisher[n] * (p - old[n]) ** 2).sum() for n, p in model.named_parameters())\nloss = F.cross_entropy(model(x2), y2) + lam / 2 * spring",
    detail: {
      use: ["If new kinds of data arrive and training from the beginning is too expensive.", "On devices that adapt to one person.", "When you fine-tune a language model and want to keep its general skills."],
      avoid: ["If you still have all the data and the time. Training again on everything is simpler and better.", "For facts that change every day. Put them into a searchable store, as in RAG."],
      mistakes: [
        { see: "The loss falls nicely, and users complain.", fix: "The loss only looks at the new job. Test the old ones after every round." },
        { see: "The new job is not learned at all.", fix: "The springs are too strong. Loosen them, or give the network more units." },
        { see: "Replay helps only some of the old jobs.", fix: "The stored examples do not cover the others. Store a few of every kind." },
      ],
      compare: { head: ["", "Needs old data", "Keeps the old", "Learns the new"], rows: [["Nothing", "no", "badly", "well"], ["Replay", "a little", "well", "well"], ["Springs (EWC)", "no", "partly", "partly"], ["An add-on such as LoRA", "no", "fully", "well"]] },
    },
    practice: ["Fine-tuning a language model on one narrow task can damage its general skills in just this way. The usual cures are the same: mix in some general examples, use a small learning rate, or leave the old weights alone and train an add-on such as LoRA. And test the old skills after each round, since the loss of the new task will not tell you."],
    quiz: [
      { q: "The loss on the new task falls nicely. Does the model still know the old one?", options: ["Yes; if it had forgotten, the loss on new data would rise", "You cannot tell without testing the old task separately", "Yes, as long as the new task is learned slowly enough"], answer: 1, why: "The loss only looks at the new data. Forgetting is invisible in it." },
      { q: "What is the drawback of very strong springs?", options: ["The network can hardly learn anything new with them in place", "They need all the old data to be stored and replayed nightly", "Strong springs make the old task itself slowly fade away"], answer: 0, why: "Holding every weight in place protects the past and blocks the future." },
    ],
    deeper: [
      "If keeping old data is not allowed, for example for privacy, a generative model can invent examples of the old job (**generative replay**). Another family grows the network: new units for new jobs, old ones frozen. And for facts that change daily, not learning at all is often best. Put them into a searchable store, as in RAG, and leave the weights alone.",
      "The opposite is wanted as well: a person demands that their data be removed. To train again without it is the clean way, and an expensive one. **Unlearning** tries to undo the effect afterwards. How to prove that something was really forgotten, and not only hidden, is an open question.",
    ],
  },
  {
    slug: "model-merging", title: "Model merging", chapter, minutes: 13, also: ["weight averaging", "model soup", "task arithmetic", "task vector", "mode connectivity", "ties", "slerp", "mergekit", "swa", "ema"],
    summary: "Average the weights of two trained models, and get one that can do both.",
    idea: {
      what: "Model merging means making one model out of several by averaging their weights, number by number. No further training is needed.",
      problem: "One team has fine-tuned a language model for law, another the same model for medicine. You want one model for both. Running two costs twice the memory, and the data of the other team is secret.",
      example: {
        say: "Three weights of the two models, and of the model from which both started:",
        table: { head: ["", "Weight 1", "Weight 2", "Weight 3"], rows: [["Start", "1.0", "0.5", "−2.0"], ["Law", "1.4", "0.5", "−2.0"], ["Medicine", "1.0", "0.5", "−1.6"], ["Merged", "1.2", "0.5", "−1.8"]] },
        then: "Each team has changed a different weight. The average, for example (1.4 + 1.0) / 2 = 1.2, contains half of each change.",
      },
      words: [
        { term: "Fine-tuning", means: "training a finished model a little further, for a special job." },
        { term: "Ensemble", means: "asking several models and averaging their answers. It is good, and costs several times the work." },
        { term: "Task vector", means: "the difference between the weights after and before fine-tuning." },
        { term: "Model soup", means: "the average of several fine-tuned versions of one model." },
      ],
    },
    intuition: ["Two editors get a copy of the same manuscript. One improves chapter 2, the other chapter 9. You can put both sets of changes into one text, because page 40 is the same page for both.", "But take two different novels with 300 pages each, and average them page by page. Both were good, and the result is nonsense."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "One model", s: "the common start" }, { t: "Two teams", s: "each trains it further", tone: "neg" }, { t: "Average the weights", tone: "pos" }, { t: "One model", s: "that can do both", tone: "goal" }] }, say: "The common start is what makes it work." },
      { d: { kind: "bars", items: [{ t: "different start", v: 0.37, tone: "pos", note: "37%" }, { t: "same start", v: 1, tone: "goal", note: "100%" }] }, say: "Right answers of the merged model on the bench. In both cases the two models themselves reach 100%." },
    ],
    bench: "Two networks learn to separate two moons. You mix their weights and see what the mixture answers at every place.",
    experiments: [
      { try: "Merge two models that started from different random weights.", set: { together: false, halves: false, mix: 0.5, seed: 1 }, see: "Both get 100%, and their average 37%, which is worse than tossing a coin. Unit 3 of A may do what unit 7 of B does. Averaged by number, the jobs are jumbled." },
      { try: "Take only 20% of B, then move the share slowly to the right.", set: { together: false, halves: false, mix: 0.2, seed: 1 }, see: "At 20% it still gets 97%. From about 40% on it breaks down, and only close to B does it recover: between two good models lies a valley. “Asking both” averages the answers instead of the weights and keeps 100%, but every question then needs two models." },
      { try: "Let both start from the same model.", set: { together: true, halves: false, mix: 0.5, seed: 1 }, see: "Now every mixture between A and B reaches 100%. The common start has already given each unit its job, and the training after that only refines it." },
      { try: "Same start, but each model learns only one side of the picture.", set: { together: true, halves: true, mix: 0.5, seed: 1 }, see: "A gets 83% and B 86%, since each has seen only half. Merged they reach 87%, a little more than either. Each brings what the other lacks, but part of it is lost in the average." },
    ],
    hood: [
      "**1. Start from one model** and copy it.",
      "**2. Fine-tune each copy** on its own data.",
      "**3. Check that they fit**: same layers, same sizes, same start.",
      "**4. Average each weight** with the weight in the same place.",
      "**5. Test the result** on all jobs, and also for the shares 30% and 70%.",
      "**6. Or add up changes**: take the start and add the task vector of each copy.",
      "**About the bench.** Each network has two layers of 10 units. The common start has practised on 40 points, and each copy then learns for 60 passes.",
    ],
    maths: [
      { say: "The mixture of two models:", tex: "\\mathbf{w} = (1-t)\\,\\mathbf{w}_A + t\\,\\mathbf{w}_B", where: [["t", "the share of model B. With 0.5 the first weight is $0.5 \\cdot 1.4 + 0.5 \\cdot 1.0 = 1.2$"]] },
      { say: "Or as changes, seen from the common start:", tex: "\\mathbf{w} = \\mathbf{w}_0 + \\alpha\\,(\\mathbf{w}_A - \\mathbf{w}_0) + \\beta\\,(\\mathbf{w}_B - \\mathbf{w}_0)", where: [["\\mathbf{w}_0", "the weights of the start"], ["\\alpha, \\beta", "how much of each change you want. With 1 and 1 both changes go in fully, with −1 a skill is taken away"]] },
    ],
    code: `import torch

def merge(start, models, shares):
    """All are state dicts with the same names and shapes."""
    out = {}
    for name, w0 in start.items():
        change = sum(s * (m[name] - w0) for m, s in zip(models, shares))
        out[name] = w0 + change
    return out

start = {"w": torch.tensor([1.0, 0.5, -2.0])}
law = {"w": torch.tensor([1.4, 0.5, -2.0])}
medicine = {"w": torch.tensor([1.0, 0.5, -1.6])}
print(merge(start, [law, medicine], [0.5, 0.5])["w"])   # 1.2, 0.5, -1.8
print(merge(start, [law, medicine], [1.0, 1.0])["w"])   # 1.4, 0.5, -1.6`,
    detail: {
      use: ["To combine fine-tuned versions of the same model.", "To average the last few states of one training, which often gives a steadier model.", "If you may not share data but may share weights."],
      avoid: ["Models with different layers or a different start.", "Two jobs that contradict each other, such as “be brief” and “explain everything”."],
      mistakes: [
        { see: "The merged model writes nonsense.", fix: "Check the start. Models from different families cannot be averaged." },
        { see: "It can do both jobs, but each worse than before.", fix: "The changes disturb each other. Try other shares, or keep only the largest changes of each model." },
        { see: "It was tested only on the two jobs.", fix: "Test general skills and safety too. Merging can weaken what fine-tuning had added." },
      ],
      compare: { head: ["", "Merging", "Ensemble", "Training on both"], rows: [["Cost per answer", "one model", "several", "one model"], ["Needs the data", "no", "no", "yes"], ["Quality", "often good", "best or near it", "good"]] },
    },
    practice: ["Averaging several fine-tuned versions of one image model gave a new record on ImageNet in 2022. The authors called it a **model soup**.", "Many of the models that people share on Hugging Face are merges. No graphics card is needed to make one, only enough memory."],
    quiz: [
      { q: "Two networks of the same size both reach 100%, but started from different random weights. What does their average do?", options: ["It also reaches 100%, since both parents solve the task fully", "It is often no better than guessing at the right answer", "It is always better than both, by averaging their strengths"], answer: 1, why: "The same unit has another job in each network. The average of two jobs is no job." },
      { q: "What is a task vector?", options: ["The weights after fine-tuning minus the weights before it started", "A list of tasks the model was fine-tuned on, in order", "The direction in weight space that training will take next"], answer: 0, why: "It is the change that a job has made. Such changes can be added and also subtracted." },
    ],
    deeper: ["Two networks with different starts can sometimes be made to fit: sort the units of one so that each stands beside its double in the other, and only then average. This is called **permutation alignment**.", "Federated learning is merging again and again: many phones train copies of one model, and a server averages them."],
  },
];
