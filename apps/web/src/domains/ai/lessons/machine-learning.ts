import type { Lesson } from "../../types.ts";
import { CLUSTERING } from "./clustering.ts";
import { BASICS } from "./machine-learning/basics.ts";
import { CLASSIFICATION } from "./machine-learning/classification.ts";
import { FEATURES } from "./machine-learning/features.ts";
import { NEIGHBOURS } from "./machine-learning/neighbours.ts";
import { OVERFITTING } from "./machine-learning/overfitting.ts";
import { RECOMMEND } from "./machine-learning/recommend.ts";
import { REDUCTION } from "./machine-learning/reduction.ts";
import { REGRESSION } from "./machine-learning/regression.ts";
import { REWARDS } from "./machine-learning/rewards.ts";
import { SERIES } from "./machine-learning/series.ts";
import { TESTING } from "./machine-learning/testing.ts";
import { TREES } from "./machine-learning/trees.ts";

/** Thirteen chapters, in the order in which they build on each other. */
export const machineLearning: Lesson[] = [
  ...BASICS, ...REGRESSION, ...CLASSIFICATION, ...TESTING, ...OVERFITTING, ...FEATURES, ...NEIGHBOURS, ...TREES,
  ...CLUSTERING, ...REDUCTION, ...RECOMMEND, ...SERIES, ...REWARDS,
];
