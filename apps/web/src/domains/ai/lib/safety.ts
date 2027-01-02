/** Trust and safety, simulated with invented numbers only: privacy budgets, layered defences,
 * watermarks, moderation thresholds, risk-based duties, and incident response. Nothing here
 * touches real people or real systems; every number is deterministic so a bench resets cleanly. */
import { clamp, range, rng } from "./ml.ts";

/* ------------------------------------------------- Privacy: noise that hides one person */

/** One draw from a Laplace distribution with the given scale, from a seeded uniform. */
const laplace = (u: number, scale: number) => (u < 0.5 ? scale * Math.log(2 * u) : -scale * Math.log(2 * (1 - u)));

/**
 * A count question answered with differential privacy. The true count is 40% of the group;
 * each answer adds Laplace noise of scale 1/epsilon, and every question spends epsilon of
 * budget, so the total spent is epsilon times the number of questions. One person joining
 * or leaving changes the true count by exactly 1, whatever the group size.
 */
export function privacyAnswer(p: { epsilon: number; queries: number; small: boolean }) {
  const group = p.small ? 20 : 2000;
  const trueCount = Math.round(group * 0.4);
  const scale = 1 / p.epsilon;
  const r = rng(71);
  const answers = range(p.queries).map(() => trueCount + laplace(r(), scale));
  const noise = answers[0] - trueCount;
  return {
    group,
    trueCount,
    scale,
    noise,
    answer: answers[0],
    answers,
    error: noise,
    budget: p.epsilon * p.queries,
    onePerson: 1 / group,
  };
}

/* ------------------------------------------------- Red-teaming: defences in depth */

export const ATTACKS = {
  trick: "Trick the assistant with words",
  leak: "Ask for other people's data",
  tool: "Make a tool do something harmful",
  flood: "Flood it with requests",
} as const;
export type Attack = keyof typeof ATTACKS;

/** The share of each attack class each defence stops, in this invented test. Least-privilege
 * rights stop few attacks outright; their job is to shrink what a success can reach. */
const STOPS: Record<Attack, { filter: number; rights: number; output: number; approval: number }> = {
  trick: { filter: 0.6, rights: 0, output: 0.5, approval: 0.3 },
  leak: { filter: 0.35, rights: 0.1, output: 0.6, approval: 0.4 },
  tool: { filter: 0.25, rights: 0.3, output: 0.2, approval: 0.8 },
  flood: { filter: 0.5, rights: 0, output: 0.05, approval: 0.1 },
};
/** The share of honest requests each defence wrongly blocks. Rights block nobody. */
const HONEST_COST = { filter: 0.04, rights: 0, output: 0.03, approval: 0.02 };

const WORST: Record<Attack, [string, string]> = {
  // [without least-privilege rights, with them]
  trick: ["wrong words, then actions", "wrong words only"],
  leak: ["all records", "one record"],
  tool: ["any tool action", "one small action"],
  flood: ["service down", "service slowed"],
};

/**
 * 100 invented attacks of one class, plus honest requests. Each switched-on defence stops
 * its share of whatever reaches it, so the shares multiply rather than add: two defences
 * that each stop half leave a quarter, not none.
 */
export function redTeam(p: { attack: Attack; filter: boolean; rights: boolean; output: boolean; approval: boolean }) {
  const layers = (["filter", "rights", "output", "approval"] as const).map((key) => ({
    key,
    on: p[key],
    stops: STOPS[p.attack][key],
  }));
  let left = 100;
  const remaining = layers.map((layer) => {
    if (layer.on) left *= 1 - layer.stops;
    return { ...layer, left };
  });
  const through = left;
  const honestBlocked = 1 - layers.reduce((keep, layer) => keep * (layer.on ? 1 - HONEST_COST[layer.key] : 1), 1);
  return {
    stopped: Math.round(100 - through),
    through,
    honestBlocked,
    worst: WORST[p.attack][p.rights ? 1 : 0],
    remaining,
  };
}

