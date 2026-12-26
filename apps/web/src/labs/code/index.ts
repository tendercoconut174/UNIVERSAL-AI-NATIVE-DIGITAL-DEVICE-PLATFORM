import { engineering } from "./engineering.ts";
import { generative } from "./generative.ts";
import { labs } from "./labs.ts";
import { language } from "./language.ts";
import { learning } from "./learning.ts";
import { maths } from "./maths.ts";
import { networks } from "./networks.ts";
import { research } from "./research.ts";
import type { Code } from "./tag.ts";

export { plain } from "./tag.ts";
/** Lesson slug → the program behind its bench, written from the current settings. */
export const CODE: Record<string, Code> = { ...maths, ...learning, ...networks, ...language, ...engineering, ...generative, ...labs, ...research };
