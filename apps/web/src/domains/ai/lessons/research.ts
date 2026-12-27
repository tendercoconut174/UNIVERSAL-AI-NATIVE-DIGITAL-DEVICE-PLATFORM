import type { Lesson } from "../../types.ts";
import { ACTING } from "./research/act.ts";
import { AHEAD } from "./research/ahead.ts";
import { CHANGING } from "./research/change.ts";
import { CHIPS } from "./research/chips.ts";
import { FAIR } from "./research/fair.ts";
import { INSIDE } from "./research/inside.ts";

/** Six chapters, in the order in which they build on each other. */
export const research: Lesson[] = [...INSIDE, ...CHANGING, ...AHEAD, ...ACTING, ...CHIPS, ...FAIR];
