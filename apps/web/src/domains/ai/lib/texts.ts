/** Texts for the small transformers on this site, already cut into tokens and split into a part to learn from and a part to be tested on. */
import { learnMerges, tokenize } from "./ml.ts";
import { STORY, words } from "./story.ts";
import { corpus } from "./words.ts";

export interface Text { vocab: string[]; train: number[]; test: number[]; /** Letters per token in the test part, to compare different ways of cutting. */ letters: number; cut: (text: string) => { ids: number[]; unknown: string[] } }
export type TextName = "sentences" | "story";

const lines = (n: number, seed: number) => corpus(n, seed).flatMap((s) => [".", ...s]);
export function textOf(name: TextName, merges = -1): Text {
  const pairs = merges >= 0 ? learnMerges(STORY, merges).merges : [];
  const cutUp = (t: string) => (merges >= 0 ? tokenize(t, pairs) : words(t));
  const all = name === "story" ? cutUp(STORY) : lines(400, 1);
  const at = Math.floor(all.length * 0.88);
  const [train, test] = name === "story" ? [all.slice(0, at), all.slice(at)] : [all, lines(50, 2)];
  const vocab = [...new Set([...all, ...test])].sort();
  const id = new Map(vocab.map((w, i) => [w, i]));
  return {
    vocab, train: train.map((w) => id.get(w)!), test: test.map((w) => id.get(w)!),
    letters: test.join("").length / test.length,
    cut: (t) => { const ts = cutUp(t); return { ids: ts.flatMap((w) => id.get(w) ?? []), unknown: ts.filter((w) => !id.has(w)) }; },
  };
}
