import assert from "node:assert/strict";
import { test } from "node:test";
import { find, stem, type Hit } from "../src/lib/search.ts";

/* The search is how a learner finds a topic they half remember. Endings and
   one-letter typos must not defeat it, and an exact title must stay first. */

const hit = (title: string, more: Partial<Hit> = {}): Hit => ({
  slug: title.toLowerCase().replaceAll(" ", "-"), title, summary: "", also: [],
  href: "/ai/learn/x", domain: "AI", home: "ai", ...more,
});
const titles = (hits: Hit[]) => hits.map((h) => h.title);

test("endings are taken off words, so plurals and verb forms meet", () => {
  assert.equal(stem("transformers"), stem("transformer"));
  assert.equal(stem("learning"), stem("learn"));
  assert.equal(stem("studies"), stem("study"));
  assert.equal(stem("networks"), stem("network"));
  assert.equal(stem("class"), "class");
});

test("an exact title beats a stem, and a stem beats a typo", () => {
  const all = [hit("Transformers"), hit("Transformer"), hit("Transfomer parts")];
  assert.deepEqual(titles(find(all, "transformer")), ["Transformer", "Transformers", "Transfomer parts"]);
  assert.deepEqual(titles(find(all, "transformers")), ["Transformers", "Transformer"]);
});

test("a one-letter typo still finds the topic", () => {
  const all = [hit("Gradient descent"), hit("Vectors"), hit("Attention")];
  assert.deepEqual(titles(find(all, "gradent descent")), ["Gradient descent"]);
  assert.deepEqual(titles(find(all, "attenton")), ["Attention"]);
  assert.deepEqual(find(all, "zzqqxxyy"), []);
});

test("every word typed has to appear somewhere", () => {
  const all = [
    hit("Gradient descent", { summary: "Walk downhill on the loss." }),
    hit("Gradient boosting", { summary: "Trees that correct each other." }),
  ];
  assert.deepEqual(titles(find(all, "gradient downhill")), ["Gradient descent"]);
  assert.deepEqual(find(all, "gradient banana"), []);
});

test("a lesson beats a glossary term, project or challenge of the same name", () => {
  const all = [
    hit("Attention", { kind: "Glossary", slug: "term" }),
    hit("Attention", { kind: "Challenge", slug: "challenge" }),
    hit("Attention", { slug: "lesson" }),
  ];
  assert.deepEqual(find(all, "attention").map((h) => h.slug), ["lesson", "challenge", "term"]);
});

test("the domain somebody is in comes first, and an empty search lists everything", () => {
  const all = [hit("Packets", { home: "networking", domain: "Wi-Fi" }), hit("Packets and layers")];
  assert.deepEqual(titles(find(all, "packets", "ai")), ["Packets and layers", "Packets"]);
  assert.equal(find(all, "").length, 2);
});
