import type { Lesson } from "../../types.ts";
import { GENERATIVE } from "./deep-learning/generative.ts";
import { IMAGES } from "./deep-learning/images.ts";
import { MEANING } from "./deep-learning/meaning.ts";
import { NETWORKS } from "./deep-learning/networks.ts";
import { SEQUENCES } from "./deep-learning/sequences.ts";
import { TRAINING } from "./deep-learning/training.ts";

/** Six chapters, in the order in which they build on each other. */
export const deepLearning: Lesson[] = [...NETWORKS, ...TRAINING, ...IMAGES, ...MEANING, ...SEQUENCES, ...GENERATIVE];
