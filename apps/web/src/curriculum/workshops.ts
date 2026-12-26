import type { Card } from "./index.ts";
import type { Experiment } from "./types.ts";

/** Large labs in which several lessons come together. The lab itself is registered under the same slug in src/labs/registry.tsx. */
export interface Workshop {
  slug: string; title: string; summary: string; also: string[];
  /** What to do first, in a sentence or two. */
  start: string;
  experiments: Experiment[];
  /** What really runs, and what a full-size system does differently. */
  real: string; simpler: string;
  lessons: string[];
}

export const WORKSHOPS: Workshop[] = [
  {
    slug: "network-builder", title: "Neural network builder", also: ["mlp", "layers", "weights", "gradients", "decision boundary"],
    summary: "Stack layers, train them one batch at a time and open every weight, gradient and update.",
    start: "Press **One step** a few times and watch a single weight move. Then press **Train**.",
    experiments: [
      { try: "Take one step and check the arithmetic for the chosen weight.", set: { layers: "4:tanh,4:tanh", data: "moons", opt: "sgd", rate: -0.5, seed: 1, playing: false }, see: "With plain SGD, the change is exactly the learning rate times the gradient, with the sign turned round. That single multiplication, repeated for every weight, is all that training does." },
      { try: "Train five sigmoid layers and look at the gradient per layer.", set: { layers: "4:sigmoid,4:sigmoid,4:sigmoid,4:sigmoid,4:sigmoid", data: "moons", opt: "sgd", rate: -0.5, playing: true }, see: "The bars shrink from the output towards the first layer. A sigmoid passes on at most a quarter of the slope, and five of them in a row leave next to nothing. Change the layers to tanh and compare." },
      { try: "Remove every bend from the network and give it the ring.", set: { layers: "6:linear,6:linear", data: "circle", opt: "adam", rate: -2, playing: true }, see: "However long it trains, the border stays a straight line. Layers without an activation collapse into one. Change just one of the layers to ReLU and it closes the ring." },
      { try: "Set the learning rate to the maximum with SGD.", set: { layers: "4:relu,4:relu", data: "spiral", opt: "sgd", rate: 1, playing: true }, see: "The loss jumps instead of falling. Often all ReLU units end up on their flat side: every gradient becomes zero, and the network is stuck for good." },
    ],
    real: "Everything. The network, backpropagation and the optimizers run in your browser on the points you see. The gradient shown is the one used in the last batch.",
    simpler: "Real networks have millions of weights, run on graphics cards and use libraries such as PyTorch. The steps are the same.",
    lessons: ["neural-networks", "backpropagation", "activation-functions", "optimizers", "weight-initialization", "residual-connections"],
  },
  {
    slug: "transformer", title: "Transformer lab", also: ["attention", "q k v", "multi-head", "layer norm", "residual", "gpt", "logit lens"],
    summary: "Train a complete transformer and follow one word through every table inside it.",
    start: "Press **Train**, wait a few seconds, then follow a word through stations 1 to 7.",
    experiments: [
      { try: "Train it on simple sentences and look at the prediction after “the queen washed her”.", set: { text: "sentences", layers: 2, heads: 2, dim: 16, skip: true, norm: true, places: true, rate: -2, typed: "the queen washed her", at: 4, view: "guess", playing: true }, see: "Before training, all words are about equally likely. After a few hundred steps it offers what queens wash in this small world: dress, necklace, sister. It has to look back at more than the last word to know that." },
      { try: "Take away the shortcuts around each part.", set: { text: "sentences", layers: 2, heads: 2, dim: 16, skip: false, norm: true, places: true, rate: -2, view: "stream", playing: true }, see: "It learns far more slowly. After 400 steps, unseen text still surprises it by about 1.8 bits per word, against 0.6 with shortcuts. Keep both runs and compare." },
      { try: "Look at the residual stream of a trained model.", set: { text: "sentences", layers: 3, heads: 2, dim: 16, skip: true, norm: true, places: true, rate: -2, typed: "the farmer fed the", at: 4, view: "stream", playing: true }, see: "Each line shows what the model would say if it stopped there. Early lines are poor guesses. Attention and the small networks add to the row until the last line is right." },
      { try: "Let it read the short story instead and watch the two curves.", set: { text: "story", layers: 2, heads: 2, dim: 24, skip: true, norm: true, places: true, rate: -2, typed: "every evening the keeper climbed the", at: 6, view: "guess", playing: true }, see: "The orange curve falls, but the blue one turns and climbs. The story has only a few hundred words, so the model learns them by heart instead of learning the language. More text is the cure, not more training." },
    ],
    real: "Everything. It is a working transformer with learned token and position vectors, causal multi-head attention, RMS normalization, GELU networks, shortcuts and Adam. Every table is read from the running model.",
    simpler: "It has a few thousand learned numbers and about a hundred words. Large models have billions, read trillions of tokens and mostly use rotary positions.",
    lessons: ["attention", "self-attention", "multi-head-attention", "positional-encoding", "transformers", "residual-connections", "batch-normalization"],
  },
  {
    slug: "language-model", title: "LLM lab", also: ["sampling", "temperature", "top-k", "top-p", "nucleus", "kv cache", "context window", "generation", "tokenizer"],
    summary: "Choose a tokenizer, train a language model, decide how it draws words and measure what a cache saves.",
    start: "Press **Train**, then open **Write** to see one model speak in four different ways.",
    experiments: [
      { try: "Compare four ways of drawing the next token.", set: { merges: 100, span: 16, temp: 0.7, k: 10, top: 0.9, rate: -2, typed: "the keeper climbed the", view: "write", playing: true }, see: "The favourite-only text is safe and soon repeats itself. The very hot text falls apart. The interesting range lies between the two, and it depends on the model." },
      { try: "Cut the odds with a low top-p.", set: { merges: 100, span: 16, temp: 1, k: 40, top: 0.5, typed: "the people", at: 1, view: "next", playing: true }, see: "Top-p keeps the smallest group of tokens that together reach the limit. When the model is sure, that is one token. When it is unsure, many stay in the draw. Top-k always keeps the same number, however sure it is." },
      { try: "Give it letters instead of word pieces.", set: { merges: 0, span: 16, temp: 0.8, k: 40, top: 1, view: "tokens", playing: true }, see: "The surprise per token looks much lower, but one token is now one letter. Compare the surprise per letter instead, and the two are close. Also, 16 tokens of context now reach back only two or three words." },
      { try: "Switch the cache view on and double the context.", set: { merges: 100, span: 32, view: "cache", playing: false }, see: "Without a cache, each new token costs more than the one before. With a cache the cost hardly grows. The price is memory: two numbers per dimension, for every token and every layer." },
    ],
    real: "The tokenizer, the model, its training, the sampling and the cache. The multiplications are counted while the model runs, and the clock measures your device.",
    simpler: "It has read one short story, so it can only echo it. When its context is full, it drops the older half and reads the rest again. Large systems have cleverer ways to do that.",
    lessons: ["tokenization", "embeddings", "language-models", "information-theory", "inference-optimization", "fine-tuning"],
  },
  {
    slug: "mixture-of-experts", title: "Mixture-of-experts lab", also: ["moe", "router", "routing", "load balancing", "sparse", "switch transformer"],
    summary: "Train a router and its experts inside a transformer and see which words each expert claims.",
    start: "Press **Train** and watch the colours in the sentence settle.",
    experiments: [
      { try: "Train four experts with no cost for uneven work.", set: { experts: 4, top: 1, balance: 0, seed: 1, playing: true }, see: "The experts divide the words among themselves, but not fairly. In our test run, one of them did almost half of the work while another got less than a tenth." },
      { try: "Now charge the router for uneven work.", set: { experts: 4, top: 1, balance: 0.1, seed: 1, playing: true }, see: "The shares move closer together, and the surprise on new text stays about the same. On real hardware each expert sits on its own chip, so an even share keeps every chip busy." },
      { try: "Wake two experts for each word.", set: { experts: 8, top: 2, balance: 0.1, seed: 1, playing: true }, see: "The two answers are mixed in proportion to how much the router likes each expert. More numbers are used per token, but still only a part of all learned numbers." },
    ],
    real: "The experts are the feed-forward part of a real transformer. The router, the top-k choice and the balance cost of the Switch Transformer are trained together with it.",
    simpler: "All experts sit on one device here, so nothing really waits. Large systems also limit how many tokens an expert may take per batch.",
    lessons: ["mixture-of-experts", "transformers", "distributed-training", "language-models"],
  },
  {
    slug: "jepa", title: "JEPA lab", also: ["joint embedding", "latent prediction", "collapse", "vicreg", "ema", "representation learning", "world model"],
    summary: "Train two encoders and a predictor to foresee where a ball goes, without ever being told there is a ball.",
    start: "Press **Train** and watch the colours sort themselves in the cloud of summaries.",
    experiments: [
      { try: "Train it with the usual safeguards.", set: { goal: "summary", dim: 4, slow: true, guard: true, told: true, flicker: 0.1, playing: true }, see: "The colours arrange themselves by place. A simple straight-line reading finds the ball in the summary, although the training never mentioned a ball or a place." },
      { try: "Remove both safeguards.", set: { goal: "summary", dim: 4, slow: false, guard: false, told: true, flicker: 0.1, playing: true }, see: "The prediction error drops to nearly zero within moments, and so does the spread. All pictures share one summary. A perfect score, and no knowledge at all: this is collapse." },
      { try: "Put back only the slow copy, then only the guard.", set: { goal: "summary", dim: 4, slow: true, guard: false, told: true, flicker: 0.1, playing: true }, see: "In this small world either one is enough to prevent collapse. Why the slow copy alone works is still studied. Large JEPA models have used it, and others use an explicit guard." },
      { try: "Do not tell the predictor about the push.", set: { goal: "summary", dim: 4, slow: true, guard: true, told: false, flicker: 0.1, playing: true }, see: "The ball can still be found in the summary, but the next place is foreseen poorly. Without the action, the future is open. World models for robots therefore take the action as an input." },
    ],
    real: "Both encoders, the predictor, the slow copy and the variance and covariance guard. All of them are trained in your browser on pictures made on the spot. The reading of the ball's place is fitted afterwards, on other pictures.",
    simpler: "The pictures have 100 pixels and the encoders are small ordinary networks. I-JEPA and V-JEPA use vision transformers and predict hidden parts of photographs and films.",
    lessons: ["jepa", "self-supervised-learning", "contrastive-learning", "autoencoders", "embeddings"],
  },
  {
    slug: "agent", title: "Agent lab", also: ["agent loop", "planning", "memory", "tools", "observation", "react", "workflow", "robot"],
    summary: "Assemble an agent from perception, memory, planning, action and checking, then take parts away and see it fail.",
    start: "Press **Run**. Then remove one part of the loop and run it again.",
    experiments: [
      { try: "Watch the complete loop at work.", set: { parts: "look,remember,plan,act,check", planner: "search", sight: 1, slip: 0, phone: false, house: "rooms", at: 0, playing: true }, see: "It explores until it has seen the key, fetches it, then goes for the door and the box. The right-hand map is all it knows. It treats unknown squares as free, and changes its plan when a wall appears." },
      { try: "Take away its memory.", set: { parts: "look,plan,act,check", planner: "search", sight: 1, slip: 0, phone: false, house: "rooms", at: 0, playing: true }, see: "It walks back and forth between places it has just left, because each of them looks new again. It never delivers the box." },
      { try: "Let it slip now and then, without checking.", set: { parts: "look,remember,plan,act", planner: "search", sight: 1, slip: 0.2, phone: false, house: "rooms", at: 0, playing: true }, see: "After the first slip it is not where it thinks it is, and it draws everything it sees in the wrong place. Few deliveries succeed. Add **Check** and nearly all of them do." },
      { try: "Give it a tool in the maze.", set: { parts: "look,remember,plan,act,check", planner: "search", sight: 1, slip: 0, phone: true, house: "maze", at: 0, playing: true }, see: "One call costs 10 turns and saves far more than that. Try the same tool in the four rooms, where it does not pay off. Whether a tool is worth calling depends on the task." },
    ],
    real: "The world, the limited view, the map, the search for the shortest way and the errors. Every message in the log describes what the program did in that turn.",
    simpler: "The part that decides is a small search program, not a language model. In an LLM agent, the model takes that place, and the loop around it looks the same.",
    lessons: ["agents", "reinforcement-learning", "rag", "evaluation"],
  },
];
export const workshop = (slug: string) => WORKSHOPS.find((w) => w.slug === slug);
export const labCards: Card[] = WORKSHOPS.map((w) => ({ slug: `lab-${w.slug}`, href: `/labs/${w.slug}`, title: w.title, summary: w.summary, also: w.also, minutes: 0, level: "modern-ai" }));
labCards.push({ slug: "clinic", href: "/labs/clinic", title: "Model clinic", summary: "Eleven ways in which models go wrong. Cause them, find them and cure them.", also: ["debugging", "failure", "leakage", "imbalance", "distribution shift", "catastrophic forgetting", "calibration", "hallucination", "reward hacking", "exploding gradients"], minutes: 0, level: "ai-engineering" }, { slug: "workbench", href: "/playground/workbench", title: "Model workbench", summary: "Train a real model on your own table of data and take it with you.", also: ["csv", "upload", "dataset", "train", "export", "onnx", "pytorch", "fine-tune"], minutes: 0, level: "ai-engineering" },
  { slug: "challenges", href: "/challenges", title: "Challenges", summary: "Tasks without a recipe. Reach a goal or break the model.", also: ["break the model", "exercise", "task", "practice"], minutes: 0, level: "machine-learning" },
  { slug: "map", href: "/map", title: "Knowledge map", summary: "Every lesson and what it builds on.", also: ["graph", "prerequisites", "order", "path"], minutes: 0, level: "foundations" },
  { slug: "start", href: "/start", title: "Find your starting point", summary: "A few short calculations show where on the map you should begin.", also: ["placement", "test", "level", "begin", "skip"], minutes: 0, level: "foundations" },
  { slug: "progress", href: "/progress", title: "My progress", summary: "What you have mastered, what comes next, and your progress as a file.", also: ["mastery", "history", "export", "import", "backup", "experiments"], minutes: 0, level: "foundations" });
