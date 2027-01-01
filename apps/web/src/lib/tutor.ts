/**
 * The scripted tutor and the guided lesson runtime, as pure data and pure
 * functions. No React, no storage, no network, no model: every word the
 * tutor says is derived from material the lesson already authored — its
 * idea, mistakes, experiments, quiz explanations and prerequisite reasons —
 * so it works offline, says nothing the content does not support, and can
 * be tested like everything else. The component that shows it is
 * components/tutor.tsx; this file is the engine it renders.
 *
 * A lesson compiled into beats is a view over the lesson, never a second
 * copy of it: beats point at the existing steps and parts, free-scroll
 * stays the default, and nothing is gated behind the tutor.
 */
import type { Kind, Lesson } from "../domains/types.ts";
import { checkParams, sanitiseParams, type BenchManifest, type ParamValue } from "../labs/kit/manifest.ts";
import { describeScene, diagramToScene, sceneHighlights } from "./scene.ts";

export type BeatKind = "explain" | "predict" | "manipulate" | "check" | "reflect";

/** A bench setting the tutor may offer, as data. Applied only through the manifest whitelist. */
export interface TutorAction {
  type: "bench-preset";
  label: string;
  params: Record<string, ParamValue>;
}

export interface Beat {
  id: BeatKind;
  kind: BeatKind;
  title: string;
  /** The existing lesson step this beat lives in (hash target). */
  step: "idea" | "try" | "how" | "finish" | "more";
  /** The Socratic prompt: a question first, never the answer. */
  prompt: string;
  /** Authored material behind the prompt, shown when the learner wants it. */
  detail?: string;
  action?: TutorAction;
  /** The lesson picture as data: generated description plus highlightable element ids. */
  scene?: { description: string; highlights: { id: string; label: string }[] };
}

export interface BeatInput {
  lesson: Lesson;
  /** Which evidence kinds this lesson offers beyond its questions. */
  kinds?: Kind[];
  /** The authored prediction, when the lesson has one. */
  prediction?: { ask: string; what: string; because: string; start: Record<string, ParamValue>; change: Record<string, ParamValue> };
  challenges?: number;
}

const firstSentence = (text: string) => {
  const clean = text.replace(/\*\*/g, "").trim();
  const end = clean.search(/[.!?](\s|$)/);
  return end >= 0 ? clean.slice(0, end + 1) : clean;
};

/**
 * One lesson as five beats. Every lesson derives all five from what it
 * already has; a lesson with no authored prediction predicts over its
 * first experiment instead, and the check beat names only the evidence
 * kinds the lesson really offers.
 */
export function deriveBeats({ lesson: l, kinds = ["questions"], prediction, challenges = 0 }: BeatInput): Beat[] {
  const experiment = l.experiments[0];
  const checkNames: Record<Kind, string> = {
    questions: "the quick questions", calculation: "working one out",
    prediction: "predicting the bench", code: "writing the code", challenge: "a challenge",
  };
  const checks = kinds.map((k) => checkNames[k]).join(", ");
  const mistake = l.detail?.mistakes[0];
  return [
    {
      id: "explain", kind: "explain", title: "Explain it back", step: "idea",
      prompt: l.idea
        ? `Before reading on: ${firstSentence(l.idea.problem)} What would you reach for, and why?`
        : `In your own words first: what is ${l.title.toLowerCase()} for?`,
      detail: l.idea?.what ?? l.summary,
      ...(l.picture[0] ? { scene: { description: describeScene(diagramToScene(l.picture[0].d)), highlights: sceneHighlights(diagramToScene(l.picture[0].d)) } } : {}),
    },
    {
      id: "predict", kind: "predict", title: "Predict first", step: prediction ? "more" : "try",
      prompt: prediction
        ? `${prediction.ask} Commit to a direction before the bench moves — being wrong here is information, not failure.`
        : experiment
          ? `The first experiment asks: ${firstSentence(experiment.try)} What do you expect to happen, and what would change your mind?`
          : `What do you expect the bench to do when you push it? Say it before you touch it.`,
      ...(experiment?.set ? { action: { type: "bench-preset" as const, label: "Set up the first experiment", params: experiment.set } } : {}),
    },
    {
      id: "manipulate", kind: "manipulate", title: "Move the parts", step: "try",
      prompt: `${l.bench} Change one thing at a time and watch what answers. Which control matters most, and which barely matters?`,
      detail: l.experiments.length
        ? `${l.experiments.length} guided experiments are waiting in Try it. Do at least one slowly enough to say why it did that.`
        : undefined,
      ...(experiment?.set ? { action: { type: "bench-preset" as const, label: "Set up the first experiment", params: experiment.set } } : {}),
    },
    {
      id: "check", kind: "check", title: "Check yourself", step: "finish",
      prompt: `Now show it without the text: ${checks}${challenges ? `, and ${challenges === 1 ? "a challenge" : `${challenges} challenges`} in Practise more` : ""}. Hints are there if you want them — using one is recorded, so the mark stays honest.`,
    },
    {
      id: "reflect", kind: "reflect", title: "Say what changed", step: "how",
      prompt: mistake
        ? `One way this goes wrong: ${firstSentence(mistake.see)} Why does that happen, and how would you catch it?`
        : `What can you explain now that you could not at the start? Where would this break in real work?`,
      detail: mistake?.fix ?? l.deeper[0] ?? l.practice[0],
    },
  ];
}

