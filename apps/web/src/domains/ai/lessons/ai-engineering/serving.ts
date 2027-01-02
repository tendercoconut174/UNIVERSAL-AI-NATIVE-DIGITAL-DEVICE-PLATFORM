import type { Lesson } from "../../../types.ts";

const chapter = "Serving (running a model for many people)";

export const SERVING: Lesson[] = [
  {
    slug: "inference-optimization", title: "KV cache (why writing stays fast)", chapter, minutes: 14, also: ["inference", "inference optimization", "key-value cache", "prefix caching", "prompt caching", "latency", "throughput", "serving", "time to first token", "vllm", "sglang"],
    summary: "How a language model remembers its own calculations, and what decides its speed.",
    idea: {
      what: "A KV cache is a store in which a language model keeps the keys and values of all words it has already read. For each new word it calculates only that word and looks up the rest.",
      problem: "A transformer looks at all earlier words before it writes the next one. If it calculated them again each time, the 1,000th word would cost a thousand times as much as the first. Chatbots would be too slow and far too expensive.",
      example: {
        say: "A prompt has 3 words, and the model writes 4 more. How many words are calculated in each step?",
        table: { head: ["Step", "Without a cache", "With a cache"], rows: [["1st new word", "3", "3"], ["2nd", "4", "1"], ["3rd", "5", "1"], ["4th", "6", "1"], ["together", "18", "6"]] },
        then: "For 7 words the saving is a factor of 3. For 1,000 words it is several hundred.",
      },
      words: [
        { term: "Key and value", means: "the two vectors that attention needs from every earlier word." },
        { term: "Inference", means: "using a trained model, in contrast to training it." },
        { term: "Time to first word", means: "how long it takes until the answer begins." },
        { term: "Bandwidth", means: "how many bytes per second the memory delivers." },
      ],
    },
    intuition: [
      "Imagine you had to re-read the entire letter from the beginning before writing each new word. That is how a transformer works if you program it naively. Taking notes fixes it: remember what you worked out about the earlier words.",
      "The second trick is a bus. For each new word, all the weights must be fetched from memory. This costs the same for one passenger as for fifty. So let fifty people ride together.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Prompt", s: "read in one go", tone: "neg" }, { t: "Cache", s: "keys and values of all words" }, { t: "Next word", tone: "goal" }], back: "add its key and value to the cache" }, say: "Reading the prompt is limited by arithmetic. Writing is limited by memory speed." },
    ],
    bench: "An 8-billion model on a GPU with 80 GB. The numbers follow from the formulas above.",
    experiments: [
      { try: "Write without a cache.", set: { cache: false, batch: 8, context: 2000, small: false, at: 0, playing: true }, see: "Orange everywhere: each step works through the entire text again. The work grows with the square of the length." },
      { try: "Switch the cache on.", set: { cache: true, batch: 8, context: 2000, small: false, at: 0, playing: true }, see: "After the first step only one word is new. Compare the speeds, too." },
      { try: "Serve 256 users at once.", set: { cache: true, batch: 256, context: 1000, small: false, at: 6, playing: false }, see: "Each user gets fewer tokens per second, and still more than anyone can read. All together get many times more. That makes chatbots affordable." },
      { try: "Give 32 users long conversations.", set: { cache: true, batch: 32, context: 20000, small: false, at: 6, playing: false }, see: "The caches need more memory than the model itself, and they no longer fit. Long contexts are expensive because of this, not because of the arithmetic." },
    ],
    hood: [
      "**1. Read the whole prompt at once.** All words are calculated side by side, and their keys and values are stored.",
      "**2. Write the first word.**",
      "**3. Calculate only the new word.** Its query is compared with all stored keys.",
      "**4. Store its key and value too.**",
      "**5. Repeat** until the answer is complete, then free the memory.",
      "**What limits the speed.** For each word, all weights must be read from memory once. For a single user, reading takes much longer than calculating. So the speed is the bandwidth divided by the size of the weights.",
      "**What limits the number of users.** The weights are shared, but every user has a cache of their own. With long conversations, the caches need more memory than the model.",
      "**Shared beginnings.** If many requests start with the same long instruction, its cache is calculated once and shared. That is why providers charge less for repeated prompts.",
    ],
    maths: [
      { say: "To write one word, all the weights are read once. For a single user, this is the limit:", tex: "\\text{tokens per second} \\le \\frac{\\text{memory bandwidth}}{\\text{size of the weights}}", where: [["\\text{size of the weights}", "for 8 billion weights with 2 bytes: 16 GB. At 1,600 GB/s that gives 100 words per second"]] },
      { say: "With $b$ users per step, the weights are shared, but every user brings a cache:", tex: "t_{step} \\approx \\frac{\\text{weights} + b\\cdot\\text{cache}}{\\text{bandwidth}}", where: [["b", "users in the same step"], ["\\text{cache}", "keys and values of one user"]] },
      { say: "The cache holds two vectors for each token in every layer:", tex: "\\text{cache} = 2 \\times \\text{layers} \\times \\text{width}_{kv} \\times \\text{tokens} \\times \\text{bytes}", where: [["2", "one key and one value"], ["\\text{width}_{kv}", "numbers per key, over all heads"]] },
    ],
    code: "past = None\nfor _ in range(200):\n    out = model(next_token, past_key_values=past, use_cache=True)\n    past = out.past_key_values                 # only one new row of keys and values\n    next_token = out.logits[:, -1].argmax(-1, keepdim=True)",
    detail: {
      use: ["Always, when a language model writes text. Every library does it by default.", "Shared beginnings, when many requests use the same instruction or document."],
      avoid: ["During training, when all words are known and calculated together.", "Keeping the caches of people who left long ago. They fill the memory. Store them elsewhere or calculate them again."],
      mistakes: [
        { see: "Out of memory after some minutes.", fix: "The caches grow with the conversations. Limit the length, or use fewer users per GPU." },
        { see: "Repeated prompts are not cheaper.", fix: "The beginning must be exactly the same. Put the date and the name of the user at the end." },
        { see: "The first word takes very long.", fix: "The prompt is long. Shorten it, or share its cache." },
      ],
    },
    practice: ["Two numbers matter to users: how long until the first word appears, and how fast the rest follows.", "Ready-made servers such as vLLM or SGLang do all of this. Do not write your own."],
    quiz: [
      { q: "A model has 14 GB of weights and memory delivers 700 GB/s. How many tokens per second can one user get at most?", options: ["50", "500", "9,800"], answer: 0, why: "700 / 14 = 50." },
      { q: "Which change speeds up writing for one user the most?", options: ["A chip with twice the arithmetic", "Weights in 4 bits, not 16"], answer: 1, why: "Writing waits for memory. A quarter of the bytes means up to four times the speed." },
    ],
    deeper: ["The cache itself can be made smaller. Heads can share keys and values, as in the lesson on efficient attention, or the numbers can be stored with 8 bits or fewer. Both help most with long texts.", "Reading and writing load a chip differently. Large services use separate GPUs for the two (**disaggregated serving**), so that a long prompt does not slow down everybody who is just being answered."],
  },
  {
    slug: "continuous-batching", title: "Continuous batching", chapter, minutes: 12, also: ["dynamic batching", "in-flight batching", "static batching", "throughput", "paged attention", "scheduler", "vllm", "chunked prefill"],
    summary: "Let a new request in as soon as an old one is finished, instead of waiting for the whole group.",
    idea: {
      what: "Continuous batching is a way to serve many requests together. The group is made up anew at every step: finished answers leave at once, and waiting requests take their places.",
      problem: "A GPU can write one word for fifty people nearly as fast as for one. So you answer people in groups. But one wants a single word and another a whole essay. If the group stays together, forty-nine finished people keep their places until the essay is done, and a queue forms at the door.",
      example: {
        say: "There are 2 places. Four requests need 5, 1, 1 and 3 words.",
        table: { head: ["", "Place 1", "Place 2", "Steps", "In use"], rows: [["fixed groups", "5, then 1", "1, then 3", "5 + 3 = 8", "10 of 16"], ["continuous", "5", "1, 1, 3", "5", "10 of 10"]] },
        then: "The same work on the same machine is done in 5 steps instead of 8, because no place stays empty.",
      },
      words: [
        { term: "Batch", means: "the requests that are calculated together in one step." },
        { term: "Static batch", means: "a group that starts and ends together." },
        { term: "Throughput", means: "how many words the server writes per second for all users together." },
        { term: "Latency", means: "how long one user waits." },
      ],
    },
    intuition: ["A ski lift takes whoever is next, seat by seat. Nobody has to wait until the whole group from the last ride has reached the bottom again. A bus tour is the opposite: it leaves together, and everybody waits for the last person to come back from lunch."],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "fixed, place 1", items: [{ t: "A", tone: "neg" }, { t: "A", tone: "neg" }, { t: "A", tone: "neg" }, { t: "C", tone: "goal" }] }, { name: "fixed, place 2", items: [{ t: "B", tone: "pos" }, { t: "empty" }, { t: "empty" }, { t: "D", tone: "neg" }] }, { name: "open, place 1", items: [{ t: "A", tone: "neg" }, { t: "A", tone: "neg" }, { t: "A", tone: "neg" }] }, { name: "open, place 2", items: [{ t: "B", tone: "pos" }, { t: "C", tone: "goal" }, { t: "D", tone: "neg" }] }] }, say: "Each box is one step. With fixed groups, B is done after one step and its place stays empty." },
    ],
    bench: "Sixty requests arrive one after the other. Each needs a different number of words. Watch the places.",
    experiments: [
      { try: "Keep fixed groups, with answers of very different length.", set: { open: false, places: 4, mixed: true, every: 2.4 }, see: "The places are in use only 46% of the time. On average, a request waits 149 steps, because the queue grows and grows." },
      { try: "Let new requests in at every step.", set: { open: true, places: 4, mixed: true, every: 2.4 }, see: "95% in use. The wait falls to 28 steps, and all is done after 190 steps instead of 388. The machine is the same." },
      { try: "Give all answers the same length, with fixed groups.", set: { open: false, places: 4, mixed: false, every: 2.4 }, see: "Now fixed groups are fine: 94% in use. The gain comes only from answers of different length." },
      { try: "Double the places.", set: { open: true, places: 8, mixed: true, every: 2.4 }, see: "Practically nobody waits any more, but the places are used only 63% of the time. A short wait costs empty places. You cannot have both at their best." },
    ],
    hood: [
      "**1. New requests go into a queue.**",
      "**2. Before each step, look for free places** and for enough memory for another cache.",
      "**3. Let requests in.** Their prompt is read, which takes one longer step.",
      "**4. Calculate one step** for all requests on board. Each gets one word.",
      "**5. Whoever is finished leaves**, and the memory is freed.",
      "**6. Repeat.**",
      "**Memory in pages.** Nobody knows beforehand how long an answer will be. So the cache is handed out in small pages, as an operating system does with memory. Without this, large pieces would be reserved and never used.",
      "**Long prompts.** Reading a prompt of 50,000 words would stop all others for a moment. So it is cut into pieces that are read between the steps of the others.",
    ],
    maths: [
      { say: "In a fixed group, everybody stays as long as the longest:", tex: "\\text{in use} = \\frac{\\sum_i l_i}{b\\cdot \\max_i l_i}", where: [["l_i", "words of request $i$"], ["b", "places. For the first group of the example: 6 / (2 × 5) = 60%"]] },
      { say: "The queue stays short only if less work arrives than can be done:", tex: "\\frac{\\bar l}{a} < b\\cdot\\text{in use}", where: [["\\bar l", "words per request, 12 on the bench"], ["a", "steps between two requests, 2.4. So 5 words arrive per step, and with 4 places the queue must grow"]] },
    ],
    code: `from collections import deque

def serve(lengths, places, continuous):
    queue, seats, steps = deque(lengths), [], 0
    while queue or seats:
        if continuous or not seats:
            while queue and len(seats) < places:
                seats.append(queue.popleft())
        seats = [left - 1 for left in seats if left > 1]     # one word each
        steps += 1
    return steps

print(serve([5, 1, 1, 3], places=2, continuous=False))       # 8
print(serve([5, 1, 1, 3], places=2, continuous=True))        # 5`,
    detail: {
      use: ["Language models with many users and answers of different length.", "One server for chat and for long texts."],
      avoid: ["Models that always do the same work, such as sorting pictures. Fixed groups with a short waiting time are simpler.", "Work at night without anybody waiting. Sort by length and use large groups."],
      mistakes: [
        { see: "Everybody gets slower at busy times.", fix: "Too many are on board. Set a limit, and let the others wait in the queue." },
        { see: "Requests are thrown out and start again.", fix: "The memory for caches is full. Lower the number of places or the longest answer." },
        { see: "Writing stops for a moment again and again.", fix: "Long prompts come in between. Turn on reading in pieces." },
      ],
    },
    practice: ["All common servers for language models work like this. You set the number of places and the share of memory for the caches.", "Test with the lengths of your real requests. A test in which all answers are equally long says nothing about this."],
    quiz: [
      { q: "All your answers are exactly one word: “yes” or “no”. How much do you gain from continuous batching?", options: ["A lot; places freed early are refilled instead of sitting empty", "Almost nothing; all answers finish at the same time anyway", "About half the gain of long answers, since words still batch up"], answer: 1, why: "All are finished at the same time. No place would stay empty in a fixed group either." },
      { q: "You allow twice as many people on board. What happens to each one?", options: ["They get their words faster, since the hardware is used better", "They get their words more slowly, but more people are served", "Nothing changes for each person; only the total throughput rises"], answer: 1, why: "Each step has to read more caches. The total goes up, and the speed for one person goes down." },
    ],
    deeper: ["If some users matter more or have a deadline, the queue can be sorted by **priority**. A long answer can even be paused and its cache moved away for a while. Use this when people and background jobs share a server.", "With several servers, send a request to the one that already holds the cache of its beginning. This saves more than spreading requests evenly, if many of them share long instructions."],
  },
  {
    slug: "speculative-decoding", title: "Speculative decoding", chapter, minutes: 13, also: ["draft model", "speculative sampling", "medusa", "eagle", "lookahead", "acceptance rate", "prompt lookup"],
    summary: "A small model writes ahead, and the large one checks several words in a single pass.",
    idea: {
      what: "Speculative decoding is a way to make a large language model write faster. A small model guesses the next few words, and the large model checks all of them in one pass.",
      problem: "A large model writes one word per pass, and each pass reads all its weights from memory. Most of the time the chip waits. But many words are easy. After “once upon a”, even a tiny model knows how to go on.",
      example: {
        say: "The small model has drafted three words. For each, we compare how likely it is for both models. Words are kept with the chance large ÷ small, and never more than 100%.",
        table: { head: ["Drafted word", "Small model", "Large model", "Kept with chance"], rows: [["upon", "0.8", "0.9", "100%"], ["a", "0.9", "0.9", "100%"], ["train", "0.4", "0.1", "25%"]] },
        then: "If “train” is thrown out, the large model draws another word there. One pass has then given three words instead of one.",
      },
      words: [
        { term: "Draft", means: "the words that the small model has written ahead." },
        { term: "Pass", means: "one run of the large model through all its layers." },
        { term: "Acceptance rate", means: "the share of drafted words that are kept." },
      ],
    },
    intuition: ["An assistant writes letters for a busy boss. Reading a page takes the boss a moment, and writing one takes an hour. So the assistant drafts, and the boss reads until the first sentence that is wrong, corrects it, and hands the letter back. The letters say what the boss wants to say. They are only finished sooner."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Small model", s: "writes 4 words", tone: "neg" }, { t: "Large model", s: "checks them in one pass", tone: "pos" }, { t: "Keep up to the first mistake", tone: "goal" }], back: "go on from there" }, say: "Checking four words costs hardly more than writing one, because reading the weights is what takes time." },
    ],
    bench: "Two small language models that learned from the same sentences. The large one knows which word came last. The small one sometimes forgets it.",
    experiments: [
      { try: "Draft 4 words with a similar small model.", set: { k: 4, off: 0.2, cost: 0.05, rule: "exact" }, see: "84% of the drafted words are kept. One pass gives 3.6 words, and the text is written 3 times as fast." },
      { try: "Take a poor small model.", set: { k: 4, off: 0.8, cost: 0.05, rule: "exact" }, see: "Only about 30% are kept. The gain shrinks to 1.2 times. The text is still as good as before, because the large model corrects everything." },
      { try: "Let this poor model also be slow.", set: { k: 4, off: 0.8, cost: 0.3, rule: "exact" }, see: "Now it is slower than without drafting: 0.6 times. A bad helper costs more than it saves." },
      { try: "Keep everything without checking.", set: { k: 4, off: 0.8, cost: 0.05, rule: "all" }, see: "Fast, and wrong. The chances differ from the large model by 72%, and the text falls apart. With the exact rule, this difference is 0%." },
    ],
    hood: [
      "**1. The small model writes $k$ words**, one after the other. It is fast.",
      "**2. The large model reads them all in one pass** and works out its own chances at every place.",
      "**3. Go through the draft from the left.** Keep each word with the chance large ÷ small, at most 1.",
      "**4. At the first word that is thrown out**, draw a new one from what the small model gave too little. Throw away the rest of the draft.",
      "**5. If all words were kept**, the large model adds one more for free.",
      "**6. Start again.**",
      "**Why nothing is lost.** The rule is built so that the words come out with exactly the chances of the large model. The bench shows it: the difference is 0%.",
      "**How far ahead?** Each further word is less likely to be reached. Usually 3 to 8 words are best.",
    ],
    maths: [
      { say: "The chance that a drafted word is kept:", tex: "\\min\\Big(1,\\ \\frac{p(x)}{q(x)}\\Big)", where: [["p(x)", "how likely the large model finds the word: 0.1 in the example"], ["q(x)", "how likely the small one found it: 0.4"]] },
      { say: "If it is thrown out, a new word is drawn from what was missing:", tex: "\\propto \\max\\big(0,\\ p(x)-q(x)\\big)" },
      { say: "Words per pass, if each is kept with the chance $a$:", tex: "\\frac{1-a^{k+1}}{1-a}", where: [["a", "the acceptance rate, 0.84 on the bench"], ["k", "words drafted ahead. With 4: 3.6 words per pass"]] },
    ],
    code: `import numpy as np

rng = np.random.default_rng(0)
large = np.array([0.6, 0.3, 0.1])              # chances for three words
small = np.array([0.3, 0.3, 0.4])

def one_word():
    word = rng.choice(3, p=small)              # the small model drafts
    if rng.random() < large[word] / small[word]:
        return word                            # kept
    lack = np.maximum(0, large - small)
    return rng.choice(3, p=lack / lack.sum())  # corrected

words = [one_word() for _ in range(50_000)]
print(np.bincount(words) / len(words))         # close to [0.6, 0.3, 0.1]`,
    detail: {
      use: ["One or few users who want fast answers.", "Text that is easy to guess: code, forms, texts that repeat their source."],
      avoid: ["A server that is full. Then the chip is already busy, and every wrong draft takes time from others.", "No small model with the same tokens exists."],
      mistakes: [
        { see: "Hardly any gain.", fix: "Look at the acceptance rate. Below about 50%, take a better small model or draft fewer words." },
        { see: "Slower at busy times.", fix: "Switch it off when the batch is large." },
        { see: "The two models do not work together.", fix: "They must cut text into the same tokens. Take a small model of the same family." },
      ],
    },
    practice: ["Common servers have this built in. You name a small model, and the text stays as good as before.", "When a text is summarised or corrected, many words are copied. Then you can draft without any small model, by looking up how the source goes on."],
    quiz: [
      { q: "The small model is very poor. What suffers?", options: ["The quality of the text", "Only the speed"], answer: 1, why: "The exact rule makes sure that the words have the chances of the large model. A poor draft is simply thrown away more often." },
      { q: "For a word, the small model says 0.3 and the large one 0.6. With what chance is it kept?", options: ["50%, since 0.3 is half of the large model's 0.6 for that word", "100%; the large model likes the word even more than the draft", "30%, since the small model's chance is the one that was drawn"], answer: 1, why: "The large model likes it even more than the small one does. So it is always kept." },
    ],
    deeper: ["You can do without a second model. **Medusa** and **EAGLE** add small heads to the large model that guess several words ahead. This saves memory and usually guesses better, but the heads have to be trained.", "**Prompt lookup** copies the draft from the prompt. It costs nothing and is the best choice for editing code or quoting documents."],
  },
  {
    slug: "edge-ai", title: "Edge AI (models on phones and small devices)", chapter, minutes: 12, also: ["on-device", "mobile", "raspberry pi", "npu", "local llm", "tinyml", "offline", "onnx", "tflite", "litert", "core ml", "executorch", "webgpu", "model conversion"],
    summary: "Run models on phones, laptops and small boards instead of in a data centre.",
    idea: {
      what: "Edge AI is running a model on the device where the data is, such as a phone, a camera or a car, and not on a server far away.",
      problem: "A service in the cloud needs a connection, costs money for every question and sees all the data. In a tunnel it is silent. But a phone has little memory and a small battery, so only small models work there, and you must know beforehand whether one fits.",
      example: {
        say: "A phone has about 6 GB free, and its memory delivers 60 GB per second. Which model runs, and how fast?",
        table: { head: ["Weights", "Bits", "Memory", "Fits?", "Words per second, at most"], rows: [["3 billion", "16", "6 GB", "hardly", "10"], ["3 billion", "4", "1.5 GB", "yes", "40"], ["8 billion", "4", "4 GB", "yes, tightly", "15"]] },
        then: "Two divisions are enough: weights × bits / 8 gives the memory, and speed of the memory / size gives the words per second.",
      },
      words: [
        { term: "Edge", means: "the outer end of the network: the device in your hand." },
        { term: "NPU", means: "a unit in the chip for matrix products that needs little power." },
        { term: "Runtime", means: "the program that runs the model on the device." },
        { term: "Conversion", means: "writing the trained model in a form that the runtime understands." },
      ],
    },
    intuition: [
      "You could phone a distant expert for every question, or keep a good handbook in your pocket. The handbook knows less. But it answers at once, works in a tunnel, costs nothing per question and tells nobody what you asked.",
      "Running a model on the device itself means living with little memory, little power and slow memory chips. Whether it works at all comes down to two divisions, and you can do them in your head.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Does it fit?", s: "billions × bits / 8 = GB", tone: "neg" }, { t: "Is it fast enough?", s: "GB/s ÷ GB = tokens/s", tone: "pos" }, { t: "Good enough?", s: "test on your task", tone: "goal" }] }, say: "Three questions, in this order." },
    ],
    bench: "Choose a device and a number of bits. Tap a model size to look at it more closely.",
    experiments: [
      { try: "A phone with 4-bit weights.", set: { device: "phone", bits: 4, model: 2 }, see: "Three billion weights fit easily and talk faster than you read. Eight just about fit too, though the phone would have little room for anything else." },
      { try: "The same phone with 16 bits.", set: { device: "phone", bits: 16, model: 2 }, see: "The same model no longer fits. Without quantization, there would hardly be any language models on phones." },
      { try: "A Raspberry Pi.", set: { device: "board", bits: 4, model: 3 }, see: "Eight billion weights fit, but at a few tokens per second. It is patience that runs out here, not memory." },
      { try: "A gaming PC and a 70-billion model.", set: { device: "desktop", bits: 4, model: 6 }, see: "Extremely fast memory, but too little of it. Pick 14 billion to see what that speed is good for." },
    ],
    hood: [
      "**1. Calculate whether it fits**, and how fast it can be.",
      "**2. Choose the smallest model that is good enough** for your task.",
      "**3. Quantize it**, usually to 4 bits for language models and 8 bits for pictures.",
      "**4. Convert it** into the form of the runtime, such as ONNX, LiteRT, Core ML or ExecuTorch. The converter joins steps and picks the right unit of the chip.",
      "**5. Compare the answers** before and after the conversion on the same hundred inputs.",
      "**6. Measure on the real device**, for several minutes. A warm phone slows itself down.",
      "**A common trap.** An operation that the NPU does not know falls back to the ordinary processor. This can eat up the whole gain. So check early whether your layers are supported.",
    ],
    maths: [
      { say: "Memory for the weights. A billion weights at 8 bits is one gigabyte:", tex: "\\text{GB} = \\frac{\\text{billions of weights}\\times\\text{bits}}{8}", where: [["\\text{bits}", "4 in the second row: 3 × 4 / 8 = 1.5 GB"]] },
      { say: "Upper limit of the speed, since each token needs all the weights once:", tex: "\\text{tokens/s} \\le \\frac{\\text{memory speed}}{\\text{GB of weights}}", where: [["\\text{memory speed}", "60 GB per second in the example: 60 / 1.5 = 40"]] },
    ],
    code: "# a 4-bit model on your own computer\nllama-cli -m qwen3-4b-q4_k_m.gguf -p \"Explain tides to a child\"\n\n# or in the browser, with nothing leaving the page\nconst ask = await pipeline(\"text-generation\", modelId, { device: \"webgpu\" });",
    detail: {
      use: ["The data is private, or there is no reliable connection.", "The answer must come within milliseconds, as in a car or a machine.", "Many small requests that would add up to a large bill."],
      avoid: ["Hard questions that need a large model.", "Your users have many different old devices."],
      mistakes: [
        { see: "Fast for a minute, then slow.", fix: "The device is too warm. Use a smaller model or fewer calculations per second." },
        { see: "The converted model gives other answers.", fix: "Compare layer by layer. Often one step, such as resizing the picture, is done differently." },
        { see: "Users delete the app.", fix: "The download is too large. Fetch the model only when it is needed, over Wi-Fi." },
      ],
    },
    practice: ["Voice typing, live captions, photo search and keyboard suggestions run on the phone today.", "A common design combines both: the small model on the device handles the easy and private requests, and passes the hard ones to the cloud."],
    quiz: [
      { q: "A model with 3 billion weights in 4 bits. How much memory for the weights?", options: ["0.75 GB", "1.5 GB", "12 GB"], answer: 1, why: "3 × 4 / 8 = 1.5." },
      { q: "Which is a good reason to run a model on the device?", options: ["It must answer without a network, and the data stays private", "It must be as clever as possible, with the largest model available", "It must serve thousands of users at once from a single device"], answer: 0, why: "For the best answers, the largest models in a data centre still win." },
    ],
    deeper: ["At the far end is **TinyML**: models of some tens of kilobytes on chips that cost a dollar and run for a year on a coin cell. They recognise a wake word, a failing motor or a bird call. Here memory is counted in kilobytes, all numbers are 8-bit, and the network is often designed automatically to fit one particular chip."],
  },
  {
    slug: "deployment", title: "Model deployment", chapter, minutes: 14, also: ["mlops", "monitoring", "latency", "queueing", "autoscaling", "rest api", "docker", "container", "kubernetes", "batch prediction", "cold start", "streaming response", "slo", "little's law", "tail latency", "shadow mode"],
    summary: "Offer a trained model as a service that people can rely on.",
    idea: {
      what: "Model deployment is everything that turns a trained model into a service: an address that takes requests, enough servers for busy times, and a quick way back when something goes wrong.",
      problem: "A model works in your notebook. Now a thousand people use it, and not one after the other but in crowds. A server that is busy 95% of the time looks efficient, but everybody waits. And the next version may be worse than this one.",
      example: {
        say: "One answer takes 0.2 seconds of work. How long does a visitor spend here on average, if people arrive at random?",
        table: { head: ["The server is busy", "Time = 0.2 / (1 − busy)"], rows: [["50%", "0.4 s"], ["80%", "1 s"], ["95%", "4 s"], ["99%", "20 s"]] },
        then: "From 80% to 95%, the work grows by less than a fifth, and the time becomes four times as long. So plan with some slack.",
      },
      words: [
        { term: "Load", means: "work that arrives, divided by work that can be done." },
        { term: "Tail latency", means: "the time that the slowest 5% or 1% of requests take." },
        { term: "Container", means: "a package with the model and all its libraries, which runs the same everywhere." },
        { term: "Cold start", means: "the time that a new copy needs to load the weights." },
      ],
    },
    intuition: [
      "A café with one barista serves 30 coffees an hour, and 29 guests come per hour. That sounds fine. In reality, there is a queue out of the door, because guests do not arrive on a timetable. They come in clumps.",
      "A model that works in a notebook is a coffee machine, not yet a café. Deployment is everything else: queues, crowds, broken machines, new recipes, and noticing when the coffee turns bad.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "New version" }, { t: "Offline tests", tone: "neg" }, { t: "1% of users", s: "watch closely", tone: "pos" }, { t: "All users", tone: "goal" }], back: "something looks wrong: back to the old version" }, say: "The most important feature of a deployment is a quick way back." },
      { d: { kind: "curve", x: [0, 1], y: [0, 10], xName: "how busy the server is", lines: [{ f: (x) => 1 / (1 - Math.min(x, 0.999)), name: "time, in units of service time", tone: "pos" }] }, say: "Up to 70% busy, little happens. Near 100%, the wait explodes." },
    ],
    bench: "Three thousand simulated requests that arrive at random. Each needs about a quarter of a second of work.",
    experiments: [
      { try: "10 requests per second on 4 servers.", set: { rate: 10, servers: 4, burst: false }, see: "Servers are about 63% busy. Most requests are blue: served at once." },
      { try: "The same with 3 servers.", set: { rate: 10, servers: 3, burst: false }, see: "Only one server fewer, and still enough capacity on paper. But the median hides what the slowest 5% go through." },
      { try: "And with 2.", set: { rate: 10, servers: 2, burst: false }, see: "Overloaded. The queue grows as long as the simulation runs. No server gets any faster because people wait." },
      { try: "4 servers, with a rush in the middle.", set: { rate: 10, servers: 4, burst: true }, see: "The rush ends, but the waiting does not end with it. The queue has to be worked off first. New servers take minutes to load a large model, so they arrive late." },
    ],
    hood: [
      "**1. Ask whether the answer is needed at once.** Predictions for tomorrow can be calculated at night and simply looked up.",
      "**2. Pack the model** and all its libraries into a container.",
      "**3. Put it behind an address** that takes a request and returns an answer. Send long answers word by word.",
      "**4. Decide how many copies you need**, from the busiest hour and not from the average.",
      "**5. Limit the queue.** “Please try again” is better than a wait without end.",
      "**6. Release step by step:** tests first, then 1% of the users, then all. Keep the old version ready.",
      "**7. Write down each request, its answer and the version.** You will need this.",
      "**Why the slowest 5% matter.** A page that calls the model ten times is as slow as its slowest call. Then 40% of all pages contain at least one such slow answer.",
    ],
    maths: [
      { say: "The load: work that arrives, divided by work that can be done. $\\lambda$ requests per second, $s$ seconds each, $c$ servers:", tex: "\\rho = \\frac{\\lambda\\, s}{c}", where: [["\\lambda", "requests per second"], ["s", "seconds of work for each"], ["c", "servers"]] },
      { say: "For a single server with random arrivals, the average time in the system is", tex: "T = \\frac{s}{1-\\rho}", where: [["\\rho", "the load. 0.95 in the example: 0.2 / 0.05 = 4 s"]] },
      { say: "**Little's law** holds for any queue: the number of people inside is the arrival rate times the time spent.", tex: "N = \\lambda\\, T", where: [["N", "people inside, waiting or being served"]] },
    ],
    code: "@app.post(\"/predict\")\nasync def predict(req: Request):\n    if queue.full():\n        raise HTTPException(503, \"Busy, please retry\")     # better than a wait without end\n    with timer(\"latency\"):\n        result = await batcher.submit(req)\n    log(model=VERSION, input=req, output=result)            # you will need this\n    return result",
    detail: {
      use: ["**Night run** when answers are needed later: lists, forecasts, letters.", "**Live service** when somebody is waiting.", "**On the device** when there is no reliable connection."],
      avoid: ["Your own servers for a few requests per day. A paid interface is cheaper.", "Replacing the old version for all users at once."],
      mistakes: [
        { see: "The average is fine, and users complain.", fix: "Look at the slowest 5%. That is what they feel." },
        { see: "New copies come too late.", fix: "Loading takes a minute or more. Keep a spare one running, and start new ones before the rush." },
        { see: "The model gets worse without any error.", fix: "The world has changed. Compare today's inputs with those of the training, as in the lesson on drift." },
      ],
    },
    practice: ["Start simple: one container, one address, a limit for the queue, a log. Add more when you have measured that you need it.", "The course on AI operations continues here: release gates, canary releases, drift, costs and faults."],
    quiz: [
      { q: "Servers are 95% busy and your manager calls this efficient. What do you answer?", options: ["Well done; idle servers are money wasted on unused capacity", "The next small crowd will cause long waits; we need some slack", "Add monitoring, so the next crowd is at least noticed quickly"], answer: 1, why: "Look at the curve above: from 70% to 95%, the wait grows about sixfold." },
      { q: "How do you find out whether a new model is really better for users?", options: ["Give it to a random part of the users and compare the results", "Ask the team which model feels better in their own testing", "Release it to everybody and watch whether complaints go down"], answer: 0, why: "An A/B test. Random assignment makes the two groups comparable." },
    ],
    deeper: ["In **shadow mode**, a new model receives a copy of the real traffic, but nobody sees its answers. You learn how fast it is and where it differs, without any risk. Do this before the first 1% of users.", "Several copies share one queue better than each with its own. With one queue, no server is idle while people wait elsewhere."],
  },
];
