import type { Diagram, Lesson, Links, Question, Term } from "../domains/types.ts";
import { checkParams, checkReadout, type BenchManifest, type BenchParam } from "../labs/kit/manifest.ts";
import { tooSimilar } from "./practice.ts";
import { diagramToScene, validateScene } from "./scene.ts";

/**
 * The authoring copilot's pure half: a serialisable lesson draft in house
 * format, the validators that judge it, and the export that turns a
 * reviewed draft into patch text for a branch. Nothing here writes
 * content, talks to a provider, or knows who is asking — the server half
 * (server/authoring-core.ts) grounds, generates and gates, and a human
 * still reviews, branches, runs the integrity suite and merges. A draft
 * is a proposal, never a publication.
 *
 * Two authored shapes are not serialisable, so the draft carries checked
 * stand-ins the export expands: a calculation's functions become
 * templates with {0}, {1}… placeholders plus an arithmetic formula over
 * a, b, c… (evaluated here by a small parser, never by eval), and a
 * curve picture — whose lines are functions — is not drafted at all;
 * the other five picture kinds are plain data already.
 */

export const AUTHORING_LIMITS = {
  topic: 200, benchIdea: 600, notes: 1000, prerequisites: 8,
  maxTokens: 6000, timeoutMs: 60_000, rateCount: 10, rateWindowMs: 10 * 60_000,
  benchCode: 12_000, draftJson: 120_000,
} as const;

export interface DraftRequest {
  topic: string; domain: string; course: string; chapter: string;
  prerequisites: string[]; benchIdea: string; notes?: string;
}

/** A calculation before it becomes functions in exercises.ts. */
export interface DraftCalculation {
  sets: number[][];
  /** Templates: {0}, {1}… are the set's numbers, in order. */
  ask: string; how: string;
  /** Arithmetic over a, b, c… (the set's numbers), + - * / % ** and sqrt/abs/exp/log/min/max. */
  answer: string;
  leans?: string;
}
export interface DraftPrediction {
  ask: string; what: string;
  start: Record<string, number | string | boolean>;
  change: Record<string, number | string | boolean>;
  because: string; leans?: string;
}
export interface DraftCodeTask {
  name: string; task: string; start: string;
  tests: [unknown[], unknown][]; solution: string; leans?: string;
}
export interface DraftBench {
  /** Exported component name, PascalCase. */
  component: string;
  /** File under the domain's labs folder, e.g. "drafts.tsx" — a new file is safest. */
  file: string;
  params: BenchParam[];
  readouts: { label: string }[];
  /** Bench TSX against the kit. Shown and exported, never run by the web app. */
  code: string;
}

export interface LessonDraft {
  placement: { domain: string; course: string; chapter: string };
  lesson: Omit<Lesson, "chapter">;
  connections: Links;
  calculation: DraftCalculation;
  prediction?: DraftPrediction;
  codeTask?: DraftCodeTask;
  glossary: Omit<Term, "slug">[];
  bench: DraftBench;
  /** The model's own list of claims a human should check first. */
  checkFirst?: string[];
}

/** What validation needs to know about the world the draft would join. */
export interface DraftContext {
  domain: string;
  courseIds: string[];
  /** Chapters already in the chosen course, in teaching order. */
  chapters: string[];
  /** Every slug (lessons and labs) a connection may name, bare and domain-prefixed. */
  knownSlugs: string[];
  /** Slugs already published in this domain: a draft may not reuse one. */
  takenSlugs: string[];
  /** Existing quiz/practice stems in the domain, for near-duplicate checks. */
  existingStems: string[];
  /** Existing glossary terms, lower-cased. */
  glossaryTerms: string[];
  /** Existing prerequisite edges, slug → slugs it needs. For the cycle preview. */
  needs: Record<string, string[]>;
}

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const str = (v: unknown): string => typeof v === "string" ? v : "";
const arr = (v: unknown): unknown[] => Array.isArray(v) ? v : [];
const strs = (v: unknown): string[] => arr(v).filter((x): x is string => typeof x === "string");
const SLUG = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

