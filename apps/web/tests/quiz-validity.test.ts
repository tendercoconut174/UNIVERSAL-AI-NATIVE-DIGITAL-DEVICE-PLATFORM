import assert from "node:assert/strict";
import { test } from "node:test";
import { DOMAINS } from "../src/domains/index.ts";
import { orderOf } from "../src/lib/num.ts";

/*
 * Assessment validity: option length must not cue the answer.
 * The 2027-01-02 outsider audit found the correct option uniquely longest
 * in 70% of 588 questions (56% binary), so picking the longest option
 * beat chance by far and inflated mastery evidence. After the rewrite it
 * sits at chance. These guards keep it there; thresholds match the
 * generated-practice validator in src/lib/practice.ts.
 *
 * Chance for uniquely-longest, if length were independent of correctness,
 * is 1/2 for two options and 1/3 for three — about 35% at the current
 * mix. The 40% cap leaves room for small courses and honest variation
 * while still catching a return of the cue.
 */

// Items where length is inherent to the content (e.g. a numeric answer
// whose digits are the point) may exceed the per-item caps, with a reason.
// Format: "domain:slug:index". Empty is the goal.
const LENGTH_EXCEPTIONS = new Map<string, string>([]);

const items = DOMAINS.flatMap((d) =>
  d.courses.flatMap((c) =>
    c.lessons.flatMap((l) => l.quiz.map((q, i) => ({ domain: d.id, course: c.id, slug: l.slug, i, q }))),
  ),
);

test("the correct option is not usually the longest", () => {
  const uniqueLongest = items.filter(({ q }) => {
    const lens = q.options.map((o) => o.length);
    return lens[q.answer] === Math.max(...lens) && lens.filter((x) => x === Math.max(...lens)).length === 1;
  });
  assert.ok(
    uniqueLongest.length / items.length <= 0.4,
    `correct uniquely longest in ${uniqueLongest.length}/${items.length} (${((100 * uniqueLongest.length) / items.length).toFixed(1)}%), above the 40% cap — length is cueing the answer`,
  );
  // No domain may drift back either; small domains get a wider margin.
  for (const d of DOMAINS) {
    const mine = items.filter((x) => x.domain === d.id);
    const bad = uniqueLongest.filter((x) => x.domain === d.id);
    assert.ok(bad.length / mine.length <= 0.45, `${d.id}: correct uniquely longest in ${bad.length}/${mine.length}`);
  }
});

test("no item stands out by option length (generated-practice thresholds)", () => {
  for (const { domain, slug, i, q } of items) {
    const key = `${domain}:${slug}:${i}`;
    if (LENGTH_EXCEPTIONS.has(key)) continue;
    const lens = q.options.map((o) => o.length);
    assert.ok(
      Math.max(...lens) <= 3.5 * Math.max(1, Math.min(...lens)),
      `${key}: options too uneven in length (${lens.join("/")}) — lengthen a plausible distractor or shorten the correct option`,
    );
    assert.ok(
      lens[q.answer] <= 1.6 * (lens.reduce((a, b) => a + b, 0) / lens.length),
      `${key}: correct option stands out by length (${lens.join("/")}, answer ${q.answer})`,
    );
  }
});

test("binary items stay rare, so guessing stays hard", () => {
  const binary = items.filter(({ q }) => q.options.length === 2);
  assert.ok(
    binary.length / items.length <= 0.1,
    `${binary.length}/${items.length} binary items, above the 10% cap — add a genuine misconception distractor where one exists`,
  );
});

test("shuffled answer position carries no information", () => {
  // Same seed shape as src/components/quiz.tsx, round 0.
  const seen = [0, 0, 0];
  let three = 0;
  for (const { slug, i, q } of items) {
    if (q.options.length !== 3) continue;
    three++;
    seen[orderOf(3, `${slug}:${i}:0`).indexOf(q.answer)]++;
  }
  for (const [pos, n] of seen.entries())
    assert.ok(n / three > 0.25 && n / three < 0.42, `answer in position ${pos} for ${n}/${three} three-option items`);
});
