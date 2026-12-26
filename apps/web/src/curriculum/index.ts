import type { Lesson, Level, LevelId } from "./types.ts";
import { foundations } from "./lessons/foundations.ts";
import { machineLearning } from "./lessons/machine-learning.ts";
import { deepLearning } from "./lessons/deep-learning.ts";
import { modernAi } from "./lessons/modern-ai.ts";
import { aiEngineering } from "./lessons/ai-engineering.ts";
import { research } from "./lessons/research.ts";

/** The whole course, in teaching order. To add a topic, add a lesson to a level and register its lab in src/labs/registry.tsx. */
export const LEVELS: Level[] = [
  { id: "foundations", title: "Mathematical foundations", promise: "The handful of ideas everything else is built from: arrows, slopes and chance.", lessons: foundations },
  { id: "machine-learning", title: "Machine learning", promise: "How a program improves from examples, and how it fools itself.", lessons: machineLearning },
  { id: "deep-learning", title: "Deep learning", promise: "From one artificial neuron to networks that see, remember and pay attention.", lessons: deepLearning },
  { id: "modern-ai", title: "Modern AI", promise: "Open up a language model and watch each part do its job.", lessons: modernAi },
  { id: "ai-engineering", title: "AI engineering", promise: "Train it, shrink it, measure it, run it and give it tools.", lessons: aiEngineering },
  { id: "research", title: "Research frontier", promise: "Look inside models, let them plan and dream, and judge results like a scientist.", lessons: research },
];

export const LESSONS: (Lesson & { level: LevelId })[] = LEVELS.flatMap((l) => l.lessons.map((x) => ({ ...x, level: l.id })));
const bySlug = new Map(LESSONS.map((l) => [l.slug, l]));
export const lesson = (slug: string) => bySlug.get(slug);
export const level = (id: string) => LEVELS.find((l) => l.id === id);

/** The little that lists, search and progress need, without shipping lesson text to the browser. */
export interface Card { slug: string; title: string; summary: string; minutes: number; level: LevelId; also: string[]; /** Where it lives, if it is not a lesson. */ href?: string }
export const card = (l: Lesson & { level: LevelId }): Card => ({ slug: l.slug, title: l.title, summary: l.summary, minutes: l.minutes, level: l.level, also: l.also ?? [] });

/** Shorter routes through the course for a particular goal. */
export const PATHS: { id: string; title: string; who: string; slugs: string[] }[] = [
  {
    id: "from-zero", title: "Start from zero", who: "You know school maths and want to train your first network.",
    slugs: ["vectors", "derivatives", "gradients", "what-is-machine-learning", "linear-regression", "gradient-descent", "logistic-regression", "overfitting", "perceptron", "neural-networks", "activation-functions", "backpropagation"],
  },
  {
    id: "language-models", title: "How a chatbot works", who: "You want to understand what happens between your question and the answer.",
    slugs: ["vectors", "matrices", "neural-networks", "embeddings", "tokenization", "attention", "self-attention", "multi-head-attention", "positional-encoding", "transformers", "language-models", "fine-tuning", "rlhf", "rag", "agents"],
  },
  {
    id: "invent", title: "Models that invent", who: "You want to know how a program can make pictures that never existed.",
    slugs: ["distributions", "information-theory", "neural-networks", "backpropagation", "dimensionality-reduction", "autoencoders", "variational-autoencoders", "gans"],
  },
  {
    id: "ship-it", title: "Make models small and fast", who: "You can train a model and now have to run it for real people.",
    slugs: ["matrices", "transformers", "quantization", "distillation", "gpu-computation", "distributed-training", "lora", "model-compression", "inference-optimization", "evaluation", "edge-ai", "deployment"],
  },
  {
    id: "research", title: "Think like a researcher", who: "You know how networks learn and want to work on open questions.",
    slugs: ["neural-networks", "backpropagation", "self-attention", "multi-head-attention", "positional-encoding", "mechanistic-interpretability", "autoencoders", "sparse-autoencoders", "reinforcement-learning", "agents", "planning-search", "jepa", "world-models", "evaluation", "benchmarking"],
  },
];
