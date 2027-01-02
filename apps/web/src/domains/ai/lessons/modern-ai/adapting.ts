import type { Lesson } from "../../../types.ts";

const chapter = "Adapting a model (prompts and fine-tuning)";

export const ADAPTING: Lesson[] = [
  {
    slug: "prompting", title: "Prompting and in-context learning", chapter, minutes: 13, also: ["prompt engineering", "in-context learning", "few-shot", "zero-shot", "system prompt", "instruction", "context engineering"],
    summary: "Get better answers by how you ask, and by showing examples in the question.",
    idea: {
      what: "Prompting is the craft of writing the text that you give to a language model, so that it does what you need. In-context learning means that the model picks up a new task from examples in this text, without being trained.",
      problem: "“Sort these reviews” leaves much open. Into which groups? What about a review that is half good? The model cannot ask back. It guesses, and it guesses differently each time. Training it for your task would cost days. A better text costs minutes.",
      example: {
        say: "You want numbers to be doubled and show the example 3 → 6. Several rules fit.",
        table: { head: ["Rule", "Fits 3 → 6?", "Fits 2 → 4?", "Says for 5"], rows: [["double it", "yes", "yes", "10"], ["add 3", "yes", "no", "8"], ["always 6", "yes", "no", "6"]] },
        then: "One example leaves three rules open. A second, **different** one leaves a single rule. The sentence “double the number” would have helped even before the first example.",
      },
      words: [
        { term: "Prompt", means: "all the text that the model gets before it answers." },
        { term: "System prompt", means: "standing instructions that come before the conversation, such as role and rules." },
        { term: "Few-shot", means: "with a few examples in the prompt. Zero-shot means without any." },
        { term: "Context engineering", means: "choosing everything that the model sees at each step, not only the instruction." },
      ],
    },
    intuition: [
      "“Do it like this”, says your new boss, and shows you one filled-in form. Is the date always written like that, or only today? You guess. With a second, different form you know. With the same form three times you know no more than before.",
      "A language model is in the same position. It cannot ask back, and it knows nothing about you. All it has is the **prompt**. If you put examples in it, the model works out the task from them without a single weight being changed. This is called **in-context learning**.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "instruction", items: [{ t: "Say if the review is good or bad.", tone: "goal" }] }, { name: "examples", items: [{ t: "“Cold soup” → bad", tone: "pos" }, { t: "“Came back twice” → good", tone: "pos" }] }, { name: "your case", items: [{ t: "“Not bad at all” →", tone: "neg" }] }] }, say: "What to do, what it looks like, and the case itself. In this order, the fixed part can also be stored and reused." },
    ],
    bench: "A reader who knows six rules and reasons exactly by the formula. You want numbers to be doubled, but the reader does not know that.",
    experiments: [
      { try: "Give one example: 3 → 6.", set: { show: "one", told: false }, see: "That could be “double it”, but also “add 3” or “always 6”. For the number 5, the right answer gets only about a third." },
      { try: "Repeat the same example three times.", set: { show: "same", told: false }, see: "Nothing is gained. More examples do not help. **Different** ones do." },
      { try: "Add a second one: 2 → 4.", set: { show: "two", told: false }, see: "All other rules are out. A good example is one that separates what you want from what one might think you want." },
      { try: "Put a mistake into the examples.", set: { show: "wrong", told: false }, see: "2 → 5 fits “add 3”, and the reader wavers. Now switch on the instruction. It decides the matter. Say what you want, and also show it." },
    ],
    hood: [
      "**1. Say what it is for** and who will read the result.",
      "**2. State the task** in plain words, one thing after the other.",
      "**3. Name the limits:** length, language, what to do in doubtful cases, when to say “I don't know”.",
      "**4. Give two to five different examples**, with the hard cases among them.",
      "**5. Mark the parts** clearly, for example with headings or tags, so that a document is not mistaken for an instruction.",
      "**6. Describe the form** of the answer.",
      "**7. Try it** on ten real cases, look at the mistakes, change one thing and try again.",
      "**Why examples work.** Researchers have found part of the machinery: attention heads that look for earlier cases like the present one and copy what followed (the induction heads from the transformer lesson). The bench shows the idea with exact probabilities. It is not a language model.",
      "**Order matters more than it should.** Models lean towards the label of the last example and towards labels that appear more often. Mix the order and keep the numbers balanced.",
    ],
    maths: [
      { say: "One way to see it: the model holds many possible tasks $\\tau$ in mind, and each example $e_i$ rules some of them out. That is Bayes' rule:", tex: "P(\\tau\\mid e_1,\\dots,e_n) \\propto P(\\tau)\\,\\prod_i P(e_i\\mid\\tau)", where: [["\\tau", "a possible task, such as “double it”"], ["e_i", "example number $i$"], ["P(\\tau)", "how likely the task was before any example"]] },
      { say: "The answer mixes the tasks that are left:", tex: "P(y\\mid x, e_1,\\dots,e_n) = \\sum_\\tau P(y\\mid x,\\tau)\\,P(\\tau\\mid e_1,\\dots,e_n)", where: [["x", "the new case"], ["y", "a possible answer"]] },
      { say: "An instruction raises $P(\\tau)$ for the right task before the first example is read.", tex: "P(\\tau\\mid\\text{instruction}) \\gg P(\\tau)", where: [["\\gg", "much larger than"]] },
    ],
    code: "import anthropic\n\nclient = anthropic.Anthropic()           # reads the key from the environment\nanswer = client.messages.create(\n    model=\"claude-opus-5-6\",\n    max_tokens=20,\n    system=\"You sort shop reviews. Answer with one word: good, bad or mixed.\",\n    messages=[\n        {\"role\": \"user\", \"content\": \"Cold soup, rude waiter.\"},\n        {\"role\": \"assistant\", \"content\": \"bad\"},\n        {\"role\": \"user\", \"content\": \"Great food, but we waited an hour.\"},\n        {\"role\": \"assistant\", \"content\": \"mixed\"},          # a case on the border\n        {\"role\": \"user\", \"content\": \"Not bad at all!\"},\n    ],\n)\nprint(answer.content[0].text)",
    detail: {
      use: ["Always first, before retrieval and before any training.", "Tasks that change often.", "Finding out quickly whether a model can do something at all."],
      avoid: ["Facts that the model cannot know. Give it the documents instead.", "Thousands of calls per minute with a very long prompt. A fine-tuned small model may be cheaper."],
      mistakes: [
        { see: "The answer is right in most cases and strange in some.", fix: "Collect the strange ones, find out what your text leaves open, and add one such case as an example." },
        { see: "The prompt has grown to three pages, and a change here breaks something there.", fix: "Treat it like a program: with versions and a test set. See the lesson on testing prompts." },
        { see: "A document in the prompt gives orders to the model.", fix: "Text from outside is data. Mark it as such and limit what the model may do. See the lesson on guardrails." },
      ],
    },
    practice: ["Put the fixed part first and the changing part last. Many services store the beginning of a prompt and charge less for it the next time.", "For difficult questions, let the model reason before it answers. For programs, ask for a fixed format. Both have their own lessons, which come next."],
    quiz: [
      { q: "Your prompt has three examples, all of them easy. What is the most useful change?", options: ["Add three more easy ones, so the pattern is clearer still", "Replace one by a case on the border, with the answer you want", "Remove the examples and describe the task in more detail"], answer: 1, why: "Easy cases fit every reading of the task. A case on the border tells the readings apart." },
      { q: "What changes inside the model when it learns from examples in the prompt?", options: ["Its weights are adjusted a little by each example shown", "Nothing in the weights; only this text's computation changes", "Its tokenizer learns the new words used in the examples"], answer: 1, why: "With the next prompt, everything is forgotten. Fine-tuning changes weights, a prompt does not." },
    ],
    deeper: ["What you leave out matters as much as what you put in. A long context full of things that might be useful distracts the model and costs money. Choosing what it sees at each step (instructions, documents, results of tools, a summary of what happened) is called **context engineering**."],
  },
  {
    slug: "chain-of-thought", title: "Chain of thought (reasoning step by step)", chapter, minutes: 14, also: ["cot", "reasoning models", "self-consistency", "thinking", "test-time compute", "step by step", "majority vote", "scratchpad", "extended thinking"],
    summary: "Let a model write down its steps before it answers, and it solves harder tasks.",
    idea: {
      what: "A chain of thought is a row of intermediate steps that a language model writes before its answer. Each step is easy, and the model can build on what it has already written.",
      problem: "A model spends the same amount of calculation on every word. If the first word of the answer must already be the result of a long calculation, there is no room to work it out. So it guesses, and the guess sounds just as confident as a real answer.",
      example: {
        say: "“A shop has 23 apples. It uses 20 and buys 6 more. Each box holds 3. How many boxes are full?”",
        table: { head: ["Way", "What the model writes", "Result"], rows: [["At once", "“8”", "wrong, a guess"], ["Step 1", "23 − 20 = 3", ""], ["Step 2", "3 + 6 = 9", ""], ["Step 3", "9 ÷ 3 = 3", "3, right"]] },
        then: "Each step needs only the numbers of the step before. The text serves as paper for notes.",
      },
      words: [
        { term: "Chain of thought", means: "the written steps between question and answer." },
        { term: "Reasoning model", means: "a model that was trained to think in this way by itself, often for a long time." },
        { term: "Self-consistency", means: "solve the task several times and take the most frequent answer." },
        { term: "Test-time compute", means: "effort that is spent when answering, not in training." },
      ],
    },
    intuition: ["Multiply 17 by 24 in your head, and say the answer within a second. Hard. Now take a pencil: 17 × 20 = 340, 17 × 4 = 68, together 408. You have not become cleverer. You have got paper."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Question" }, { t: "Step 1", tone: "neg" }, { t: "Step 2", tone: "neg" }, { t: "Step 3", tone: "neg" }, { t: "Answer", tone: "goal" }] }, say: "Each step becomes part of the text that the model reads before it writes the next one." },
      { d: { kind: "bars", items: [{ t: "1 step", v: 0.95, note: "95%", tone: "goal" }, { t: "6 steps", v: 0.735, note: "74%", tone: "pos" }, { t: "12 steps", v: 0.54, note: "54%", tone: "neg" }] }, say: "The weak point: if each step is right in 95% of the cases, long chains often contain a slip." },
    ],
    bench: "2,000 tasks with long sums, for a solver that can hold only a few sums in its head. It is a simple model of the idea, not a language model.",
    experiments: [
      { try: "Solve tasks with 6 sums.", set: { long: 6, slip: 0.05, depth: 2, votes: 1 }, see: "At once, the solver gets only 2% right: it does two sums and guesses the rest. Step by step, it is about 74%." },
      { try: "Take tasks with only 2 sums.", set: { long: 2, slip: 0.05, depth: 2, votes: 1 }, see: "Both ways reach 90%. What fits into the head does not get better by writing it down. It only costs more words." },
      { try: "Let 7 chains vote on the 6 sums.", set: { long: 6, slip: 0.05, depth: 2, votes: 7 }, see: "Almost 99% are right. Slips happen in different places, so the wrong answers disagree with each other. The price: seven times as many words." },
      { try: "Make slips frequent.", set: { long: 6, slip: 0.3, depth: 2, votes: 7 }, see: "Only about a third are right, even with a vote. If hardly any chain is without a fault, the right answer has no majority. Then the single steps must become better first." },
    ],
    hood: [
      "**1. Ask for steps.** “Think it through step by step, then give the answer in the last line.” Reasoning models do this without being asked.",
      "**2. The model writes a step**, and the step becomes part of its context.",
      "**3. It goes on** until it reaches the answer. The number of steps can adapt to the task.",
      "**4. Optional: vote.** Solve the task several times with some randomness and take the most frequent answer.",
      "**5. Optional: check.** Put the result back into the question, run the tests of the program, or let a second model look for the mistake. Checking is often easier than solving.",
      "**How reasoning models are trained.** They write many chains for tasks whose answer can be checked, such as mathematics and code. Chains with a right result are reinforced. In this way they learn to try, to doubt and to start again.",
      "**What it costs.** Every step is paid for in words and waiting time. A hard question can need thousands of words of thinking.",
    ],
    maths: [
      { say: "If each step is right with a chance of $1-e$ and slips do not cancel out, the whole chain is right with", tex: "P = (1-e)^{n}", where: [["e", "chance of a slip in one step"], ["n", "number of steps. For 5% and 6 steps: 0.95⁶ = 0.735"]] },
      { say: "A vote takes the answer that most of the $m$ chains give:", tex: "\\hat y = \\arg\\max_y \\sum_{j=1}^{m} [\\,y_j = y\\,]", where: [["y_j", "the answer of chain $j$"], ["[\\,\\cdot\\,]", "1 if true, 0 if not"]] },
    ],
    code: "from collections import Counter\nimport re\n\nASK = \"{question}\\n\\nThink step by step. End with a line 'Answer: <number>'.\"\n\ndef solve(question, tries=7):\n    answers = []\n    for _ in range(tries):\n        text = ask_model(ASK.format(question=question), temperature=0.7)   # your own call\n        found = re.search(r\"Answer:\\s*(-?\\d+)\", text)\n        if found:\n            answers.append(int(found.group(1)))\n    value, votes = Counter(answers).most_common(1)[0]\n    return value, votes / tries            # a low share is a warning",
    detail: {
      use: ["Tasks with several steps: calculations, planning, programming, comparing contracts.", "When a wrong answer is more expensive than a few seconds of waiting."],
      avoid: ["Simple questions and sorting. It costs time and money and gains nothing.", "Reasoning models with detailed instructions on how to think. Say what you want, and leave the way to them.", "Live conversation, where the first word must come at once."],
      mistakes: [
        { see: "The steps look right, but the answer does not follow from them.", fix: "The written steps are not always the real reason for the answer. Check the result, not only the reasoning." },
        { see: "Your program cannot find the answer in the long text.", fix: "Ask for a fixed last line, or let a second call pull it out in a fixed format." },
        { see: "The answer comes first and the reasons after it.", fix: "Then the reasons cannot help any more. Ask for the steps first." },
      ],
    },
    practice: ["Many services let you set how much a model may think, by a level or a number of words. Start low and raise it for the tasks that fail.", "For calculations with many digits, a tool is better than any chain: let the model write a small program and run it."],
    quiz: [
      { q: "Why does writing steps help a model that is not changed in any way?", options: ["It can use its own text as a memory and spend more calculation", "It becomes more careful because it was asked nicely to think", "Writing steps switches it into a slower, exact arithmetic mode"], answer: 0, why: "Every written word brings another pass through the network, and the notes are part of the context." },
      { q: "Seven chains give seven different answers. What does that tell you?", options: ["Take the first one; later chains only add random noise", "The model is unsure, and none of them deserves much trust", "Take the longest chain, since it did the most thinking"], answer: 1, why: "Agreement is a sign of a right answer. If there is none, the task needs another way or a person." },
    ],
    deeper: ["Thinking longer has its own scaling curve: with more effort per question, results on mathematics and programming rise steadily, at first quickly and then slowly. This gives a second way to spend money besides training larger models.", "A model can also search: write several beginnings, judge them, and continue only the best (a **tree of thoughts**). The lesson on planning and search shows the basic idea."],
  },
  {
    slug: "structured-output", title: "Structured output (JSON from a language model)", chapter, minutes: 12, also: ["json mode", "json schema", "constrained decoding", "grammar", "function arguments", "data extraction", "pydantic", "guided generation"],
    summary: "Make a model answer in a fixed form that a program can read without errors.",
    idea: {
      what: "Structured output is an answer in a fixed form, such as JSON with given fields, instead of free text. The service can enforce it by allowing the model only words that fit the form.",
      problem: "Your program expects the number 2. The model writes: “Sure! Here is your order: two shirts.” For a person this is fine, but the program crashes. Asking politely for the right form helps in most cases. If the program runs a thousand times a day, “most” is not enough.",
      example: {
        say: "The order is “two large red shirts”. The form asks for a count, a size (S, M or L) and a colour. Next comes the size:",
        table: { head: ["The model may want", "Chance", "Allowed?", "New chance"], rows: [["\"large\"", "50%", "no", "–"], ["\"L\"", "40%", "yes", "0.40 / 0.50 = 80%"], ["\"M\"", "10%", "yes", "0.10 / 0.50 = 20%"]] },
        then: "“large” is what the model likes best, but the form does not know it. It is crossed out before the draw. The form is now always right. But “M” is still possible, so the content can be wrong.",
      },
      words: [
        { term: "JSON", means: "a simple text format for data, with names and values in curly brackets." },
        { term: "Schema", means: "the description of the form: which fields there are, and what each may contain." },
        { term: "Constrained decoding", means: "crossing out all tokens that would break the form before each draw." },
        { term: "Valid", means: "the form is right. It does not mean that the content is true." },
      ],
    },
    intuition: ["A paper form with boxes to tick cannot be filled in with a poem. You can only tick a box. You may still tick the wrong one."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Free text", s: "“two large red shirts”" }, { t: "Model + schema", tone: "neg" }, { t: "{count: 2, size: L, colour: red}", tone: "pos" }, { t: "Your program", tone: "goal" }] }, say: "The model is the translator between human language and a program." },
    ],
    bench: "A chatty model fills in an order in eight steps. Look at each step, and at 500 finished answers.",
    experiments: [
      { try: "Just ask for JSON.", set: { force: false, shown: false, temp: 1, at: 0 }, see: "Only 4% of the answers can be read by a program. The model likes to say “Sure!” first." },
      { try: "Show an example in the prompt.", set: { force: false, shown: true, temp: 1, at: 0 }, see: "42% are valid now. Much better, and far from enough: one slip in eight steps breaks the answer." },
      { try: "Enforce the schema.", set: { force: true, shown: false, temp: 1, at: 4 }, see: "100% are valid. Whatever does not fit has no chance of being drawn. But only 78% are also right: a valid “M” is still the wrong size." },
      { try: "Lower the temperature as well.", set: { force: true, shown: false, temp: 0.3, at: 4 }, see: "Now nearly all are also right. The form comes from the schema, the content from a model that does not gamble." },
    ],
    hood: [
      "**1. Write the schema:** the fields, their types, and the allowed values where there are only a few.",
      "**2. The service turns it into a machine with states.** After an opening bracket, only a field name may follow. After the name comes a colon, and so on.",
      "**3. At each step**, it lists the tokens that are allowed in the present state.",
      "**4. All others** get the chance 0, and the rest is scaled up to 100%.",
      "**5. Draw, move on to the next state,** and repeat until the form is complete.",
      "**What it costs.** Building the machine takes a moment at the first call. After that, the steps are almost free.",
      "**What it does not do.** It does not check facts. If a value is missing in the text, the model must still fill the field. So allow “unknown” as a value.",
    ],
    maths: [
      { say: "The new chances after crossing out:", tex: "p'_i = \\frac{p_i\\,a_i}{\\sum_j p_j\\,a_j}", where: [["a_i", "1 if token $i$ is allowed, 0 if not"], ["p_i", "the chance that the model gave. In the example: 0.40 / (0.40 + 0.10)"]] },
      { say: "Without a schema, the whole answer is valid only if every step is:", tex: "P(\\text{valid}) = \\prod_{t} v_t", where: [["v_t", "the chance of a valid piece at step $t$. Eight steps of 90% each give only 43%"]] },
    ],
    code: "from typing import Literal\nfrom pydantic import BaseModel\n\nclass Order(BaseModel):\n    count: int\n    size: Literal[\"S\", \"M\", \"L\", \"unknown\"]       # a way out if the text does not say\n    colour: Literal[\"red\", \"blue\", \"green\", \"unknown\"]\n\nschema = Order.model_json_schema()                 # give this to the service\ntext = '{\"count\": 2, \"size\": \"L\", \"colour\": \"red\"}'  # what comes back\n\norder = Order.model_validate_json(text)            # checks it, or raises an error\nassert 1 <= order.count <= 100                     # your own rules on top",
    detail: {
      use: ["Pulling data out of emails, invoices and reports.", "Whenever a program reads the answer.", "Calls to tools: the arguments are structured output, too."],
      avoid: ["Texts for people.", "Hard questions without room to think. Give the form a field for the reasoning, and put it before the result."],
      mistakes: [
        { see: "A field is always filled, even if the text says nothing about it.", fix: "Allow an empty value or “unknown”, and say when to use it." },
        { see: "The answer ends in the middle.", fix: "The limit for the length was reached. Then even an enforced form is incomplete. Raise the limit and check for this case." },
        { see: "Valid, but nonsense, such as a delivery date in 1970.", fix: "Check the values in your own program. The schema looks at the form only." },
      ],
    },
    practice: ["Most services offer this under names such as “structured outputs” or “JSON schema”. For models on your own computer there are libraries that do the same.", "Choose clear field names. “delivery_date” with a short description helps the model more than “d2”."],
    quiz: [
      { q: "The schema is enforced. Can the program still get a wrong value?", options: ["Yes, the form can be right while the content is wrong", "No, enforcing the schema checks every value it contains", "Only if the schema allows free text in some field or other"], answer: 0, why: "Enforcing means crossing out what does not fit. A wrong but allowed value fits." },
      { q: "Where should a field “reasoning” stand if you want better results?", options: ["At the end, as an explanation", "Before the result"], answer: 1, why: "The model writes from top to bottom. Only what stands above the result can help it." },
    ],
    deeper: ["Tokens and the characters of JSON do not match: one token may contain a quotation mark, a comma and the start of the next name. Fast methods work out in advance which tokens are possible in which state, so that hardly any time is lost for each word.", "The same technique can enforce more than JSON: a date, a move in chess, or the grammar of a programming language."],
  },
  {
    slug: "fine-tuning", title: "Pretraining and fine-tuning", chapter, minutes: 15, also: ["pretraining", "instruction tuning", "sft", "supervised fine-tuning", "base model", "catastrophic forgetting", "foundation model", "chat template", "loss masking", "continued pretraining"],
    summary: "Train a model on lots of general text first, then on a few examples of your task.",
    idea: {
      what: "Pretraining and fine-tuning are the two trainings of a language model. The first is long and uses general text, the second is short and uses examples of one task.",
      problem: "A model that has read the internet can continue any text. But you want it to answer questions, in your tone, and then to stop. Training a new model for this would need trillions of words. You have a thousand examples.",
      example: {
        say: "One example for the training: “Who lit the lamp? The keeper.” The loss is counted only on the answer. These are the chances that the model gave to the right words.",
        table: { head: ["Word", "Chance", "Counts?", "Surprise in bits"], rows: [["Who lit the lamp?", "–", "no", "–"], ["The", "0.5", "yes", "1"], ["keeper", "0.25", "yes", "2"], ["(end)", "0.125", "yes", "3"]] },
        then: "The loss is (1 + 2 + 3) / 3 = 2 bits. The end mark is the hardest here, and that is typical: a fresh base model does not know that an answer ends.",
      },
      words: [
        { term: "Pretraining", means: "the long first training: predicting the next word in trillions of words." },
        { term: "Base model", means: "the result of it. It continues texts but does not follow instructions." },
        { term: "Instruction tuning", means: "fine-tuning with instructions and good answers." },
        { term: "Chat template", means: "special marks that show who is speaking and where a turn ends." },
        { term: "Forgetting", means: "old skills get worse while new ones are learned." },
      ],
    },
    intuition: [
      "A student first reads for years, about everything. Then comes a short apprenticeship: how do we do things **here**? The reading gives knowledge, the apprenticeship gives manners.",
      "**Pretraining** is the reading: trillions of words, months, millions of dollars. **Fine-tuning** is the apprenticeship: a few thousand good examples and a few hours. When the examples are instructions with good answers, it is called **instruction tuning**, and it is what turns a text predictor into an assistant.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Random weights" }, { t: "Pretraining", s: "predict the internet", tone: "neg" }, { t: "Base model", s: "continues any text" }, { t: "Instruction tuning", s: "copy good answers", tone: "pos" }, { t: "Assistant", tone: "goal" }] }, say: "Often followed by a third stage that learns from people's preferences. That is RLHF, in the next level." },
      { d: { kind: "bars", items: [{ t: "Pretraining data", v: 1, note: "trillions of tokens", tone: "neg" }, { t: "Fine-tuning data", v: 0.01, note: "thousands to millions of examples", tone: "pos" }] }, say: "The second stage is tiny. It mostly brings out what the first has already learned." },
    ],
    bench: "A small model that has read a story and a list of questions without answers. Ask it something, then fine-tune it.",
    experiments: [
      { try: "Ask the base model who lit the lamp.", set: { dose: 0, ask: "who lit the lamp ?" }, see: "It answers with more questions. That is not stupidity: in the text it has read, a question was followed by another question. Early versions of large models did exactly this." },
      { try: "Fine-tune it on eight questions with answers.", set: { dose: 1.5, ask: "who lit the lamp ?" }, see: "Now it answers, and then it stops. The format was new, and the facts were already in the story." },
      { try: "Watch the blue line as you add more.", set: { dose: 3, ask: "where was the lighthouse ?" }, see: "The surprise on questions drops, and the surprise on ordinary story text creeps up. This is mild **forgetting**. With large networks and careless settings it can be severe, which is why fine-tuning uses small learning rates and few passes." },
    ],
    hood: [
      "**1. Take a pretrained model.** It already knows grammar, many facts and what an answer looks like.",
      "**2. Collect examples** of what you want: a few hundred to some ten thousand. Quality and variety count for more than quantity.",
      "**3. Put them into the template** of the model, with marks for each speaker and for the end of each turn.",
      "**4. Count the loss only on the answers.** The model should learn to answer, not to ask.",
      "**5. Train briefly**, with a small learning rate, for one to three passes.",
      "**6. Compare with before,** on your task and on general tasks, to notice forgetting.",
      "**Why so little data is enough.** The training only has to shift which of many habits comes out. For the same reason, it is a poor way to teach many new facts.",
      "**A new field with its own language**, such as law or a rare language, needs a step in between: go on **pretraining** on plain texts from that field, and tune on conversations afterwards.",
    ],
    maths: [
      { say: "Both stages minimise the same loss. Fine-tuning simply starts from good weights, not from random ones:", tex: "\\mathbf{w}_0 = \\mathbf{w}_{pre}, \\qquad \\mathbf{w} \\leftarrow \\mathbf{w} - \\eta_{small}\\,\\nabla L_{new}(\\mathbf{w})", where: [["\\mathbf{w}_{pre}", "the weights after pretraining"], ["\\eta_{small}", "a small learning rate, for example 0.00002"]] },
      { say: "In instruction tuning, only the answer counts towards the loss, not the question:", tex: "L = -\\sum_{t\\,\\in\\,\\text{answer}} \\log p(w_t \\mid w_{<t})", where: [["t \\in \\text{answer}", "only the places that belong to the answer"]] },
    ],
    code: "from trl import SFTTrainer, SFTConfig\n\ntrainer = SFTTrainer(\n    model=\"my-org/base-model\",\n    train_dataset=conversations,          # questions with ideal answers\n    args=SFTConfig(learning_rate=2e-5, num_train_epochs=2),\n)\ntrainer.train()",
    detail: {
      use: ["A fixed style or format that no prompt gets right every time.", "A small, cheap model for one narrow job.", "Long prompts that you send a million times: put the behaviour into the weights."],
      avoid: ["Facts that change. Look them up instead.", "Before you have tried a good prompt and measured it.", "Without a test set. You would not notice whether it got better."],
      compare: { head: ["", "Prompt", "Retrieval (RAG)", "Fine-tuning"], rows: [["Changes the weights", "no", "no", "yes"], ["Good for", "tasks, rules", "facts, sources", "style, format, narrow skills"], ["Update takes", "minutes", "minutes", "hours to days"], ["Examples needed", "0 to 5", "documents", "hundreds and more"]] },
      mistakes: [
        { see: "A good open model suddenly seems stupid.", fix: "Another template than in training. This is the most frequent mistake. Use the one that comes with the model." },
        { see: "The model does not stop, or answers its own questions.", fix: "The end mark was missing in the examples or did not count in the loss." },
        { see: "It has become good at your task and worse at everything else.", fix: "Smaller learning rate, fewer passes, some general examples in the mix, or LoRA." },
      ],
    },
    practice: ["The usual order: a good prompt with examples, then retrieval, and only then fine-tuning.", "Nobody trains all the weights for a small task any more. The lesson on LoRA shows how to train less than one percent of them."],
    quiz: [
      { q: "Your company's prices change every week. How should the assistant learn them?", options: ["Fine-tune it weekly on the new price list each time", "Look the prices up when needed, from a current source", "Ask each customer to paste the current prices into the chat"], answer: 1, why: "Fine-tuning is slow, costly and imprecise for facts. Retrieval gives the current price and a source." },
      { q: "What does a base model do with the prompt “Write a poem about rain”?", options: ["Always writes a poem, since that is what was asked for", "Continues the text in a likely way, perhaps with more assignments", "Refuses, since a base model cannot follow any instruction"], answer: 1, why: "It might take it for a list of homework tasks. Instruction tuning is what makes it obey." },
    ],
    deeper: ["Some results suggest that surprisingly few, very good examples are enough. One study tuned a 65-billion-parameter model on just 1,000 carefully chosen conversations and got a capable assistant. Quality and variety count for more than quantity, because the examples select a behaviour and do not build it."],
  },
];
