import type { Lesson } from "../../types.ts";
import { DATA_AND_FIXING } from "./programming/data-and-fixing.ts";
import { FIRST_PROGRAMS } from "./programming/first-programs.ts";

/** Stage 1 of Programming for AI: first programs, then data, numbers and fixing. */
export const programming: Lesson[] = [...FIRST_PROGRAMS, ...DATA_AND_FIXING];
