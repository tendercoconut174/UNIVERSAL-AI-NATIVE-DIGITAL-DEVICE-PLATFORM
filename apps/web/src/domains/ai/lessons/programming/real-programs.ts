import type { Lesson } from "../../../types.ts";

const chapter = "Real programs";

export const REAL_PROGRAMS: Lesson[] = [
  {
    slug: "testing-your-code", title: "Testing your code", chapter, minutes: 11, also: ["test", "assert", "assertion", "test case", "edge case", "boundary", "seed", "pytest", "regression test"],
    summary: "Checking a program against answers you already know, including the awkward inputs where bugs hide.",
    idea: {
      what: "Testing is checking your code with small tests: each test is a small check that runs your program on a chosen input and compares the result with the answer you expected. The simplest test is an `assert` line: `assert bill(5, 4) == 18` does nothing when it holds and stops the program, loudly, when it does not.",
      problem: "Debugging found one bug; testing stops it coming back. The café’s rule — 10% off bills of 20 pounds or more — is easy to write almost right, as `total > 20` instead of `total >= 20`, and ordinary bills never reveal it.",
      example: {
        say: "Four candidate tests for `bill(price, count)`. The buggy version discounts only bills over 20 pounds. Which tests notice?",
        table: { head: ["Test", "Expected", "Buggy version gives", "Verdict"], rows: [["bill(4, 3), ordinary", "12", "12", "passes — bug hidden"], ["bill(5, 4), exactly 20", "18", "20", "fails — bug caught"], ["bill(6, 5), large", "27", "27", "passes — bug hidden"], ["bill(4, 0), zero items", "0", "0", "passes — bug hidden"]] },
        then: "Three tests pass and the bug survives them. Only the boundary test catches it. Choosing inputs is the skill; running them is easy.",
      },
      words: [
        { term: "Assertion", means: "a claim in code, written with `assert`, that stops the program if it turns out false." },
        { term: "Test case", means: "one chosen input with its expected answer, such as `bill(5, 4)` should give 18." },
        { term: "Edge case", means: "an input at the edge of what is allowed: zero, empty, exactly on a boundary, the largest value." },
        { term: "Boundary", means: "the value where behaviour changes, here a total of exactly 20 pounds." },
        { term: "Seed", means: "a starting number for random choices, so “random” test data is the same on every run." },
        { term: "Regression test", means: "a test kept from a bug you fixed, so that bug can never quietly return." },
      ],
    },
    intuition: ["Testing is tasting the soup before it leaves the kitchen — but a spoonful from the middle says nothing about the burnt edge. Taste where trouble is likeliest."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Choose an input", s: "ordinary, boundary, empty" }, { t: "Run the function", tone: "neg" }, { t: "Compare with expected", s: "assert", tone: "pos" }, { t: "Pass, or stop loudly", tone: "goal" }], back: "every change, run them all again" }, say: "A test is a loop you can rerun for ever: input, run, compare. The value is in the inputs you chose." },
      { d: { kind: "tokens", rows: [{ name: "Bill totals worth testing", items: [{ t: "0", tone: "pos" }, { t: "12" }, { t: "19.99", tone: "pos" }, { t: "20 exactly", tone: "goal" }, { t: "20.01", tone: "pos" }, { t: "60" }] }] }, say: "The totals just below, on, and just above the boundary are where `>` and `>=` part company." },
    ],
    bench: "The café `bill` function with the discount bug hidden in it. Switch candidate tests on and off, and watch which ones catch it.",
    experiments: [
      { try: "Switch on the boundary test, keeping the ordinary and large tests on and zero off.", set: { small: true, boundary: true, large: true, zero: false }, see: "“Tests run” reads 3 and “Tests that catch the bug” reads 1. The boundary test fails — expected 18, got 20 — while the other two pass. One well-aimed test did what the others could not." },
      { try: "Run the boundary test alone: switch the ordinary and large tests off.", set: { small: false, boundary: true, large: false, zero: false }, see: "“Tests run” reads 1 and it still catches the bug. A single test at the right place beats a pile of tests in the wrong places." },
      { try: "Switch the boundary test off and the zero test on, so three tests run and none is at the boundary.", set: { small: true, boundary: false, large: true, zero: true }, see: "“Tests run” reads 3, “Tests that catch the bug” reads 0, and “Bug caught” says no. Every test passes and the program is still wrong: passing tests only cover the inputs you chose." },
      { try: "Switch all four tests on.", set: { small: true, boundary: true, large: true, zero: true }, see: "“Tests run” reads 4 and exactly 1 catches the bug. Ordinary, large and zero cases guard other mistakes; the boundary case guards this one. A good set mixes kinds, not just numbers." },
    ],
    hood: [
      "**1. Decide the expected answer first**, by hand or from the rule, before running anything. An expected value copied from the program’s own output tests nothing.",
      "**2. Write it as an assert.** `assert bill(5, 4) == 18`. Silence means it held; an `AssertionError` means it did not, and names the line.",
      "**3. Choose inputs by kind**: one ordinary, each boundary and just beside it, zero and empty, and the largest or strangest input allowed.",
      "**4. Seed any randomness.** Test data shuffled with `random.Random(7)` is identical on every run, so a failure can be reproduced and investigated.",
      "**5. Keep every test.** Rerun the whole set after each change; pytest does this for hundreds of tests in seconds.",
    ],
    maths: [
      { say: "A passing test covers only its own input. With tests at totals $T$, the bug at exactly 20 survives unless $20 \\in T$:", tex: "\\text{bug caught} \\iff 20 \\in T", where: [["T", "the set of totals your tests actually try"], ["\\in", "“is one of”"]] },
      { say: "The boundary answer itself, with a tenth off:", tex: "\\text{bill}(5, 4) = 5 \\times 4 \\times 0.9 = 18", where: [["0.9", "what remains after 10% is taken off"]] },
      { say: "Decimals need closeness, not equality, when money is not whole:", tex: "|\\text{got} - \\text{expected}| < 10^{-9}", where: [["|\\cdot|", "the size of the gap, ignoring its sign"]] },
    ],
    code: "def bill(price, count):\n    total = price * count\n    if total >= 20:          # 10% off bills of 20 pounds or more\n        return total * 0.9\n    return total\n\nassert bill(4, 3) == 12      # ordinary\nassert bill(5, 4) == 18      # the boundary: exactly 20\nassert bill(6, 5) == 27      # large\nassert bill(4, 0) == 0       # zero items\nprint(\"all tests pass\")\n\nimport random\nrng = random.Random(7)       # a seed: same shuffle every run\ntables = [1, 2, 3, 4, 5]\nrng.shuffle(tables)\nprint(tables)                # [5, 1, 4, 2, 3], every time",
    detail: {
      use: ["Assert the boundary of every rule: at least, at most, first, last, empty.", "Turn every bug you fix into a kept test before you move on.", "Seed random test data, and print the seed when a test fails."],
      avoid: ["Testing only happy, ordinary inputs. They are where bugs are least likely to show.", "Comparing decimals with `==`. Ask whether they are close, as the maths above shows."],
      mistakes: [
        { see: "All tests pass, yet customers hit the bug.", fix: "Your inputs never visited the failing case. Add boundaries, zero and empty before adding more ordinary cases." },
        { see: "A test fails sometimes and passes other times.", fix: "Unseeded randomness, or dependence on the time or order of tests. Seed it, and make each test stand alone." },
        { see: "The expected value in the test matches the wrong output.", fix: "It was copied from the program. Work the answer out from the rule, by hand, first." },
      ],
      compare: { head: ["Python", "On this site (JavaScript)", "Note"], rows: [["assert bill(5, 4) == 18", "the runner’s hidden tests", "The code task below is tested exactly like this, boundary included."], ["pytest runs every test_* function", "the runner runs its test list", "Both report which case failed, with expected and got."], ["random.Random(7)", "a seeded generator you write", "JavaScript’s Math.random() takes no seed."], ["assert abs(got - want) < 1e-9", "Math.abs(got - want) < 1e-9", "Closeness for decimals, in both."], ["raise AssertionError", "throw new Error(...)", "Stopping loudly beats returning a quiet wrong answer."], ["bill(5, 4) == 18", "bill(5, 4) === 18", "JavaScript needs three equals signs for a strict comparison."]] },
    },
    practice: ["The code task for this lesson mirrors the runner: write `bill(price, count)` returning the total with 10% off bills of 20 or more, in JavaScript spelling. Its tests include the ordinary case, zero items, and the boundary `bill(5, 4) == 18` — the test that catches `>` where `>=` belongs. Before running it, predict each result by hand."],
    quiz: [
      { q: "A discount starts at a total of 20 pounds. Which single test best checks the rule?", options: ["bill(4, 3), total 12, below the limit", "bill(5, 4), total exactly 20", "bill(6, 5), total 30, above the limit"], answer: 1, why: "Only the boundary input separates “more than 20” from “20 or more”. The others pass under both rules." },
      { q: "Every test passes. What have you proved?", options: ["The program is correct for every input", "The program is fast enough for its users", "The program matches expectations on chosen inputs"], answer: 2, why: "Tests cover chosen inputs only. An untested edge case can still be wrong, as the bench shows." },
      { q: "Why seed the random choices in a test?", options: ["So a failure repeats the same way and can be investigated", "To make the program run faster in tests", "Seeds make random numbers more random overall"], answer: 0, why: "A seed fixes the sequence, so the failing case is reproducible instead of vanishing on the next run." },
    ],
    deeper: [
      "**Coverage is not correctness.** Tools can report that every line ran during tests, yet the boundary value was never tried. Lines covered and cases covered are different claims.",
      "**Property tests.** State a rule — a discounted bill never exceeds the undiscounted one — and let a library such as Hypothesis hunt for a breaking input.",
    ],
  },
  {
    slug: "files-and-apis", title: "Files and APIs", chapter, minutes: 12, also: ["file", "csv", "json", "api", "request", "endpoint", "api key", "rate limit", "status code", "requests"],
    summary: "Reading data from files and from other programs over the web, and coping when either lets you down.",
    idea: {
      what: "Files and APIs are the two ways programs get outside data. A file holds it on disk, as text, CSV or JSON. An API is another program answering requests over the web: you ask at an endpoint, and it replies, usually with JSON.",
      problem: "The café’s prices live in a file the owner edits; today’s orders live in a till system across the web. Hard-coding either means editing code for every price change.",
      example: {
        say: "The same three prices, three ways. Text must be picked apart by hand; CSV gives rows; JSON gives a dictionary, ready to look up.",
        table: { head: ["Form", "Written as", "In Python it becomes"], rows: [["Text", "tea 2 / coffee 3 / cake 4, one per line", "a string you split yourself"], ["CSV", "item,price then tea,2 and so on", "rows of strings: ['tea', '2']"], ["JSON", "{\"tea\": 2, \"coffee\": 3, \"cake\": 4}", "a dictionary: prices['cake'] is 4"]] },
        then: "The CSV price arrives as the string '2', not the number 2, and must be converted. JSON keeps numbers as numbers. Forgotten, that difference causes many strange totals.",
      },
      words: [
        { term: "CSV", means: "comma-separated values: a table as text, one row per line, commas between columns." },
        { term: "JSON", means: "a text form for dictionaries, lists, numbers and strings. The web’s usual reply format." },
        { term: "Endpoint", means: "one address an API answers at, such as `/menu` or `/orders`. Each endpoint is a different question." },
        { term: "Parameter", means: "a detail added to the request, such as `?item=tea`, saying what the question is about." },
        { term: "API key", means: "a secret string proving who is asking, sent in a header, never in the address." },
        { term: "Rate limit", means: "a cap on how often you may ask. Past it, the API replies 429 and tells you to wait." },
      ],
    },
    intuition: ["A file is the café’s notebook: open, read, close. An API is phoning the bakery: a precise question, your account number, and sometimes “no such item”, “call back later”, or a garbled answer. Cope with all three."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "GET /menu?item=tea", s: "endpoint and parameter" }, { t: "Key in the header", s: "Authorization: Bearer …", tone: "neg" }, { t: "Status and JSON body", s: "200, 404 or 429", tone: "pos" }, { t: "Check, then read", tone: "goal" }], back: "429? wait, then ask again" }, say: "Every API call is a request and a reply. The status says how it went; the body holds the answer, or the error." },
      { d: { kind: "tokens", rows: [{ name: "Status codes worth knowing", items: [{ t: "200 OK", tone: "pos" }, { t: "404 not found", tone: "neg" }, { t: "429 too many requests", tone: "neg" }, { t: "500 their fault", tone: "plain" }] }] }, say: "The first digit sorts them: 2 worked, 4 your request was wrong, 5 their program failed." },
    ],
    bench: "A pretend café API — no real network. Choose an endpoint and an item, then switch on failures: not found, rate limit, or malformed JSON.",
    experiments: [
      { try: "Ask the menu endpoint about cake, with no failure.", set: { endpoint: "menu", item: "cake", failure: "none" }, see: "“Status” reads 200, “JSON read” yes, “Answer” 4: cake costs 4 pounds, though none is available." },
      { try: "Ask the orders endpoint about coffee instead.", set: { endpoint: "orders", item: "coffee", failure: "none" }, see: "“Status” is still 200 but “Answer” is 23: coffee orders today. Same parameter, different endpoint, different question." },
      { try: "Ask the menu about tea, with the rate-limit failure switched on.", set: { endpoint: "menu", item: "tea", failure: "rate-limit" }, see: "“Status” reads 429, “Answer” a dash: no price arrived. The body says wait 30 seconds; asking at once is what the limit punishes." },
      { try: "Ask the menu about cake, with malformed JSON switched on.", set: { endpoint: "menu", item: "cake", failure: "malformed" }, see: "“Status” reads 200 yet “JSON read” says no: no dictionary, no price. Status and body must both be checked." },
    ],
    hood: [
      "**1. Read, then parse.** `json.loads` turns JSON text into dictionaries and lists; the `csv` module turns rows into lists of strings.",
      "**2. Build the request.** Endpoint, parameters, and the key in an `Authorization` header, read from an environment variable.",
      "**3. Check the status before the body.** 200 means read the answer; 404 means the address or item does not exist; 429 means wait the stated time; 5xx means their side failed.",
      "**4. Parse defensively.** Even a 200 body can be malformed JSON. Wrap the reading in `try` and decide what your program does instead of crashing.",
      "**5. Respect the limit.** Cache answers, ask once for many items where allowed, and back off after a 429.",
    ],
    maths: [
      { say: "A rate limit of $r$ requests a minute, shared by $n$ programs each asking every $s$ seconds, holds only while:", tex: "\\frac{60n}{s} \\le r", where: [["s", "seconds between one program’s requests"], ["r", "the limit the API states, often per key"]] },
      { say: "Backing off doubles the wait after each 429, starting from the stated 30 seconds:", tex: "30,\\ 60,\\ 120,\\ 240,\\ \\dots \\text{ seconds}", where: [["\\dots", "and so on, until the API answers or you give up"]] },
    ],
    code: "import csv, io, json, os\n\nprices = json.loads('{\"tea\": 2, \"coffee\": 3, \"cake\": 4}')\nprint(prices[\"cake\"])            # 4, a number already\n\nrows = list(csv.reader(io.StringIO(\"item,price\\ntea,2\\ncake,4\")))\nprint(rows)                      # [['item', 'price'], ['tea', '2'], ['cake', '4']]\nprint(int(rows[1][1]) + 1)       # 3: CSV gives strings, convert them\n\ndef read_reply(status, body):\n    if status == 429:\n        return \"wait, then retry\"\n    if status != 200:\n        return f\"failed with status {status}\"\n    try:\n        return json.loads(body)\n    except json.JSONDecodeError:\n        return \"unreadable reply\"\n\nprint(read_reply(200, '{\"item\": \"tea\", \"price\": 2}'))\nprint(read_reply(429, '{\"error\": \"too many requests\"}'))\nprint(read_reply(200, '{\"price\": }'))   # unreadable reply\n\nkey = os.environ.get(\"CAFE_API_KEY\")    # the secret lives outside the code\n# A real call, not run here (no network on this page):\n# reply = requests.get(\"https://cafe.example/api/menu\",\n#                      params={\"item\": \"tea\"},\n#                      headers={\"Authorization\": f\"Bearer {key}\"})",
    detail: {
      use: ["JSON for named, nested data; CSV for flat tables; text for prose.", "Environment variables for keys, so code can be shared safely.", "A timeout on every request, so a silent server cannot hang your program."],
      avoid: ["Putting the key in the address, where it is logged, or in code pushed to GitHub, where it is public.", "Retrying a 429 immediately in a loop. Wait as told, then back off further."],
      mistakes: [
        { see: "Totals come out as text stuck together, such as '22'.", fix: "CSV values are strings. Convert with `int()` or `float()` before arithmetic." },
        { see: "The program crashes on a reply that “worked”.", fix: "A 200 status with malformed JSON. Check the status, then guard the parsing with `try`." },
        { see: "Strangers are using your key.", fix: "It leaked. Revoke it, issue a new one, keep it in the environment." },
      ],
      compare: { head: ["Python", "On this site (JavaScript)", "Note"], rows: [["json.loads(text)", "JSON.parse(text)", "Both turn JSON text into values; both stop on malformed input."], ["json.dumps(prices)", "JSON.stringify(prices)", "The way back, to text for a file or a reply."], ["requests.get(url, params=…)", "fetch(url)", "The runner makes no network calls; the bench pretends."], ["os.environ[\"CAFE_API_KEY\"]", "process.env.CAFE_API_KEY", "Secrets from the environment, in both worlds."], ["try: … except ValueError:", "try { … } catch (e) { … }", "Guarding the parse, spelt two ways."], ["None in Python, null in JSON", "null in both", "JSON’s spelling wins on the wire."], ["True and False", "true and false in JSON", "JSON uses the JavaScript spellings."]] },
    },
    practice: ["On paper, write the request for today’s cake orders, header included, and the dictionary expected back. Then write what your program does for 404, 429, and malformed JSON under a 200."],
    quiz: [
      { q: "A reply has status 200 but its body is not valid JSON. What should the program do?", options: ["Trust it; 200 means all is well in the reply", "Treat it as a failed reply and handle the error", "Ask again immediately, hundreds of times over"], answer: 1, why: "The status and the body are separate checks. A 200 with a garbled body holds no usable answer." },
      { q: "Where must an API key never go?", options: ["In an Authorization header sent to the API", "In an environment variable on your machine", "In public code, or in the request address"], answer: 2, why: "Repositories and addresses are copied and logged; anyone finding the key can spend your allowance." },
      { q: "The API replies 429 with “retry after 30 seconds”. The right move is…", options: ["Wait 30 seconds, then retry, waiting longer if repeated", "Retry at once until it finally works", "Send the same request from many programs at once"], answer: 0, why: "A rate limit is a request to slow down. Immediate retries deepen the penalty and can get the key blocked." },
    ],
    deeper: [
      "**Files are APIs too.** Training data arrives as CSV or JSON with the same traps: numbers as strings, missing values, malformed rows.",
      "**Keys identify, limits protect.** Providers meter by key to bill fairly and stop one runaway program crowding out everyone else.",
    ],
  },
  {
    slug: "reading-model-code", title: "Reading model code", chapter, minutes: 12, also: ["sklearn", "scikit-learn", "pytorch", "fit", "predict", "train test split", "random_state", "seed", "save model", "joblib"],
    summary: "The shape of a training program — data, split, fit, predict, score, save — read line by line.",
    idea: {
      what: "Reading model code is following a settled pattern, in scikit-learn or PyTorch: measurements `X` and answers `y`, some rows held back as a test, fit on the rest, predict, score honestly, save. Reading it is mostly tracking each name’s shape.",
      problem: "Every earlier lesson was a piece of this program: variables, loops, functions, arrays, debugging, tests, files. Whoever cannot read the assembly cannot change or trust it.",
      example: {
        say: "The bench program, in outline: 120 café orders, 4 measurements each, and the answer is whether the customer came back. A quarter is held back.",
        table: { head: ["Stage", "Names", "Shapes"], rows: [["Data", "X, y", "(120, 4) and (120,)"], ["Split", "X_train, X_test", "(90, 4) and (30, 4)"], ["Fit", "model.fit(X_train, y_train)", "weights learned from 90 rows"], ["Predict and score", "pred, score", "(30,) and one number, 0 to 1"]] },
        then: "Shapes must agree at every hand-off: 90 answers for 90 training rows, 30 predictions for 30 test rows. When model code breaks, a shape mismatch is the first suspect.",
      },
      words: [
        { term: "X and y", means: "the measurements table and the answers. Capital X, small y, by near-universal convention." },
        { term: "Train/test split", means: "holding rows back from training, so the score measures unseen rows." },
        { term: "fit", means: "the method that trains: `model.fit(X_train, y_train)` adjusts the model’s weights to the data." },
        { term: "predict", means: "applying the fitted model to new rows: one prediction per row." },
        { term: "random_state", means: "scikit-learn’s name for the seed. Same seed, same split, same result." },
        { term: "Epoch", means: "one full pass over the training data, the unit PyTorch training loops count in." },
      ],
    },
    intuition: ["It is a driving test: practise on training roads, be examined on roads never driven. Practising on the test route gives a flattering, worthless score."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "X, y", s: "120 rows" }, { t: "Split, seeded", s: "90 train, 30 test", tone: "neg" }, { t: "fit, then predict", tone: "pos" }, { t: "Score and save", s: "honest, then kept", tone: "goal" }], back: "new seed? the score moves" }, say: "The whole pattern in four moves; most training programs are this, with more lines inside each." },
      { d: { kind: "tokens", rows: [{ name: "PyTorch’s inner loop, one batch", items: [{ t: "zero_grad", tone: "plain" }, { t: "forward", tone: "pos" }, { t: "loss", tone: "neg" }, { t: "backward", tone: "neg" }, { t: "step", tone: "goal" }] }] }, say: "Scikit-learn hides training inside fit; PyTorch shows it: clear gradients, predict, loss, backward, update." },
    ],
    bench: "A sixteen-line scikit-learn-style program. Step through it, watch the shapes, change the seed, watch the score move. Scores are fixed illustrations, not a live run.",
    experiments: [
      { try: "Run the first 10 lines with seed 7, so the split has happened.", set: { step: 10, seed42: false }, see: "“Training rows” reads 90: 30 of 120 rows are held back, so X_train is (90, 4) and X_test (30, 4)." },
      { try: "Run to line 14, so the score is worked out, still with seed 7.", set: { step: 14, seed42: false }, see: "“Test score” reads 0.93, the bench’s fixed illustration: 28 of 30 held-back rows correct, on rows never trained on." },
      { try: "Keep line 14 and switch the seed to 42.", set: { step: 14, seed42: true }, see: "Shapes unchanged, “Training rows” still 90, but “Test score” reads 0.87. A different seed chose different data and split. One score is a sample, not a verdict." },
      { try: "Run all 16 lines with seed 42, through saving the model.", set: { step: 16, seed42: true }, see: "“Line” reads 16; the model is saved to cafe-model.joblib. The score stays 0.87: saving only keeps the model." },
    ],
    hood: [
      "**1. Imports name the tools.** NumPy for numbers, scikit-learn for the model and split, joblib for saving. Nothing trains yet.",
      "**2. The seed fixes the randomness.** `default_rng(seed)` and `random_state=seed` make data and split repeatable; unseeded, no result can be checked.",
      "**3. Split before fitting.** `test_size=0.25` holds back 30 of 120 rows. Fitting first leaks the answers into training.",
      "**4. fit learns, predict applies.** `LogisticRegression(...)` only chooses settings; `fit` adjusts weights on the 90 rows; `predict` answers for the 30 held-back rows.",
      "**5. Score held-back, then save.** `(pred == y_test).mean()` is the fraction correct; `joblib.dump` writes the model to a file.",
    ],
    maths: [
      { say: "A quarter of 120 rows held back leaves:", tex: "120 \\times (1 - 0.25) = 90 \\text{ training rows}, \\qquad 120 \\times 0.25 = 30 \\text{ test rows}", where: [["0.25", "the test_size: the fraction held back"]] },
      { say: "Accuracy is the fraction of test rows predicted correctly:", tex: "\\text{score} = \\frac{\\text{correct}}{30} = \\frac{28}{30} \\approx 0.93", where: [["28", "correct predictions in the seed-7 illustration; 26 of 30 gives the 0.87"]] },
      { say: "Each test row is worth a visible step of the score:", tex: "\\frac{1}{30} \\approx 0.033", where: [["0.033", "why small test sets give jumpy scores"]] },
    ],
    code: "# Illustrative: scikit-learn and PyTorch are not run on this page.\n# The shapes and split sizes are exact; the scores are the bench's.\nimport numpy as np\nfrom sklearn.linear_model import LogisticRegression\nfrom sklearn.model_selection import train_test_split\nimport joblib\n\nseed = 7\nrng = np.random.default_rng(seed)\nX = rng.normal(size=(120, 4))            # 120 rows, 4 measurements\ny = (X[:, 0] + X[:, 1] > 0).astype(int)  # one answer per row\nX_train, X_test, y_train, y_test = train_test_split(\n    X, y, test_size=0.25, random_state=seed)   # 90 train, 30 test\nmodel = LogisticRegression(max_iter=1000)\nmodel.fit(X_train, y_train)              # learning happens here\npred = model.predict(X_test)             # shape (30,)\nscore = (pred == y_test).mean()\nprint(X_train.shape, X_test.shape, round(score, 2))\njoblib.dump(model, \"cafe-model.joblib\")   # load it back tomorrow\n\n# The PyTorch spelling of fit, one batch at a time:\n# model.train()\n# for X_batch, y_batch in loader:\n#     optimizer.zero_grad()      # clear old gradients\n#     loss = loss_fn(model(X_batch), y_batch)\n#     loss.backward()            # gradients of the loss\n#     optimizer.step()           # update the weights\n# with torch.no_grad():          # scoring: no learning\n#     pred = model(X_test)",
    detail: {
      use: ["Print `X.shape` and `y.shape` after every stage.", "Seed everything, record the seed with the score, try a second seed.", "Split before any fitting, including preparation fitted on all rows."],
      avoid: ["Scoring on training rows. A model can memorise them; the held-back score is the honest one.", "Comparing scores from different splits or seeds as if only the model changed."],
      mistakes: [
        { see: "Shapes disagree: 90 rows but 120 answers.", fix: "Something was split and something was not. Split X and y together, in one call, as the bench does." },
        { see: "A perfect, suspicious 1.0.", fix: "Answers probably leaked into X, or test rows were trained on. Check each column." },
        { see: "A different score each run.", fix: "An unseeded random choice. Seed each one and write the seed down." },
      ],
      compare: { head: ["Python model code", "On this site (JavaScript)", "Note"], rows: [["model.fit(X_train, y_train)", "no equivalent in the runner", "Training is shown on benches here, not run as code tasks."], ["X.shape", "[X.length, X[0].length]", "Counted by hand from nested lists."], ["X[:, 0], the first column", "X.map(row => row[0])", "NumPy slices columns; JavaScript maps over rows."], ["random_state=seed", "a seeded generator you write", "Math.random() cannot be seeded."], ["(pred == y_test).mean()", "pred.filter((p, i) => p === yTest[i]).length / yTest.length", "The same fraction, spelt out."], ["joblib.dump(model, path)", "JSON.stringify of the weights", "Saving is writing numbers down, either way."], ["print(score)", "return score;", "The runner checks returned values."]] },
    },
    practice: ["Read the bench program aloud, saying each name’s shape before stepping to it. Then set `test_size=0.5` on paper and predict the new shapes and the score’s jumpiness. That habit is this chapter’s capstone."],
    quiz: [
      { q: "120 rows are split with test_size=0.25. How many rows train the model, and how many test it?", options: ["30 train, 90 test", "60 and 60", "90 train, 30 test"], answer: 2, why: "A quarter of 120 is 30 held back for testing, leaving 90 for training." },
      { q: "Why score on held-back rows rather than training rows?", options: ["The model may have memorised its training rows", "Training rows have no answers to score against", "It is faster to score the smaller set"], answer: 0, why: "Held-back rows stand for unseen data; a training score can be perfect while the model generalises badly." },
      { q: "Changing only the seed moved the score from 0.93 to 0.87. The lesson is…", options: ["Seed 7 is the one correct seed to use", "One score from one split is only a sample", "The program must be broken somewhere inside"], answer: 1, why: "The seed chose different data and split; each of 30 test rows is worth about 0.033." },
    ],
    deeper: [
      "**Cross-validation.** Rotate which quarter is held back and average the scores: no single split gets the final word.",
      "**From reading to writing.** You have every piece now. When code looks strange, track the shapes and the seed.",
    ],
  },
];
