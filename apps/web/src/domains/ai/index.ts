import type { Domain } from "../types.ts";
import { CHALLENGES } from "./challenges.ts";
import { CONNECTIONS } from "./connections.ts";
import { CALCULATIONS, CODE_TASKS, PREDICTIONS } from "./exercises.ts";
import { GLOSSARY, NOTATION, READING } from "./glossary.ts";
import { aiEngineering } from "./lessons/ai-engineering.ts";
import { deepLearning } from "./lessons/deep-learning.ts";
import { foundations } from "./lessons/foundations.ts";
import { machineLearning } from "./lessons/machine-learning.ts";
import { modernAi } from "./lessons/modern-ai.ts";
import { operations } from "./lessons/operations.ts";
import { programming } from "./lessons/programming.ts";
import { research } from "./lessons/research.ts";
import { PROJECTS } from "./projects.ts";
import { WITH_CODE } from "./with-code.ts";
import { WORKSHOPS } from "./workshops.ts";

export const ai: Domain = {
  id: "ai", title: "AI and machine learning", short: "AI",
  promise: "From a single arrow to transformers and agents, with a working model in every lesson.",
  intro: "You need school maths.",
  headline: "Learn how AI works by moving the parts.",
  goals: ["Explain what happens inside a neural network and a language model", "Train, test and shrink models of your own", "Find out why a model fails, and fix it", "Keep data, models and assistants healthy once they are live"],
  icon: "M5 7a2 2 0 1 0 0-.01M5 17a2 2 0 1 0 0-.01M12 12a2 2 0 1 0 0-.01M19 12a2 2 0 1 0 0-.01M6.7 8.2l3.7 2.6M6.7 15.8l3.7-2.6M14 12h3",
  accent: { light: "#b4470b", dark: "#ff9a4d" },
  courses: [
    { id: "programming", title: "Programming for AI", promise: "Write and read the Python that every later lesson assumes, one small program at a time.", goals: ["Store values and repeat work with loops", "Package steps into functions", "Search, sort and judge what a program costs", "Handle arrays, shapes, plots and tables", "Debug, test and read real model code"], lessons: programming },
    { id: "foundations", title: "Mathematical foundations", promise: "The handful of ideas everything else is built from: arrows, slopes and chance.", goals: ["Compare two things as arrows", "Say how a result changes when an input does", "Work with chance without fooling yourself"], lessons: foundations },
    { id: "machine-learning", title: "Machine learning", promise: "How a program improves from examples, and how it fools itself.", goals: ["Choose a model that fits the data", "Train it and judge it honestly", "Notice when it has only learned by heart"], lessons: machineLearning },
    { id: "deep-learning", title: "Deep learning", promise: "From one artificial neuron to networks that see, remember and pay attention.", goals: ["Follow a signal forwards and an error backwards", "Pick layers, optimizers and safeguards", "Read what a trained network has learned"], lessons: deepLearning },
    { id: "modern-ai", title: "Modern AI", promise: "Open up a language model and watch each part do its job.", goals: ["Sort, tag, summarise and translate text the classical way", "Follow a sentence through a transformer", "Compare the ways of adapting a model", "Say what newer designs change, and why"], lessons: modernAi },
    { id: "ai-engineering", title: "AI engineering", promise: "Train it, shrink it, measure it, run it and give it tools.", goals: ["Estimate memory, time and cost", "Make a model small and fast", "Run it for real people and measure whether it helps"], lessons: aiEngineering },
    { id: "operations", title: "DataOps, MLOps, LLMOps and AIOps", promise: "Follow one app from its raw data to the night shift, and keep it working all the way.", goals: ["Stop bad data, bad models and bad prompts before guests notice them", "Notice when a model goes stale, and train it again in time", "Say what an assistant costs, and limit what it can do wrong", "Keep people safe: privacy, attacks, moderation and incidents", "Turn fifty alarms into one cause"], lessons: operations },
    { id: "research", title: "Research frontier", promise: "Look inside models, let them plan and dream, and judge results like a scientist.", goals: ["Find out which part of a model does what", "Let a program think ahead before it acts", "Tell a real improvement from luck"], lessons: research },
  ],
  connections: CONNECTIONS,
  paths: [
    { id: "learn-to-program", title: "Learn to program for AI", who: "You have never programmed, or not for years, and want to read and write the code in these lessons.", goals: ["reading-model-code"] },
    { id: "from-zero", title: "Start from zero", who: "You know school maths and want to train your first network. New to programming? Take Learn to program for AI first.", goals: ["overfitting", "activation-functions", "backpropagation"] },
    { id: "language-before-after", title: "Language, before and after transformers", who: "You want the classical language tasks first, then the transformer that replaced them.", goals: ["machine-translation", "transformers", "rag"] },
    { id: "language-models", title: "How a chatbot works", who: "You want to understand what happens between your question and the answer.", goals: ["transformers", "sampling", "chain-of-thought", "rlhf", "agents"] },
    { id: "invent", title: "Models that invent", who: "You want to know how a program can make pictures that never existed.", goals: ["gans", "latent-diffusion"] },
    { id: "see", title: "Teach a computer to see", who: "You have photos and want to find, count or outline what is in them.", goals: ["data-augmentation", "object-detection", "image-segmentation"] },
    { id: "ask-documents", title: "Answers from your documents", who: "You have manuals, contracts or notes, and want an assistant that answers from them.", goals: ["hnsw", "chunking", "reranking", "rag-evaluation", "structured-output"] },
    { id: "ship-it", title: "Make models small and fast", who: "You can train a model and now have to run it for real people.", goals: ["distributed-training", "lora", "model-compression", "continuous-batching", "speculative-decoding", "edge-ai", "deployment"] },
    { id: "build-agents", title: "Build an agent", who: "You want a model that does things for you, and you want to be able to rely on it.", goals: ["mcp", "agent-planning", "multi-agent", "agent-testing"] },
    { id: "tables", title: "Predict from tables", who: "Your data is in rows and columns, and you want a forecast you can trust and explain.", goals: ["gradient-boosting", "forecasting", "explaining-predictions", "fairness"] },
    { id: "run-it", title: "Keep AI running", who: "Something with AI in it is live, and you have to keep it healthy.", goals: ["error-budgets", "feedback-loops", "llm-tracing", "llm-costs", "prompt-injection", "capacity-planning", "root-cause"] },
    { id: "trust-and-safety", title: "Trust and safety", who: "You want AI that does not harm the people who use it, and proof that it does not.", goals: ["privacy-and-differential-privacy", "red-teaming", "provenance-and-watermarking", "content-moderation", "governance-and-regulation", "incidents-and-oversight"] },
    { id: "research", title: "Think like a researcher", who: "You know how networks learn and want to work on open questions.", goals: ["activation-patching", "sparse-autoencoders", "linear-probes", "world-models", "continual-learning", "multiple-comparisons"] },
  ],
  labs: WORKSHOPS,
  projects: PROJECTS,
  exercises: { calculations: CALCULATIONS, predictions: PREDICTIONS, code: CODE_TASKS },
  challenges: CHALLENGES,
  resources: { glossary: GLOSSARY, notation: NOTATION, reading: READING },
  hero: "",
  tastes: [
    { lesson: "linear-regression", line: "Move a line by hand, then let gradient descent do it" },
    { lesson: "convolutional-networks", line: "Draw a picture and slide a filter over it" },
    { lesson: "transformers", line: "Watch two layers of attention continue a pattern" },
    { lesson: "rlhf", line: "Vote on answers until an assistant copies your taste" },
    { lab: "operations-room", line: "Take the night shift and find out what broke" },
    { lab: "transformer", line: "Train a whole transformer and look inside it" },
    { lab: "playground", line: "Build your own network in the playground" },
  ],
  withCode: WITH_CODE,
  library: ["tensor", "transformer", "texts", "jepa", "robot", "research", "clustering", "maths", "methods", "deep", "modern", "practice", "shift", "frontier", "ml"].map((f) => `src/domains/ai/lib/${f}.ts`).concat("src/lib/num.ts"),
  bareKeys: true,
};
