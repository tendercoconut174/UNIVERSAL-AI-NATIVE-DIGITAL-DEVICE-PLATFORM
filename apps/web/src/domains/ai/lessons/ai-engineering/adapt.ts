import type { Lesson } from "../../../types.ts";

const chapter = "Cheaper models (adapt and cut)";

export const ADAPT: Lesson[] = [
  {
    slug: "lora", title: "LoRA and QLoRA", chapter, minutes: 14, also: ["low-rank adaptation", "peft", "adapter", "qlora", "parameter-efficient fine-tuning", "dora", "rank"],
    summary: "Adapt a large model cheaply by training a small add-on.",
    idea: {
      what: "LoRA is a way to fine-tune a large model without changing its weights. A small add-on is trained beside each large matrix, and only the add-on learns.",
      problem: "Fine-tuning a model with 70 billion weights in the usual way needs over 1,000 GB of memory, because gradients and optimiser state are kept for every weight. And every customer would need a complete copy of the model.",
      example: {
        say: "A matrix has 4,096 rows and 4,096 columns. The add-on consists of two thin matrices with rank 16.",
        table: { head: ["", "Size", "Numbers to train"], rows: [["full matrix", "4,096 × 4,096", "16.8 million"], ["thin matrix B", "4,096 × 16", "65,536"], ["thin matrix A", "16 × 4,096", "65,536"]] },
        then: "Together the add-on has 131,072 numbers, less than 1% of the matrix. Multiplied with each other, the two thin matrices give a full 4,096 × 4,096 correction.",
      },
      words: [
        { term: "Rank", means: "how many independent directions the correction may have. Short: $r$." },
        { term: "Adapter", means: "the trained add-on, a small file of its own." },
        { term: "Frozen", means: "not changed during training." },
        { term: "QLoRA", means: "LoRA with a base model that is stored in 4 bits." },
      ],
    },
    intuition: [
      "You want to adapt a thick book for a new audience. You could reprint it. Or you add a slim leaflet: “wherever it says X, think Y”. The book stays untouched, and you can swap leaflets.",
      "LoRA is the leaflet. The large weight matrix is frozen. Beside it, we train two very thin matrices whose product is a small correction. It works because the change that fine-tuning needs is usually **simple**, even when the matrix is huge.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[1], [2], [-1]], name: "B: 3 × 1" }, "×", { m: [[1, 0, 2, -1]], name: "A: 1 × 4" }, "=", { m: [[1, 0, 2, -1], [2, 0, 4, -2], [-1, 0, -2, 1]], name: "a full 3 × 4 change" }] }, say: "Seven numbers describe twelve. At 4,096 × 4,096 with rank 16, it is 131 thousand in place of 17 million." },
    ],
    bench: "Left: a change to a 24 × 24 weight matrix that we would like to make. Middle: the best a given rank can do.",
    experiments: [
      { try: "The change has 3 directions. Allow rank 1.", set: { r: 1, ideas: 3 }, see: "One row pattern and one column pattern. It gets the rough look, and the third picture shows what is missing." },
      { try: "Raise it to 3.", set: { r: 3, ideas: 3 }, see: "Nearly everything is captured with a quarter of the numbers. Beyond this, the curve goes flat: only noise is left." },
      { try: "Now ask for a change with 12 directions, at rank 3.", set: { r: 3, ideas: 12 }, see: "Too much is lost. If you want to teach a model something truly new, such as another language, a small rank may not be enough." },
      { try: "Look at the memory for 70 billion weights.", set: { r: 8, ideas: 3, base: "70" }, see: "Full tuning needs over a terabyte. With LoRA it is 140 GB, almost all of it the frozen model. **QLoRA** keeps that frozen part in 4 bits, and a single large GPU is enough." },
    ],
    hood: [
      "**1. Load the base model and freeze it.** For QLoRA, load it in 4 bits.",
      "**2. Add two thin matrices** beside the large ones that you want to adapt, usually those of the attention.",
      "**3. Set B to zero**, so that nothing changes at the start.",
      "**4. Train only A and B** with your examples.",
      "**5. Save them.** The file has some megabytes.",
      "**6. Use it.** Keep the adapter separate to swap it, or add it into the large matrix, so that nothing gets slower.",
      "**Why so little is enough.** The change that fine-tuning needs is usually simple, even if the matrix is huge. You can see it on the bench: a change with three directions needs rank 3, and not more.",
      "**About the bench.** It calculates the best possible correction directly. Real LoRA has to find it by training, and may stay a little behind.",
    ],
    maths: [
      { say: "The frozen matrix $W$ gets a correction of rank $r$:", tex: "W' = W + \\frac{\\alpha}{r}\\,BA, \\qquad B\\in\\mathbb{R}^{m\\times r},\\ A\\in\\mathbb{R}^{r\\times n}", where: [["B, A", "the two thin matrices"], ["\\alpha", "a fixed number that sets the strength"], ["r", "the rank, 16 in the example"]] },
      { say: "Numbers to train, compared with the full matrix:", tex: "r\\,(m+n) \\ \\ll\\ m\\,n", where: [["m, n", "rows and columns. 16 × (4,096 + 4,096) = 131,072"]] },
      { say: "$B$ starts at zero, so at the beginning the model behaves exactly as before:", tex: "B = 0 \\ \\Rightarrow\\ W' = W" },
    ],
    code: "from peft import LoraConfig, get_peft_model\n\nconfig = LoraConfig(r=16, lora_alpha=32, target_modules=[\"q_proj\", \"v_proj\"])\nmodel = get_peft_model(base_model, config)\nmodel.print_trainable_parameters()      # well under 1% of all weights",
    detail: {
      use: ["Small and medium amounts of examples.", "Many versions of one model, one for each customer or style.", "QLoRA when the model hardly fits on your card."],
      avoid: ["A new language or a very different field with a lot of data. Full training wins there.", "Teaching facts. Use RAG for that."],
      mistakes: [
        { see: "The adapter hardly changes anything.", fix: "Raise the learning rate. LoRA usually needs a higher one than full fine-tuning. Then adapt more layers." },
        { see: "It repeats the training examples.", fix: "Too many passes or too large a rank for so little data." },
        { see: "It behaves differently after merging into a 4-bit model.", fix: "Rounding spoils the small correction. Merge into the 16-bit model and round afterwards." },
      ],
    },
    practice: ["A provider can keep one large model in memory and use a different adapter for every customer.", "Image generators use adapters for styles. People share thousands of small files for one base model."],
    quiz: [
      { q: "A matrix is 1,000 × 1,000. How many numbers does a rank-8 LoRA train?", options: ["8,000", "16,000", "1,000,000"], answer: 1, why: "8 × (1,000 + 1,000) = 16,000." },
      { q: "Is a model slower with LoRA when it is used?", options: ["Yes, always; the extra matrices run on every single request", "Not if you add $BA$ into $W$ once, after training has finished", "Only for the first token, after which the merged weights are cached"], answer: 1, why: "After merging, it is an ordinary matrix of the original size." },
    ],
    deeper: ["Which layers to adapt, and how large the rank and the learning rate should be, matters more than the exact variant. **DoRA** separates length and direction of the weights and often gives slightly better results. For small and medium datasets, a well-set LoRA matches full fine-tuning in many tests. For very large ones, full tuning wins."],
  },
  {
    slug: "model-compression", title: "Pruning (cutting weights away)", chapter, minutes: 13, also: ["model compression", "sparsity", "lottery ticket", "structured pruning", "magnitude pruning", "low-rank factorisation", "sparse"],
    summary: "Make a trained model smaller by removing what it hardly needs.",
    idea: {
      what: "Pruning is making a trained network smaller by removing weights that hardly matter. What remains is trained a little more, so that it makes up for the loss.",
      problem: "A trained network is larger than it has to be. Many of its weights are close to zero and change almost nothing. But they take up memory, and every one is multiplied each time.",
      example: {
        say: "Six weights of a neuron. We set all that are smaller than 0.1 to zero. The inputs are all 1.",
        table: { head: ["", "Weights", "Sum"], rows: [["trained", "0.9, 0.02, −0.7, −0.05, 0.6, 0.04", "0.81"], ["smallest half removed", "0.9, 0, −0.7, 0, 0.6, 0", "0.80"], ["largest half removed", "0, 0.02, 0, −0.05, 0, 0.04", "0.01"]] },
        then: "Without the three smallest, the result is nearly the same. Without the three largest, nothing is left. So it matters which ones you cut.",
      },
      words: [
        { term: "Sparsity", means: "the share of weights that are zero." },
        { term: "Unstructured", means: "single weights are removed, scattered everywhere." },
        { term: "Structured", means: "whole neurons, heads or layers are removed, so that the matrices really shrink." },
        { term: "Fine-tuning", means: "the short training after the cut." },
      ],
    },
    intuition: [
      "A baby's brain has far more connections than an adult's. The unused ones disappear, and the brain works better for it. A trained network has many connections that hardly matter, too. You can cut them.",
      "This lesson puts the whole toolbox together. You can **prune** (fewer weights), **quantize** (fewer bits per weight), **distil** (a smaller network learns from a larger one) and **factorise** (one big matrix becomes two thin ones). They can be combined.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[0.9, 0.02, -0.7], [-0.05, 0.8, 0.01], [0.6, -0.03, 0.04]], name: "trained" }, "→", { m: [[0.9, 0, -0.7], [0, 0.8, 0], [0.6, 0, 0]], name: "pruned" }] }, say: "Cut what is close to zero. Then let the rest adapt." },
      { d: { kind: "flow", nodes: [{ t: "Prune", s: "½ of the weights", tone: "pos" }, { t: "Quantize", s: "¼ of the bits", tone: "neg" }, { t: "Together", s: "about ⅛ of the size", tone: "goal" }] }, say: "Savings multiply. So do the risks: measure after each step." },
    ],
    bench: "A trained network with 130 connections. Cut some, and see what it still knows.",
    experiments: [
      { try: "Cut the smallest 30%.", set: { cut: 0.3, how: "small", again: false }, see: "Hardly any difference. These connections were just there." },
      { try: "Cut the same number at random.", set: { cut: 0.3, how: "random", again: false }, see: "Clearly worse. It does matter which ones you cut." },
      { try: "Cut the smallest 70%.", set: { cut: 0.7, how: "small", again: false }, see: "Now it hurts. The dot has fallen off the cliff." },
      { try: "Cut 70%, then train a little more.", set: { cut: 0.7, how: "small", again: true }, see: "Most of it comes back, with 39 of 130 connections. The large network was needed to **find** the solution, not to hold it." },
    ],
    hood: [
      "**1. Measure the trained network** on your test data. This is the value to keep.",
      "**2. Rank the weights** by size, or by how much the loss rises without them.",
      "**3. Set the lowest ones to zero**, for example a fifth of them.",
      "**4. Train a little more**, with the zeros fixed.",
      "**5. Measure again**, and repeat steps 2 to 4 until the quality falls.",
      "**6. Remove whole parts** if you want speed. Neurons or heads whose weights are nearly all zero can go.",
      "**Zeros alone do not make anything faster.** A GPU multiplies by zero as fast as by any other number. Only smaller matrices, or special hardware for scattered zeros, save time.",
    ],
    maths: [
      { say: "Keep a weight only if it is large enough. Choose the limit $t$ so that the desired share is cut:", tex: "\\hat w = \\begin{cases} w & |w| \\ge t \\\\ 0 & |w| < t \\end{cases}", where: [["t", "the limit, 0.1 in the example"], ["\\hat w", "the weight after pruning"]] },
      { say: "Size after combining the methods:", tex: "\\text{bytes} = N\\,(1-\\text{pruned share})\\times\\frac{\\text{bits}}{8}", where: [["N", "the number of weights"]] },
      { say: "In practice a little more, because you must also store **where** the remaining weights are.", tex: "+\\ \\text{positions}" },
    ],
    code: "import torch.nn.utils.prune as prune\n\nfor layer in model.modules():\n    if isinstance(layer, nn.Linear):\n        prune.l1_unstructured(layer, \"weight\", amount=0.5)\nfinetune(model)                             # let the rest adapt\nfor layer in model.modules():\n    if isinstance(layer, nn.Linear):\n        prune.remove(layer, \"weight\")       # make it permanent",
    detail: {
      use: ["Structured pruning when a network must run faster on a given device.", "After quantization, if it is still too large."],
      avoid: ["A smaller model with good enough quality already exists. Take that.", "Language models as a first step. Quantization is easier and saves more there."],
      mistakes: [
        { see: "90% zeros, and not faster.", fix: "The zeros are still multiplied. Remove whole rows, heads or layers." },
        { see: "The quality falls suddenly.", fix: "You cut too much at once. Cut in small steps, with training in between." },
        { see: "Good on average, bad for rare cases.", fix: "Rare cases suffer first. Measure them separately." },
      ],
    },
    practice: ["A sensible order for a product: start with a smaller pretrained model. Quantize it, since that is easy and nearly free. Distil if you have a lot of traffic on a narrow task. Prune whole layers or units last.", "After each step, run your own evaluation."],
    quiz: [
      { q: "You set 90% of the weights to zero, scattered everywhere, and the model is not faster. Why?", options: ["The zeros are still multiplied by ordinary matrix code as before", "The pruning failed, and the weights quietly grew back during use", "90% zeros is not enough; speed only comes beyond 99% sparsity"], answer: 0, why: "Ordinary matrix code does not skip zeros. Remove whole rows and columns, or use sparse kernels." },
      { q: "Pruned to half and quantized from 16 to 4 bits. About how much smaller is it?", options: ["2 times", "6 times", "8 times"], answer: 2, why: "2 × 4 = 8, minus a little for storing positions." },
    ],
    deeper: ["The **lottery ticket** hypothesis says that a large untrained network contains a small one that would do just as well if it were trained alone from the same start. You only find out which one after training the large one. So large networks may learn well because they contain many such tickets.", "Another way to save is **factorisation**: one large matrix becomes the product of two thin ones, as in LoRA. It suits layers whose weights follow a few strong directions."],
  },
];
