import type { Lesson } from "../../types.ts";
import { DATA_AND_ALGORITHMS } from "./programming/data-and-algorithms.ts";
import { DEBUGGING_LESSON, LISTS_LESSON, NUMPY_LESSON } from "./programming/data-and-fixing.ts";
import { FIRST_PROGRAMS } from "./programming/first-programs.ts";
import { NUMBERS_AND_TABLES } from "./programming/numbers-and-tables.ts";
import { REAL_PROGRAMS } from "./programming/real-programs.ts";

/** Programming for AI: first programs, data and algorithms, numbers and tables, real programs. */
export const programming: Lesson[] = [
  ...FIRST_PROGRAMS,
  LISTS_LESSON,
  ...DATA_AND_ALGORITHMS,
  NUMPY_LESSON,
  ...NUMBERS_AND_TABLES,
  DEBUGGING_LESSON,
  ...REAL_PROGRAMS,
];
