import type { Lesson } from "../../types.ts";
import { GOOD } from "./operations/good.ts";
import { LLMOPS } from "./operations/llm.ts";
import { MOVE } from "./operations/move.ts";
import { NIGHT } from "./operations/night.ts";
import { RELEASE } from "./operations/release.ts";
import { REPEAT } from "./operations/repeat.ts";
import { WATCH } from "./operations/watch.ts";

/** Seven chapters, in the order in which they build on each other. */
export const operations: Lesson[] = [...GOOD, ...MOVE, ...REPEAT, ...RELEASE, ...WATCH, ...LLMOPS, ...NIGHT];
