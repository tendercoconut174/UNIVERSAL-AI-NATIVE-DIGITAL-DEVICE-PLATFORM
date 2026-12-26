import type { Lesson } from "../../types.ts";
import { ADAPTING } from "./modern-ai/adapting.ts";
import { ATTENTION } from "./modern-ai/attention.ts";
import { LANGUAGE } from "./modern-ai/language.ts";
import { RAG } from "./modern-ai/rag.ts";
import { SEARCH } from "./modern-ai/search.ts";
import { SENSES } from "./modern-ai/senses.ts";
import { SMALLER } from "./modern-ai/smaller.ts";
import { TRANSFORMERS } from "./modern-ai/transformers.ts";

/** Eight chapters, in the order in which they build on each other. */
export const modernAi: Lesson[] = [...ATTENTION, ...TRANSFORMERS, ...LANGUAGE, ...ADAPTING, ...SMALLER, ...SEARCH, ...RAG, ...SENSES];
