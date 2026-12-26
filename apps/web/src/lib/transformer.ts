/** A complete transformer language model that trains in the browser. Small, but nothing is left out or faked. */
import { ACT, range, rng, softmax, type Vec } from "./ml.ts";
import { adam, adamStep, attend, backprop, bend, gather, level, plus, shares, surprise, take, tensor, times, weigh, weights, type Adam, type Tensor } from "./tensor.ts";

export interface Plan {
  vocab: number; dim: number; heads: number; layers: number; span: number; seed: number;
  /** Parts that can be left out, to see what they were good for. */
  places?: boolean; skip?: boolean; norm?: boolean;
  /** Mixture of experts: how many, and how many of them work on each token. */
  experts?: number; top?: number;
}
export interface Block { q: Tensor; k: Tensor; v: Tensor; o: Tensor; n1: Tensor; n2: Tensor; router?: Tensor; experts: { a: Tensor; b: Tensor; up: Tensor }[] }
export interface Gpt { plan: Plan; words: Tensor; places: Tensor; blocks: Block[]; n: Tensor; out: Tensor; all: Tensor[] }

export function makeGpt(plan: Plan): Gpt {
  const r = rng(plan.seed);
  const d = plan.dim;
  const ones = () => tensor(1, d, [], new Float64Array(d).fill(1));
  const words = weights(plan.vocab, d, r, 0.3);
  const places = weights(plan.span, d, r, 0.3);
  const calm = Math.sqrt(1 / d / (2 * plan.layers));
  const many = plan.experts ?? 1;
  const hidden = many > 1 ? d * 2 : d * 4;
  const blocks = range(plan.layers).map((): Block => ({
    q: weights(d, d, r), k: weights(d, d, r), v: weights(d, d, r), o: weights(d, d, r, calm), n1: ones(), n2: ones(),
    router: many > 1 ? weights(d, many, r, 0.1) : undefined,
    experts: range(many).map(() => ({ a: weights(d, hidden, r, Math.sqrt(2 / d)), b: tensor(1, hidden), up: weights(hidden, d, r, calm) })),
  }));
  const n = ones();
  const out = weights(d, plan.vocab, r, 0.05);
  const all = [words, places, ...blocks.flatMap((b) => [b.q, b.k, b.v, b.o, b.n1, b.n2, ...(b.router ? [b.router] : []), ...b.experts.flatMap((e) => [e.a, e.b, e.up])]), n, out];
  return { plan, words, places, blocks, n, out, all };
}
export const sizeOf = (m: Gpt): number => m.all.reduce((s, p) => s + p.v.length, 0);

/** Which experts each token wakes: the `top` ones the router likes best. */
export function wake(scores: Tensor, top: number): Uint8Array {
  const keep = new Uint8Array(scores.v.length);
  for (let i = 0; i < scores.rows; i++) {
    const row = Array.from(scores.v.subarray(i * scores.cols, (i + 1) * scores.cols));
    row.map((_, j) => j).sort((a, b) => row[b] - row[a]).slice(0, top).forEach((j) => { keep[i * scores.cols + j] = 1; });
  }
  return keep;
}

/** What one block did, kept so that a lab can show it. */
export interface Look { input: Tensor; q: Tensor; k: Tensor; v: Tensor; shown: Float64Array[]; raw: Float64Array[]; heard: Tensor; mid: Tensor; end: Tensor; liked?: Tensor; share?: Tensor }

