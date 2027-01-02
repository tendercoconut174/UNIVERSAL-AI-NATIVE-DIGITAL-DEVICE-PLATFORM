import type { Lesson } from "../../../types.ts";

const chapter = "Training on many chips (GPUs and clusters)";

export const MANY: Lesson[] = [
  {
    slug: "gpu-computation", title: "GPUs (why graphics chips train models)", chapter, minutes: 14, also: ["cuda", "roofline", "memory bandwidth", "mixed precision", "simd", "cache", "tpu", "torch.compile", "flashattention", "bfloat16"],
    summary: "Why graphics chips are so fast for AI, and what slows them down.",
    idea: {
      what: "GPUs are chips that do thousands of simple calculations at the same moment. They were built for graphics, and matrix products in AI need exactly this.",
      problem: "A network needs billions of multiplications for a single answer. An ordinary processor does them a few at a time and would need months for the training. But a GPU helps only if the numbers arrive fast enough. Often it waits.",
      example: {
        say: "A chip calculates up to 1,000 billion operations per second, and its memory delivers 100 GB per second. How fast is a job?",
        table: { head: ["Job", "Operations per byte", "Memory allows", "Speed"], rows: [["add two matrices", "0.1", "10", "10, limited by memory"], ["small product", "5", "500", "500, limited by memory"], ["large product", "50", "5,000", "1,000, limited by the chip"]] },
        then: "The first job uses 1% of the chip. A faster chip would not help it at all. Only faster memory would.",
      },
      words: [
        { term: "Bandwidth", means: "how many bytes the memory can deliver per second." },
        { term: "Intensity", means: "how many operations a job does with each byte it fetches." },
        { term: "Cache", means: "small, fast memory on the chip." },
        { term: "Mixed precision", means: "calculating with 16 bits where it is safe, and with 32 where it is not." },
      ],
    },
    intuition: [
      "A processor in a laptop is a few brilliant chefs. Each can cook anything. A GPU is a hall with ten thousand assistants who can only chop, but all chop at the same time. If you have a mountain of carrots, take the hall.",
      "But somebody has to bring the carrots. Very often the assistants stand idle, because the delivery cannot keep up. In AI, **moving numbers** costs more time and energy than calculating with them.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "Multiply two numbers", v: 0.02, tone: "goal", note: "1 ×" }, { t: "Fetch from a nearby cache", v: 0.08, tone: "neg", note: "a few times more energy" }, { t: "Fetch from main memory", v: 1, tone: "pos", note: "hundreds of times more" }] }, say: "Rough energy costs. Good programs use each number many times once it has been fetched." },
      { d: { kind: "flow", nodes: [{ t: "Main memory", s: "large and slow", tone: "pos" }, { t: "Caches", s: "small and fast", tone: "neg" }, { t: "Thousands of multipliers", tone: "goal" }] }, say: "A chip is only as fast as the narrowest point of this path." },
    ],
    bench: "The bent line is the best the chip can do. The dot is your job.",
    experiments: [
      { try: "Multiply two large matrices on a GPU.", set: { chip: "gpu", job: "matmul", log: 3.5 }, see: "The dot is on the flat roof. The chip works at full speed." },
      { try: "Use the same GPU to add two matrices.", set: { chip: "gpu", job: "add", log: 3.5 }, see: "Less than 1% of the chip is in use. Each number is fetched, used once and sent back. A chip with twice the arithmetic would be no faster." },
      { try: "Multiply a matrix by a single vector.", set: { chip: "gpu", job: "matvec", log: 3.5 }, see: "Also waiting for memory. A language model that writes for one user does exactly this at each word. Remember it for the lesson on inference." },
      { try: "Press “Measure this device”.", see: "Your own processor does the same sums twice. Reading memory in a row is normally several times faster than jumping about in it. The arithmetic is identical." },
    ],
    hood: [
      "**1. The program sends a job to the GPU**, for example a matrix product.",
      "**2. The numbers travel** from the large memory into the caches.",
      "**3. Thousands of units calculate at once**, all with the same instruction.",
      "**4. The results travel back.**",
      "**5. The slower part decides.** If fetching takes longer than calculating, the units wait.",
      "**How libraries help.** They cut large matrices into tiles that fit into the cache, and use each number many times before it leaves. That is why you should call a library and not write the loops yourself.",
      "**About the bench.** The speeds are rounded and describe the best case. Real programs reach perhaps half of that.",
    ],
    maths: [
      { say: "Count the operations and the bytes a job needs. Their ratio is its **intensity**:", tex: "I = \\frac{\\text{operations}}{\\text{bytes}}", where: [["I", "0.1, 5 and 50 in the example"]] },
      { say: "The speed is limited by the chip or by the memory, whichever is lower. This is the **roofline** model:", tex: "\\text{speed} = \\min(\\text{peak},\\ I\\times\\text{bandwidth})", where: [["\\text{peak}", "the most the chip can calculate, 1,000 in the example"], ["\\text{bandwidth}", "100 in the example"]] },
      { say: "Multiplying two $n\\times n$ matrices takes $2n^3$ operations on only $3n^2$ numbers. The bigger, the better:", tex: "I = \\frac{2n^3}{12n^2} = \\frac{n}{6}", where: [["n", "the side of the matrices, with 4 bytes per number"]] },
    ],
    code: "# slow: a Python loop, one row at a time\nfor i in range(n):\n    out[i] = W @ x[i]\n\n# fast: one big product\nout = x @ W.T\n\n# half the bytes per number, often twice as fast\nwith torch.autocast(\"cuda\", dtype=torch.bfloat16):\n    loss = model(batch)",
    detail: {
      use: ["Large matrix products: training and running networks.", "Many equal calculations on different data."],
      avoid: ["Small tables and decision trees. A processor is fast enough, and nothing has to be sent.", "Programs with many different branches."],
      mistakes: [
        { see: "The GPU is used at 20%.", fix: "It waits for something. Check how data is loaded, then the batch size, then loops in Python." },
        { see: "Out of memory.", fix: "Use a smaller batch and add up gradients, or 16-bit numbers." },
        { see: "Losses become “nan” with 16 bits.", fix: "Use bfloat16. It covers a much larger range than ordinary float16." },
      ],
    },
    practice: ["If your training is slow, look at the GPU usage first. The cheapest speed-up is usually there, and not in a new GPU.", "Rented GPUs are paid by the hour, used or not. A job at 20% costs five times as much as it should."],
    quiz: [
      { q: "Your job reaches 2% of peak speed on a GPU. What would help most?", options: ["A chip with more arithmetic units to run more sums in parallel", "More work per number fetched, for example in larger batches at once", "Faster arithmetic at the same bandwidth, so units wait less"], answer: 1, why: "The dot is on the slope of the roof. Only bandwidth or intensity moves it up." },
      { q: "Why do 16-bit numbers speed up training?", options: ["They are more accurate, so fewer training steps are needed overall", "Half the bytes to move, and more multipliers fit on the chip", "They need no rounding, so gradients stay exact throughout training"], answer: 1, why: "Both the slope and the flat roof get better." },
    ],
    deeper: ["Libraries **fuse** several small steps into one, so that intermediate results never leave the chip: this is much of what `torch.compile` does. FlashAttention computes exactly the same attention as before, but in tiles that fit the cache, and is several times faster. Google's TPUs go further and pass numbers directly from one multiplier to the next in a grid."],
  },
  {
    slug: "distributed-training", title: "Data parallelism (training on many GPUs)", chapter, minutes: 14, also: ["distributed training", "data parallel", "ddp", "fsdp", "zero", "all-reduce", "multi-gpu", "gradient accumulation", "checkpointing", "diloco", "sharding"],
    summary: "Every GPU learns from its own part of the data, and then all of them share what they found.",
    idea: {
      what: "Data parallelism is a way to train one model on many GPUs. Each GPU has a copy of the model and works on its own part of the batch. Then they average their gradients and all take the same step.",
      problem: "Training a model on one GPU can take years. Ten GPUs should need a tenth of the time. But they must end up with one model and not with ten, so they have to agree after every step. This costs time too.",
      example: {
        say: "A step takes 80 seconds on one GPU. After sharing the work, the GPUs need 2 seconds to exchange their gradients.",
        table: { head: ["GPUs", "Calculating", "Talking", "Step", "Faster"], rows: [["1", "80 s", "0 s", "80 s", "1 ×"], ["8", "10 s", "2 s", "12 s", "6.7 ×"], ["80", "1 s", "2 s", "3 s", "27 ×"]] },
        then: "Calculating shrinks with every GPU, and talking does not. With 80 GPUs, two thirds of the time go into talking.",
      },
      words: [
        { term: "Batch", means: "the examples for one step. Each GPU gets a part of it." },
        { term: "All-reduce", means: "everybody sends numbers, and everybody gets the sum." },
        { term: "Sharding", means: "each GPU keeps only a part of the weights and fetches the rest when needed." },
        { term: "Efficiency", means: "how much of the hoped-for speed you really get." },
      ],
    },
    intuition: [
      "One person needs a week to mark 1,000 exams. Ten people need less than a day, if they agree on the marking scheme. That agreement takes time. With 500 people, the meeting would last longer than the marking.",
      "Training is the same. Each GPU works out a gradient from its own share of the data. Then all of them must **average** their results before anyone may take the next step.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Batch" }, { t: "Shared out", s: "one part for each GPU", tone: "neg" }, { t: "Gradients", tone: "pos" }, { t: "Average", s: "everybody talks", tone: "goal" }, { t: "Same step everywhere" }] }, say: "**Data parallelism**. All GPUs hold the same model before and after each step." },
      { d: { kind: "bars", items: [{ t: "Copy the model", v: 1, tone: "pos", note: "full memory on each GPU" }, { t: "Shard the state", v: 0.12, tone: "goal", note: "1/n on each GPU, more talking" }, { t: "Split by layers", v: 0.12, tone: "neg", note: "1/n on each GPU, some waiting" }] }, say: "If the model does not fit into one GPU, it has to be cut up as well." },
    ],
    bench: "Above: how much faster it gets. Below: a real gradient, computed in parts and averaged.",
    experiments: [
      { try: "Train a 7-billion model on 4 GPUs, each with a full copy.", set: { log: 2, billions: 7, plan: "copy", link: "centre" }, see: "Fast enough, but look at the memory: 112 GB on an 80 GB card. It cannot start." },
      { try: "Shard the state.", set: { log: 3, billions: 7, plan: "shard", link: "centre" }, see: "Now each GPU keeps an eighth. It has to fetch the other parts when it needs them, so there is more talking, and it still pays off." },
      { try: "Connect the GPUs over a home network.", set: { log: 3, billions: 7, plan: "shard", link: "home" }, see: "Eight GPUs are now **slower than one**. In large clusters, the network costs a substantial part of the money, and this is why." },
      { try: "Split the model by layers over 32 GPUs.", set: { log: 5, billions: 7, plan: "pipe", link: "centre" }, see: "There is little to send, but the last GPUs wait for the first at the start of each batch, and the first wait at the end. The efficiency falls." },
    ],
    hood: [
      "**1. Start all GPUs with the same weights.**",
      "**2. Give each one a different part of the batch.**",
      "**3. Each calculates its gradient.**",
      "**4. Average the gradients of all.** In practice they pass pieces around in a ring, so that no single GPU becomes the bottleneck.",
      "**5. All take the same step.** The copies stay equal.",
      "**6. If the model does not fit**, shard it. Each GPU keeps a part of weights, gradients and optimiser state, and fetches the other parts for a moment. This is called ZeRO or FSDP.",
      "**This is exact.** On the bench, the average of the parts and the slope from all the data agree to the last digit shown. It only gets delicate if you use the GPUs for a larger batch. Then there are fewer, bigger steps, and the learning rate must be adjusted.",
    ],
    maths: [
      { say: "The average of the parts **is** the gradient of the whole, so nothing is lost by sharing out:", tex: "\\nabla L = \\frac1n\\sum_{k=1}^{n} \\nabla L_k", where: [["n", "the number of GPUs"], ["L_k", "the loss on the part of GPU $k$"]] },
      { say: "Computing shrinks with more GPUs. Talking does not:", tex: "T(n) \\approx \\frac{T_1}{n} + \\frac{2\\,\\text{bytes}}{\\text{bandwidth}}\\cdot\\frac{n-1}{n}", where: [["T_1", "the time of one GPU, 80 s in the example"], ["\\text{bytes}", "the size of the gradient"]] },
      { say: "Training needs far more memory than the weights alone: gradients and Adam's two averages come on top. In total roughly", tex: "16 \\text{ bytes per parameter}" },
    ],
    code: "# torchrun --nproc_per_node=8 train.py\ndist.init_process_group(\"nccl\")\nmodel = FSDP(model)                      # shard weights, gradients and optimiser state\nfor batch in loader:                     # each process sees its own part\n    loss = model(batch).mean()\n    loss.backward()                      # gradients are averaged in here\n    opt.step(); opt.zero_grad()",
    detail: {
      use: ["The model fits on one GPU: plain data parallelism.", "Weights and optimiser state do not fit, but one layer does: sharding."],
      avoid: ["A single layer is too large for a GPU, or sharding talks too much. Split the model, as in the next lesson.", "Slow connections between the machines."],
      mistakes: [
        { see: "Eight GPUs are only three times as fast.", fix: "Measure the talking. Then check whether loading the data keeps up." },
        { see: "The result gets worse with more GPUs.", fix: "The batch has grown. Raise the learning rate step by step, with a warm-up." },
        { see: "Training dies after two days.", fix: "Hardware fails. Save the full state regularly, and test that you can resume." },
      ],
    },
    practice: ["With 10,000 GPUs, some hardware fails almost daily. Saving and resuming is a part of the design.", "On a single small card there is a trick for a large batch: add up the gradients of several small ones before you take the step. This is called gradient accumulation."],
    quiz: [
      { q: "You double the GPUs and training gets 1.2 times as fast. What is the most likely bottleneck?", options: ["The network", "The arithmetic units"], answer: 0, why: "If computing were the limit, it would be nearly twice as fast." },
      { q: "Why does training need so much more memory than running the same model?", options: ["The weights themselves are larger while training is running", "Gradients, optimiser state and the stored activations as well", "Each GPU keeps a full copy of the training data in memory"], answer: 1, why: "Running needs about 2 bytes per weight. Training needs about 16, plus the activations for the backward pass." },
    ],
    deeper: ["If the activations need too much memory, **checkpointing** throws most of them away and computes them again in the backward pass. This costs about a third more work.", "If the network is the bottleneck, methods such as **DiLoCo** let each site take hundreds of steps on its own and average only now and then. This makes training across distant data centres possible."],
  },
  {
    slug: "model-parallelism", title: "Model parallelism (splitting a model over GPUs)", chapter, minutes: 14, also: ["pipeline parallelism", "tensor parallelism", "megatron", "gpipe", "microbatch", "sequence parallelism", "expert parallelism", "nvlink", "infiniband"],
    summary: "Cut a model that is too large for one GPU, between its layers or inside them.",
    idea: {
      what: "Model parallelism is a way to train a model that does not fit on one GPU, by giving each GPU a part of the model. You can cut between the layers, or cut each layer itself.",
      problem: "Training a model with 70 billion weights takes about 16 bytes per weight, which is 1,120 GB. A large GPU has 80 GB. More copies do not help if not even one copy fits.",
      example: {
        say: "A small layer multiplies [1, 2] by a matrix with four columns. We cut it into two halves.",
        table: { head: ["", "Columns", "Result"], rows: [["whole", "[1, 0], [0, 1], [2, 1], [1, 3]", "[1, 2, 4, 7]"], ["GPU 1", "[1, 0], [0, 1]", "[1, 2]"], ["GPU 2", "[2, 1], [1, 3]", "[4, 7]"]] },
        then: "Each GPU stores half of the weights and does half of the work. Joined together, the result is exact. But for the next layer, both need the whole result, so they must exchange it.",
      },
      words: [
        { term: "Pipeline parallelism", means: "each GPU has some layers and passes its result on to the next." },
        { term: "Tensor parallelism", means: "each GPU has a slice of every layer." },
        { term: "Microbatch", means: "a small part of the batch, so that several GPUs of a pipeline are busy at once." },
        { term: "Bubble", means: "the time in which GPUs wait at the start and the end of a pipeline." },
      ],
    },
    intuition: ["There are two ways to share the baking of a hundred cakes. In a pipeline, one person mixes, the next one bakes and the third decorates. The decorator waits until the first cake arrives. In the other way, all three work on the same cake at the same time, each on a third of it. No one waits, but they have to talk all the time and should stand close together."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Layers 1–8", s: "GPU 1", tone: "neg" }, { t: "Layers 9–16", s: "GPU 2", tone: "pos" }, { t: "Layers 17–24", s: "GPU 3", tone: "goal" }] }, say: "Pipeline: little is sent, but the later ones wait at the start." },
      { d: { kind: "tokens", rows: [{ name: "layer 1", items: [{ t: "GPU 1", tone: "neg" }, { t: "GPU 2", tone: "pos" }, { t: "GPU 3", tone: "goal" }] }, { name: "layer 2", items: [{ t: "GPU 1", tone: "neg" }, { t: "GPU 2", tone: "pos" }, { t: "GPU 3", tone: "goal" }] }] }, say: "Tensor: all work on every layer, and exchange their pieces after each one." },
    ],
    bench: "A model with 32 layers and 6.7 billion weights, split over several GPUs. The timetable shows who works and who waits.",
    experiments: [
      { try: "Cut between the layers, with the whole batch in one piece.", set: { how: "pipe", gpus: 4, parts: 1, link: "server" }, see: "Four GPUs are no faster than one. Only one works at a time, and each is busy 25% of the time. But the model now fits: 27 GB per GPU." },
      { try: "Cut the batch into 16 parts.", set: { how: "pipe", gpus: 4, parts: 16, link: "server" }, see: "Now the GPUs overlap, and the four are 3.4 times as fast. Only the start and the end have gaps." },
      { try: "Cut inside each layer instead.", set: { how: "tensor", gpus: 4, parts: 1, link: "server" }, see: "3.7 times as fast, without any gaps. But each GPU sends 6.4 GB per step instead of 0.1 GB." },
      { try: "Do the same over an office network.", set: { how: "tensor", gpus: 4, parts: 1, link: "office" }, see: "Four GPUs are now much slower than one: 0.2 times. Over the same network, a pipeline would still be about twice as fast as one GPU." },
    ],
    hood: [
      "**Between the layers (pipeline):**",
      "**1. Give each GPU a block of layers** that takes about the same time.",
      "**2. Cut the batch into small parts** and send them through one after the other.",
      "**3. Go back in the opposite order** for the gradients.",
      "**4. Take the step** when all parts are through.",
      "**Inside the layers (tensor):**",
      "**1. Cut each large matrix into columns or rows.** Every GPU keeps one slice.",
      "**2. All calculate at the same time.**",
      "**3. Exchange the pieces**, so that everybody has the whole result again.",
      "**4. Go on with the next layer.**",
      "**How to combine them.** Tensor inside a server, where the links are fast. Pipeline between servers. Data parallelism between groups of servers.",
    ],
    maths: [
      { say: "In a pipeline, the share of time in which a GPU works:", tex: "\\frac{m}{m + p - 1}", where: [["m", "parts of the batch"], ["p", "GPUs in the pipeline. With 16 parts and 4 GPUs: 16 / 19 = 84%"]] },
      { say: "A matrix product can be cut into columns and joined without any error:", tex: "\\mathbf{x}\\,[\\,W_1\\ \\ W_2\\,] = [\\,\\mathbf{x}W_1\\ \\ \\mathbf{x}W_2\\,]", where: [["W_1, W_2", "the two halves of the matrix"]] },
      { say: "Memory per GPU for training:", tex: "\\frac{16\\,N}{p}\\ \\text{bytes}", where: [["N", "the number of weights. 16 × 6.7 billion / 4 = 27 GB"]] },
    ],
    code: `import numpy as np

x = np.array([[1, 2]])
W = np.array([[1, 0, 2, 1], [0, 1, 1, 3]])

whole = x @ W
parts = [x @ piece for piece in np.split(W, 2, axis=1)]     # one piece per GPU
print(whole, np.concatenate(parts, axis=1))                 # both [[1 2 4 7]]

def busy(gpus, parts):
    return parts / (parts + gpus - 1)

for m in (1, 4, 16):
    print(m, f"{busy(4, m):.0%}")                           # 25%, 57%, 84%`,
    detail: {
      use: ["**Tensor** inside one server with fast links between the GPUs.", "**Pipeline** between servers, where the links are slower.", "**Both**, together with data parallelism, for the largest models."],
      avoid: ["Splitting a model that fits. Data parallelism is simpler and faster.", "A pipeline with a batch too small to be cut into many parts."],
      mistakes: [
        { see: "One GPU of the pipeline is always busy, the others wait.", fix: "Its layers take longer. Move one of them to a neighbour." },
        { see: "Tensor parallelism gets slower with more GPUs.", fix: "The slices are too thin and the talking too much. Use fewer, and combine with a pipeline." },
        { see: "Batch normalisation behaves oddly.", fix: "It now sees only the small parts. Layer normalisation does not have this problem." },
      ],
    },
    practice: ["The same cuts are used for running large models. A model that needs 140 GB is served from two or four GPUs with tensor parallelism.", "You rarely write this yourself. Libraries such as Megatron, DeepSpeed and PyTorch do it, and you choose how many GPUs work in each direction."],
    quiz: [
      { q: "Eight GPUs in a pipeline get a batch in 8 parts. What share of the time do they work?", options: ["100%", "About half", "One eighth"], answer: 1, why: "8 / (8 + 8 − 1) = 53%." },
      { q: "Your GPUs are in two cities. How do you split the model?", options: ["Inside each layer, splitting every matrix across the two cities", "Between the layers, if at all, so little crosses the slow link in total", "Either way; the link speed matters only for the first batch"], answer: 1, why: "A pipeline sends little and only once per cut. Slices of a layer have to be exchanged after every layer." },
    ],
    deeper: ["In mixture-of-experts models, the **experts** can be spread over the GPUs. Each word is sent to the GPU where its expert lives. This suits such models better than cutting every matrix.", "For very long texts, the **sequence** can be cut as well: each GPU holds a part of the words, and keys and values travel in a ring. Use it when a single text no longer fits."],
  },
  {
    slug: "federated-learning", title: "Federated learning", chapter, minutes: 13, also: ["fedavg", "privacy", "differential privacy", "secure aggregation", "on-device training", "decentralised data", "non-iid"],
    summary: "Train one model with data that never leaves the hospitals or phones where it lies.",
    idea: {
      what: "Federated learning is training one shared model in many places. The model travels to the data, learns there for a while, and only the changes travel back.",
      problem: "Ten clinics want a common model. Each has too few patients, and each sees another kind of patient. But the records are private and must not leave the building. Alone, every clinic gets a model that knows only its own patients.",
      example: {
        say: "Three clinics have trained for a while and report how they would change one weight. Clinics with more patients count more.",
        table: { head: ["Clinic", "Patients", "Its change", "Patients × change"], rows: [["1", "100", "+0.4", "40"], ["2", "50", "+0.1", "5"], ["3", "50", "−0.2", "−10"]] },
        then: "The sum is 35, for 200 patients: the shared weight changes by +0.175. The server has seen three numbers and not a single patient.",
      },
      words: [
        { term: "Client", means: "a place with its own data: a clinic, a phone, a bank." },
        { term: "Round", means: "send the model out, train, collect the changes, average." },
        { term: "Local steps", means: "how long each client trains before it reports." },
        { term: "Differential privacy", means: "noise and limits that make it impossible to tell whether one person was in the data." },
      ],
    },
    intuition: ["Ten cooks in ten towns improve the same recipe. None of them wants to say who their guests are. Every month, each one sends only “a little less salt” or “bake it longer”. The changes are averaged, and everybody gets the new recipe. It becomes better than any cook could make it alone, because each has other guests."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Shared model" }, { t: "Clinics train", s: "each on its own data", tone: "neg" }, { t: "Only changes return", tone: "pos" }, { t: "Average", tone: "goal" }], back: "next round" }, say: "The data stays. The model travels." },
    ],
    bench: "Ten clinics with 20 patients each. In the first setting, each sees only its own kind of patient.",
    experiments: [
      { try: "Let them learn together for 10 rounds, 20 steps each.", set: { local: 20, alike: false, join: 10, noise: 0, rounds: 10 }, see: "The shared model is right for 89% of new patients. The clinics alone reach 81% on average, and the weakest only 72%." },
      { try: "Take only 1 step per round.", set: { local: 1, alike: false, join: 10, noise: 0, rounds: 10 }, see: "After 10 rounds, the surprise is still 0.48 bits instead of 0.36. Every round costs a trip over the network, so doing more work in each one saves time." },
      { try: "Give all clinics similar patients.", set: { local: 20, alike: true, join: 10, noise: 0, rounds: 10 }, see: "Now each clinic alone already reaches 88% on average. Working together helps most when the clinics differ." },
      { try: "Add a lot of noise to every change.", set: { local: 20, alike: false, join: 10, noise: 1, rounds: 30 }, see: "The curve shakes and stays worse. This is the price of privacy with only ten clinics. With thousands of phones, the noise averages out." },
    ],
    hood: [
      "**1. The server sends the current model** to some of the clients.",
      "**2. Each trains it** on its own data for a number of steps.",
      "**3. Each sends back the change** of the weights, not the data.",
      "**4. The server averages the changes**, weighted by the amount of data.",
      "**5. Repeat** for many rounds.",
      "**Are changes harmless?** Not entirely. From the change of a weight one can sometimes guess what was in the data. Two protections are common.",
      "**Limit and noise.** Each change is cut to a maximum size, and noise is added. This is differential privacy, and it costs some accuracy.",
      "**Secure aggregation.** The clients hide their numbers in such a way that the server can read only the sum.",
    ],
    maths: [
      { say: "The new shared weights after one round (**FedAvg**):", tex: "\\mathbf{w} \\leftarrow \\mathbf{w} + \\sum_{k} \\frac{n_k}{n}\\,\\Delta\\mathbf{w}_k", where: [["n_k", "patients in clinic $k$: 100, 50 and 50"], ["n", "all patients, 200"], ["\\Delta\\mathbf{w}_k", "the change that clinic $k$ reports"]] },
      { say: "For privacy, each change is limited and noise is added:", tex: "\\Delta\\mathbf{w}_k \\cdot \\min\\!\\Big(1, \\frac{C}{\\lVert\\Delta\\mathbf{w}_k\\rVert}\\Big) + \\mathcal{N}(0, \\sigma^2)", where: [["C", "the largest length allowed"], ["\\sigma", "the strength of the noise"]] },
      { say: "In the average of $K$ clients, the noise shrinks:", tex: "\\frac{\\sigma}{\\sqrt K}", where: [["K", "with 10,000 phones, a hundredth of the noise remains"]] },
    ],
    code: `import numpy as np

rng = np.random.default_rng(0)
truth = np.array([2.0, -1.0])

def clinic(centre, n=40):
    X = rng.normal(centre, 1, size=(n, 2))
    return X, X @ truth + rng.normal(0, 0.1, n)

clinics = [clinic(c) for c in (-2, 0, 2)]
w = np.zeros(2)
for _ in range(20):                                   # rounds
    changes, sizes = [], []
    for X, y in clinics:
        own = w.copy()
        for _ in range(5):                            # local steps
            own -= 0.05 * X.T @ (X @ own - y) / len(y)
        changes.append(own - w)                       # only this leaves the clinic
        sizes.append(len(y))
    w += np.average(changes, axis=0, weights=sizes)
print(w.round(2))                                     # close to [2, -1]`,
    detail: {
      use: ["Data must not leave its place: health, banks, phones.", "The places see different things, so that each can learn from the others."],
      avoid: ["You may collect the data. Training in one place is simpler, faster and better.", "Very large models on small devices."],
      mistakes: [
        { see: "The model jumps back and forth between rounds.", fix: "The clients drift apart. Use fewer local steps, or a penalty for moving far from the shared model." },
        { see: "It works on average, but badly for one clinic.", fix: "Let that clinic fine-tune the shared model on its own data." },
        { see: "One client spoils everything.", fix: "Limit the size of each change, and use the middle value instead of the mean." },
      ],
    },
    practice: ["Phone keyboards learn new words in this way. Hospitals use it to train on scans that they are not allowed to share.", "“The data stays here” is not yet a proof of privacy. Ask which protections are used, and how strong the noise is."],
    quiz: [
      { q: "What does the server receive in a round?", options: ["Anonymous records, stripped of names before they leave the clinic", "Changes of the weights, computed where the records already are", "Averages of each column, from which the server rebuilds the data"], answer: 1, why: "The records stay where they are." },
      { q: "All clinics have very similar patients, and plenty of them. How much does federated learning help?", options: ["A lot; pooling similar clinics always multiplies what is learned", "Only a little; each clinic alone already learns nearly the same already", "None at all, since federated learning only helps with images"], answer: 1, why: "Each clinic alone already learns nearly the same. The gain is largest when the places differ or have little data." },
    ],
    deeper: ["If the clients differ strongly, long local training pulls them apart. **FedProx** adds a penalty for moving away from the shared model, and is a good choice then.", "You can also share only a part of the model, such as the first layers, and let each client keep its own last layer. This **personalised** form fits when every place needs slightly different answers."],
  },
];
