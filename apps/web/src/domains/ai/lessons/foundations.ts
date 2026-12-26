import type { Lesson } from "../../types.ts";
import { CHANCE } from "./foundations/chance.ts";
import { MATRICES } from "./foundations/matrices.ts";
import { SETTINGS } from "./foundations/settings.ts";
import { SLOPES } from "./foundations/slopes.ts";
import { STATISTICS } from "./foundations/statistics.ts";
import { VECTORS } from "./foundations/vectors.ts";

/** Seven chapters, in the order in which they build on each other. */
export const foundations: Lesson[] = [...VECTORS, ...MATRICES, ...SLOPES, ...CHANCE, ...STATISTICS, ...SETTINGS];
