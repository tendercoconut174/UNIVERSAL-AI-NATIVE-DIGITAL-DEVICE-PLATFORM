import { js, raw, type Code } from "../../../../labs/kit/program.ts";

const PLANS: Record<string, string> = { constant: "1", steps: "done < 0.5 ? 1 : done < 0.8 ? 0.1 : 0.01", cosine: "(1 + Math.cos(Math.PI * done)) / 2" };
const NORMS: Record<string, string> = {
  none: "X",
  batch: "transpose(transpose(X).map(centre))    // each column",
  layer: "X.map(centre)                          // each row",
  rms: "X.map(row => row.map(v => v / Math.sqrt(mean(row.map(a => a * a)))))",
};

export const deep: Record<string, Code> = {
  "learning-rate-schedules": (p) => js`
const top = ${p.top}, warm = ${p.warm}, total = 240;
const rate = t => {
  if (t < warm) return top * (t + 1) / warm;           // climb first
  const done = (t - warm) / (total - warm);
  return top * (${raw(PLANS[p.plan])});
};
const points = dataset("moons", 120, 0.12, 5).map(p => ({ x: [2 * p.x, 2 * p.y], y: p.c }));

const train = seed => {
  const net = makeNet([2, 12, 12, 1], "tanh", seed), r = rng(seed + 40), loss = [];
  const state = optInit(flatten(net).length);
  for (let t = 0; t < total; t++) {
    let g = flatten(net).map(() => 0);
    for (let b = 0; b < ${p.batch}; b++) {
      const p = points[Math.floor(r() * points.length)], run = forward(net, p.x);
      flatten(backward(net, run, [sigmoid(run.a[3][0]) - p.y])).forEach((v, k) => (g[k] += v / ${p.batch}));
    }
    ${raw(p.clip ? "const long = Math.sqrt(dot(g, g));\n    if (long > 1) g = g.map(v => v / long);              // clipping" : "// no clipping")}
    const w = flatten(net);
    optStep("momentum", w, g, state, rate(t));
    unflatten(net, w);
    if (t >= total - 10) loss.push(mean(points.map(p => crossEntropy(predict(net, p.x), p.y))));
  }
  return mean(loss);
};
show("Loss at the end", fmt(mean([1, 2, 3, 4].map(train)), 3));
`,
  "layer-normalization": (p) => js`
const centre = row => row.map(v => (v - mean(row)) / (std(row) || 1));
const after = seed => {
  const X = smallBatch(${p.size}, ${p.loud}, seed);      // row 0 is yours
  return ${raw(NORMS[p.how])};
};
const mine = after(${p.seed})[0], again = after(${p.seed} + 1)[0];
show("Your row", mine.map(v => fmt(v)).join("  "));
show("Average of your row", fmt(mean(mine)));
show("Spread of your row", fmt(std(mine)));
show("With other companions it would change by", fmt(Math.max(...mine.map((v, j) => Math.abs(v - again[j])))));
`,
  "data-augmentation": (p) => js`
const names = ["b", "d", "L", "T"], test = letters(names, 50, 1, 900);
const change = { shift: ${p.shift}, mirror: ${p.mirror}, grain: 0, mixup: ${p.mixup}, smooth: ${p.smooth} };

// Three trainings with different pictures. Every picture is changed anew each time it is used.
const runs = [1, 2, 3].map(k => {
  const train = letters(names, ${p.each}, 0.35, k);
  const net = trainReader(makeReader(4, 16, k + 10), train, { rounds: 60, lr: 0.05, twist: change, seed: k + 2 });
  return [accuracy(net, train), accuracy(net, test)];
});
show("Right on training pictures", pct(mean(runs.map(v => v[0]))));
show("Right on new pictures", pct(mean(runs.map(v => v[1]))));
`,
  pooling: (p) => js`
const edge = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
const pic = PICTURES.${raw(p.pic)}.make();
const moved = pic.map(row => row.map((_, j) => row[j - ${p.by}] ?? 0));

const features = img => convolve(img, edge).map(row => row.map(v => Math.max(0, v)));
const shrink = m => {
  const size = ${p.size}, rows = Math.floor(m.length / size);
  return range(rows).map(i => range(rows).map(j => {
    const block = range(size * size).map(k => m[i * size + Math.floor(k / size)][j * size + k % size]);
    return ${raw(p.how === "max" ? "Math.max(...block)" : "mean(block)")};
  }));
};
const [a, b] = [features(pic), features(moved)];
show("Numbers left", shrink(a).flat().length + " of " + a.flat().length);
show("Change after the move, without pooling", pct(changed(a, b)));
show("Change after the move, with pooling", pct(changed(shrink(a), shrink(b))));

// How many pixels does one number see?
let field = 1, jump = 1;
for (let round = 0; round < ${p.layers}; round++) {
  field += 2 * jump;                  // 3×3 convolution
  field += (${p.size} - 1) * jump;    // pooling
  jump *= ${p.size};
}
show("One number sees", field + "×" + field + " pixels");
`,
  "cnn-architectures": (p) => js`
const parts = costs(DESIGNS.${raw(p.net)}, ${p.net === "lenet" ? 32 : p.input}, ${p.apart});
for (const part of parts) show(part.name, part.weights.toLocaleString("en") + " weights");
show("All weights", sum(parts.map(p => p.weights)).toLocaleString("en"));
show("Multiplications per picture", sum(parts.map(p => p.work)).toLocaleString("en"));

// One layer by hand: 3×3 filters, 256 maps in, 512 maps out.
show("Ordinary 3×3 layer", (3 * 3 * 256 * 512).toLocaleString("en"));
show("Split in two", (3 * 3 * 256 + 256 * 512).toLocaleString("en"));
`,
  "transfer-learning": (p) => js`
const old = pretrained();                     // learned L T O X H V Z E
const names = ["C", "F", "b", "d"], test = letters(names, 40, 1, 901);

const scores = range(4).map(k => {
  const net = ${raw(p.route === "scratch" ? "makeReader(4, 32, k + 21);              // random weights" : "newHead(old, 4, k + 21);                // old first layer, new last layer")}
  trainReader(net, letters(names, ${p.each}, 1, k + 50), {
    rounds: 40, seed: k + 5, lr: ${p.route === "tune" ? 0.02 : 0.05}, frozen: ${p.route === "frozen"},
  });
  return accuracy(net, test);
});
show("Right on new pictures", pct(mean(scores)));
`,
  "object-detection": (p) => (p.view === "pair" ? js`
const a = { x: 5, y: 5, w: 10, h: 10 }, b = { x: ${5 + p.dx}, y: 5, w: ${p.size}, h: ${p.size} };
const wide = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
const high = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
const shared = Math.max(0, wide) * Math.max(0, high);
const joint = a.w * a.h + b.w * b.h - shared;
show("Shared area", shared);
show("Joint area", joint);
show("IoU", fmt(shared / joint));
` : js`
const { img, truth } = scene(${p.grain});
const boxes = detect(img, ${p.least}).sort((a, b) => b.score - a.score);

// Non-maximum suppression: keep the surest, drop what covers it too much.
let left = [...boxes], kept = [];
while (left.length) {
  const best = left.shift();
  kept.push(best);
  left = left.filter(b => ${raw(p.nms ? `overlap(best, b) <= ${p.limit}` : "true")});
}
const result = judge(kept, truth);
show("Boxes drawn", kept.length);
show("Rings found", result.hits + " of " + truth.length);
show("Wrong or double boxes", result.wrong);
`),
  "image-segmentation": (p) => js`
const { mask, guess } = segment(${p.size}, ${p.grain}, "${raw(p.how)}", ${p.cut});
const g = guess.flat(), m = mask.flat();

const both = sum(g.map((v, i) => v * m[i]));      // marked, and rightly so
const marked = sum(g), real = sum(m);
show("Pixels that are right", fmt(100 * mean(g.map((v, i) => +(v === m[i]))), 1) + "%");
show("Dice", fmt(2 * both / (marked + real)));
show("IoU", fmt(both / (marked + real - both)));
`,
  word2vec: (p) => js`
const text = corpus(${p.n}), reach = ${p.reach}, dims = 8;
const net = skipgram(text, { reach, noise: ${p.noise}, dims, rounds: ${p.rounds} });
show("Word pairs in the text", net.pairs.toLocaleString("en"));
show("Words whose closest is of their kind", pct(grouped(net)));

const vector = word => net.vec[net.words.indexOf(word)];
const near = net.words.filter(w => w !== "${raw(p.word)}")
  .map(w => [w, cosine(vector("${raw(p.word)}"), vector(w))]).sort((a, b) => b[1] - a[1]);
for (const [w, s] of near.slice(0, 4)) show(w, fmt(s));

// One lesson for one pair, as in the training: pull them together.
let a = [0.1, 0.3], b = [0.4, -0.2];
const p = sigmoid(dot(a, b)), rate = 0.5;
a = a.map((v, d) => v + rate * (1 - p) * b[d]);
show("Odds that they are neighbours, before and after", fmt(p, 3) + " and " + fmt(sigmoid(dot(a, b)), 3));
`,
  "latent-diffusion": (p) => js`
const short = codes(${p.dims});                 // 144 pixels squeezed into ${p.dims} numbers
const wish = ["O", "X", "T", "L"].indexOf("${raw(p.wish)}"), guide = ${p.guide}, rounds = ${p.rounds};
const left = t => clamp(Math.cos(t * Math.PI / 2) ** 2, 1e-4, 0.9999);
const r = rng(4);
let z = range(40).map(() => range(${p.dims}).map(() => normal(r)));      // pure noise

for (let i = rounds; i > 0; i--) {
  const a = left(i / rounds), b = left((i - 1) / rounds);
  z = z.map(v => {
    const noise = clean => v.map((x, k) => (x - Math.sqrt(a) * clean[k]) / Math.sqrt(1 - a));
    const free = noise(cleanCode(v, i / rounds, short)), asked = noise(cleanCode(v, i / rounds, short, wish));
    const e = free.map((x, k) => x + guide * (asked[k] - x));            // guidance
    return v.map((x, k) => Math.sqrt(b) * (x - Math.sqrt(1 - a) * e[k]) / Math.sqrt(a) + Math.sqrt(1 - b) * e[k]);
  });
}
const result = dreamScores(short, z, wish);
show("Detail that the code keeps", pct(short.kept));
show("Looks like ${raw(p.wish)}", pct(result.fits));
show("Variety", fmt(result.variety, 1));
`,
};
