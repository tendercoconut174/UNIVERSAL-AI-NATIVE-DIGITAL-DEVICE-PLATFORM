import type { Lesson } from "../../types.ts";
import { ACT } from "./ai-engineering/act.ts";
import { ADAPT } from "./ai-engineering/adapt.ts";
import { LABELS } from "./ai-engineering/labels.ts";
import { MANY } from "./ai-engineering/many.ts";
import { MEASURE } from "./ai-engineering/measure.ts";
import { PREFER } from "./ai-engineering/prefer.ts";
import { SERVING } from "./ai-engineering/serving.ts";
import { TRUST } from "./ai-engineering/trust.ts";

/** Eight chapters, in the order in which they build on each other. */
export const aiEngineering: Lesson[] = [...LABELS, ...PREFER, ...MEASURE, ...TRUST, ...MANY, ...ADAPT, ...SERVING, ...ACT];
