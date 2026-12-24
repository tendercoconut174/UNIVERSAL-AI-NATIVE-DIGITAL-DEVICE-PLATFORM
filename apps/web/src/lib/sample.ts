import type { RehearsalDevice, RehearsalReport } from "./types";
import recorded from "./sample-rehearsal.json";

/** Unedited output of rehearse.py from a test machine set up with a small sensor service. */
export const SAMPLE = recorded as { title: string; change: string; device: RehearsalDevice; report: RehearsalReport };
