/**
 * What a lesson is made of. Lessons are plain data: no layout, no React.
 * Text may use **bold**, `code` and $inline maths$.
 */


export type Tone = "pos" | "neg" | "goal" | "plain";

/** Small still pictures for the "Picture it" part. */
export type Diagram =
  | { kind: "flow"; nodes: { t: string; s?: string; tone?: Tone }[]; back?: string }
  | { kind: "grids"; items: (string | { m: number[][]; name?: string; rows?: string[]; cols?: string[] })[] }
  | { kind: "curve"; x: [number, number]; y: [number, number]; xName?: string; yName?: string; lines: { f: (x: number) => number; name?: string; tone?: Tone; dash?: boolean }[]; dots?: { x: number; y: number; tone?: Tone; name?: string }[] }
  | { kind: "bars"; items: { t: string; v: number; tone?: Tone; note?: string }[] }
  | { kind: "tokens"; rows: { name?: string; items: { t: string; tone?: Tone }[] }[] }
  | { kind: "net"; layers: { n: number; name: string }[] };

export interface Experiment {
  /** What to do, as an instruction. */
  try: string;
  /** Lab settings that set it up. The keys belong to the lesson's lab. */
  set?: Record<string, number | string | boolean>;
  /** What happens and why. */
  see: string;
}

export interface Question { q: string; options: string[]; answer: number; why: string }

export interface Table { head: string[]; rows: string[][] }

/**
 * The first step of a lesson, for somebody who has never heard the word. It says what the thing is before anything else.
 * With it, `intuition` is the comparison with daily life, which comes last and may only use what was explained before.
 */
export interface Idea {
  /** What it is, in one or two plain sentences. The first one names it. */
  what: string;
  /** A real situation in which it is needed. */
  problem: string;
  /** Worked through with numbers that can be checked by hand. */
  example: { say: string; table: Table; then: string };
  words: { term: string; means: string }[];
}
/** What somebody needs to know before using it for real. Shown in the third step. */
export interface Detail {
  use: string[];
  avoid: string[];
  mistakes: { see: string; fix: string }[];
  /** Next to its alternatives. */
  compare?: Table;
}

export interface Lesson {
  slug: string;
  /** The name that books and courses use. */
  title: string;
  /** Lessons in a row with the same chapter belong together: one topic, one idea per lesson. */
  chapter?: string;
  /** One plain line that says what it is, for somebody who does not know the name. */
  summary: string;
  minutes: number;
  /** Other names people search for. */
  also?: string[];
  /** Every lesson of a chapter has both. */
  idea?: Idea;
  detail?: Detail;
  intuition: string[];
  picture: { d: Diagram; say: string }[];
  /** `where` explains the symbols that are new. */
  maths: { tex: string; say: string; where?: [symbol: string, means: string][] }[];
  /** What is on the bench, in a sentence. The lab itself is registered under the lesson's slug. */
  bench: string;
  experiments: Experiment[];
  hood: string[];
  code?: string;
  practice: string[];
  quiz: Question[];
  deeper: string[];
}

/** Tasks without a recipe. The bench itself decides whether one is solved: its readouts must meet the goals and its settings the rules. */
export type Compare = "at least" | "at most" | "exactly";
export type Setting = number | string | boolean;
/** `what` is the label of a readout on the lesson's bench. Its first number counts. */
export interface Goal { what: string; is: Compare; value: number | string }
export interface Rule { set: string; is: Compare; value: Setting }
export interface Challenge {
  id: string; slug: string;
  /** Reach a goal, or break the model on purpose. */
  kind: "reach" | "break";
  title: string; task: string;
  /** How the bench is set at the beginning. */
  start: Record<string, Setting>;
  goals: Goal[]; rules?: Rule[];
  hint: string;
  /** One set-up that works, and why. There may be many. */
  solution: Record<string, Setting>; because: string;
}

/**
 * Three ways to show understanding beyond the questions: work something out, predict what the bench will do, and write the code.
 * `leans` names the lesson that a mistake points to. It must be one that this lesson builds on, directly or not.
 */