/** Where a learner stands in guided mode. Kept per lesson, resumable, dismissible. */
export interface GuidedState {
  /** The beat showing, by id. */
  at: BeatKind;
  /** Beats the learner marked done. */
  done: BeatKind[];
  /** Guided mode is showing. Dismissing keeps `at`/`done` for resume. */
  on: boolean;
}

export const guidedStart = (beats: Beat[]): GuidedState => ({ at: beats[0].id, done: [], on: true });

export type GuidedMove =
  | { type: "next" } | { type: "back" } | { type: "goto"; beat: BeatKind }
  | { type: "complete" } | { type: "dismiss" } | { type: "resume" } | { type: "restart" };

/** The beat state machine. Pure: same state and move, same next state. */
export function guidedMove(state: GuidedState, beats: Beat[], move: GuidedMove): GuidedState {
  const i = Math.max(0, beats.findIndex((b) => b.id === state.at));
  switch (move.type) {
    case "next": return { ...state, on: true, at: beats[Math.min(beats.length - 1, i + 1)].id };
    case "back": return { ...state, on: true, at: beats[Math.max(0, i - 1)].id };
    case "goto": return beats.some((b) => b.id === move.beat) ? { ...state, on: true, at: move.beat } : state;
    case "complete": {
      const done = state.done.includes(state.at) ? state.done : [...state.done, state.at];
      return { ...state, done, at: beats[Math.min(beats.length - 1, i + 1)].id };
    }
    case "dismiss": return { ...state, on: false };
    case "resume": return { ...state, on: true };
    case "restart": return guidedStart(beats);
  }
}

/** A saved guided state, believed only as far as it matches this lesson's beats. */
export function parseGuided(value: unknown, beats: Beat[]): GuidedState | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<GuidedState>;
  const ids = new Set(beats.map((b) => b.id));
  if (!v.at || !ids.has(v.at) || typeof v.on !== "boolean" || !Array.isArray(v.done)) return null;
  return { at: v.at, on: v.on, done: [...new Set(v.done.filter((d): d is BeatKind => ids.has(d)))] };
}

/**
 * How much a hint may still count. A nudge costs nothing; a stronger hint
 * caps the mark at the one-miss score; a worked step caps it at the
 * shown-solution score, the same honesty the code task already applies.
 */
export const assistedScore = (score: number, hintLevel: number): number =>
  Math.min(score, hintLevel >= 3 ? 0.25 : hintLevel === 2 ? 0.6 : 1);

/** A hint ladder: nudge, stronger hint, worked step. In that order, always. */
export type HintLadder = [string, string, string];

export function quizHints(q: { why: string; mistakes?: { see: string; fix: string }[]; terms?: string[] }): HintLadder {
  const mistake = q.mistakes?.[0];
  return [
    mistake
      ? `Think about what goes wrong here: ${firstSentence(mistake.see)} Which option avoids that?`
      : q.terms?.length
        ? `Start from the words: what does “${q.terms[0]}” mean here, exactly? Rule out any option that uses it loosely.`
        : "Rule out the option that would make the bench do nothing. What is left?",
    `The shape of the answer: ${firstSentence(q.why)} Which option says that?`,
    q.why,
  ];
}

