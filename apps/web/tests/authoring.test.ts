import assert from "node:assert/strict";
import { test } from "node:test";
import {
  authoringMessages, cleanRequest, evalFormula, exportDraft, parseDraftReply,
  validateDraft, type LessonDraft,
} from "../src/lib/authoring.ts";
import { answerAuthoring, draftContext } from "../src/server/authoring-core.ts";
import { RateLimiter } from "../src/server/tutor-core.ts";
import { TutorCache, tutorCacheConfig } from "../src/server/tutor-cache.ts";

const ctx = draftContext("ai", "machine-learning")!;
const request = {
  topic: "Learning-rate warmup", domain: "ai", course: "machine-learning",
  chapter: "Regression (predicting a number)", prerequisites: ["gradient-descent"],
  benchIdea: "A slider for warmup steps; the loss curve shows whether training survives the start.",
};

const benchCode = `"use client";
import { Bench, Slider, useParams, Wide } from "./kit";
export function WarmupBench() {
  const [p, set] = useParams({ warmup: 10, rate: 0.5 });
  const survived = p.warmup >= 5 || p.rate <= 0.2;
  return (
    <Bench p={p} stage={<p>{survived ? "training survives" : "loss explodes"}</p>}
      readout={[{ label: "Loss after 20 steps", value: survived ? 0.4 : 99 }]}
      say={survived ? "The small early steps let training settle." : "Full-size steps at the start throw the loss away."}>
      <Wide><Slider label="Warmup steps" min={0} max={50} step={1} value={p.warmup} onChange={(warmup) => set({ warmup })} /></Wide>
      <Wide><Slider label="Learning rate" min={0.05} max={1} step={0.05} value={p.rate} onChange={(rate) => set({ rate })} /></Wide>
    </Bench>
  );
}`;

const good = (): LessonDraft => ({
  placement: { domain: "ai", course: "machine-learning", chapter: "Regression (predicting a number)" },
  lesson: {
    slug: "learning-rate-warmup", title: "Learning-rate warmup", minutes: 10,
    summary: "Start training with tiny steps, then grow them: why the first steps are the dangerous ones.",
    also: ["warmup steps"],
    idea: {
      what: "Learning-rate warmup is starting training with a much smaller learning rate and growing it over the first steps. The full rate arrives only once the model has settled a little.",
      problem: "At the very start the weights are random and the gradients can be wild. A full-size step then can throw the model somewhere it never recovers from.",
      example: {
        say: "The full learning rate is 0.5 and warmup lasts 10 steps, growing in a straight line from 0.",
        table: { head: ["Step", "Learning rate"], rows: [["1", "0.05"], ["5", "0.25"], ["10", "0.5"]] },
        then: "By step 10 the rate is full size, but the model has had ten gentle steps to find its feet.",
      },
      words: [
        { term: "Warmup", means: "the first steps, while the learning rate grows from near zero to full size." },
        { term: "Schedule", means: "the plan for how the learning rate changes over training." },
        { term: "Diverge", means: "the loss explodes instead of falling." },
      ],
    },
    detail: {
      use: ["Large models and large batches, where early gradients are wild.", "Whenever training sometimes explodes in the first steps."],
      avoid: ["Small models that train stably from the start.", "As a cure for a learning rate that is simply too large throughout."],
      mistakes: [
        { see: "The loss explodes in the first hundred steps, then NaN.", fix: "Add or lengthen warmup, or lower the peak rate." },
        { see: "Training is stable but slow to get going.", fix: "The warmup is probably longer than it needs to be." },
      ],
    },
    intuition: ["You do not sprint on cold muscles. The first steps are a jog, then the pace grows."],
    picture: [{
      d: { kind: "bars", items: [
        { t: "Step 1", v: 0.05, tone: "goal" }, { t: "Step 5", v: 0.25 }, { t: "Step 10", v: 0.5, tone: "pos" },
      ] },
      say: "The rate grows in a straight line until it reaches full size.",
    }],
    maths: [{
      tex: "\\eta_t = \\eta \\cdot \\frac{t}{T}", say: "At step t of T warmup steps, the rate is that fraction of the full rate.",
      where: [["\\eta", "the full learning rate"], ["T", "the number of warmup steps"]],
    }],
    bench: "Set the warmup length and the peak rate, and watch whether the loss survives the start.",
    experiments: [
      { try: "No warmup, full rate.", set: { warmup: 0, rate: 0.5 }, see: "The loss explodes at once." },
      { try: "Ten warmup steps.", set: { warmup: 10, rate: 0.5 }, see: "Training survives and the loss falls." },
      { try: "No warmup, but a small rate.", set: { warmup: 0, rate: 0.1 }, see: "It survives too: warmup matters when the peak rate is large." },
    ],
    hood: ["**1.** Start the rate near zero.", "**2.** Grow it each step.", "**3.** At full size, hand over to the rest of the schedule."],
    practice: ["Count warmup in steps, not epochs, when the batch size changes."],
    quiz: [
      { q: "Training explodes in the first steps but is fine with a smaller rate. What does warmup let you keep?",
        options: ["The large peak rate, reached gradually", "A larger batch", "More epochs"], answer: 0,
        why: "Warmup keeps the peak rate and only makes the start gentle." },
      { q: "Warmup lasts 100 steps and the peak rate is 0.4. What is the rate at step 25?",
        options: ["0.4", "0.1", "0.01"], answer: 1, why: "A quarter of the way through warmup, a quarter of the rate." },
      { q: "When is warmup mostly wasted effort?",
        options: ["With a large batch", "With a transformer", "When training is already stable from step one"], answer: 2,
        why: "Warmup insures against a wild start; a stable start needs no insurance." },
    ],
    deeper: ["Warmup also lets adaptive optimizers gather honest statistics before the steps grow."],
  },
  connections: {
    why: "The difference between a large run that trains and one that explodes in its first minute.",
    needs: { "gradient-descent": "Warmup is a schedule for the step size gradient descent takes." },
    near: { optimizers: "Adam's early statistics are the other half of the wild start." },
  },
  calculation: {
    sets: [[0.4, 100, 25], [0.6, 50, 10]],
    ask: "Warmup lasts {1} steps and the peak rate is {0}. What is the rate at step {2}?",
    answer: "a * c / b",
    how: "Step {2} is {2} of {1} steps, so the rate is {0} times that fraction.",
    leans: "gradient-descent",
  },
  prediction: {
    ask: "Warmup is removed and the rate stays 0.5. What happens to the loss?",
    what: "Loss after 20 steps",
    start: { warmup: 10, rate: 0.5 }, change: { warmup: 0 },
    because: "Full-size steps on random weights throw the loss away.",
    leans: "gradient-descent",
  },
  glossary: [{ term: "Warmup (learning rate)", means: "Growing the learning rate from near zero over the first steps of training." }],
  bench: {
    component: "WarmupBench", file: "warmup.tsx",
    params: [
      { key: "warmup", kind: "number", default: 10, label: "Warmup steps", min: 0, max: 50, step: 1 },
      { key: "rate", kind: "number", default: 0.5, label: "Learning rate", min: 0.05, max: 1, step: 0.05 },
    ],
    readouts: [{ label: "Loss after 20 steps" }],
    code: benchCode,
  },
  checkFirst: ["Whether the bench's survival threshold matches the prose."],
});