/** Runs texts of `span` tokens, laid end to end, through the model. Returns the scores for every next token. `mute` silences attention heads. */
export function runGpt(m: Gpt, ids: ArrayLike<number>, span = m.plan.span, mute?: (layer: number, head: number) => boolean): { scores: Tensor; start: Tensor; looks: Look[] } {
  const { skip = true, norm = true, places = true, heads, dim } = m.plan;
  const tidy = (x: Tensor, gain: Tensor) => (norm ? level(x, gain) : x);
  let x = take(m.words, ids);
  if (places) x = plus(x, take(m.places, range(ids.length).map((i) => i % span)));
  const start = x;
  const looks = m.blocks.map((b, l): Look => {
    const input = x;
    const t = tidy(x, b.n1);
    const [q, k] = [times(t, b.q), times(t, b.k)];
    let v = times(t, b.v);
    if (mute) v = tensor(v.rows, v.cols, [], v.v.map((n, i) => (mute(l, Math.floor((i % dim) / (dim / heads))) ? 0 : n)));
    const a = attend(q, k, v, heads, span);
    const heard = times(a.out, b.o);
    const mid = skip ? plus(input, heard) : heard;
    const u = tidy(mid, b.n2);
    const think = (e: Block["experts"][number], z: Tensor) => times(bend(plus(times(z, e.a), e.b), "gelu"), e.up);
    let said: Tensor, liked: Tensor | undefined, share: Tensor | undefined;
    if (b.router) {
      const scores = times(u, b.router);
      const keep = wake(scores, m.plan.top ?? 1);
      liked = shares(scores);
      share = shares(scores, keep);
      const s = share;
      const n = b.experts.length;
      said = gather(b.experts.flatMap((e, col) => { const rows = range(u.rows).filter((i) => keep[i * n + col]); return rows.length ? [{ part: think(e, take(u, rows)), rows, share: s, col }] : []; }), u.rows, dim);
    } else said = think(b.experts[0], u);
    x = skip ? plus(mid, said) : said;
    return { input, q, k, v, shown: a.shown, raw: a.raw, heard, mid, end: x, liked, share };
  });
  return { scores: times(tidy(x, m.n), m.out), start, looks };
}

/** How often each expert was used, as shares of all the work. */
export function loads(share: Tensor): number[] {
  const n = new Array(share.cols).fill(0);
  share.v.forEach((v, i) => { if (v > 0) n[i % share.cols]++; });
  const all = n.reduce((a, b) => a + b, 0);
  return n.map((v) => v / all);
}

/** One training step on random stretches of the text. `balance` adds a cost for sending most tokens to few experts. */
export function gptStep(m: Gpt, s: Adam, text: ArrayLike<number>, o: { lr: number; batch: number; balance?: number }, r: () => number): { loss: number; push: number; load: number[][] } {
  const { span } = m.plan;
  const ids: number[] = [];
  const next: number[] = [];
  for (let b = 0; b < o.batch; b++) {
    const at = Math.floor(r() * (text.length - span));
    for (let i = 0; i < span; i++) { ids.push(text[at + i]); next.push(text[at + i + 1]); }
  }
  const { scores, looks } = runGpt(m, ids);
  const loss = surprise(scores, next);
  const load = looks.flatMap((l) => (l.share ? [loads(l.share)] : []));
  // An expert that already gets more than its part makes liking it more expensive (Switch Transformer).
  const total = !o.balance ? loss : looks.reduce((t, l, i) => (l.liked ? plus(t, weigh(l.liked, (_, j) => (o.balance! * l.liked!.cols * load[i][j]) / l.liked!.rows)) : t), loss);
  backprop(total);
  return { loss: loss.v[0], push: adamStep(m.all, s, o.lr), load };
}
export const optimizer = (m: Gpt): Adam => adam(m.all);

/** Average surprise in bits per token over a whole text. */
export function gptLoss(m: Gpt, text: ArrayLike<number>): number {
  const { span } = m.plan;
  const n = Math.floor((text.length - 1) / span) * span;
  const all = Array.from(text);
  return surprise(runGpt(m, all.slice(0, n)).scores, all.slice(1, n + 1)).v[0] / Math.LN2;
}

/**
 * Reads one token at a time and keeps the keys and values of all earlier ones: the KV cache.
 * `work` counts multiplications. The result equals running the whole text again.
 */