export function calculationHints(how: string, maths?: string): HintLadder {
  return [
    maths ? `Which line of the maths fits? ${firstSentence(maths)} Write the numbers into it before touching a calculator.` : "Write down what each number in the question stands for, then which quantity is being asked for.",
    "Do it in two steps: work out the middle quantity first, check its size makes sense, then finish.",
    how,
  ];
}

export function predictionHints(p: { ask: string; what: string; because: string }): HintLadder {
  return [
    `Watch only “${p.what}”. What pushes it, and does the change push harder or softer?`,
    `Think about what stays fixed while the change happens. ${firstSentence(p.because)}`,
    p.because,
  ];
}

export function codeHints(task: { task: string; name: string; solution: string }): HintLadder {
  const lines = task.solution.split("\n").filter((l) => l.trim());
  return [
    `Say the job in one sentence, then name the smallest case: what should ${task.name} do with the simplest input in the tests?`,
    lines.length > 1 ? `One way in: start from \`${lines[0].trim()}\` and build the body from the test cases, one at a time.` : "Build it from the test cases, one at a time, and run after each.",
    `One solution:\n\n\`\`\`\n${task.solution}\n\`\`\``,
  ];
}

export function challengeHints(c: { hint: string; because: string }): HintLadder {
  return [
    "Change one control at a time and watch which goal moves. Which goal is hardest to move?",
    c.hint,
    c.because,
  ];
}

/**
 * What the tutor says when a tagged wrong answer is picked. Specific tags
 * name authored material and answer with it; shape tags name a pattern;
 * an item tag is honest about only knowing this distractor.
 */
export function misconceptionResponse(
  tag: string | undefined,
  lesson: { mistakes?: { see: string; fix: string }[]; title: string },
  repair?: { title: string; href: string },
): string {
  const go = repair && repair.title !== lesson.title ? ` The repair is in ${repair.title}, which this builds on.` : "";
  if (!tag) return `Not that one. Try it on the bench, then pick again.${go}`;
  if (tag.startsWith("mistake:")) {
    const m = lesson.mistakes?.[Number(tag.split(":").at(-1))];
    if (m) return `That is the classic slip here: ${firstSentence(m.see)} ${m.fix}${go}`;
  }
  if (tag.startsWith("term:")) return `That option leans on a word used loosely. Check what the term means in this lesson, then pick again.${go}`;
  if (tag.startsWith("topic:")) return `Close to the topic, but that is not what the bench does. Watch the readout while you change one control, then pick again.${go}`;
  if (tag.startsWith("shape:absolute")) return "Watch for “always” and “never”: benches usually have an edge case. Which option survives the extremes?";
  if (tag.startsWith("shape:scale")) return "Check the size, not just the direction: is it really that much bigger or smaller?";
  if (tag.startsWith("shape:no-change")) return "Something does change here. Which readout would move first?";
  if (tag.startsWith("shape:direction")) return "The direction is the trap in that one. Push the control both ways on the bench and watch.";
  if (tag.startsWith("shape:chance")) return "It is not left to chance here: something decides it. What?";
  return `Not that one. Try it on the bench, then pick again.${go}`;
}

/**
 * A tutor bench action, checked against the bench's manifest — the action
 * whitelist. Only declared params, in range, of the right kind, survive;
 * anything else is dropped and reported, never applied.
 */
export function tutorBenchAction(
  manifest: BenchManifest | undefined,
  action: TutorAction,
): { params: Record<string, ParamValue>; problems: string[] } {
  if (!manifest) return { params: {}, problems: ["This bench has no manifest, so the tutor will not move it."] };
  const problems = checkParams(manifest, action.params, "tutor").map((i) => i.problem);
  return { params: sanitiseParams(manifest, action.params), problems };
}

/** How much authored depth the tutor can draw on for one lesson. Measured, not claimed. */
export function tutorCoverage(lesson: Lesson, kinds: Kind[] = ["questions"]) {
  return {
    mistakes: lesson.detail?.mistakes.length ?? 0,
    terms: lesson.idea?.words.length ?? 0,
    experiments: lesson.experiments.length,
    presets: lesson.experiments.filter((e) => e.set).length,
    questions: lesson.quiz.length,
    kinds: kinds.length,
  };
}
