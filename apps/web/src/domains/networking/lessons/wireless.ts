import type { Lesson } from "../../types.ts";
import { CHANNELS } from "./wireless/channels.ts";
import { MOVING } from "./wireless/moving.ts";
import { SIGNAL } from "./wireless/signal.ts";
import { SPEED } from "./wireless/speed.ts";
import { TURNS } from "./wireless/turns.ts";

/** Five chapters, in the order in which they build on each other. */
export const wireless: Lesson[] = [...SIGNAL, ...CHANNELS, ...SPEED, ...TURNS, ...MOVING];
