import type { Lesson } from "../../types.ts";
import { ADDRESSES } from "./fundamentals/addresses.ts";
import { BORDER } from "./fundamentals/border.ts";
import { LOCAL } from "./fundamentals/local.ts";
import { NAMES } from "./fundamentals/names.ts";
import { PACKETS } from "./fundamentals/packets.ts";
import { ROUTES } from "./fundamentals/routes.ts";
import { SECURE } from "./fundamentals/secure.ts";
import { TRANSPORT } from "./fundamentals/transport.ts";

/** Eight chapters, in the order in which they build on each other. */
export const fundamentals: Lesson[] = [...PACKETS, ...ADDRESSES, ...LOCAL, ...ROUTES, ...TRANSPORT, ...BORDER, ...NAMES, ...SECURE];