/* ------------------------------------------------- Provenance: a watermark and a signature */

/**
 * Half the vocabulary is on a secret green list. Marked text uses green words about 65% of
 * the time; paraphrasing rewrites most of that signal away, towards 52%; unmarked text sits
 * at 50%, as chance expects. The detector score z counts how many standard deviations the
 * green count sits above the chance expectation. A signed origin record is separate proof
 * of where a file came from, and says nothing about whether its contents are true.
 */
export function watermark(p: { words: number; marked: boolean; paraphrase: boolean; signed: boolean }) {
  const share = !p.marked ? 0.5 : p.paraphrase ? 0.52 : 0.65;
  const green = Math.round(p.words * share);
  const z = (green - p.words / 2) / Math.sqrt(p.words / 4);
  const verdict = z >= 4 ? "clear" : z >= 2 ? "weak" : "none";
  // The words themselves, green ones scattered deterministically through the text.
  const tiles = range(p.words).map((i) => i < green);
  const r = rng(99);
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return { share, green, z, verdict, origin: p.signed ? "signed record" : "none", tiles };
}

/* ------------------------------------------------- Moderation: one threshold, two errors */

/** Inverse of the standard normal CDF (Acklam's approximation), for deterministic quantiles. */
function invNormal(u: number): number {
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285984469534e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const [plow, phigh] = [0.02425, 1 - 0.02425];
  let q: number;
  if (u < plow) {
    q = Math.sqrt(-2 * Math.log(u));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (u > phigh) {
    q = Math.sqrt(-2 * Math.log(1 - u));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  q = u - 0.5;
  const r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/** Deterministic scores: the quantiles of a normal distribution, squashed into [0.01, 0.99]. */
const scores = (n: number, mu: number, sd: number) =>
  range(n).map((i) => clamp(mu + sd * invNormal((i + 0.5) / n), 0.01, 0.99));

/**
 * 1,000 invented comments: 100 harmful, 900 honest. The honest comments come from two groups
 * of 450 whose everyday wording the scorer rates differently — group B's honest scores sit
 * higher, so one threshold silences far more of B. Showing the groups separately changes
 * only what you can see, never the comments. An appeal review restores half of the honest
 * comments that were wrongly silenced, and every one of them joins a queue for a person.
 */
export function moderation(p: { threshold: number; appeals: boolean; groups: boolean }) {
  const harmful = scores(100, 0.72, 0.16);
  const honestGroups = [
    { name: "Group A, familiar wording", scores: scores(450, 0.28, 0.14) },
    { name: "Group B, different dialect", scores: scores(450, 0.38, 0.15) },
  ];
  const blocked = (xs: number[]) => xs.filter((s) => s >= p.threshold).length;
  const caught = blocked(harmful);
  const groups = honestGroups.map((g) => {
    const silencedBefore = blocked(g.scores);
    const silenced = p.appeals ? Math.round(silencedBefore / 2) : silencedBefore;
    return { name: g.name, honest: g.scores.length, silencedBefore, silenced, rate: silenced / g.scores.length };
  });
  const silencedBefore = groups.reduce((sum, g) => sum + g.silencedBefore, 0);
  const silenced = groups.reduce((sum, g) => sum + g.silenced, 0);
  const bins = range(10).map((bin) => ({
    harmful: harmful.filter((s) => Math.min(9, Math.floor(s * 10)) === bin).length,
    honest: honestGroups.flatMap((g) => g.scores).filter((s) => Math.min(9, Math.floor(s * 10)) === bin).length,
  }));
  return {
    caught,
    silenced,
    silencedBefore,
    restored: silencedBefore - silenced,
    precision: caught + silenced ? caught / (caught + silenced) : 1,
    recall: caught / 100,
    queue: p.appeals ? silencedBefore : 0,
    groups,
    bins,
  };
}

/* ------------------------------------------------- Governance: duties follow risk */

interface Duty {
  name: string;
  /** The lowest risk score at which this duty appears. */
  from: number;
  /** Whether documenting and testing before launch already satisfies it. */
  documented: boolean;
}
const DUTIES: Duty[] = [
  { name: "Name a person who is accountable", from: 0, documented: false },
  { name: "Say plainly what it does and its limits", from: 0, documented: true },
  { name: "Keep a record of complaints and fixes", from: 0, documented: false },
  { name: "Write down the data it uses and why", from: 3, documented: true },
  { name: "Test for errors and unfair outcomes before launch", from: 3, documented: true },
  { name: "Let a person review important decisions", from: 3, documented: false },
  { name: "Have an independent check before launch", from: 6, documented: false },
  { name: "Extra safeguards and consent for people at risk", from: 6, documented: false },
  { name: "A stop switch and an incident plan", from: 6, documented: false },
  { name: "Publish a plain summary of risks and results", from: 6, documented: true },
];

/**
 * Principles first, no particular law: what a system decides, who uses it, and whether it
 * identifies people set a risk score (jobs or loans 3, children 3, face or voice 4). The
 * score sets a tier, the tier sets the duties owed before launch, and documenting and
 * testing satisfies the duties that are about evidence — never the ones about people.
 */
export function governance(p: { jobs: boolean; children: boolean; biometric: boolean; documented: boolean }) {
  const score = (p.jobs ? 3 : 0) + (p.children ? 3 : 0) + (p.biometric ? 4 : 0);
  const tier = score >= 6 ? "High" : score >= 3 ? "Medium" : "Low";
  const duties = DUTIES.filter((d) => score >= d.from).map((d) => ({
    name: d.name,
    done: p.documented && d.documented,
  }));
  return {
    score,
    tier,
    duties,
    dutyCount: duties.length,
    open: duties.filter((d) => !d.done).length,
    oversight: tier === "High" ? "approve risky decisions" : tier === "Medium" ? "review important decisions" : "spot checks",
  };
}

/* ------------------------------------------------- Incidents: respond, then learn */

export const RESPONSES = {
  wait: "Wait and watch",
  throttle: "Throttle to a small share",
  rollback: "Roll back to the old version",
  shutdown: "Shut it down",
} as const;
export type Response = keyof typeof RESPONSES;

/** What each response costs to carry out, in invented units. Shutting down costs most:
 * the service is off for everyone, including people it was helping. */
const RESPONSE_COST: Record<Response, number> = { wait: 0, throttle: 2, rollback: 5, shutdown: 10 };
/** The share of the usual 1,000 people an hour still affected after responding. */
const STILL_AFFECTED: Record<Response, number> = { wait: 1, throttle: 0.1, rollback: 0, shutdown: 0 };
/** Hours from responding until things are normal again; waiting never gets there in a day. */
const TO_NORMAL: Record<Response, number | null> = { wait: null, throttle: 12, rollback: 1, shutdown: 4 };

/**
 * An invented assistant is getting things wrong for 1,000 people an hour. Until somebody
 * responds that rate continues; throttling cuts it to a tenth, rolling back or shutting
 * down stops it. Human review of flagged cases cannot un-affect anyone, but it catches
 * the worst cases, so the harm score falls. The horizon is 24 hours.
 */
export function incident(p: { response: Response; delay: number; review: boolean }) {
  const hourly = [0];
  for (let hour = 1; hour <= 24; hour++) {
    const rate = hour <= p.delay ? 1000 : 1000 * STILL_AFFECTED[p.response];
    hourly.push(hourly[hour - 1] + rate);
  }
  const affected = hourly[24];
  const toNormal = TO_NORMAL[p.response];
  return {
    hourly,
    affected,
    harm: Math.round((affected / 100) * (p.review ? 0.6 : 1)),
    cost: RESPONSE_COST[p.response],
    timeToNormal: toNormal === null ? null : p.delay + toNormal,
  };
}
