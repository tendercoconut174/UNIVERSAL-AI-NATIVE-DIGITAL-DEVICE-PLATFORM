"use client";

import { Bench, Choice, Slider, Terminal, Toggle, useParams, Wide } from "./kit";

/* --------------------------------------------------------- testing code */
const CANDIDATE_TESTS = [
  { key: "small", call: "bill(4, 3)", expected: 12, got: 12, note: "an ordinary bill, below the discount" },
  { key: "boundary", call: "bill(5, 4)", expected: 18, got: 20, note: "exactly 20 pounds, where the discount should start" },
  { key: "large", call: "bill(6, 5)", expected: 27, got: 27, note: "well above the discount" },
  { key: "zero", call: "bill(4, 0)", expected: 0, got: 0, note: "no items at all" },
] as const;

export function TestingYourCode() {
  const [p, set] = useParams({ small: true, boundary: false, large: true, zero: false });
  const chosen = CANDIDATE_TESTS.filter((t) => p[t.key]);
  const catching = chosen.filter((t) => t.expected !== t.got);
  const rows = chosen.length
    ? chosen.map((t) => `assert ${t.call} == ${t.expected}   # ${t.expected === t.got ? "passes" : `FAILS: got ${t.got}`} — ${t.note}`).join("\n")
    : "# No tests chosen. A program with no tests always “passes”.";
  return (
    <Bench p={p}
      stage={<Terminal tall label="A café bill function with one hidden bug, and the tests you choose to run against it">{`def bill(price, count):\n    total = price * count\n    if total > 20:            # 10% off bills of 20 pounds or more\n        return total * 0.9\n    return total\n\n# The tests you switched on:\n${rows}`}</Terminal>}
      readout={[
        { label: "Tests run", value: chosen.length, tone: "pos" },
        { label: "Tests that catch the bug", value: catching.length, tone: catching.length ? "goal" : "neg" },
        { label: "Bug caught", value: catching.length ? "yes" : "no" },
      ]}
      say={
        catching.length
          ? "The boundary test fails: a bill of exactly 20 pounds should drop to 18, but the function returns 20. The test in the code says “more than 20” where the rule says “20 or more”, and only a test landing exactly on 20 can tell the difference."
          : chosen.length === 0
            ? "No tests are running, so nothing can fail. That is not the same as the program being right."
            : "Every chosen test passes, yet the bug is still there. These inputs never land exactly on 20 pounds, the one place where “more than 20” and “20 or more” disagree. More tests of the same kind would not help; a different kind is needed."
      }
    >
      <Toggle label="Test an ordinary bill: bill(4, 3) should be 12" on={p.small} onChange={(small) => set({ small })} />
      <Toggle label="Test the boundary: bill(5, 4) should be 18" on={p.boundary} onChange={(boundary) => set({ boundary })} />
      <Toggle label="Test a large bill: bill(6, 5) should be 27" on={p.large} onChange={(large) => set({ large })} />
      <Toggle label="Test zero items: bill(4, 0) should be 0" on={p.zero} onChange={(zero) => set({ zero })} />
    </Bench>
  );
}

/* --------------------------------------------------------- files and APIs */
const MENU: Record<string, { price: number; available: boolean }> = {
  tea: { price: 2, available: true },
  coffee: { price: 3, available: true },
  cake: { price: 4, available: false },
};
const ORDERS_TODAY: Record<string, number> = { tea: 14, coffee: 23, cake: 9 };