export class Reader {
  m: Gpt; at = 0; work = 0; kept: { k: Float64Array; v: Float64Array }[];
  constructor(m: Gpt) { this.m = m; this.kept = m.blocks.map(() => ({ k: new Float64Array(m.plan.span * m.plan.dim), v: new Float64Array(m.plan.span * m.plan.dim) })); }
  /** Numbers held in memory for the text read so far. */
  get held() { return this.at * this.m.plan.dim * 2 * this.m.blocks.length; }
  private mul(x: Float64Array, w: Tensor): Float64Array {
    const o = new Float64Array(w.cols);
    for (let i = 0; i < w.rows; i++) for (let j = 0; j < w.cols; j++) o[j] += x[i] * w.v[i * w.cols + j];
    this.work += w.rows * w.cols;
    return o;
  }
  read(id: number): Float64Array {
    const { dim: c, heads, skip = true, norm = true, places = true, top = 1, span } = this.m.plan;
    if (this.at >= span) throw new Error("The context is full.");
    const d = c / heads;
    const tidy = (x: Float64Array, gain: Tensor) => { if (!norm) return x; const s = Math.sqrt(x.reduce((t, v) => t + v * v, 0) / c + 1e-6); return x.map((v, j) => (v / s) * gain.v[j]); };
    let x = this.m.words.v.slice(id * c, (id + 1) * c);
    if (places) x = x.map((v, j) => v + this.m.places.v[this.at * c + j]);
    this.m.blocks.forEach((b, l) => {
      const t = tidy(x, b.n1);
      const q = this.mul(t, b.q);
      const { k, v } = this.kept[l];
      k.set(this.mul(t, b.k), this.at * c);
      v.set(this.mul(t, b.v), this.at * c);
      const a = new Float64Array(c);
      for (let h = 0; h < heads; h++) {
        const w = range(this.at + 1).map((j) => { let s = 0; for (let e = h * d; e < (h + 1) * d; e++) s += q[e] * k[j * c + e]; return s / Math.sqrt(d); });
        const best = Math.max(...w);
        const z = w.reduce((s, u) => s + Math.exp(u - best), 0);
        w.forEach((u, j) => { const p = Math.exp(u - best) / z; for (let e = h * d; e < (h + 1) * d; e++) a[e] += p * v[j * c + e]; });
      }
      this.work += 2 * c * (this.at + 1);
      const heard = this.mul(a, b.o);
      const mid = skip ? x.map((u, j) => u + heard[j]) : heard;
      const u = tidy(mid, b.n2);
      const said = new Float64Array(c);
      let chosen = [{ e: 0, p: 1 }];
      if (b.router) {
        const s = this.mul(u, b.router);
        chosen = Array.from(s, (_, e) => e).sort((i, j) => s[j] - s[i]).slice(0, top).map((e) => ({ e, p: Math.exp(s[e] - Math.max(...s)) }));
        const z = chosen.reduce((t2, y) => t2 + y.p, 0);
        chosen.forEach((y) => { y.p /= z; });
      }
      for (const { e, p } of chosen) {
        const ex = b.experts[e];
        this.mul(this.mul(u, ex.a).map((y, j) => ACT.gelu.f(y + ex.b.v[j])), ex.up).forEach((y, j) => { said[j] += p * y; });
      }
      x = skip ? mid.map((y, j) => y + said[j]) : said;
    });
    this.at++;
    return this.mul(tidy(x, this.m.n), this.m.out);
  }
}

export interface Taste { temp: number; k: number; top: number }
/** The odds that are left after temperature, top-k and top-p. */
export function keepOdds(scores: ArrayLike<number>, o: Taste): { p: Vec; keep: boolean[] } {
  const warm = softmax(Array.from(scores), Math.max(o.temp, 0.01));
  const order = warm.map((_, i) => i).sort((a, b) => warm[b] - warm[a]);
  let used = 0;
  const keep = warm.map(() => false);
  for (const [rank, i] of order.entries()) {
    if (rank >= o.k || (rank > 0 && used >= o.top)) break;
    keep[i] = true;
    used += warm[i];
  }
  return { p: warm.map((v, i) => (keep[i] ? v / used : 0)), keep };
}
