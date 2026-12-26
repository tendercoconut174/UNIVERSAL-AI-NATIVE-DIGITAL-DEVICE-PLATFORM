/**
 * What a lesson is made of. Lessons are plain data: no layout, no React.
 * Text may use **bold**, `code` and $inline maths$.
 */
export type LevelId = "foundations" | "machine-learning" | "deep-learning" | "modern-ai" | "ai-engineering" | "research";

export interface Level { id: LevelId; title: string; promise: string; lessons: Lesson[] }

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

export interface Lesson {
  slug: string;
  title: string;
  /** One sentence that says what you will be able to see or do. */
  summary: string;
  minutes: number;
  /** Other names people search for. */
  also?: string[];
  /** Lessons to do first, by slug. */
  needs?: string[];
  intuition: string[];
  picture: { d: Diagram; say: string }[];
  maths: { tex: string; say: string }[];
  /** What is on the bench, in a sentence. The lab itself is registered under the lesson's slug. */
  bench: string;
  experiments: Experiment[];
  hood: string[];
  code?: string;
  practice: string[];
  quiz: Question[];
  deeper: string[];
}
