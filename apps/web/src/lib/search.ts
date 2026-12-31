/** One thing the search can find: a lesson, lab, course, project, challenge, glossary term or page. */
export interface Hit {
  slug: string; title: string; summary: string; also: string[]; href: string;
  /** Short name of its domain, and the domain's id. */
  domain: string; home: string;
  /** What it is, when it is not a lesson: "Course", "Project", "Challenge", "Glossary". */
  kind?: string;
}

/** "running" leaves "runn"; the doubled letter goes too. */
const undouble = (w: string) => (w.length > 3 && w.at(-1) === w.at(-2) && !"aeiou".includes(w.at(-1)!) ? w.slice(0, -1) : w);

/** A word with its ending taken off, so "transformers" finds "transformer" and "learning" finds "learn". */
export function stem(word: string): string {
  let w = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (w.length > 4 && w.endsWith("ies")) w = `${w.slice(0, -3)}y`;
  else if (w.length > 5 && w.endsWith("ing")) w = undouble(w.slice(0, -3));
  else if (w.length > 4 && w.endsWith("ed")) w = undouble(w.slice(0, -2));
  else if (w.length > 3 && w.endsWith("es")) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  return w;
}

const wordsOf = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** One letter different: a typo, a missing letter, or two letters swapped. */
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length === b.length) {
      if (a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2; } else { i++; j++; }
    } else if (a.length > b.length) i++;
    else j++;
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/** How well one typed word matches one field. Exact matches always beat stems, and stems beat typos. */
function score(word: string, text: string, exact: number, stemmed: number, typo: number): number {
  const lower = text.toLowerCase();
  if (lower.includes(word)) return exact;
  const root = stem(word);
  const words = wordsOf(lower);
  if (words.some((w) => stem(w) === root)) return stemmed;
  if (word.length >= 5 && words.some((w) => near(word, w))) return typo;
  return 0;
}

/**
 * Titles count most, then other names for the topic, then the summary.
 * Every word typed has to appear somewhere, but endings and one-letter
 * typos are forgiven. The domain somebody is in comes first, and a lesson
 * beats a glossary term of the same name.
 */
export function find(all: Hit[], query: string, home?: string): Hit[] {
  const cards = [...all.filter((c) => c.home === home), ...all.filter((c) => c.home !== home)];
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return cards;
  return cards
    .map((c, at) => {
      const scores = words.map((w) => Math.max(
        wordsOf(c.title).includes(w) ? 5 : c.title.toLowerCase().startsWith(w) ? 4.5 : score(w, c.title, 4, 3.5, 2),
        score(w, c.also.join(" | "), 3, 2.5, 1.5),
        score(w, c.summary, 1, 0.8, 0),
      ));
      const penalty = c.kind === "Glossary" ? 1 : c.kind === "Project" || c.kind === "Challenge" ? 0.5 : 0;
      return { c, at, s: scores.every(Boolean) ? scores.reduce((a, b) => a + b, 0) - penalty : 0 };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.at - b.at)
    .map((x) => x.c);
}
