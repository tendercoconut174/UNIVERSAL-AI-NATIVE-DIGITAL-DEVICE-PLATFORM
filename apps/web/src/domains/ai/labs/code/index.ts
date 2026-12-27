import { clustering } from "./clustering.ts";
import { engineering } from "./engineering.ts";
import { frontier } from "./frontier.ts";
import { generative } from "./generative.ts";
import { labs } from "./labs.ts";
import { language } from "./language.ts";
import { learning } from "./learning.ts";
import { maths } from "./maths.ts";
import { deep } from "./deep.ts";
import { llm } from "./llm.ts";
import { methods } from "./methods.ts";
import { networks } from "./networks.ts";
import { practice } from "./practice.ts";
import { research } from "./research.ts";
import { shift } from "./shift.ts";
import type { Code } from "../../../../labs/kit/program.ts";

/** Lesson slug → the program behind its bench, written from the current settings. */
export const CODE: Record<string, Code> = { ...maths, ...learning, ...clustering, ...methods, ...deep, ...llm, ...practice, ...shift, ...networks, ...language, ...engineering, ...generative, ...labs, ...research, ...frontier };
export const worker = () => new Worker(new URL("./run.worker.ts", import.meta.url), { type: "module" });
