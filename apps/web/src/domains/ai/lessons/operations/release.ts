import type { Lesson } from "../../../types.ts";

const chapter = "Releasing a model (tests and small steps)";

export const RELEASE: Lesson[] = [
  {
    slug: "ci-cd", title: "CI/CD for machine learning", chapter, minutes: 12, also: ["mlops", "continuous integration", "continuous delivery", "continuous deployment", "github actions", "automated tests", "pipeline", "unit test", "smoke test", "build", "devops"],
    summary: "Every change is tested and prepared for release by a program, cheap tests first.",
    idea: {
      what: "CI/CD is a chain of steps that a program runs by itself after every change: test it, build it, release it. The letters stand for continuous integration and continuous delivery.",
      problem: "Somebody changes one line on Friday. Nobody runs the tests, because they take four hours. On Saturday the app forecasts minus three minutes. With models it is worse than with ordinary programs, because new data can break them although nobody has touched the code.",
      example: {
        say: "A change contains a typing mistake. When does the author hear of it?",
        table: { head: ["Order of the tests", "Time until the mistake is found"], rows: [["Train on everything first (4 h), then test the code (3 min)", "4 h 3 min"], ["Test the code first", "3 min"]] },
        then: "The same tests, only in another order. After three minutes the author still remembers the change. After four hours they are at home.",
      },
      words: [
        { term: "Continuous integration", means: "every change is joined with the rest and tested at once." },
        { term: "Continuous delivery", means: "what has passed is ready for release at any time." },
        { term: "Unit test", means: "a test of one small piece of code, done in milliseconds." },
        { term: "Pipeline", means: "the chain of steps. The first failure stops it." },
      ],
    },
    intuition: ["In a bakery, somebody smells the milk before it goes into the dough. It takes a second. Tasting the finished cake would find the sour milk too, but then the eggs, the sugar and an hour in the oven are lost.", "So put the quick checks at the front, and the expensive ones at the end. Most faults are simple and are caught at the door."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "A change" }, { t: "Starts?", s: "1 min", tone: "neg" }, { t: "Code tests", s: "3 min", tone: "neg" }, { t: "Data checks", s: "5 min", tone: "neg" }, { t: "Small training", s: "15 min", tone: "pos" }, { t: "Full training", s: "4 h", tone: "goal" }] }, say: "Each step only starts if the one before it has passed." },
    ],
    bench: "400 changes go through the tests of a team. About every second one has some fault. The kinds of faults are spread evenly.",
    experiments: [
      { try: "Only train and compare at the end.", set: { line: "last" }, see: "36% of the changes are released with a fault. A better score says nothing about whether the program copes with an empty distance. And whoever has made a mistake waits four hours to hear of it." },
      { try: "Run all five tests, the longest first.", set: { line: "dear" }, see: "Nothing gets through any more. But the author waits more than four hours, also for a typing mistake." },
      { try: "The same five tests, the shortest first.", set: { line: "cheap" }, see: "Again nothing gets through. The author hears of a fault after 42 minutes on average, most of them within ten. Each change costs 2.7 hours of computer time instead of 4.3." },
    ],
    hood: [
      "**1. Somebody proposes a change.** The chain starts by itself.",
      "**2. Build it** in a fresh, empty environment. “It works on my computer” does not count.",
      "**3. Test the code:** does it start, do the pieces do what they should?",
      "**4. Test the data:** columns, units, amounts.",
      "**5. Train on a small sample.** Does the loss fall? Can the model learn ten examples by heart?",
      "**6. Train on everything and compare** with the present model. This is the subject of the next lesson.",
      "**7. Pack model, code and settings together** and release them step by step.",
      "**What is different with models.** The chain is not only started by new code, but also by new data and by a calendar. This is sometimes called continuous training.",
      "**About the bench.** Each fault can only be found by its own test, and the times are typical for a small team.",
    ],
    maths: [
      { say: "The average time of a change that goes through tests one after the other:", tex: "T = t_1 + q_1 t_2 + q_1 q_2 t_3 + \\dots", where: [["t_i", "the time of test $i$"], ["q_i", "the share of changes that pass test $i$, about 0.9 here. So late tests run less often"]] },
      { say: "For two tests, put first the one that finds more faults per minute:", tex: "\\frac{p_1}{t_1} > \\frac{p_2}{t_2}", where: [["p_i", "the chance that test $i$ finds a fault: 0.15 in 3 minutes against 0.1 in 240"]] },
    ],
    code: `# .github/workflows/model.yml
on:
  pull_request:
  schedule: [{cron: "0 2 * * 1"}]        # and every Monday at two, with new data
jobs:
  model:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: pip install -r requirements.lock
      - run: python -c "import app"       # does it start?
      - run: pytest tests/code            # small and fast
      - run: python checks/data.py
      - run: python train.py --rows 1000  # does it learn at all?
      - run: python train.py --all
      - run: python compare.py --against registry:current`,
    detail: {
      use: ["More than one person works on the code.", "A model is trained again regularly.", "A fault would reach real people."],
      avoid: ["An experiment for an afternoon. Three tests on your own computer are enough.", "A chain that takes so long that people find ways around it."],
      mistakes: [
        { see: "A test fails now and then without a reason.", fix: "Repair or fix its random numbers at once. People get used to red, and then overlook the real failure." },
        { see: "All tests pass, and the app fails.", fix: "The tests ran in another environment. Release exactly the package that was tested." },
        { see: "The chain takes hours for each small change.", fix: "Run the full training at night or before a release, and the quick tests every time." },
      ],
    },
    practice: ["Begin with one test: load the model and ask it one question. It catches a surprising number of faults.", "Whenever something breaks in real life, write a test that would have found it. Then this fault never comes back."],
    quiz: [
      { q: "Which test should run first?", options: ["The most important one, so the worst faults are found first", "The one that finds the most faults per minute of running time", "The slowest one, while the team is still fresh and attentive"], answer: 1, why: "All of them have to pass in the end anyway. The order only decides how soon you know." },
      { q: "Nobody has changed the code for a month. Can the chain still fail?", options: ["No; with unchanged code the chain must give the same result", "Yes. The data has changed, and the model is made of both", "Only if somebody changed the chain itself during that month"], answer: 1, why: "A model is made of code and data. So the chain also has to run when new data comes." },
    ],
    deeper: ["Continuous **delivery** means that a person presses the last button. With continuous **deployment** there is no button: what passes goes out. The second only works with very good tests and with small steps, as in the lesson on canary releases.", "Keep the secrets of the chain, such as passwords for the servers, out of the code. Whoever can change the chain can release anything, so protect it like the front door."],
  },
  {
    slug: "release-gates", title: "Model release tests", chapter, minutes: 13, also: ["mlops", "model validation", "slices", "regression test", "champion challenger", "release gate", "schema test", "sliced evaluation"],
    summary: "Automatic tests that a new model must pass before it replaces the old one.",
    idea: {
      what: "Model release tests are fixed conditions that a new model must meet before it replaces the old one: better overall, not worse in any important group, and fast enough.",
      problem: "The app trains a new model every week. This week it is right in 81% of the cases instead of 80%. Is it better, or was the test lucky? And what if it has become much worse for orders at night, which nobody sees in the average?",
      example: {
        say: "The old and the new model on 1,000 test orders. 80 of these came at night.",
        table: { head: ["", "Old", "New"], rows: [["By day (920)", "80%", "83%"], ["At night (80)", "80%", "60%"], ["All (1,000)", "80%", "81.2%"]] },
        then: "0.92 × 83 + 0.08 × 60 = 81.2. The total rises, although every fifth order at night is newly wrong. So test the night on its own.",
      },
      words: [
        { term: "Champion", means: "the model in use. The new one is the challenger." },
        { term: "Slice", means: "a group of cases that is tested on its own." },
        { term: "Standard error", means: "how much a measured share scatters by chance." },
        { term: "Gate", means: "the test that says yes or no without a person." },
      ],
    },
    intuition: [
      "A driving school wants to know who can drive. Three minutes around the block say little: a good driver may stall the engine, and a bad one may be lucky. And if the test only takes place in sunshine, nobody learns who cannot drive in the rain.",
      "The app trains a new model every week. A person cannot look at each of them, so a **gate** decides: a test that runs by itself and says yes or no. It needs enough examples, and it has to look at the groups that matter one by one.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "New model" }, { t: "Better overall?", tone: "neg" }, { t: "Fine in each group?", tone: "pos" }, { t: "Fast enough?" }, { t: "Release", tone: "goal" }], back: "no: the old model stays" }, say: "Every question is asked by a program, every time, also on a Friday evening." },
      { d: { kind: "curve", x: [100, 5000], y: [0, 6], xName: "examples in the test", lines: [{ f: (n) => 100 * Math.sqrt(0.32 / n), name: "typical error of a comparison, points", tone: "pos" }] }, say: "Four times as many examples halve the error." },
    ],
    bench: "400 candidates. From left to right: how much better they really are. From bottom to top: what the test says. Bright dots are let out.",
    experiments: [
      { try: "Test each one with 200 examples, and take whatever looks better.", set: { n: 200, bar: 0, slice: false }, see: "Of 222 models let out, 72 are worse than what you had. With 200 examples, you mostly measure luck." },
      { try: "Use 5,000 examples.", set: { n: 5000, bar: 0, slice: false }, see: "Now 26 are worse, and those only by a little. But the red ones still pass: 27 models that are 20 points worse at night." },
      { try: "Give the night orders a test of their own.", set: { n: 5000, bar: 0, slice: true }, see: "No red one gets out any more, and you lose hardly any good model. The average could not see them, because only 8% of the orders come at night." },
      { try: "Test the night on its own, but with only 200 examples.", set: { n: 200, bar: 0, slice: true }, see: "Six red ones slip through and many good models are held back. The night test had only 16 examples. A small group needs examples of its own, not just its share." },
    ],
    hood: [
      "**1. Fix the conditions beforehand**, in writing.",
      "**2. Let both models answer the same examples.** Then only those count on which they differ.",
      "**3. Compare the total.** Is the difference larger than the usual scatter?",
      "**4. Compare each important group**, with enough examples of its own.",
      "**5. Test the rest:** speed, size, strange inputs, known faults of the past.",
      "**6. If all is well, go on to a slow release.** If not, the old model stays.",
      "**About the bench.** Each candidate has a true quality, which you never know in real life. The test adds the noise that a test of this size has. In 12% of the candidates, something is broken for night orders only.",
    ],
    maths: [
      { say: "Both models are right with probability $p$ on $n$ separate examples. The difference you measure scatters by", tex: "\\text{SE} = \\sqrt{\\frac{2\\,p(1-p)}{n}}", where: [["p", "the share that is right, 0.8"], ["n", "the examples. With 200 the result is 4 points, with 5,000 only 0.8"]] },
      { say: "A group with 8% of the examples has a much smaller $n$, so its error is larger by", tex: "\\sqrt{\\tfrac{1}{0.08}} \\approx 3.5", where: [["0.08", "the share of the group. 80 of 1,000 examples"]] },
      { say: "So the overall score can hide a disaster in a small group with share $s$:", tex: "\\Delta_{\\text{all}} = (1-s)\\,\\Delta_{\\text{most}} + s\\,\\Delta_{\\text{group}}", where: [["s", "the share of the group: 0.92 · 3 − 0.08 · 20 = 1.2 points in the example"]] },
    ],
    code: "# runs on every new model, before anybody sees it\ndef test_not_worse_overall():\n    assert score(new, test) >= score(old, test) + 0.01\n\ndef test_every_group():\n    for name, group in groups(test).items():\n        assert score(new, group) >= score(old, group) - 0.03, name\n\ndef test_fast_enough():\n    assert p95_latency(new) < 0.2",
    detail: {
      use: ["Models that are trained again regularly.", "Every change that goes to real people.", "Where a small group would suffer badly from a mistake."],
      avoid: ["A single number as the only condition.", "Test data that was used to choose the model. It is too kind."],
      mistakes: [
        { see: "Every week a slightly “better” model is released, and after a year nothing has improved.", fix: "The gains were luck. Use more examples, or ask for a clear distance." },
        { see: "Good models are held back again and again.", fix: "Small groups with few examples fail by chance. Collect more of them, or allow them more room." },
        { see: "A fault that was repaired in spring is back.", fix: "Keep each failure from real life as a test." },
      ],
    },
    practice: ["Whenever a model fails in real life, add that case to the tests. After a year, your test set knows more about your business than any new colleague. Let both models answer the **same** examples. Then only those count on which they differ, and you need far fewer examples."],
    quiz: [
      { q: "A new model is one point better on 200 examples. What do you know?", options: ["It is better, and one point on 200 examples proves it clearly", "Very little. Luck alone gives about four points of swing", "It is worse, since a real improvement would be much larger"], answer: 1, why: "With 80% right, the standard error is about 4 points." },
      { q: "The new model is better by 2 points overall. What do you look at next?", options: ["Nothing; release it, since the overall average is what counts", "Important groups on their own, in case one of them collapsed", "The training loss, to see whether it also improved by 2 points"], answer: 1, why: "An average can rise while a small group collapses." },
    ],
    deeper: ["Look at enough groups, and one of them will look bad by chance. With 20 groups and a limit that errs in 5% of the cases, you expect one false alarm for every good model. So choose the groups beforehand, allow small groups more room, and look at the groups that you did not choose only to get ideas."],
  },
  {
    slug: "canary-releases", title: "Canary releases", chapter, minutes: 13, also: ["mlops", "canary", "rollback", "shadow mode", "blue green", "progressive delivery", "sre", "feature flag", "sequential test"],
    summary: "Give a new version to a few users first, and stop if something is wrong.",
    idea: {
      what: "Canary releases are releases in small steps: a new version first goes to a few guests, and a program takes it back if it makes more mistakes than the old one.",
      problem: "All tests have passed. The new version goes to everybody at once, and it fails for one order in ten, because real phones send something that no test contained. Half the city gets no dinner.",
      example: {
        say: "100 orders a minute. The new version fails for 10 of 100 orders, the old one for 2.",
        table: { head: ["Share that gets the new version", "Orders per minute", "Extra failures per minute"], rows: [["5%", "5", "0.4"], ["50%", "50", "4"], ["100%", "100", "8"]] },
        then: "With 5%, about four orders are spoiled in ten minutes. That is long enough for a program to notice the difference and switch back.",
      },
      words: [
        { term: "Canary", means: "the small part that gets the new version first." },
        { term: "Rollback", means: "going back to the old version." },
        { term: "Shadow mode", means: "the new version answers too, but nobody sees its answers." },
        { term: "Blue-green", means: "two complete systems stand ready, and all traffic is switched from one to the other." },
      ],
    },
    intuition: [
      "Miners used to take a canary down with them. The small bird felt bad air before the people did. It was a warning, and it gave them time to turn back.",
      "Tests before the release never see everything. So a new version first goes to a few guests, and the old one stays for the rest. If the new one makes more mistakes, a program switches back by itself. The question is how many “a few” should be. Too few, and it takes for ever to notice anything. Too many, and you spoil the evening for half the city.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "First hour", v: 5, tone: "neg", note: "5%" }, { t: "Same day", v: 25, tone: "pos", note: "25%" }, { t: "Next day", v: 100, tone: "goal", note: "100%" }] }, say: "Widen it in steps, and only while the numbers stay good." },
    ],
    bench: "100 orders a minute for two hours. The old version fails for 2 of 100. After each minute, a program compares both and may stop the new one.",
    experiments: [
      { try: "Give 5% of the orders to a version that fails for 10 of 100.", set: { share: 0.05, fails: 0.1, strict: 4, run: 1 }, see: "It is always stopped, usually after about 11 minutes, and about 6 orders are spoiled on average." },
      { try: "Give it half of the orders.", set: { share: 0.5, fails: 0.1, strict: 4, run: 1 }, see: "Stopped after 6 minutes, twice as fast. But 26 orders are spoiled, more than four times as many. The time you save costs a lot of guests." },
      { try: "Give it 1%, and let it fail only a little more often: 4 of 100.", set: { share: 0.01, fails: 0.04, strict: 4, run: 1 }, see: "In most of the 100 releases, nobody notices anything in two hours. One order a minute is too little to see a small difference. After this, it would go to everybody." },
      { try: "The new version is just as good. Stop it from two standard errors on.", set: { share: 0.05, fails: 0.02, strict: 2, run: 1 }, see: "About a quarter of the good releases are stopped for nothing. You look 120 times, and each look is another chance to be fooled." },
    ],
    hood: [
      "**1. Run the new version in the shadow** first, if you can. It answers, and you only compare.",
      "**2. Give it a small share**, for example 5%, chosen by person, so that nobody jumps between versions.",
      "**3. Compare both every minute:** errors, waiting time, unusual answers.",
      "**4. If the new one is clearly worse, switch back at once**, by program.",
      "**5. If all is well, widen it:** 25%, then everybody.",
      "**6. Keep the old version ready** for some days.",
      "**About the bench.** Every order is drawn at random. The bottom line runs your release a hundred times, because a single one may be luck. Nothing is compared before the new version has had 20 orders.",
    ],
    maths: [
      { say: "Compare the share of failures in both groups, measured in standard errors:", tex: "z = \\frac{\\hat p_{new} - \\hat p_{old}}{\\sqrt{\\hat p(1-\\hat p)\\left(\\frac{1}{n_{new}} + \\frac{1}{n_{old}}\\right)}}", where: [["\\hat p_{new}, \\hat p_{old}", "the measured shares of failures, for example 0.10 and 0.02"], ["n", "the orders of each version so far"], ["z", "above 4 the bench stops the new version"]] },
      { say: "The orders spoiled until you notice are the extra failures times the orders that got the new version in time $T$, with $\\lambda$ orders a minute and share $s$:", tex: "\\text{spoiled} = s\\,\\lambda\\,T\\,(p_{new} - p_{old})", where: [["s", "the share, 0.05"], ["\\lambda", "100 orders a minute"], ["T", "the minutes until you notice. 0.05 · 100 · 11 · 0.08 ≈ 4.4"]] },
    ],
    code: "# checked once a minute by the release controller\nif z(new, old) > 4:\n    route(new=0.00)          # back at once, ask questions later\n    page(\"release 59 stopped\", evidence=report)\nelif minutes > 60:\n    route(new=0.25)          # next step",
    detail: {
      use: ["Every change that real people notice.", "New models whose mistakes no test can foresee.", "Services with much traffic, where a small share says a lot."],
      avoid: ["Ten requests an hour. You would wait for days. Test more beforehand.", "Changes of a database that the old version cannot read. There is no way back."],
      mistakes: [
        { see: "The canary looks fine, and later everything is bad.", fix: "The few guests were not typical, for example only colleagues. Choose them at random." },
        { see: "Good versions are stopped again and again.", fix: "You look every minute with a narrow limit. Use a wider one, or a sequential test." },
        { see: "It takes an hour to go back.", fix: "Practise it. Going back must be one step that a program can do." },
      ],
      compare: { head: ["", "Asks", "Takes"], rows: [["Shadow", "does it run at all?", "hours, nobody is touched"], ["Canary", "does it break something?", "minutes to hours"], ["A/B test", "is it better?", "one or two weeks"]] },
    },
    practice: ["Decide **before** the release what will stop it, and let a program do it. At night, tired people find good reasons to wait a little longer.", "Practise going back while everything is calm."],
    quiz: [
      { q: "Your service gets ten requests an hour. Is a canary with 1% useful?", options: ["Yes, a canary is always safer, whatever the traffic volume", "No. It would take ten hours to see a single request at 1%", "Yes, if the 1% is chosen from the most patient users first"], answer: 1, why: "With little traffic, test more beforehand, or give a larger share." },
      { q: "What is the most important part of a slow release?", options: ["A nice chart that everybody can watch during the release", "The way back, tested beforehand and automatic when needed", "A meeting at which the release can be discussed calmly"], answer: 1, why: "Noticing early only helps if you can return at once." },
    ],
    deeper: ["Looking every minute and stopping at the first large difference breaks the usual rules of statistics, as the last experiment shows. Methods made for this, called **sequential tests**, use limits that are wider at the beginning.", "With a model, failures are often not visible at once. The app notices a crash in a second, but a wrong forecast only when the food arrives. So a canary for a model needs longer, or a sign that comes early, such as how many guests cancel."],
  },
  {
    slug: "ab-testing", title: "A/B testing", chapter, minutes: 14, also: ["ab test", "split test", "online experiment", "controlled experiment", "randomized", "sample size", "statistical power", "peeking", "p-value", "conversion", "minimum detectable effect", "sample ratio mismatch"],
    summary: "Divide users by lot between two versions, and measure which one is better.",
    idea: {
      what: "A/B testing means dividing guests by lot into two groups, giving each group another version, and comparing one number that was chosen beforehand.",
      problem: "A new model sorts the restaurants, and orders rise by 5%. Because of the model? It also rained, and it was the first of the month. If you compare last week with this week, you compare two weeks and not two models.",
      example: {
        say: "Both groups see the app in the same days. We count who orders.",
        table: { head: ["Group", "Guests", "Orders", "Share"], rows: [["A, old model", "7,000", "1,400", "20.0%"], ["B, new model", "7,000", "1,540", "22.0%"]] },
        then: "The difference is 2 points, and chance alone moves it by about ±1.3 points. So the true gain lies between about 0.7 and 3.3 points. Zero is not in this range: B is better.",
      },
      words: [
        { term: "Control group", means: "group A, which keeps the old version." },
        { term: "Significant", means: "the difference is larger than chance usually makes it. It does not mean important." },
        { term: "Power", means: "the chance that the test finds a difference that is really there. 80% is usual." },
        { term: "Peeking", means: "looking every day and stopping as soon as it looks good." },
      ],
    },
    intuition: ["Two sorts of tomatoes are compared in one garden. If one sort gets the sunny side, you have measured the sun. So divide by lot, plant by plant. Then sun, rain and snails hit both sorts equally, and what remains is the sort.", "And do not stop on the first morning on which one side is ahead. In a race of equal runners, somebody is always ahead at some moment."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "All guests" }, { t: "The lot", s: "by person" }, { t: "A and B", s: "in the same days", tone: "neg" }, { t: "One number", s: "chosen before", tone: "goal" }] }, say: "Only the lot makes sure that both groups are alike in everything else." },
      { d: { kind: "curve", x: [0.5, 5], y: [0, 30], xName: "difference to be found, in points", lines: [{ f: (d) => 6.4 * (2 / d) ** 2, name: "guests per group, in thousands", tone: "pos" }] }, say: "Half the difference needs four times the guests." },
    ],
    bench: "20% of the guests order with version A. You choose how much better B really is. Each bar is the range in which the true difference probably lies.",
    experiments: [
      { try: "B is better by 2 points. Test for two weeks with 500 guests a day in each group.", set: { lift: 0.02, perDay: 500, days: 14, peek: false, seed: 1 }, see: "The bar shrinks from day to day and lies above zero at the end. 79% of such tests find that B is better." },
      { try: "The same, but only for three days.", set: { lift: 0.02, perDay: 500, days: 3, peek: false, seed: 1 }, see: "Only 27% of the tests find it now. The others say “no clear difference”, although there is one. A test that is too short is mostly wasted time." },
      { try: "Now there is no difference at all. Test for four weeks, and stop as soon as it looks clear.", set: { lift: 0, perDay: 500, days: 28, peek: true, seed: 1 }, see: "26% of the tests name a winner, half of them B and half A, although both are equal. This one stops on day 10 and is wrong. With one look at the end, it would be 5%." },
      { try: "B is better by only 1 point. Two weeks.", set: { lift: 0.01, perDay: 500, days: 14, peek: false, seed: 1 }, see: "29% find it. For half the difference you need four times as many guests: about 25,600 in each group." },
    ],
    hood: [
      "**1. Choose one number** that decides, for example the share of guests who order. Add some that must not get worse, such as complaints.",
      "**2. Decide which difference would matter**, and work out how many guests you need.",
      "**3. Divide by person**, with a hash of the guest's number. So each guest always sees the same version.",
      "**4. Run for whole weeks.** Saturdays are different.",
      "**5. Check the lot.** If you wanted 50 to 50 and got 52 to 48 with many guests, something is broken. Stop there.",
      "**6. Look once, at the end**, or use a method that is made for looking often.",
      "**7. Decide**, and write down the result, also if it was “no difference”.",
    ],
    maths: [
      { say: "How much the difference scatters by chance:", tex: "\\text{SE} = \\sqrt{\\frac{p_A(1-p_A)}{n_A} + \\frac{p_B(1-p_B)}{n_B}}", where: [["p_A, p_B", "the measured shares, 0.20 and 0.22"], ["n_A, n_B", "7,000 each. The result is 0.0069"]] },
      { say: "The range in which the true difference probably lies:", tex: "(p_B - p_A) \\pm 1.96\\cdot\\text{SE}", where: [["1.96", "for 95%. In the example 2.0 ± 1.35 points"]] },
      { say: "Guests per group that are needed, for 80% power:", tex: "n \\approx \\frac{16\\,p(1-p)}{d^2}", where: [["d", "the difference that you want to find, 0.02"], ["p", "the present share, 0.2. This gives 6,400"]] },
    ],
    code: `from math import sqrt
from hashlib import sha256

def group(guest_id, test="ranking-7"):              # the same guest, always the same group
    return "AB"[int(sha256(f"{test}:{guest_id}".encode()).hexdigest(), 16) % 2]

def compare(orders_a, n_a, orders_b, n_b):
    a, b = orders_a / n_a, orders_b / n_b
    se = sqrt(a * (1 - a) / n_a + b * (1 - b) / n_b)
    return b - a, b - a - 1.96 * se, b - a + 1.96 * se

print(group(4711), group(4712))
print([round(100 * x, 2) for x in compare(1400, 7000, 1540, 7000)])   # [2.0, 0.65, 3.35]`,
    detail: {
      use: ["You want to know whether a change really helps.", "There are enough guests, and the result shows within days.", "People argue about which version is better."],
      avoid: ["A few hundred guests. Only huge differences could be found. Talk to people instead.", "If one guest influences another, such as with prices for drivers and riders. Divide by city.", "If the new version could do harm. A canary comes first."],
      mistakes: [
        { see: "A winner after three days, and no effect after the release.", fix: "Somebody stopped at a lucky moment. Fix the length beforehand." },
        { see: "One of twenty numbers has improved “significantly”.", fix: "One in twenty is what chance gives. Only the number chosen beforehand counts." },
        { see: "B is strongly ahead at first, and then falls back.", fix: "Regular guests try what is new. Wait until this has worn off, or look at new guests only." },
      ],
    },
    practice: ["Large websites run hundreds of such tests at the same time. Many ideas that everybody liked turn out to change nothing.", "With a language model, test what the guest achieves, such as a solved question without a person. A thumbs-up button is pressed by few people, and seldom by the typical ones."],
    quiz: [
      { q: "After two weeks, the range is from −0.5 to +1.5 points. What do you know?", options: ["B is better by 0.5 points, the middle of the reported range", "There is no difference, since the range includes exactly zero", "It is not decided; B could be a bit worse or somewhat better"], answer: 2, why: "Zero lies in the range. That does not prove that there is no difference. The test was too small to tell." },
      { q: "Why not give B to all guests who want to try something new?", options: ["It would be unfair to the guests who never get to try B early", "These guests differ from the others, so you would compare people, not versions", "The keen guests would all choose B, leaving nobody to compare with"], answer: 1, why: "Only the lot makes the groups alike." },
    ],
    deeper: ["If you know how much each guest ordered before the test, you can subtract that. The scatter gets smaller, and the test needs fewer guests. The method is called **CUPED**.", "A **bandit** does not wait for the end. It sends more and more guests to the version that seems better. You lose less during the test, but measure the difference less exactly."],
  },
  {
    slug: "error-budgets", title: "Error budgets and SLOs", chapter, minutes: 12, also: ["slo", "sli", "sla", "service level objective", "error budget", "burn rate", "sre", "availability", "uptime", "nines", "reliability", "site reliability engineering"],
    summary: "Agree how much may fail. While some of it is left, you may take risks.",
    idea: {
      what: "An error budget is the number of failures that a team allows itself in a month. It follows from an SLO, a service level objective, such as “99.9% of the orders must work”.",
      problem: "One part of the team wants to release something new every day. The other part is woken at night and wants no changes at all. Both are right, and they argue every week. What is missing is a number that says when it is time to be careful.",
      example: {
        say: "The app gets 100 orders a minute, which is 4,320,000 in 30 days.",
        table: { head: ["Goal", "May fail in a month", "Same as everything down for"], rows: [["99%", "43,200", "7 hours"], ["99.9%", "4,320", "43 minutes"], ["99.99%", "432", "4 minutes"]] },
        then: "Each further nine allows only a tenth. With 99.99%, there is no time to wake a person: a program has to repair it.",
      },
      words: [
        { term: "SLI", means: "what is measured, for example the share of orders that work." },
        { term: "SLO", means: "the goal for it, for example 99.9% in 30 days." },
        { term: "SLA", means: "a contract with a customer, with money if the goal is missed." },
        { term: "Burn rate", means: "how fast the budget is used. At 1 it lasts exactly for the month." },
      ],
    },
    intuition: ["You get pocket money for a month. As long as some is left, you can buy what you like, and nobody asks. When it is gone on the tenth, you stay at home until the first.", "Nobody expects that you spend nothing. Money that is never used means that you could have dared more. It is the same with failures: an app that never fails is one that never changes, or one that cost far too much."],
    picture: [
      { d: { kind: "bars", items: [{ t: "99%", v: 432, note: "432 min", tone: "neg" }, { t: "99.9%", v: 43.2, note: "43 min", tone: "pos" }, { t: "99.99%", v: 4.3, note: "4 min", tone: "goal" }] }, say: "Minutes of a complete failure that each goal allows in a month." },
      { d: { kind: "flow", nodes: [{ t: "Budget left?", tone: "goal" }, { t: "Yes: release", s: "take risks" }, { t: "No: repair", s: "only safe changes", tone: "neg" }] }, say: "One rule that both sides have agreed on in quiet times." },
    ],
    bench: "One month with 100 orders a minute. A few errors are always there. Choose what goes wrong, and watch the budget.",
    experiments: [
      { try: "Aim at 99.9%. On day 7 everything is down for 12 minutes.", set: { goal: 0.999, month: "short", ring: "fast" }, see: "Twelve minutes cost more than a quarter of the month's budget. At the end of the month, 52% is left. The alarm rings within the hour." },
      { try: "Now nothing breaks, but 4 of 1,000 orders fail for 12 days.", set: { goal: 0.999, month: "slow", ring: "fast" }, see: "The budget is used up on day 11, and no alarm has rung. At no moment did it look bad. This small leak costs far more than the big failure." },
      { try: "The same month, with a second alarm for slow burning.", set: { goal: 0.999, month: "slow", ring: "both" }, see: "It rings on day 5, less than a day after the leak began. Most of the budget is still there. One alarm looks at the last hour, the other at the last three days." },
      { try: "Promise 99.99%, and let nothing special happen.", set: { goal: 0.9999, month: "none", ring: "fast" }, see: "The budget is gone on day 15, only through the few errors that are always there. A goal that you miss in a normal month helps nobody." },
    ],
    hood: [
      "**1. Choose what guests notice:** the order went through, and the answer came within a second.",
      "**2. Measure it for some weeks** before you promise anything.",
      "**3. Set the goal** a little above what makes guests unhappy, not as high as possible.",
      "**4. Work out the budget:** 100% minus the goal, times all orders.",
      "**5. Watch how fast it is used.** An alarm for the last hour finds sudden failures, one for the last three days finds leaks.",
      "**6. Agree what happens at zero:** no new versions, only repairs.",
      "**7. If much is left every month**, release more often, or save money.",
      "**About the bench.** The fast alarm rings if one hour burns 14.4 times as fast as allowed, which is 2% of the month's budget. The slow one rings if three days together are above 1.",
    ],
    maths: [
      { say: "The budget:", tex: "E = (1 - g)\\cdot N", where: [["g", "the goal, 0.999"], ["N", "all orders in 30 days, 4,320,000. So $E$ = 4,320"]] },
      { say: "The burn rate:", tex: "b = \\frac{\\text{share that fails now}}{1 - g}", where: [["b", "a leak of 0.42% at a goal of 99.9% burns at 4.2"]] },
      { say: "How long the budget lasts at this speed:", tex: "\\frac{30\\ \\text{days}}{b}", where: [["b", "at 4.2 about 7 days, and at 14.4 two days"]] },
    ],
    code: `GOAL, DAYS = 0.999, 30

def burn(failed, total):
    return failed / total / (1 - GOAL)

def alarms(hour, three_days):               # each a pair (failed, total)
    if burn(*hour) > 14.4:
        return "wake somebody"
    if burn(*three_days) > 1:
        return "ticket for the morning"
    return "calm"

print(alarms((1200, 6000), (1300, 432000)))   # wake somebody
print(alarms((25, 6000), (1800, 432000)))     # ticket for the morning
print(round(DAYS / burn(25, 6000), 1), "days until the budget is gone")   # 7.2`,
    detail: {
      use: ["Several people argue about speed and safety.", "A service that others rely on.", "To decide which alarm may wake somebody."],
      avoid: ["A goal of 100%. It forbids every change, and the guest's own network fails more often than that.", "Numbers that no guest notices, such as the load of a processor."],
      mistakes: [
        { see: "The budget is empty, and releases go on as before.", fix: "The rule was never agreed. Settle it with those who decide, before the next bad month." },
        { see: "All goals are met, and guests complain.", fix: "You measure the wrong thing. Count from the guest's side, with slow answers as failures." },
        { see: "The alarm rings for every short dip.", fix: "Ring on the burn rate over a longer time, not on single errors." },
      ],
    },
    practice: ["For a model, a goal can also be about quality: 95% of the forecasts are off by less than ten minutes. Such a goal finds a model that is getting stale.", "If your app needs three services with 99.9% each, it can hardly reach more than 99.7% itself. Count what you depend on before you promise."],
    quiz: [
      { q: "Your goal is 99.9%, and 0.5% of the orders fail at the moment. How long does the budget of 30 days last?", options: ["6 days", "15 days", "30 days"], answer: 0, why: "0.5% divided by 0.1% is a burn rate of 5, and 30 / 5 = 6." },
      { q: "At the end of each month, 95% of the budget is left. What does that suggest?", options: ["Perfect; change nothing, since the goal is being met easily", "You could release more often, or spend less on safety work", "Nothing is being released, so the budget cannot be spent at all"], answer: 1, why: "Unused budget is speed that you have not used." },
    ],
    deeper: ["Alarms on the burn rate usually look at two times at once, for example the last hour and the last five minutes. The long one makes sure that it matters. The short one makes sure that it is still going on, so that the alarm stops soon after the repair.", "The idea comes from Google, where a group of engineers for reliability agreed on it with those who write new features. Their books on **site reliability engineering** can be read for free."],
  },
];