/** The author's brief, cleaned. Null when it cannot ground a draft. */
export function cleanRequest(raw: unknown): DraftRequest | null {
  const r = obj(raw);
  const topic = str(r.topic).trim(), domain = str(r.domain).trim();
  const course = str(r.course).trim(), chapter = str(r.chapter).trim();
  const benchIdea = str(r.benchIdea).trim();
  if (!topic || topic.length > AUTHORING_LIMITS.topic) return null;
  if (!SLUG.test(domain) || !SLUG.test(course) || !chapter || chapter.length > 80) return null;
  if (!benchIdea || benchIdea.length > AUTHORING_LIMITS.benchIdea) return null;
  const prerequisites = [...new Set(strs(r.prerequisites).map((s) => s.trim()).filter(Boolean))];
  if (prerequisites.length > AUTHORING_LIMITS.prerequisites) return null;
  if (!prerequisites.every((s) => /^[a-z][a-z0-9:.-]*$/.test(s))) return null;
  const notes = str(r.notes).trim();
  if (notes.length > AUTHORING_LIMITS.notes) return null;
  return { topic, domain, course, chapter, prerequisites, benchIdea, ...(notes ? { notes } : {}) };
}

/* ---------------------------------------------------------- the formula */

/** Evaluate a draft calculation's answer formula. Null when it does not parse or is not finite. */
export function evalFormula(formula: string, values: number[]): number | null {
  const matched = formula.match(/\d+(?:\.\d+)?(?:e[+-]?\d+)?|[a-z]+|\*\*|[-+*/%(),]/gi);
  if (!matched || matched.join("") !== formula.replace(/\s/g, "")) return null;
  const tokens: string[] = matched;
  let at = 0;
  const peek = () => tokens[at];
  const FUN: Record<string, (...n: number[]) => number> = {
    sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, log: Math.log,
    min: Math.min, max: Math.max, floor: Math.floor, ceil: Math.ceil, round: Math.round,
  };
  function expr(): number {
    let v = term();
    while (peek() === "+" || peek() === "-") { const op = tokens[at++]; const r = term(); v = op === "+" ? v + r : v - r; }
    return v;
  }
  function term(): number {
    let v = power();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = tokens[at++]; const r = power();
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  }
  function power(): number {
    const base = atom();
    return peek() === "**" ? (at++, base ** power()) : base;
  }
  function atom(): number {
    const t = tokens[at++];
    if (t === undefined) throw new Error("short");
    if (t === "-") return -atom();
    if (t === "+") return atom();
    if (t === "(") { const v = expr(); if (tokens[at++] !== ")") throw new Error("paren"); return v; }
    if (/^\d/.test(t)) return Number(t);
    if (/^[a-z]+$/i.test(t)) {
      const name = t.toLowerCase();
      if (peek() === "(") {
        at++;
        const args = [expr()];
        while (peek() === ",") { at++; args.push(expr()); }
        if (tokens[at++] !== ")") throw new Error("paren");
        const f = FUN[name];
        if (!f) throw new Error("function");
        return f(...args);
      }
      const i = name.length === 1 ? name.charCodeAt(0) - 97 : -1;
      if (i < 0 || i >= values.length) throw new Error("variable");
      return values[i];
    }
    throw new Error("token");
  }
  try {
    const v = expr();
    return at === tokens.length && Number.isFinite(v) ? v : null;
  } catch { return null; }
}

const fill = (template: string, values: number[]) =>
  template.replace(/\{(\d+)\}/g, (_, i) => String(values[Number(i)] ?? `{${i}}`));

/* ---------------------------------------------------------- validation */

/**
 * Judge a draft against house format and the world it would join. Every
 * problem is a plain sentence; an empty list means "ready for a human to
 * review", never "correct" — facts are the reviewer's job, and the full
 * integrity suite still runs on the branch.
 */