export type Value = number | string | boolean;
export interface Calculation {
  leans?: string;
  /** Sets of numbers. A new set is used whenever somebody tries again. */
  sets: number[][];
  ask: (...n: number[]) => string;
  answer: (...n: number[]) => number;
  how: (...n: number[]) => string;
}
/** The bench is set to `start`, then to `change`. What it measures decides whether the prediction was right, not this file. */
export interface Prediction { leans?: string; ask: string; what: string; start: Record<string, Value>; change: Record<string, Value>; because: string }
export interface CodeTask {
  leans?: string; name: string; task: string; start: string;
  /** Arguments and expected result. Every test really runs. */
  tests: [unknown[], unknown][];
  solution: string;
}

export interface Links {
  /** Why it is worth learning. */
  why: string;
  /** What has to be understood first, and what it is used for here. */
  needs: Record<string, string>;
  /** Not required, but seen from here it makes more sense. These links may join different fields. */
  near?: Record<string, string>;
}

/** The ways in which somebody can show that they have understood. */
export type Kind = "questions" | "calculation" | "prediction" | "code" | "challenge";

/** A lab of its own, in which several lessons come together. */
export interface Workshop {
  slug: string; title: string; summary: string; also: string[];
  /** What to do first, in a sentence or two. */
  start: string;
  experiments: Experiment[];
  /** Open tasks without prepared settings. `see` names a lesson that helps. */
  tasks?: { t: string; see?: string }[];
  /** What really runs, and what a full-size system does differently. */
  real: string; simpler: string;
  /** Lessons behind it. */
  lessons: string[];
  /** Its name in connections.ts, `lab-<slug>` unless said otherwise. */
  key?: string;
  /** Practice on real work, instead of a closer look at one idea. */
  skill?: true;
}

export interface Course {
  id: string; title: string; promise: string;
  /** What somebody can do at the end. */
  goals: string[];
  lessons: Lesson[];
}

/** A larger piece of work with a result to show. The learner decides when a step is done. */
export interface Project {
  slug: string; title: string; brief: string;
  /** What is needed besides a browser. */
  needs?: string;
  steps: string[];
  /** How to tell that it worked. */
  done: string;
  /** A lab of this domain to do it in. */
  lab?: string;
  lessons: string[];
}

export interface Term { term: string; means: string; slug: string }
export interface Notation { tex: string; means: string }
export interface Reading { title: string; by: string; url: string; why: string; kind: "book" | "watch" | "paper" | "tool" }

/**
 * Everything about one field. The pages, the map, the recommendations, search and progress are made from this,
 * so a new domain is a new folder with one of these and a line in index.ts and client.tsx. See README.
 *
 * Lessons are named by their slug. A lesson of another domain is named "domain:slug", for example "ai:probability".
 * It then appears on this domain's map with everything it builds on, and what is learned there counts here too.
 */
export interface Domain {
  /** First part of every address, for example /ai/map. */
  id: string;
  title: string;
  /** A short name for the menu. */
  short: string;
  promise: string;
  /** What to know before choosing it. */
  intro: string;
  /** Headline of its front page. */
  headline: string;
  /** Title above the code of a lesson that is not Python, such as commands and settings. */
  examples?: string;
  goals: string[];
  /** Drawn in a square of 24 by 24, as lines. */
  icon: string;
  accent: { light: string; dark: string };
  courses: Course[];
  /** Lesson or lab → what it needs and why. The only place where prerequisites are written. */
  connections: Record<string, Links>;
  /** Goals. The way to each one is worked out from the connections. */
  paths: { id: string; title: string; who: string; goals: string[] }[];
  labs: Workshop[];
  projects: Project[];
  exercises: { calculations: Record<string, Calculation>; predictions: Record<string, Prediction>; code: Record<string, CodeTask> };
  challenges: Challenge[];
  resources: { glossary: Term[]; notation: Notation[]; reading: Reading[] };
  /** What the bench on the front page shows. */
  hero: string;
  /** Lessons to be curious about, each with a line that makes you want to. */
  tastes: { lesson?: string; lab?: string; line: string }[];
  /** Lessons and labs whose bench can show its program. */
  withCode?: string[];
  /** Files with functions that those programs use, from the root of the app. */
  library?: string[];
  /** Saved progress names its lessons without the domain. Only for the first domain, whose progress is older than domains. */
  bareKeys?: true;
}
