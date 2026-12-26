import type { Lesson, Level, LevelId } from "./types.ts";
import { foundations } from "./lessons/foundations.ts";
import { machineLearning } from "./lessons/machine-learning.ts";
import { deepLearning } from "./lessons/deep-learning.ts";
import { modernAi } from "./lessons/modern-ai.ts";
import { aiEngineering } from "./lessons/ai-engineering.ts";
import { research } from "./lessons/research.ts";
import { CONNECTIONS } from "./connections.ts";
import { basis } from "../lib/graph.ts";

/** The whole course, in teaching order. To add a topic, add a lesson to a level and register its lab in src/labs/registry.tsx. */
export const LEVELS: Level[] = [
  { id: "foundations", title: "Mathematical foundations", promise: "The handful of ideas everything else is built from: arrows, slopes and chance.", lessons: foundations },
  { id: "machine-learning", title: "Machine learning", promise: "How a program improves from examples, and how it fools itself.", lessons: machineLearning },
  { id: "deep-learning", title: "Deep learning", promise: "From one artificial neuron to networks that see, remember and pay attention.", lessons: deepLearning },
  { id: "modern-ai", title: "Modern AI", promise: "Open up a language model and watch each part do its job.", lessons: modernAi },
  { id: "ai-engineering", title: "AI engineering", promise: "Train it, shrink it, measure it, run it and give it tools.", lessons: aiEngineering },
  { id: "research", title: "Research frontier", promise: "Look inside models, let them plan and dream, and judge results like a scientist.", lessons: research },
];

/** What a lesson builds on comes from the knowledge map. */
export const LESSONS: (Lesson & { level: LevelId; needs: string[] })[] = LEVELS.flatMap((l) => l.lessons.map((x) => ({ ...x, level: l.id, needs: Object.keys(CONNECTIONS[x.slug]?.needs ?? {}) })));
const bySlug = new Map(LESSONS.map((l) => [l.slug, l]));
export const lesson = (slug: string) => bySlug.get(slug);
export const level = (id: string) => LEVELS.find((l) => l.id === id);

/** The little that lists, search and progress need, without shipping lesson text to the browser. */
export interface Card { slug: string; title: string; summary: string; minutes: number; level: LevelId; also: string[]; /** Where it lives, if it is not a lesson. */ href?: string }
export const card = (l: Lesson & { level: LevelId }): Card => ({ slug: l.slug, title: l.title, summary: l.summary, minutes: l.minutes, level: l.level, also: l.also ?? [] });

/** Goals. The way to each one is worked out from the map: everything its last lessons build on, in teaching order. */
const path = (id: string, title: string, who: string, goals: string[]) => ({ id, title, who, goals, slugs: LESSONS.filter((l) => goals.some((g) => g === l.slug || basis(LESSONS, g).includes(l.slug))).map((l) => l.slug) });
export const PATHS: { id: string; title: string; who: string; goals: string[]; slugs: string[] }[] = [
  path("from-zero", "Start from zero", "You know school maths and want to train your first network.", ["overfitting", "activation-functions", "backpropagation"]),
  path("language-models", "How a chatbot works", "You want to understand what happens between your question and the answer.", ["transformers", "rlhf", "agents"]),
  path("invent", "Models that invent", "You want to know how a program can make pictures that never existed.", ["variational-autoencoders", "gans"]),
  path("ship-it", "Make models small and fast", "You can train a model and now have to run it for real people.", ["distributed-training", "lora", "model-compression", "edge-ai", "deployment"]),
  path("research", "Think like a researcher", "You know how networks learn and want to work on open questions.", ["sparse-autoencoders", "world-models", "continual-learning", "benchmarking"]),
];
