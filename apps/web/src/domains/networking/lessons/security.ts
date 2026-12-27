import type { Lesson } from "../../types.ts";
import { PASSWORDS } from "./security/passwords.ts";
import { PEOPLE } from "./security/people.ts";
import { WPA3 } from "./security/wpa3.ts";

/** Three chapters, in the order in which they build on each other. */
export const security: Lesson[] = [...PASSWORDS, ...WPA3, ...PEOPLE];
