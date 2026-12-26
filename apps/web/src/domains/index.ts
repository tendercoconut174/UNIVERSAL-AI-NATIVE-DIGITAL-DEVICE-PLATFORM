import { ai } from "./ai/index.ts";
import { compile, type Entry, type LabEntry, type World } from "./compile.ts";
import { linux } from "./linux/index.ts";
import { networking } from "./networking/index.ts";
import type { Domain } from "./types.ts";

/** Every domain on the platform, in the order of the front page. Its benches are registered in client.tsx. */
export const DOMAINS: Domain[] = [ai, networking, linux];

const WORLDS = compile(DOMAINS);
export const world = (id: string): World | undefined => WORLDS.get(id);
export const worlds = (): World[] => [...WORLDS.values()];

/** The little that lists and search need, without shipping lesson text to the browser. */
export interface Card { slug: string; title: string; summary: string; also: string[]; href: string }
export const card = (w: World, e: Entry): Card => ({ slug: e.key, title: e.lesson.title, summary: e.lesson.summary, also: e.lesson.also ?? [], href: `/${w.domain.id}/learn/${e.lesson.slug}` });
export const labCard = (w: World, e: LabEntry): Card => ({ slug: e.key, title: e.lab.title, summary: e.lab.summary, also: e.lab.also, href: `/${w.domain.id}/labs/${e.lab.slug}` });
/** The lessons that a domain teaches itself, in the order of its courses. */
export const ownLessons = (w: World): Entry[] => [...w.lessons.values()].filter((e) => e.owner === w.domain);