test("a house-format draft validates clean, and the brief is cleaned", () => {
  assert.deepEqual(validateDraft(good(), ctx), []);
  assert.equal(cleanRequest(request)?.topic, "Learning-rate warmup");
  assert.equal(cleanRequest({ ...request, topic: "" }), null);
  assert.equal(cleanRequest({ ...request, prerequisites: ["Bad Slug!"] }), null);
  const messages = authoringMessages(cleanRequest(request)!, [{ slug: "gradient-descent", title: "Gradient descent", summary: "Steps downhill." }], "{}");
  assert.match(messages[0].content, /never a publication/);
  assert.match(messages[1].content, /gradient-descent/);
});

test("the formula parser computes and refuses", () => {
  assert.equal(evalFormula("a * c / b", [0.4, 100, 25]), 0.1);
  assert.equal(evalFormula("sqrt(a) + max(b, 2) ** 2", [9, 1]), 7);
  assert.equal(evalFormula("a; process.exit()", [1]), null);
  assert.equal(evalFormula("a / 0", [1]), null);
  assert.equal(evalFormula("z + 1", [1]), null);
});

test("each failure class is reported plainly", () => {
  const cases: [string, (d: LessonDraft) => void, RegExp][] = [
    ["taken slug", (d) => { d.lesson.slug = "gradient-descent"; }, /already published/],
    ["summary too long", (d) => { d.lesson.summary = "x".repeat(140); }, /summary/],
    ["idea does not name it", (d) => { d.lesson.idea!.what = "It is a trick trainers use at the start of a run."; }, /first sentence/],
    ["missing part", (d) => { d.lesson.deeper = []; }, /deeper is empty/],
    ["curve picture", (d) => { d.lesson.picture = [{ d: { kind: "curve", x: [0, 1], y: [0, 1], lines: [] }, say: "x" }]; }, /curve/],
    ["quiz position bias", (d) => { d.lesson.quiz.forEach((q) => { q.answer = 0; }); }, /same position/],
    ["duplicate stem", (d) => { d.lesson.quiz[0].q = "The loss goes 2.1, 3.8, 9.5, 41, NaN. What should you do first?"; }, /near-duplicates/],
    ["experiment sets unknown param", (d) => { d.lesson.experiments[0].set = { nope: 1 }; }, /does not have/],
    ["experiment out of range", (d) => { d.lesson.experiments[0].set = { warmup: 500 }; }, /above its maximum/],
    ["bench imports outside kit", (d) => { d.bench.code += '\nimport x from "left-pad";'; }, /imports outside the kit/],
    ["bench fetches", (d) => { d.bench.code += "\nfetch('/x');"; }, /fetch\(/],
    ["bench misses readout", (d) => { d.bench.readouts = [{ label: "Not shown" }]; d.prediction!.what = "Not shown"; }, /never shows readout/],
    ["needs unknown lesson", (d) => { d.connections.needs = { "no-such-lesson": "A reason that is long enough." }; d.calculation.leans = undefined; d.prediction!.leans = undefined; }, /does not exist/],
    ["needs itself", (d) => { d.connections.needs[d.lesson.slug] = "A reason that is long enough."; }, /itself|cycle/],
    ["calculation does not evaluate", (d) => { d.calculation.answer = "a / (b - b)"; }, /does not evaluate/],
    ["leans elsewhere", (d) => { d.calculation.leans = "optimizers"; }, /leans/],
    ["glossary duplicate", (d) => { d.glossary = [{ term: "Gradient", means: "Already there." }]; }, /already exists/],
    ["prediction watches nothing", (d) => { d.prediction!.what = "Nope"; }, /does not measure/],
  ];
  for (const [name, spoil, pattern] of cases) {
    const draft = good();
    spoil(draft);
    const problems = validateDraft(draft, ctx);
    assert.ok(problems.some((p) => pattern.test(p)), `${name}: ${JSON.stringify(problems)}`);
  }
});

test("the export is patch text with the human gate, never a write", () => {
  const text = exportDraft(good());
  assert.match(text, /Nothing here is published/);
  assert.match(text, /bench-manifests\.mjs && npm test/);
  assert.match(text, /"learning-rate-warmup": calc\(/);
  assert.match(text, /\(a, b, c\) => a \* c \/ b/);
  assert.match(text, /domains\/ai\/connections\.ts/);
  assert.match(text, /export function WarmupBench/);
  assert.match(text, /Check first/);
});

const config = { key: "test-key", base: "https://provider.example/v1", model: "test-model" };
const reply = (content: string) => async () =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
const deps = (fetchFn: (u: string, i: RequestInit) => Promise<Response>, over = {}) => ({
  config, limiter: new RateLimiter(10, 60_000), address: "author", isAdmin: true,
  fetchFn, cache: new TutorCache(tutorCacheConfig({})), ...over,
});

test("generation end to end: admin only, cached, invalid shown with problems", async () => {
  let calls = 0;
  const fetchFn = async () => { calls++; return reply(JSON.stringify(good()))(); };
  const shared = deps(fetchFn);
  const first = await answerAuthoring({ action: "generate", request }, shared);
  assert.ok(first.ok && first.value.problems.length === 0 && first.cache === "miss", JSON.stringify(first));
  const second = await answerAuthoring({ action: "generate", request }, shared);
  assert.ok(second.ok && second.cache !== "miss", "identical brief is served from cache");
  assert.equal(calls, 1, "the repeat brief costs no provider call");

  const refused = await answerAuthoring({ action: "generate", request }, deps(fetchFn, { isAdmin: false }));
  assert.ok(!refused.ok && refused.status === 403);
  assert.equal(calls, 1, "a non-admin never reaches the provider");

  const spoiled = good(); spoiled.lesson.slug = "gradient-descent";
  const invalid = await answerAuthoring(
    { action: "generate", request: { ...request, topic: "Another topic entirely" } },
    deps(reply(JSON.stringify(spoiled))),
  );
  assert.ok(invalid.ok && invalid.value.problems.some((p) => /already published/.test(p)),
    "an invalid draft is shown as draft-with-problems, not hidden or saved");

  const garbage = await answerAuthoring(
    { action: "generate", request: { ...request, topic: "Third topic" } },
    deps(reply("sorry, no JSON here")),
  );
  assert.ok(!garbage.ok && garbage.status === 502);

  const unknown = await answerAuthoring(
    { action: "generate", request: { ...request, prerequisites: ["no-such-lesson"] } }, deps(fetchFn));
  assert.ok(!unknown.ok && unknown.status === 400);
});

test("validation of an edited draft needs no provider, still needs the admin", async () => {
  const fetchFn = async () => { throw new Error("must not be called"); };
  const checked = await answerAuthoring({ action: "validate", draft: good() }, deps(fetchFn, { config: null }));
  assert.ok(checked.ok && checked.value.problems.length === 0 && checked.value.exportText.includes("WarmupBench"));
  const refused = await answerAuthoring({ action: "validate", draft: good() }, deps(fetchFn, { isAdmin: false }));
  assert.ok(!refused.ok && refused.status === 403);
  assert.equal(parseDraftReply("```json\n{\"a\":1}\n```") !== null, true);
});