export function FilesAndApis() {
  const [p, set] = useParams({ endpoint: "menu" as string, item: "tea" as string, failure: "none" as string });
  const status = p.failure === "not-found" ? 404 : p.failure === "rate-limit" ? 429 : 200;
  const jsonRead = p.failure !== "malformed";
  const answer = p.failure !== "none" ? "—" : p.endpoint === "menu" ? MENU[p.item].price : ORDERS_TODAY[p.item];
  const body =
    p.failure === "not-found" ? `{\n  "error": "not found",\n  "item": "${p.item}"\n}`
    : p.failure === "rate-limit" ? `{\n  "error": "too many requests",\n  "retry_after_seconds": 30\n}`
    : p.failure === "malformed" ? `{"item": "${p.item}", "price": }   <- not valid JSON`
    : p.endpoint === "menu"
      ? `{\n  "item": "${p.item}",\n  "price": ${MENU[p.item].price},\n  "available": ${MENU[p.item].available}\n}`
      : `{\n  "item": "${p.item}",\n  "orders_today": ${ORDERS_TODAY[p.item]}\n}`;
  return (
    <Bench p={p}
      stage={<Terminal tall label="A pretend café API: the request sent and the response received. No real network is used">{`GET https://cafe.example/api/${p.endpoint}?item=${p.item}\nAccept: application/json\nAuthorization: Bearer ••••••••   # the key travels in a header, not the address\n\nResponse: ${status}${status === 200 ? " OK" : status === 404 ? " Not Found" : " Too Many Requests"}\n${body}\n\n${jsonRead ? "Your program reads the JSON into a dictionary and carries on." : "json.loads() stops here: the body is not valid JSON, so there is no dictionary to read."}`}</Terminal>}
      readout={[
        { label: "Status", value: status, tone: status === 200 ? "pos" : "neg" },
        { label: "JSON read", value: jsonRead ? "yes" : "no", tone: jsonRead ? "goal" : "neg" },
        { label: "Answer", value: answer },
      ]}
      say={
        p.failure === "not-found"
          ? "A 404 means the address asked for does not exist: a wrong endpoint, or an item the café does not sell. The body still arrives as JSON, but it holds an error, not a price. Check the status before trusting the body."
          : p.failure === "rate-limit"
            ? "A 429 means you have asked too often and must wait. The reply even says how long: 30 seconds. Retrying at once, in a tight loop, makes it worse and can get the key blocked."
            : p.failure === "malformed"
              ? "The status is 200, yet the body is broken JSON, so reading it stops with an error. A good status is not a promise that the body is usable; programs must be ready for both checks to fail."
              : p.endpoint === "menu"
                ? `The request names the endpoint and the item, the key rides in a header, and the reply is JSON your program reads like a dictionary: the price of ${p.item} is ${MENU[p.item].price} pounds${MENU[p.item].available ? "" : ", though none is available just now"}.`
                : `Same item, different endpoint, different question: ${ORDERS_TODAY[p.item]} orders of ${p.item} so far today. The endpoint is the question; the parameter says what it is about.`
      }
    >
      <Wide><Choice label="Endpoint (the question you ask)" value={p.endpoint} options={[["menu", "/menu — price and availability"], ["orders", "/orders — orders so far today"]]} onChange={(endpoint) => set({ endpoint })} /></Wide>
      <Wide><Choice label="Item parameter (?item=…)" value={p.item} options={[["tea", "tea"], ["coffee", "coffee"], ["cake", "cake"]]} onChange={(item) => set({ item })} /></Wide>
      <Wide><Choice label="Pretend failure" value={p.failure} options={[["none", "None — it works"], ["not-found", "404 not found"], ["rate-limit", "429 rate limit"], ["malformed", "Malformed JSON"]]} onChange={(failure) => set({ failure })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------------ reading model code */
export function ReadingModelCode() {
  const [p, set] = useParams({ step: 0, seed42: false });
  const seed = p.seed42 ? 42 : 7;
  const score = p.seed42 ? "0.87" : "0.93";
  const lines = [
    "import numpy as np",
    "from sklearn.linear_model import LogisticRegression",
    "from sklearn.model_selection import train_test_split",
    "import joblib",
    `seed = ${seed}`,
    "rng = np.random.default_rng(seed)",
    "X = rng.normal(size=(120, 4))",
    "y = (X[:, 0] + X[:, 1] > 0).astype(int)",
    "X_train, X_test, y_train, y_test = train_test_split(",
    "    X, y, test_size=0.25, random_state=seed)",
    "model = LogisticRegression(max_iter=1000)",
    "model.fit(X_train, y_train)",
    "pred = model.predict(X_test)",
    "score = (pred == y_test).mean()",
    `print(X_train.shape, X_test.shape, round(score, 2))  # (90, 4) (30, 4) ${score}`,
    'joblib.dump(model, "cafe-model.joblib")',
  ];
  const state: string[] = [];
  if (p.step >= 7) state.push("X has shape (120, 4): 120 rows, 4 measurements each");
  if (p.step >= 8) state.push("y has shape (120,): one answer per row");
  if (p.step >= 10) state.push("X_train (90, 4) and X_test (30, 4): a quarter held back");
  if (p.step >= 12) state.push("the model has fitted its weights on the 90 training rows");
  if (p.step >= 13) state.push("pred has shape (30,): one prediction per test row");
  if (p.step >= 14) state.push(`score is ${score} on this bench's fixed, illustrative numbers`);
  if (p.step >= 16) state.push("the fitted model is saved to cafe-model.joblib");
  const shown = lines.map((line, i) => `${i + 1 === p.step ? ">" : " "} ${String(i + 1).padStart(2)}  ${line}`).join("\n");
  return (
    <Bench p={p}
      stage={<Terminal tall label="A short model-training program in the scikit-learn style, with the current line marked">{`${shown}\n\nSo far:\n${state.length ? state.map((s) => `  - ${s}`).join("\n") : "  (nothing has run yet)"}`}</Terminal>}
      readout={[
        { label: "Line", value: p.step, tone: "pos" },
        { label: "Training rows", value: p.step >= 10 ? 90 : 0 },
        { label: "Test score", value: p.step >= 14 ? score : "not yet", tone: "goal" },
      ]}
      say={
        p.step === 0 ? "Nothing has run. Step through the program and watch the shapes: most of reading model code is knowing what shape each name holds."
        : p.step <= 4 ? "The imports name the tools: NumPy for numbers, scikit-learn for the model and the split, joblib for saving. Nothing is trained yet."
        : p.step <= 6 ? `The seed, ${seed}, fixes every “random” choice that follows, so this run can be repeated exactly. Change the seed and the data, the split and the score all move.`
        : p.step <= 8 ? "X is the table of measurements, 120 rows by 4 columns, and y is the answer for each row. Capital X for the table, small y for the answers, is the near-universal spelling."
        : p.step <= 10 ? "The split holds back a quarter of the rows — 30 of the 120 — as a test the model never trains on. 90 rows remain for training, and the seed decides which rows go where."
        : p.step === 11 ? "Making the model only chooses its settings. LogisticRegression(max_iter=1000) is an untrained model, like a recipe not yet cooked."
        : p.step === 12 ? "fit is where learning happens: the model adjusts its weights to match the 90 training rows and their answers."
        : p.step === 13 ? "predict applies the fitted model to the 30 held-back rows, giving one prediction per row."
        : p.step <= 15 ? `The score compares predictions with the true answers on rows the model never trained on: ${score} with seed ${seed}. That held-back score is the honest one.`
        : "Saving writes the fitted model to a file, so tomorrow's program can load it and predict without training again. The seed, the shapes and the score belong in your notes beside it."
      }
    >
      <Wide><Slider label="Lines run" min={0} max={16} step={1} value={p.step} onChange={(step) => set({ step })} /></Wide>
      <Wide><Toggle label="Use seed 42 instead of seed 7" on={p.seed42} onChange={(seed42) => set({ seed42 })} /></Wide>
    </Bench>
  );
}