export function validateDraft(raw: unknown, ctx: DraftContext): string[] {
  const problems: string[] = [];
  const bad = (p: string) => problems.push(p);
  const draft = obj(raw);
  const placement = obj(draft.placement), lesson = obj(draft.lesson);
  const slug = str(lesson.slug);

  if (str(placement.domain) !== ctx.domain) bad(`placement.domain is "${str(placement.domain)}", not ${ctx.domain}`);
  if (!ctx.courseIds.includes(str(placement.course))) bad(`placement.course "${str(placement.course)}" is not a course in ${ctx.domain}`);
  if (!str(placement.chapter).trim()) bad("placement.chapter is empty: chapter lessons carry idea and detail");

  if (!SLUG.test(slug)) bad(`lesson.slug "${slug}" is not a slug`);
  else if (ctx.takenSlugs.includes(slug)) bad(`lesson.slug "${slug}" is already published in ${ctx.domain}: slugs are permanent, choose another`);
  const title = str(lesson.title);
  if (!title || title.length > 80) bad("lesson.title is missing or over 80 characters");
  const summary = str(lesson.summary);
  if (!summary || summary.length >= 130) bad("lesson.summary must be one plain line under 130 characters");
  const minutes = lesson.minutes;
  if (typeof minutes !== "number" || minutes < 4 || minutes > 30) bad("lesson.minutes must be between 4 and 30");

  const idea = obj(lesson.idea), detail = obj(lesson.detail);
  const what = str(idea.what);
  const firstWord = title.replace(/^What /, "").split(/[\s:,]/)[0]?.toLowerCase().replace(/s$/, "") ?? "";
  if (!what || !str(idea.problem)) bad("idea needs what and problem");
  else if (firstWord && !what.split(/\. /)[0].toLowerCase().includes(firstWord))
    bad("idea.what's first sentence must name the thing itself (house rule)");
  const example = obj(idea.example), table = obj(example.table);
  const head = strs(table.head), rows = arr(table.rows);
  if (!str(example.say) || !str(example.then) || head.length < 2 || rows.length < 2
    || rows.some((r) => !Array.isArray(r) || r.length !== head.length))
    bad("idea.example needs say, then, and a table whose rows match its head");
  if (arr(idea.words).length < 3) bad("idea.words needs at least three words explained");
  if (strs(detail.use).length < 2 || strs(detail.avoid).length < 2 || arr(detail.mistakes).length < 2)
    bad("detail needs at least two use, two avoid and two mistakes");

  for (const part of ["intuition", "hood", "practice", "deeper"] as const)
    if (!strs(lesson[part]).length) bad(`lesson.${part} is empty: all eight parts are required`);
  const maths = arr(lesson.maths).map(obj);
  if (!maths.length || maths.some((m) => !str(m.tex) || !str(m.say))) bad("lesson.maths needs tex and say for every line");
  else if (!maths.some((m) => arr(m.where).length)) bad("lesson.maths: nobody explains the symbols (a where list is required)");
  if (!str(lesson.bench)) bad("lesson.bench must say in a sentence what is on the bench");

  const pictures = arr(lesson.picture).map(obj);
  if (!pictures.length) bad("lesson.picture is empty");
  pictures.forEach((p, i) => {
    const d = obj(p.d);
    if (!str(p.say)) bad(`picture ${i + 1} has no say line`);
    if (d.kind === "curve") { bad(`picture ${i + 1} is a curve: draft pictures are plain data, use bars or flow`); return; }
    if (!["flow", "grids", "bars", "tokens", "net"].includes(str(d.kind))) { bad(`picture ${i + 1} has unknown kind "${str(d.kind)}"`); return; }
    try {
      for (const issue of validateScene(diagramToScene(d as unknown as Diagram)))
        bad(`picture ${i + 1}: ${issue}`);
    } catch { bad(`picture ${i + 1} does not form a valid scene`); }
  });

  const quiz = arr(lesson.quiz).map(obj) as unknown as Question[];
  if (quiz.length < 2) bad("lesson.quiz needs at least two questions");
  const positions = new Map<number, number>();
  quiz.forEach((q, i) => {
    const options = strs(q.options);
    if (!str(q.q) || options.length < 2 || options.length > 4) bad(`quiz ${i + 1}: needs a question and 2–4 options`);
    else if (new Set(options.map((o) => o.trim().toLowerCase())).size !== options.length) bad(`quiz ${i + 1}: options are not distinct`);
    if (typeof q.answer !== "number" || q.answer < 0 || q.answer >= options.length) bad(`quiz ${i + 1}: answer does not name an option`);
    else positions.set(q.answer, (positions.get(q.answer) ?? 0) + 1);
    if (!str(q.why)) bad(`quiz ${i + 1}: no why`);
    if (str(q.q) && ctx.existingStems.some((s) => tooSimilar(str(q.q), s)))
      bad(`quiz ${i + 1} near-duplicates a question already in ${ctx.domain}`);
  });
  if (quiz.length >= 3 && positions.size === 1)
    bad("quiz answers all sit in the same position: balance them (the shuffle hides it, the draft should not rely on that)");

  const experiments = arr(lesson.experiments).map(obj);
  if (experiments.length < 3) bad("lesson.experiments needs at least three");
  experiments.forEach((e, i) => { if (!str(e.try) || !str(e.see)) bad(`experiment ${i + 1} needs try and see`); });

  /* The bench, its declared manifest, and every seam that sets it. */
  const bench = obj(draft.bench);
  const component = str(bench.component), file = str(bench.file), code = str(bench.code);
  if (!/^[A-Z][A-Za-z0-9]*$/.test(component)) bad("bench.component must be a PascalCase component name");
  if (!/^[a-z][a-z0-9-]*\.tsx$/.test(file)) bad("bench.file must be a plain .tsx file name in the labs folder");
  if (!code || code.length > AUTHORING_LIMITS.benchCode) bad("bench.code is missing or over the size cap");
  const params = arr(bench.params).map(obj) as unknown as BenchParam[];
  const readouts = arr(bench.readouts).map(obj);
  if (!params.length) bad("bench.params declares nothing: experiments cannot set an undeclared bench");
  if (!readouts.length) bad("bench.readouts declares nothing: a prediction needs a readout to watch");
  const paramKeys = new Set<string>();
  for (const p of params) {
    if (!/^[a-z][A-Za-z0-9]*$/.test(str(p.key))) bad(`bench param "${str(p.key)}" is not a plain key`);
    if (paramKeys.has(p.key)) bad(`bench param "${p.key}" is declared twice`);
    paramKeys.add(p.key);
    if (typeof p.default !== p.kind) bad(`bench param "${p.key}" default does not match its kind ${p.kind}`);
    if (p.kind === "number" && p.min !== undefined && p.max !== undefined && p.min > p.max)
      bad(`bench param "${p.key}" has min above max`);
    if (p.kind === "string" && p.options && !p.options.includes(p.default as string))
      bad(`bench param "${p.key}" default is not one of its options`);
  }
  const manifest: BenchManifest = {
    version: 1, domain: ctx.domain, slug: slug || "draft", component, module: file,
    params, readouts: readouts.map((r) => ({ id: str(r.label), label: str(r.label) })),
    actions: ["set"], code: false,
  };
  experiments.forEach((e, i) => {
    if (e.set && typeof e.set === "object")
      for (const issue of checkParams(manifest, e.set as Record<string, unknown>, `experiment ${i + 1}`))
        bad(`${issue.where} ${issue.problem}`);
  });

  if (code) {
    if (!new RegExp(`export function ${component}\\b`).test(code)) bad(`bench.code does not export ${component}`);
    if (!/useParams\(\{/.test(code)) bad("bench.code does not hold its settings in useParams: experiments could not set it");
    for (const p of params) if (!new RegExp(`\\b${p.key}\\b`).test(code)) bad(`bench.code never mentions param "${p.key}"`);
    for (const r of readouts) if (!code.includes(str(r.label))) bad(`bench.code never shows readout "${str(r.label)}"`);
    for (const line of code.split("\n").filter((l) => /^\s*import\b/.test(l)))
      if (!/from\s+["'](\.\/kit|@\/labs\/kit[^"']*|react)["']/.test(line))
        bad(`bench.code imports outside the kit: ${line.trim().slice(0, 80)}`);
    for (const banned of ["fetch(", "eval(", "Function(", "localStorage", "document.", "window.", "dangerouslySetInnerHTML", "import("])
      if (code.includes(banned)) bad(`bench.code uses ${banned} — benches are self-contained kit components`);
  }

  /* Connections and the graph preview. */
  const connections = obj(draft.connections);
  const needs = obj(connections.needs), near = obj(connections.near);
  if (str(connections.why).length <= 20) bad("connections.why must say, in more than a phrase, why it is worth learning");
  const known = new Set(ctx.knownSlugs);
  for (const [kind, links] of [["needs", needs], ["near", near]] as const)
    for (const [target, why] of Object.entries(links)) {
      if (target === slug) bad(`connections.${kind} names the lesson itself`);
      else if (!known.has(target)) bad(`connections.${kind} names "${target}", which does not exist`);
      if (str(why).length <= 10) bad(`connections.${kind}["${target}"] needs a reason, not a label`);
    }
  for (const target of Object.keys(near)) if (target in needs) bad(`"${target}" is both needed and near`);
  // Cycle preview: the draft's needs plus every existing edge.
  const edges: Record<string, string[]> = { ...ctx.needs, [slug]: Object.keys(needs) };
  const seen = new Set<string>(), stack = new Set<string>();
  const visit = (n: string): boolean => {
    if (stack.has(n)) return true;
    if (seen.has(n)) return false;
    seen.add(n); stack.add(n);
    for (const m of edges[n] ?? []) if (visit(m)) return true;
    stack.delete(n);
    return false;
  };
  if (slug && visit(slug)) bad("connections would make a prerequisite cycle");

  /* Exercises. */
  const calc = obj(draft.calculation);
  const sets = arr(calc.sets);
  if (sets.length < 2 || sets.some((s) => !Array.isArray(s) || !s.length || s.some((n) => typeof n !== "number" || !Number.isFinite(n))))
    bad("calculation.sets needs at least two sets of finite numbers");
  else {
    const width = (sets[0] as number[]).length;
    if (sets.some((s) => (s as number[]).length !== width)) bad("calculation.sets do not all have the same width");
    for (const set of sets as number[][]) {
      if (evalFormula(str(calc.answer), set) === null)
        bad(`calculation.answer "${str(calc.answer)}" does not evaluate for set [${set.join(", ")}]`);
      for (const t of [str(calc.ask), str(calc.how)])
        if (/\{\d+\}/.test(fill(t, set))) bad("calculation templates name a number the sets do not have");
    }
  }
  if (!str(calc.ask) || !str(calc.how) || !str(calc.answer)) bad("calculation needs ask, answer and how");
  const leansOk = (leans: unknown, where: string) => {
    if (leans === undefined) return;
    if (typeof leans !== "string" || !(leans in needs))
      bad(`${where}.leans must name a lesson this one needs, directly`);
  };
  leansOk(calc.leans, "calculation");

  if (draft.prediction !== undefined) {
    const p = obj(draft.prediction);
    if (!str(p.ask) || !str(p.because)) bad("prediction needs ask and because");
    for (const issue of checkReadout(manifest, str(p.what), "prediction")) bad(`${issue.where} ${issue.problem}`);
    for (const side of ["start", "change"] as const) {
      const set = obj(p[side]);
      if (!Object.keys(set).length) bad(`prediction.${side} sets nothing`);
      for (const issue of checkParams(manifest, set, `prediction.${side}`)) bad(`${issue.where} ${issue.problem}`);
    }
    leansOk(p.leans, "prediction");
  }
  if (draft.codeTask !== undefined) {
    const c = obj(draft.codeTask);
    if (!str(c.name) || !str(c.task) || !str(c.start) || !str(c.solution)) bad("codeTask needs name, task, start and solution");
    const tests = arr(c.tests);
    if (tests.length < 2 || tests.some((t) => !Array.isArray(t) || t.length !== 2 || !Array.isArray(t[0])))
      bad("codeTask.tests needs at least two [arguments, expected] pairs");
    leansOk(c.leans, "codeTask");
  }

  const glossary = arr(draft.glossary).map(obj);
  if (!glossary.length) bad("glossary adds no terms");
  for (const g of glossary) {
    if (!str(g.term) || !str(g.means)) bad("a glossary entry needs term and means");
    else if (ctx.glossaryTerms.includes(str(g.term).toLowerCase()))
      bad(`glossary term "${str(g.term)}" already exists`);
  }
  return problems;
}

/** The manifest a draft bench would derive, for the review summary. */
export const draftManifest = (draft: LessonDraft): BenchManifest => ({
  version: 1, domain: draft.placement.domain, slug: draft.lesson.slug,
  component: draft.bench.component, module: draft.bench.file,
  params: draft.bench.params,
  readouts: draft.bench.readouts.map((r) => ({ id: r.label, label: r.label })),
  actions: ["set"], code: false,
});

/* ---------------------------------------------------------- the prompt */

/**
 * Grounding for one draft: the brief, the neighbours it must sit between,
 * one house-format exemplar lesson (capped), and the bench kit's shape.
 * Built server-side from compiled content; the browser sends only the brief.
 */
export function authoringMessages(
  request: DraftRequest,
  neighbours: { slug: string; title: string; summary: string }[],
  exemplar: string,
): { role: "system" | "user"; content: string }[] {
  const system = [
    "You draft one lesson for Nudge, an interactive learning site, in its exact house format. A human author reviews everything; your draft is a proposal, never a publication. Facts matter more than fluency: if a claim is uncertain, simplify it or list it in checkFirst.",
    "House voice: plain English for somebody who has never heard the word. One lesson, one idea. The first sentence of idea.what names the thing and says what it is. Numbers in the example must be checkable by hand. Text may use **bold**, `code` and $inline maths$. No marketing, no filler.",
    "Reply with ONE JSON object only, no prose around it, in exactly this shape:",
    `{"placement":{"domain":...,"course":...,"chapter":...},"lesson":{"slug","title","summary"(under 130 chars),"minutes","also":[],"idea":{"what","problem","example":{"say","table":{"head":[],"rows":[[]]},"then"},"words":[{"term","means"} x3+]},"detail":{"use":[2+],"avoid":[2+],"mistakes":[{"see","fix"} x2+]},"intuition":[],"picture":[{"d":<diagram>,"say"}],"maths":[{"tex","say","where":[[symbol,means]]}],"bench":"one sentence","experiments":[{"try","set":{bench params},"see"} x3+],"hood":[],"code":"optional short program","practice":[],"quiz":[{"q","options":[2-4],"answer":index,"why"} x2+, answer positions balanced],"deeper":[]},"connections":{"why":"over 20 chars","needs":{slug:"reason over 10 chars"},"near":{slug:"reason"}},"calculation":{"sets":[[numbers],[numbers]],"ask":"template with {0} {1}","answer":"arithmetic over a,b,c","how":"template","leans":"a needs slug, optional"},"prediction":{"ask","what":"a bench readout label","start":{params},"change":{params},"because"},"codeTask":{"name","task","start","tests":[[[args],expected]],"solution"},"glossary":[{"term","means"}],"bench":{"component":"PascalCase","file":"kebab.tsx","params":[{"key","kind":"number|string|boolean","default","label","min","max","step","options"}],"readouts":[{"label"}],"code":"bench TSX"},"checkFirst":["claims to verify"]}`,
    "Diagrams are plain data, kinds: flow {nodes:[{t,s?,tone?}],back?}, bars {items:[{t,v,tone?,note?}]}, tokens {rows:[{name?,items:[{t,tone?}]}]}, grids {items:[{m:number[][],name?}]}, net {layers:[{n,name}]}. Tone is pos|neg|goal|plain. No curve diagrams.",
    "The bench is one self-contained TSX component against the kit: `import { Bench, Slider, Toggle, Choice, Plot, useParams, Wide } from \"./kit\";` settings live in `const [p, set] = useParams({ ...defaults })`, Bench takes p, stage, readout=[{label,value,tone?}], say, and controls as children (Slider label/min/max/step/value/onChange, Toggle, Choice). Every declared param is a useParams default and is set by at least one experiment; every readout label appears in the code. No fetch, eval, storage, window or document. The bench must really compute what it shows — no hard-coded answers that ignore the settings.",
    "Prerequisites in connections.needs must be exactly the slugs the author named (reasons yours to write); near may name only slugs listed as neighbours. Quiz questions must not near-duplicate the neighbours' material. The calculation answer formula uses a, b, c for the set's numbers and must evaluate for every set.",
  ].join("\n\n");
  const user = [
    `Topic: ${request.topic}`,
    `Placement: domain ${request.domain}, course ${request.course}, chapter "${request.chapter}".`,
    `Prerequisites (connections.needs, exactly these): ${request.prerequisites.join(", ") || "none named — needs must then be {} and you must say so in checkFirst"}.`,
    `Bench idea: ${request.benchIdea}`,
    ...(request.notes ? [`Author notes: ${request.notes}`] : []),
    `Neighbours it sits among:\n${neighbours.map((n) => `- ${n.slug}: ${n.title} — ${n.summary}`).join("\n") || "- none"}`,
    `One existing lesson in house format, as the pattern (do not copy its content):\n${exemplar}`,
  ].join("\n\n");
  return [{ role: "system", content: system }, { role: "user", content: user }];
}

export function parseDraftReply(reply: string): unknown {
  const text = reply.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return JSON.parse(text); } catch {
    const start = text.indexOf("{"), end = text.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    try { return JSON.parse(text.slice(start, end + 1)); } catch { return null; }
  }
}

/* ---------------------------------------------------------- the export */

const js = (v: unknown) => JSON.stringify(v, null, 2);

/**
 * A reviewed draft as patch text: where each piece goes, in the shape the
 * files already use, plus the human gate. This is text for a branch and a
 * pull request — the web app never writes it anywhere.
 */
export function exportDraft(draft: LessonDraft): string {
  const { placement, lesson, connections, calculation, bench } = draft;
  const vars = ["a", "b", "c", "d", "e", "f"].slice(0, calculation.sets[0]?.length ?? 0);
  const template = (t: string) => "`" + t.replace(/\\/g, "\\\\").replace(/`/g, "\\`")
    .replace(/\{(\d+)\}/g, (_, i) => `\${${vars[Number(i)] ?? "?"}}`) + "`";
  const lessonTs = { chapter: placement.chapter, ...lesson };
  return [
    `# Draft lesson: ${lesson.title} (${placement.domain}/${lesson.slug})`,
    ``,
    `Drafted with the authoring copilot. Nothing here is published. The human gate:`,
    `1. Review every claim (checkFirst below), the bench maths and the quiz answers.`,
    `2. Apply these pieces on a branch, in the files named.`,
    `3. Run: node scripts/bench-manifests.mjs && npm test  (in apps/web)`,
    `4. Take the bench picture: node scripts/lab-pictures.mjs http://localhost:3000 ${placement.domain}/${lesson.slug}`,
    `5. Add "${lesson.slug}" to tests/published.json, open a pull request, merge only when green.`,
    ``,
    `## Check first`,
    ...(draft.checkFirst?.length ? draft.checkFirst.map((c) => `- ${c}`) : ["- (the model listed nothing; review as usual)"]),
    ``,
    `## 1. Lesson — add to the ${placement.course} course lessons (chapter "${placement.chapter}", in teaching order)`,
    "```ts",
    js(lessonTs) + ",",
    "```",
    ``,
    `## 2. Connections — add to domains/${placement.domain}/connections.ts`,
    "```ts",
    `${JSON.stringify(lesson.slug)}: ${js(connections)},`,
    "```",
    ``,
    `## 3. Calculation — add to domains/${placement.domain}/exercises.ts (calculations)`,
    "```ts",
    `${JSON.stringify(lesson.slug)}: calc(${js(calculation.sets)}, (${vars.join(", ")}) => ${template(calculation.ask)}, (${vars.join(", ")}) => ${calculation.answer}, (${vars.join(", ")}) => ${template(calculation.how)}${calculation.leans ? `, ${JSON.stringify(calculation.leans)}` : ""}),`,
    "```",
    ...(draft.prediction ? [``, `## 4. Prediction — exercises.ts (predictions), then check it on the real bench`, "```ts",
      `${JSON.stringify(lesson.slug)}: ${js(draft.prediction)},`, "```"] : []),
    ...(draft.codeTask ? [``, `## 5. Code task — exercises.ts (code); its tests really run in the suite`, "```ts",
      `${JSON.stringify(lesson.slug)}: ${js(draft.codeTask)},`, "```"] : []),
    ``,
    `## Glossary — add to domains/${placement.domain}/glossary.ts (keep alphabetical)`,
    "```ts",
    ...draft.glossary.map((g) => `${js({ ...g, slug: lesson.slug })},`),
    "```",
    ``,
    `## Bench — new file domains/${placement.domain}/labs/${bench.file}, then register in labs/index.tsx:`,
    `//   ${JSON.stringify(lesson.slug)}: from(<loader for ./${bench.file.replace(/\.tsx$/, "")}>, "${bench.component}"),`,
    "```tsx",
    bench.code.trim(),
    "```",
    ``,
    `Declared bench manifest (the derivation script must agree; if it does not, the code is wrong, not the script):`,
    "```json",
    js(draftManifest(draft)),
    "```",
    ``,
  ].join("\n");
}
