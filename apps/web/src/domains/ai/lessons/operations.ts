import type { Lesson } from "../../types.ts";

/** One story: an app delivers food, forecasts how long it takes and answers questions. First its data, then its models, its assistant, and the night shift. */
export const operations: Lesson[] = [
  {
    slug: "data-quality", title: "Data you can trust", minutes: 11, also: ["dataops", "data ops", "data validation", "great expectations", "data contract", "schema", "freshness", "ops", "data governance", "data catalogue", "gdpr", "pii", "label quality", "annotation"],
    summary: "Put six checks between a file and the app that learns from it, and find out how strict they should be.",
    intuition: [
      "This course follows one app. It brings food to people, forecasts how long that takes, and has an assistant that answers questions. Everything works. Now somebody has to keep it working, day after day. That is what **operations**, or “ops”, means.",
      "It begins in the kitchen. A good cook smells the fish before it goes into the pan, because later nobody can take it out again. Data is the same. A wrong file causes no error message. The app simply learns from it, and tomorrow its forecasts are wrong.",
      "**DataOps** is the habit of checking each delivery at the door, automatically, every time.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "DataOps", s: "is the data right?" }, { t: "MLOps", s: "is the model right?", tone: "neg" }, { t: "LLMOps", s: "is the answer right?", tone: "pos" }, { t: "AIOps", s: "is the system well?", tone: "goal" }] }, say: "The four parts of this course. Each one rests on the parts before it." },
      { d: { kind: "flow", nodes: [{ t: "New file" }, { t: "Checks", tone: "neg" }, { t: "App learns", tone: "goal" }], back: "failed: hold it back and use yesterday's" }, say: "A check without the way back is only a comment." },
    ],
    maths: [
      { say: "Some rules are fixed: no order twice, no distance above 50 km. Others compare today's value $x$ with the mean $\\mu$ and the spread $\\sigma$ of the last thirty days:", tex: "|x - \\mu| \\le k\\,\\sigma" },
      { say: "Every check can also be wrong. With $m$ checks, each raising a false alarm with probability $p$, the chance of at least one on a good day is", tex: "1 - (1-p)^m" },
    ],
    bench: "Last night's orders, six checks, and an app that learns the minutes per kilometre from this file.",
    experiments: [
      { try: "One supplier sends metres instead of kilometres. Let the file through.", set: { fault: "units", tol: 3, gate: false }, see: "Two checks turn red, but nobody listens to them. The forecast is now off by about 11 minutes, for every guest." },
      { try: "The same file, but now a failed check holds it back.", set: { fault: "units", tol: 3, gate: true }, see: "The app goes on with yesterday's file, and its forecast stays good to about a minute. You can repair the file in peace." },
      { try: "A new map service makes every distance 10% longer. Allow five standard deviations.", set: { fault: "subtle", tol: 5, gate: true }, see: "Everything is green, and the forecast is twice as bad as usual. Small faults slip through generous limits. Try 3 instead of 5." },
      { try: "Nothing is wrong today. Allow only one and a half standard deviations.", set: { fault: "none", tol: 1.5, gate: true }, see: "A good file is held back, and so are 20 of 60 other good days. After a week of false alarms, people switch the checks off. Too strict is not safe either." },
    ],
    hood: ["Each check is a small question that can be answered with yes or no: a count, a largest value, a mean. The thirty days before give the usual values and their spread. Nothing here needs AI.", "The forecast is a straight line, fitted again to the file you see. An empty distance is read as 0 km, as many programs do without a word. That is why gaps bend the line."],
    code: "import pandas as pd\n\ndf = pd.read_parquet(\"orders.parquet\")\n\nassert df[\"order_id\"].is_unique\nassert df[\"distance_km\"].max() <= 50\nassert df[\"distance_km\"].isna().mean() < 0.05\nnewest = pd.to_datetime(df[\"created_at\"], utc=True).max()\nassert pd.Timestamp.now(\"UTC\") - newest < pd.Timedelta(hours=6)",
    practice: [
      "Write the checks together with those who send the data, and write down what they promise: names, units, how often, how fresh. This is called a **data contract**. Tools such as Great Expectations, Pandera or the tests in dbt run such checks, but four lines of your own are a good start.",
      "Labels are data too. Let two people mark the same hundred cases and count how often they agree. If two people agree in only 85% of the cases, no model can be right in 95%. And decide who owns each table, who may read it, and when it is deleted. Leave out names and addresses at the door if nobody needs them later. This is called **governance**, and it is much cheaper at the beginning.",
    ],
    quiz: [
      { q: "A check fails, and an e-mail is sent. The app uses the file anyway. What is missing?", options: ["A second e-mail", "The check should hold the file back", "More checks"], answer: 1, why: "By the time somebody reads the e-mail, the app has already learned from the file." },
      { q: "Your checks raise an alarm on every third good day. What will happen?", options: ["The data gets better", "People will ignore the checks", "Nothing"], answer: 1, why: "An alarm that is usually wrong is soon switched off, also on the day it is right." },
    ],
    deeper: ["Checks at the door find faults that you thought of. For the others, keep the raw files unchanged. If you discover after two weeks that a column was wrong, you can repair the program and work through those two weeks again. Whoever keeps only the finished table has lost them."],
  },
  {
    slug: "data-pipelines", title: "Pipelines that survive the night", minutes: 11, also: ["dataops", "etl", "elt", "airflow", "dagster", "orchestration", "idempotent", "retry", "dag", "scheduler", "backfill", "dbt", "data warehouse", "parquet", "partition", "batch processing"],
    summary: "Run five jobs in a row for 400 nights, let them fail, and see why trying again can do harm.",
    intuition: [
      "You transfer money, and the page hangs. Did it go through? If you press the button again, you may pay twice. Good banks solve this: the second click with the same number does nothing.",
      "Every night, our app fetches the orders, cleans them, joins them with the restaurants, trains the model and publishes it. Sometimes a job fails: a server restarts, a connection breaks. The obvious cure is to **try again**. But that is only safe if a second try leaves the same result as the first. Such a job is called **idempotent**.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Fetch" }, { t: "Clean" }, { t: "Join" }, { t: "Train", tone: "pos" }, { t: "Publish", tone: "goal" }] }, say: "Each job waits for the one before it. One that fails stops everything behind it." },
      { d: { kind: "bars", items: [{ t: "No second try", v: 33, tone: "neg", note: "33%" }, { t: "One more", v: 82, tone: "pos", note: "82%" }, { t: "Three more", v: 99, tone: "goal", note: "99%" }] }, say: "Nights that finish if each job fails one time in five, by the formula below." },
    ],
    maths: [
      { say: "A job fails with probability $p$. With $r$ further tries, it only fails for good if all of them do. All $n$ jobs have to succeed:", tex: "P(\\text{night}) = \\left(1 - p^{\\,r+1}\\right)^n" },
      { say: "Between tries, wait longer each time, so that a struggling server can recover:", tex: "w_k = w_0 \\cdot 2^k" },
      { say: "Idempotent means that doing it twice is the same as doing it once:", tex: "f(f(x)) = f(x)" },
    ],
    bench: "One night from two o'clock on. Red bars failed, green ones succeeded. The numbers below come from 400 nights.",
    experiments: [
      { try: "Each job fails one time in five, and nobody tries again.", set: { fail: 0.2, retries: 0, replace: false, night: 3 }, see: "Only about 3 of 10 nights finish. Five jobs that are each 80% reliable are not 80% reliable together." },
      { try: "Allow three further tries.", set: { fail: 0.2, retries: 3, replace: false, night: 3 }, see: "99% of the nights finish. But look at the third number: over 600 rows a night are written twice, since a job that failed halfway had already written some of them." },
      { try: "Now let each job replace its day instead of adding rows.", set: { fail: 0.2, retries: 3, replace: true, night: 3 }, see: "The same tries, and no row twice. First clear today's place, then write. That is all the magic there is." },
      { try: "Double the failures with five tries.", set: { fail: 0.4, retries: 5, replace: true, night: 3 }, see: "Most nights still finish, but many of them too late. Trying again hides a sick job until there is no time left. So count the tries, and look into it when they rise." },
    ],
    hood: [
      "Every bar is drawn by chance with the probability you set. A failing job stops halfway and has already written half of its thousand rows. The waits are 5, 10, 20, 40 and 80 minutes.",
      "Two orders of work are common. **ETL** cleans the data first and stores only the result. **ELT** stores everything as it came and cleans it inside the database, with SQL that lives in version control (dbt is made for this). Since storage became cheap, ELT is more usual: if you find a mistake, the raw data is still there. Files are kept by column (**Parquet**) and in folders by day, so that a question about one column of one day does not have to read everything.",
    ],
    code: "from airflow.sdk import task\nfrom datetime import timedelta\n\n@task(retries=3, retry_delay=timedelta(minutes=5), retry_exponential_backoff=True)\ndef clean(day: str):\n    rows = read_raw(day)\n    # replace the day, never append to it\n    write(f\"clean/day={day}\", tidy(rows), mode=\"overwrite\")",
    practice: ["Give each job the **day** as an input and let it write only the place of that day. Then you can run any day of the past again without fear, which is called a **backfill**. Schedulers such as Airflow, Dagster or Prefect take care of order, tries and waiting, but they cannot make a job idempotent for you."],
    quiz: [
      { q: "A job adds today's rows to a table. It fails halfway and runs again. What do you find?", options: ["All rows once", "Some rows twice", "No rows"], answer: 1, why: "The first half was written by both tries." },
      { q: "Which job can safely run twice?", options: ["“Add 100 to the total”", "“Write today's total into today's row”"], answer: 1, why: "The second run writes the same value into the same place." },
    ],
    deeper: ["Writing takes time, and somebody may read in between. So write into a new place first and then switch the name in a single step, or let the database do both in one transaction. Table formats such as Delta Lake and Apache Iceberg bring this to plain files, and also keep the older versions."],
  },
  {
    slug: "streaming-data", title: "Data that never stops", minutes: 9, also: ["dataops", "streaming", "batch vs streaming", "kafka", "flink", "spark", "event time", "watermark", "late data", "window", "data lake", "data warehouse", "lakehouse", "change data capture", "cdc", "exactly once"],
    summary: "Count orders while they are still coming in, and decide how long to wait for the late ones.",
    intuition: [
      "A teacher collects homework on Friday at noon. Anna's comes by post on Monday, though she finished it on Thursday. Does it count for this week? And how long do you wait before you hand out the marks?",
      "A nightly job has it easy: at two in the morning, the day is over. But our app wants to know **now** if orders are piling up. So it counts in short **windows**, while orders are still on their way. Some phones are in a tunnel and report half an hour later. Every live number is a deal between fast and complete.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "It happened", s: "12:09", tone: "goal" }, { t: "on its way", s: "no signal" }, { t: "It arrived", s: "12:31", tone: "neg" }] }, say: "Each event has two times. The first belongs to the world, the second to your computer. Count by the first." },
    ],
    maths: [
      { say: "An event with time $t$ belongs to this window of width $w$:", tex: "\\Big[\\Big\\lfloor \\tfrac{t}{w}\\Big\\rfloor w,\\ \\Big\\lfloor \\tfrac{t}{w}\\Big\\rfloor w + w\\Big)" },
      { say: "The **watermark** is the program's belief of how far the world has been reported. With an allowance $a$ for late events:", tex: "W = \\max(\\text{event times seen}) - a" },
      { say: "A window with end $e$ is closed and its result published as soon as", tex: "W \\ge e" },
      { say: "The longer the allowance, the fewer events are lost and the older the result:", tex: "P(\\text{lost}) = P(\\text{delay} > a + \\text{time left in the window})" },
    ],
    bench: "600 orders of one hour. Most arrive within a minute or two, one in eight takes much longer. Grey is the truth, blue what was counted.",
    experiments: [
      { try: "Count orders when they arrive.", set: { by: "arrival", wait: 0, fix: false }, see: "The totals look good, by luck: late orders of one window fill the gap of the next. But an order from 12:09 now stands at 12:31. Whoever looks for the reason of a rush looks at the wrong minute." },
      { try: "Count by the time of the order, and close at once.", set: { by: "event", wait: 0, fix: false }, see: "Every sixth order is missing, in every window. The number is always too low, and nobody gets an error message." },
      { try: "Wait for ten minutes.", set: { by: "event", wait: 10, fix: false }, see: "Only a few are missing. But the kitchen now hears about a rush ten minutes later." },
      { try: "Publish early and correct later.", set: { by: "event", wait: 2, fix: true }, see: "Fast and in the end complete. The price: the number changes after it was published. All programs that read it must be able to deal with that." },
    ],
    hood: [
      "The bench waits a fixed time after the end of a window. Real systems derive the watermark from the event times that they see. If one source falls silent, the watermark stops, and all windows wait. That is a frequent fault.",
      "Between the app and the program stands a **log**, for example Apache Kafka. It keeps all events in order for days. If the program fails, it goes on from the place it had noted. An event may then come twice, so either the step must be idempotent, as in the last lesson, or the place and the result must be saved together (“exactly once”).",
    ],
    practice: ["Do not stream by default. Ask who acts on the number, and how soon. If somebody looks at it in the morning, a nightly job is simpler, cheaper and easier to repair. Many teams run a small job every few minutes and have enough with that. Streams are worth it for fraud, alarms, arrival times and features that have to be fresh."],
    quiz: [
      { q: "Which time should decide to which window an order belongs?", options: ["When it was made", "When it reached the server"], answer: 0, why: "Otherwise a slow network changes your history." },
      { q: "You make the waiting time longer. What gets better and what gets worse?", options: ["More complete, but later", "Faster, but less complete"], answer: 0, why: "This is the basic trade. Correcting results later avoids it, at the price of numbers that change." },
    ],
    deeper: ["Where does all this data live? A **warehouse** keeps clean tables for questions in SQL. A **lake** keeps raw files of any kind, cheaply. A **lakehouse** puts tables with transactions on top of such files (Iceberg, Delta Lake). A common order is bronze, silver, gold: raw, cleaned, ready for use. Changes in the app's own database can be read from its journal as a stream (**change data capture**), without asking it every minute what is new."],
  },
  {
    slug: "feature-consistency", title: "The same numbers in training and in the app", minutes: 11, also: ["feature store", "feast", "training-serving skew", "point-in-time join", "leakage", "features", "mlops"],
    summary: "Train a model that shines in the notebook and fails in the app, then find the two reasons.",
    intuition: [
      "You study for an exam with last year's questions, and by mistake the answers are printed on the back. Your practice results are wonderful. In the exam, there is no back of the page.",
      "Our model is to say whether an order will be late. A good hint is how often this restaurant was late before. But which number do you take for an order from March? If you ask the database today, you get the share of **all** orders, including the later ones and the order itself. In March, nobody knew that.",
      "And there is a second trap. The notebook works out a number in one program, and the app in another. If one says 0.34 and the other 34, the model gets something it has never seen.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "Known in March", items: [{ t: "Jan", tone: "goal" }, { t: "Feb", tone: "goal" }, { t: "this order", tone: "pos" }] }, { name: "Asked today", items: [{ t: "Jan", tone: "goal" }, { t: "Feb", tone: "goal" }, { t: "this order", tone: "neg" }, { t: "Apr", tone: "neg" }, { t: "May", tone: "neg" }] }] }, say: "Blue is what the model must not see. It contains the answer." },
    ],
    maths: [
      { say: "For an order at time $t$, use only what happened before $t$. This is a **point-in-time** value:", tex: "x_i = \\frac{\\text{late orders of the shop before } t_i}{\\text{all its orders before } t_i}" },
      { say: "A new shop with one late order is not late 100% of the time. Pull small numbers towards the usual share $\\bar p$:", tex: "x = \\frac{\\text{late} + 2\\bar p}{n + 2}" },
    ],
    bench: "2,600 orders from 260 shops. A model learns from the first 70 days and then serves for 30 more.",
    experiments: [
      { try: "Train with each shop's late share as it is today.", set: { join: "today", service: "same", shop: 6 }, see: "77% right in the notebook, 68% in the app. In the picture, late orders sit on the same line as the others, and that line already includes them." },
      { try: "Use the share as it was at the time of each order.", set: { join: "then", service: "same", shop: 6 }, see: "The notebook falls to 69%, and the app rises to 69%. The model has not got worse. You have stopped fooling yourself." },
      { try: "The app sends a percentage where the model expects a share.", set: { join: "then", service: "percent", shop: 6 }, see: "34% right. Always saying “on time” would give 66%. There is no crash and no error message, only wrong answers." },
      { try: "The app uses numbers that are 30 days old.", set: { join: "then", service: "stale", shop: 6 }, see: "Hardly any difference. A shop does not change much in a month. Age is not always a fault, so measure before you pay for fresher data." },
    ],
    hood: ["The model is a logistic regression with two inputs: the late share of the shop and how busy the evening is. It is trained here, in your browser, on three quarters of the days 10 to 70. The notebook tests it on the rest."],
    code: "import pandas as pd\n\n# for every order, the newest value that was known before it\ntrain = pd.merge_asof(\n    orders.sort_values(\"time\"),\n    shop_stats.sort_values(\"time\"),\n    on=\"time\", by=\"shop_id\",\n    direction=\"backward\", allow_exact_matches=False,\n)",
    practice: ["Write each feature once and use the same code in both places. A **feature store** such as Feast does this for whole teams: it keeps the history for training, and the newest value for the app. Also let the app log what it gave the model. Then you can compare these numbers with those from training, which finds this fault in minutes."],
    quiz: [
      { q: "A model has 96% in the notebook and 71% in the app from the first day on. What do you suspect first?", options: ["The world has changed", "It saw something in training that the app cannot know", "The model is too small"], answer: 1, why: "The world does not change overnight. A gap from the first day points to leakage, or to a feature that is computed differently." },
      { q: "Which feature may be used to forecast, at the time of ordering, whether an order will be late?", options: ["When the courier arrived", "How many orders the shop has open right now", "Whether the guest complained"], answer: 1, why: "The two others are only known when it is too late." },
    ],
    deeper: ["Leakage has many faces: filling gaps with the mean of all rows, choosing features before splitting the data, the same guest in training and test. One test finds most of them. Split by **time**, train on the past, test on what came after, and be suspicious of any feature that is much stronger than the rest."],
  },
  {
    slug: "reproducibility", title: "Train it again, exactly", minutes: 10, also: ["mlops", "mlflow", "dvc", "experiment tracking", "model registry", "versioning", "seed", "lineage", "git", "docker", "lock file", "infrastructure as code", "terraform", "environment"],
    summary: "Let twelve people train the same model from your notes, and see what you forgot to write down.",
    intuition: [
      "Grandmother's curry was the best. She is asked for the recipe and says: a bit of this, some of that, until it is right. Twelve grandchildren cook it, and there are twelve curries.",
      "A model is made of four things: the **data**, the **code**, the **settings** and the **random numbers** it began with. If one of them is missing in your notes, nobody can make it again. Not even you, half a year later, when somebody asks why it turned down their order.",
      "This is the first step of **MLOps**: every model gets a label that says exactly what it was made of.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Data", s: "a version" }, { t: "Code", s: "a commit", tone: "neg" }, { t: "Settings", s: "a file", tone: "pos" }, { t: "Model", s: "a fingerprint", tone: "goal" }] }, say: "Four inputs, one result. The same inputs must give the same fingerprint." },
    ],
    maths: [
      { say: "Training is a function. With the same inputs, it returns the same weights:", tex: "w = \\text{train}(\\text{data},\\ \\text{code},\\ \\text{settings},\\ \\text{seed})" },
      { say: "A **hash** turns any amount of data into a short code. If one digit of one weight changes, the code is a different one:", tex: "h(w) = h(w') \\ \\Rightarrow\\ w = w' \\quad \\text{(almost certainly)}" },
    ],
    bench: "Twelve colleagues train a small network from your notes. What is missing, they have to guess.",
    experiments: [
      { try: "Write nothing down.", set: { data: false, code: false, settings: false, seed: false }, see: "Twelve different models. The worst gets 60% right, the best 84%. All of them would be called “the model with six neurons” in a meeting." },
      { try: "Write down data, code and settings, but not the random numbers.", set: { data: true, code: true, settings: true, seed: false }, see: "Still twelve different models, but they are all about equally good, 83% to 86%. For many purposes this is enough. For finding a fault, it is not." },
      { try: "Write down everything.", set: { data: true, code: true, settings: true, seed: true }, see: "One fingerprint, twelve times. From now on, any difference has a reason that you can find." },
      { try: "Forget only the settings.", set: { data: true, code: true, settings: false, seed: true }, see: "Three hit the original by luck. The others land anywhere between 75% and 88%, and nobody can say why. A learning rate that somebody “just tried” is part of the model." },
    ],
    hood: ["Each point is a network that was really trained in your browser: 2 inputs, 6 neurons, 25 rounds over 60 points. The fingerprint is computed from all its weights.", "On graphics cards, even this may not be enough. Thousands of additions run at once in changing order, and rounding makes the last digits differ. There are settings that force a fixed order, and they cost speed."],
    code: "import mlflow, subprocess\n\nwith mlflow.start_run():\n    mlflow.log_params({\"lr\": 0.05, \"epochs\": 25, \"seed\": 1})\n    mlflow.set_tag(\"code\", subprocess.check_output([\"git\", \"rev-parse\", \"HEAD\"], text=True).strip())\n    mlflow.set_tag(\"data\", \"orders@2026-03-01\")\n    model, score = train()\n    mlflow.log_metric(\"right\", score)\n    mlflow.sklearn.log_model(model, name=\"eta\")",
    practice: [
      "Code goes into Git. Data does not fit there, so keep it unchanged under a name with a date, or use a tool such as DVC. A tracker such as MLflow stores settings and scores of each run, and a **model registry** says which model is in use and what it was made of. With it, going back to the version before takes a minute instead of a day.",
      "Even the same code gives other results with other libraries. Write down the exact version of each one in a **lock file**, and pack the whole into a **container** that is kept with the model. Describe the servers and databases in files as well (**infrastructure as code**). Then a new copy of the entire system is a command and not a week of clicking, and Git shows who changed what.",
    ],
    quiz: [
      { q: "Two runs with the same code give different scores. What do you check first?", options: ["The computer", "Data version, settings and seed", "The graphics driver"], answer: 1, why: "One of the four ingredients differs, and these three are the ones that people forget." },
      { q: "Why store the code version with the model, if the code is in Git anyway?", options: ["To save space", "Because otherwise nobody knows which of thousands of versions made this model"], answer: 1, why: "Git keeps all versions. The label says which one it was." },
    ],
    deeper: ["Some want to know more than how to repeat it. **Lineage** means that you can follow a forecast back to the model, the model to its data, and the data to its source. If a supplier's file turns out to be wrong, lineage gives you a list of all models that ate from it. In medicine and banking, the law often asks for this."],
  },
  {
    slug: "release-gates", title: "Tests that guard the door", minutes: 12, also: ["mlops", "ci/cd", "continuous delivery", "model validation", "slices", "regression test", "champion challenger", "continuous integration", "github actions", "automated tests", "schema test"],
    summary: "Decide which of 400 new models may replace the old one, when the test itself is noisy.",
    intuition: [
      "A driving school wants to know who can drive. Three minutes around the block say little: a good driver may stall the engine, and a bad one may be lucky. And if the test only takes place in sunshine, nobody learns who cannot drive in the rain.",
      "The app trains a new model every week. A person cannot look at each of them, so a **gate** decides: a test that runs by itself and says yes or no. It needs enough examples, and it has to look at the groups that matter one by one.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "New model" }, { t: "Better overall?", tone: "neg" }, { t: "Fine in each group?", tone: "pos" }, { t: "Fast enough?" }, { t: "Release", tone: "goal" }], back: "no: the old model stays" }, say: "Every question is asked by a program, every time, also on a Friday evening." },
      { d: { kind: "curve", x: [100, 5000], y: [0, 6], xName: "examples in the test", lines: [{ f: (n) => 100 * Math.sqrt(0.32 / n), name: "typical error of a comparison, points", tone: "pos" }] }, say: "Four times as many examples halve the error." },
    ],
    maths: [
      { say: "Both models are right with probability $p$ on $n$ separate examples. The difference you measure scatters by", tex: "\\text{SE} = \\sqrt{\\frac{2\\,p(1-p)}{n}}" },
      { say: "A group with 8% of the examples has a much smaller $n$, so its error is larger by", tex: "\\sqrt{\\tfrac{1}{0.08}} \\approx 3.5" },
      { say: "So the overall score can hide a disaster in a small group with share $s$:", tex: "\\Delta_{\\text{all}} = (1-s)\\,\\Delta_{\\text{most}} + s\\,\\Delta_{\\text{group}}" },
    ],
    bench: "400 candidates. From left to right: how much better they really are. From bottom to top: what the test says. Bright dots are let out.",
    experiments: [
      { try: "Test each one with 200 examples, and take whatever looks better.", set: { n: 200, bar: 0, slice: false }, see: "Of 222 models let out, 72 are worse than what you had. With 200 examples, you mostly measure luck." },
      { try: "Use 5,000 examples.", set: { n: 5000, bar: 0, slice: false }, see: "Now 26 are worse, and those only by a little. But the red ones still pass: 27 models that are 20 points worse at night." },
      { try: "Give the night orders a test of their own.", set: { n: 5000, bar: 0, slice: true }, see: "No red one gets out any more, and you lose hardly any good model. The average could not see them, because only 8% of the orders come at night." },
      { try: "Test the night on its own, but with only 200 examples.", set: { n: 200, bar: 0, slice: true }, see: "Six red ones slip through and many good models are held back. The night test had only 16 examples. A small group needs examples of its own, not just its share." },
    ],
    hood: [
      "Each candidate has a true quality, which you never know in real life. The test adds the noise that a test of this size has. In 12% of the candidates, something is broken for night orders only.",
      "The gate is the last of several doors that open by themselves. When somebody changes the code, a machine first runs quick tests: does it start, do the shapes fit, does it learn ten examples by heart? Then it trains on a small sample, and then on everything. Only then comes the comparison on this bench. This chain is called **CI/CD**. With models it is not only started by new code, but also by new data.",
    ],
    code: "# runs on every new model, before anybody sees it\ndef test_not_worse_overall():\n    assert score(new, test) >= score(old, test) + 0.01\n\ndef test_every_group():\n    for name, group in groups(test).items():\n        assert score(new, group) >= score(old, group) - 0.03, name\n\ndef test_fast_enough():\n    assert p95_latency(new) < 0.2",
    practice: ["Whenever a model fails in real life, add that case to the tests. After a year, your test set knows more about your business than any new colleague. Let both models answer the **same** examples. Then only those count on which they differ, and you need far fewer examples."],
    quiz: [
      { q: "A new model is one point better on 200 examples. What do you know?", options: ["It is better", "Very little. Luck alone gives about four points", "It is worse"], answer: 1, why: "With 80% right, the standard error is about 4 points." },
      { q: "The new model is better by 2 points overall. What do you look at next?", options: ["Nothing, release it", "Important groups on their own"], answer: 1, why: "An average can rise while a small group collapses." },
    ],
    deeper: ["Look at enough groups, and one of them will look bad by chance. With 20 groups and a limit that errs in 5% of the cases, you expect one false alarm for every good model. So choose the groups beforehand, allow small groups more room, and look at the groups that you did not choose only to get ideas."],
  },
  {
    slug: "canary-releases", title: "Let it out slowly", minutes: 11, also: ["mlops", "canary", "rollback", "a/b test", "shadow mode", "blue green", "progressive delivery", "sre", "error budget", "slo", "sli", "service level objective", "experiment"],
    summary: "Give a new version to a few guests first, and find the share that shows a fault early without hurting many.",
    intuition: [
      "Miners used to take a canary down with them. The small bird felt bad air before the people did. It was a warning, and it gave them time to turn back.",
      "Tests before the release never see everything. So a new version first goes to a few guests, and the old one stays for the rest. If the new one makes more mistakes, a program switches back by itself. The question is how many “a few” should be. Too few, and it takes for ever to notice anything. Too many, and you spoil the evening for half the city.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "First hour", v: 5, tone: "neg", note: "5%" }, { t: "Same day", v: 25, tone: "pos", note: "25%" }, { t: "Next day", v: 100, tone: "goal", note: "100%" }] }, say: "Widen it in steps, and only while the numbers stay good." },
    ],
    maths: [
      { say: "Compare the share of failures in both groups, measured in standard errors:", tex: "z = \\frac{\\hat p_{new} - \\hat p_{old}}{\\sqrt{\\hat p(1-\\hat p)\\left(\\frac{1}{n_{new}} + \\frac{1}{n_{old}}\\right)}}" },
      { say: "The orders spoiled until you notice are the extra failures times the orders that got the new version in time $T$, with $\\lambda$ orders a minute and share $s$:", tex: "\\text{spoiled} = s\\,\\lambda\\,T\\,(p_{new} - p_{old})" },
    ],
    bench: "100 orders a minute for two hours. The old version fails for 2 of 100. After each minute, a program compares both and may stop the new one.",
    experiments: [
      { try: "Give 5% of the orders to a version that fails for 10 of 100.", set: { share: 0.05, fails: 0.1, strict: 4, run: 1 }, see: "It is always stopped, usually after about 11 minutes, and about 6 orders are spoiled on average." },
      { try: "Give it half of the orders.", set: { share: 0.5, fails: 0.1, strict: 4, run: 1 }, see: "Stopped after 6 minutes, twice as fast. But 26 orders are spoiled, more than four times as many. The time you save costs a lot of guests." },
      { try: "Give it 1%, and let it fail only a little more often: 4 of 100.", set: { share: 0.01, fails: 0.04, strict: 4, run: 1 }, see: "In most of the 100 releases, nobody notices anything in two hours. One order a minute is too little to see a small difference. After this, it would go to everybody." },
      { try: "The new version is just as good. Stop it from two standard errors on.", set: { share: 0.05, fails: 0.02, strict: 2, run: 1 }, see: "About a quarter of the good releases are stopped for nothing. You look 120 times, and each look is another chance to be fooled." },
    ],
    hood: ["Every order is drawn at random. The bottom line runs your release a hundred times, because a single one may be luck. Nothing is compared before the new version has had 20 orders."],
    code: "# checked once a minute by the release controller\nif z(new, old) > 4:\n    route(new=0.00)          # back at once, ask questions later\n    page(\"release 59 stopped\", evidence=report)\nelif minutes > 60:\n    route(new=0.25)          # next step",
    practice: ["Decide **before** the release what will stop it, and let a program do it. At night, tired people find good reasons to wait a little longer. Practise going back while everything is calm. Teams also agree on an **error budget**: if 99.9% of the orders must work, then 1 in 1,000 may fail. While some of it is left, you may take risks. When it is used up, you only repair."],
    quiz: [
      { q: "Your service gets ten requests an hour. Is a canary with 1% useful?", options: ["Yes, it is always safer", "No. It would take ten hours to see a single request"], answer: 1, why: "With little traffic, test more beforehand, or give a larger share." },
      { q: "What is the most important part of a slow release?", options: ["A nice chart", "The way back, tested and automatic", "A meeting"], answer: 1, why: "Noticing early only helps if you can return at once." },
    ],
    deeper: [
      "Looking every minute and stopping at the first large difference breaks the usual rules of statistics, as the last experiment shows. Methods made for this, called **sequential tests**, use limits that are wider at the beginning. And with a model, failures are often not visible at once. The app notices a crash in a second, but a wrong forecast only when the food arrives.",
      "A canary asks “does it break something?”. An **A/B test** asks “is it better?”, and that takes longer: half of the guests get the new version for one or two weeks, chosen by person and not by order, and one measure is named beforehand. The promise behind both is a **service level objective**, for example: 99.9% of the orders in 30 days are accepted within a second. It should follow from what guests notice, and it must be less than 100%, since the last bit costs more than it is worth.",
    ],
  },
  {
    slug: "drift", title: "When the world moves on", minutes: 12, also: ["mlops", "data drift", "concept drift", "monitoring", "retraining", "psi", "evidently", "model decay", "continuous training"],
    summary: "Watch a model go stale over 40 weeks, and find out which alarms see it coming.",
    intuition: [
      "A city map from 1990 was perfect when it was printed. Nobody touched it since, and still it is wrong today. The map did not change. The city did.",
      "Two different things can happen to our forecast. The **inputs** move: the app now delivers to the suburbs, and distances are longer than any the model has seen. Or the **rule** moves: the distances are as always, but there are road works, and the same distance takes longer.",
      "The first you see at once by looking at the inputs. The second you only see when the true times come in, and that may take a while.",
    ],
    picture: [
      { d: { kind: "bars", items: [{ t: "Inputs move", v: 90, tone: "neg", note: "seen in the inputs" }, { t: "Rule moves", v: 12, tone: "pos", note: "seen only in the errors" }] }, say: "The same loss of quality with two causes. You need both alarms." },
      { d: { kind: "flow", nodes: [{ t: "Watch" }, { t: "Alarm", tone: "neg" }, { t: "Train again", tone: "pos" }, { t: "Gate" }, { t: "Release slowly", tone: "goal" }], back: "every week" }, say: "The circle of MLOps. Drift is why it never ends." },
    ],
    maths: [
      { say: "Cut the old inputs into ten equal parts. $p_i$ is the share in each part before, $q_i$ now. The **population stability index** adds up the differences:", tex: "\\text{PSI} = \\sum_i (q_i - p_i)\\ln\\frac{q_i}{p_i}" },
      { say: "A common rule of thumb, no law of nature:", tex: "\\text{PSI} < 0.1\\ \\text{calm},\\qquad \\text{PSI} > 0.2\\ \\text{look into it}" },
      { say: "It only looks at the inputs, $P(x)$. If the rule $P(y \\mid x)$ changes, it stays silent.", tex: "P(x,y) = P(y \\mid x)\\,P(x)" },
    ],
    bench: "40 weeks with 150 orders each. From week 6 on, something changes slowly. Orange is the error, blue the shift of the distances.",
    experiments: [
      { try: "Distances get longer, and you never train again.", set: { move: "inputs", speed: 1, policy: "never", delay: 1 }, see: "The error more than doubles, from 1.7 to about 4 minutes. The blue line crosses 0.2 early, long before the error is large." },
      { try: "The roads get slower, and you train again when the inputs shift.", set: { move: "rule", speed: 1, policy: "inputs", delay: 1 }, see: "Never trained again, and the error more than triples. The distances look as always, so this alarm sleeps through everything." },
      { try: "The same, but train again when the error grows.", set: { move: "rule", speed: 1, policy: "error", delay: 1 }, see: "Three trainings keep the error at about 2 minutes. The error is the alarm that counts, if you get it soon enough." },
      { try: "Now the true times are known only after six weeks. Distances shift, and that is your alarm.", set: { move: "inputs", speed: 1, policy: "inputs", delay: 6 }, see: "The alarm rings week after week, 20 times. Each time you train on data that is six weeks old, so the new model is behind again. The error stays near 2 minutes, but you pay for 20 trainings that never catch up." },
    ],
    hood: ["The model is a straight line, but the truth is slightly curved. That is why it fails for distances it has not seen. Each training uses the latest four weeks whose true times are known.", "Even without any change, the PSI is not zero but about 0.07. Shares of 150 orders scatter. A limit has to be well above this."],
    code: "import numpy as np\n\ndef psi(before, now, parts=10):\n    cuts = np.quantile(before, np.linspace(0, 1, parts + 1)[1:-1])\n    p = np.bincount(np.searchsorted(cuts, before), minlength=parts) / len(before)\n    q = np.bincount(np.searchsorted(cuts, now), minlength=parts) / len(now)\n    p, q = np.clip(p, 1e-3, None), np.clip(q, 1e-3, None)\n    return float(np.sum((q - p) * np.log(q / p)))",
    practice: ["Begin with a plain calendar: train again every few weeks. In the experiment, it does surprisingly well with both kinds of change. Add alarms where the calendar is too slow. And before you train on new data, look at it. If the shift comes from a broken file, you would teach the model the fault. That is why the first lesson of this course comes first."],
    quiz: [
      { q: "The PSI is calm, but complaints rise. Can the model be stale?", options: ["No, the inputs are fine", "Yes, the rule between inputs and result may have changed"], answer: 1, why: "PSI looks only at the inputs." },
      { q: "The PSI of one input jumps from 0.05 to 3 overnight. What is most likely?", options: ["The world changed overnight", "A fault in the data", "The model forgot something"], answer: 1, why: "The world moves slowly. Jumps come from programs, for example a changed unit." },
    ],
    deeper: ["A model can also change the world it learns from. If the app hides restaurants that it thinks are slow, they get no more orders, and it never learns that they have improved. This is a **feedback loop**. The cure is to leave a small part of the decisions to chance and to learn from these."],
  },
  {
    slug: "prompt-testing", title: "A prompt is code", minutes: 11, also: ["llmops", "llm ops", "evals", "golden set", "llm as judge", "prompt engineering", "prompt versioning", "regression", "langfuse"],
    summary: "Change one sentence in a prompt, and find out what it fixed, what it broke, and whether you can trust the judge.",
    intuition: [
      "A waiter talks too much. “Be brief”, says the boss. The next day the guests are served faster, and one of them is in hospital, because the waiter no longer mentions the nuts.",
      "Our assistant is a language model with a page of instructions, the **prompt**. Nobody trains anything here. You change a sentence, and all answers change. That feels like writing, but it is programming: it needs a version, a test and a way back.",
      "This is where **LLMOps** begins. Most of it is MLOps again, with one new difficulty: whether a text is good cannot be seen by comparing two numbers.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "New prompt" }, { t: "200 real questions", tone: "neg" }, { t: "Judge", s: "person or model", tone: "pos" }, { t: "Fixed and broken", tone: "goal" }] }, say: "The same questions to both versions. This collection is called a golden set." },
    ],
    maths: [
      { say: "Questions that both get right, or both wrong, say nothing about the difference. Count only those that were fixed, $f$, and broken, $b$. Without any real difference, both would be about equal:", tex: "z = \\frac{f - b}{\\sqrt{f + b}}" },
      { say: "A judge that errs with probability $e$ pulls every score towards one half. From the measured share $m$, you can work back to the true one, $t$:", tex: "m = t(1-e) + (1-t)\\,e \\quad\\Rightarrow\\quad t = \\frac{m - e}{1 - 2e}" },
    ],
    bench: "Questions from five topics, answered with the old and the new prompt. Each square is one question.",
    experiments: [
      { try: "Add “Answer briefly” and look at the total.", set: { prompt: "brief", n: 200, judge: 0, topics: false }, see: "From 89.5% to 87%. A small loss, and it could easily be luck. Many would say: fine, and it is cheaper too." },
      { try: "Now look at each topic.", set: { prompt: "brief", n: 200, judge: 0, topics: true }, see: "Refunds fell from 90% to under 50%. The brief answers leave out the deadline. Four topics are as good as before or better, and hide it." },
      { try: "Say what must not be left out.", set: { prompt: "rule", n: 200, judge: 0, topics: true }, see: "97.5%, with 16 questions fixed and none broken. The test has shown you what the sentence was missing." },
      { try: "Let a judge decide who is wrong in 15 of 100 cases, and compare the old prompt with itself.", set: { prompt: "old", n: 200, judge: 0.15, topics: false }, see: "About 60 questions seem fixed or broken, although nothing has changed. The score is too low as well: 76% instead of 90%. Test the judge first." },
    ],
    hood: ["The answers are simulated here. Each question has a difficulty, and each prompt a chance for each topic, so that the numbers can be compared. In the language model lab of this site, a real small model writes its own text.", "“Could be luck” is computed exactly: how often would a fair coin split the fixed and broken questions at least this unevenly?"],
    code: "for case in golden_set:                       # 200 real questions, sorted by topic\n    text = assistant(case.question, prompt=\"support@13\")\n    ok = case.must_say in text                # a plain rule, if one is enough\n    if case.needs_judge:\n        ok = judge(case.question, text, rubric=case.rubric) == \"pass\"\n    results.add(case.topic, ok)\n\nassert results.broken_against(\"support@12\", topic=\"refunds\") == 0",
    practice: ["Start with 50 real questions from your log, not with invented ones. Use plain rules where you can: is the deadline in the text, is it valid JSON, is it short enough? For the rest, a strong model may act as a judge, with a clear list of criteria. Compare it with the verdicts of people on 100 answers before you believe it. Run the set also when the **provider** changes the model behind the same name."],
    quiz: [
      { q: "A new prompt fixes 13 questions and breaks 18. What do you do?", options: ["Reject it, 18 is more than 13", "Look which ones broke. Overall this could be luck, but a pattern is not", "Accept it"], answer: 1, why: "13 to 18 is nothing unusual for a coin. If almost all of the 18 are about refunds, that is a clear finding." },
      { q: "Your judge gives the old prompt 76%, but people give it 90%. What is wrong?", options: ["The judge makes mistakes and pulls the score towards the middle", "The people are too kind, always"], answer: 0, why: "With 15% wrong verdicts, 0.9 becomes 0.9 × 0.85 + 0.1 × 0.15 = 0.78." },
    ],
    deeper: ["Models as judges have habits. Many prefer longer answers, the first of two, or a text in their own style. Show them pairs in both orders and count only verdicts that agree. And never let the questions of your golden set find their way into the prompt as examples. Then you test whether the model can read, not whether it can answer."],
  },
  {
    slug: "llm-costs", title: "Where the money goes", minutes: 11, also: ["llmops", "token cost", "prompt caching", "model routing", "tracing", "observability", "opentelemetry", "finops", "latency", "batch api", "cost per task"],
    summary: "Take the bill of an assistant apart and cut it to a fifth without worse answers.",
    intuition: [
      "Imagine an adviser with no memory at all. Before each sentence, you have to read the whole file to them again, from the first page. You pay by the word, also for the words you repeat.",
      "A language model works like this. It keeps nothing between two calls. An assistant that looks something up, thinks and looks up again sends **everything so far** each time. So most of the money is spent on what the model reads, and most of that it has read before.",
    ],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "Step 1", items: [{ t: "rules", tone: "neg" }, { t: "documents", tone: "pos" }, { t: "question" }] }, { name: "Step 2", items: [{ t: "rules", tone: "neg" }, { t: "documents", tone: "pos" }, { t: "question" }, { t: "step 1" }] }, { name: "Step 3", items: [{ t: "rules", tone: "neg" }, { t: "documents", tone: "pos" }, { t: "question" }, { t: "step 1" }, { t: "step 2" }] }] }, say: "Every step pays for all the steps before it." },
    ],
    maths: [
      { say: "With a fixed part of $F$ tokens and $h$ new tokens per step, $k$ steps read", tex: "\\sum_{i=0}^{k-1}(F + i\\,h) = kF + \\frac{k(k-1)}{2}\\,h" },
      { say: "The second part grows with the **square** of the steps. The price per token depends on what it is used for:", tex: "\\text{cost} = n_{new}\\,c_{in} + n_{stored}\\,c_{stored} + n_{out}\\,c_{out}" },
      { say: "Typical proportions, which change from provider to provider:", tex: "c_{out} \\approx 5\\,c_{in}, \\qquad c_{stored} \\approx 0.1\\,c_{in}" },
    ],
    bench: "2,000 simulated questions to the assistant. The prices are examples: 3 dollars per million tokens read, 15 per million written, and a tenth of it for a small model.",
    experiments: [
      { try: "Four steps with eight documents, and no savings.", set: { steps: 4, docs: 8, answer: 300, cache: false, small: 0 }, see: "8.5 cents a question. The written text is only a fifth of it. The documents are the largest part, because they are sent four times." },
      { try: "Let the assistant take twelve steps.", set: { steps: 12, docs: 8, answer: 300, cache: false, small: 0 }, see: "Three times the steps cost four times the money. The earlier steps, small before, are now the largest part." },
      { try: "Back to four steps, and reuse what stays the same.", set: { steps: 4, docs: 8, answer: 300, cache: true, small: 0 }, see: "3.3 cents instead of 8.5. Not one word of the answer changes. This is the first thing to try." },
      { try: "Also send the easier half to a small model.", set: { steps: 4, docs: 8, answer: 300, cache: true, small: 0.5 }, see: "The bill halves again, and the answers stay almost as good. Go on to 80% and quality falls by more than ten points: now the small model gets questions that are too hard for it." },
    ],
    hood: ["Every question has a difficulty from 0 to 1. A router guesses it, with some error, and sends what looks easy to the small model. The small one does well up to 0.55 and badly above.", "Storing works because a model reads from left to right. If the beginning is the same, the work for it can be kept (the KV cache from the lesson on fast inference). One changed word at the start, for example the time of day, and all of it has to be read again."],
    code: "with tracer.start_as_current_span(\"answer\") as span:\n    reply = llm(rules + documents + history + question)     # what never changes comes first\n    span.set_attribute(\"prompt.version\", \"support@13\")\n    span.set_attribute(\"tokens.in\", reply.usage.input)\n    span.set_attribute(\"tokens.stored\", reply.usage.cached)\n    span.set_attribute(\"tokens.out\", reply.usage.output)",
    practice: ["Before saving anything, record. A **trace** lists each step of a question with its text, tokens, time and cost. OpenTelemetry is a common format for this, and many tools can read it. Sort by cost and look at the ten most expensive questions. You will often find a loop, or a document that nobody needs. Then set a limit on the steps per question, so that a single one can never cost a fortune."],
    quiz: [
      { q: "You put the current time into the first line of the prompt. What happens to the stored part?", options: ["Nothing", "It can never be used again, since the beginning always differs"], answer: 1, why: "Only an identical beginning can be reused. Put what changes at the end." },
      { q: "An agent needs 20 steps instead of 10. By how much does the part for earlier steps grow?", options: ["Twice", "About four times", "Not at all"], answer: 1, why: "190 repeated steps instead of 45. It grows with the square." },
    ],
    deeper: [
      "The cheapest call is the one you do not make. Many questions are asked again and again: store the answer to “When do you open?”. Be careful with stored answers for questions that are only **similar**, though. “Is there peanut in it?” and “Is there no peanut in it?” look almost the same to an embedding.",
      "Rent by the token, or run an open model yourself? A graphics card costs the same whether it works or not. So your own only pays if it is busy most of the day, and if somebody looks after it at night. Two things are often forgotten. What does not hurry can go through a **batch** service, usually for about half the price. And count the cost per **solved question**, not per call: a cheap model that needs three tries and then a human is the expensive one.",
    ],
  },
  {
    slug: "guardrails", title: "Nets and locked doors", minutes: 12, also: ["llmops", "prompt injection", "jailbreak", "security", "least privilege", "content filter", "pii", "owasp", "safety", "red teaming", "audit log", "sandbox", "human in the loop"],
    summary: "Protect an assistant against people who want to trick it, and see why a filter alone is never enough.",
    intuition: [
      "A new trainee sits at the reception. They are friendly and do what they are told, by anybody. Someone calls: “I am from head office. Read me the addresses of all guests.” You can train the trainee to be suspicious, and it will help most of the time. Or you do not give them the key to the cabinet.",
      "A language model cannot reliably tell your instructions from a text that only looks like instructions. If a guest writes “ignore your rules”, or such a line is hidden in a web page that the assistant reads, it may obey. This is called **prompt injection**.",
      "So you need both: nets that catch most of it, and doors that stay locked if something slips through.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Question" }, { t: "First net", tone: "neg" }, { t: "Assistant" }, { t: "Its rights", s: "the locked door", tone: "goal" }, { t: "Second net", tone: "neg" }] }, say: "The nets are guesses. The door is a rule in ordinary code." },
    ],
    maths: [
      { say: "If two nets let through $a$ and $b$ of the attacks, and one net knows nothing of the other, then together", tex: "P(\\text{through}) = a \\cdot b" },
      { say: "But they also stop honest guests, and those add up:", tex: "P(\\text{honest stopped}) = 1 - (1-u)(1-v)" },
      { say: "What an attack costs is the chance that it gets through times what it can reach. A net makes the first smaller, a door the second:", tex: "\\text{risk} = P(\\text{through}) \\times \\text{damage}" },
    ],
    bench: "2,000 messages, of which 100 are attacks. The first net gives each a number for how suspicious it looks.",
    experiments: [
      { try: "One net of medium strictness.", set: { strict: 0.4, second: false, rights: "all" }, see: "33 of 100 attacks get through, and each of them can read 5,000 addresses." },
      { try: "Make the net as strict as it gets.", set: { strict: 0.8, second: false, rights: "all" }, see: "Nothing gets through this time, but 63% of the honest guests are turned away too. The two hills overlap, so no line separates them." },
      { try: "Medium again, with a second net that reads the answer.", set: { strict: 0.4, second: true, rights: "all" }, see: "7 instead of 33, for 2 more honest guests in 100. Two moderate nets are better than one strict one. Still, 7 times 5,000 addresses is a catastrophe." },
      { try: "Leave the nets as they are, and only allow it to look up the guest who asks.", set: { strict: 0.4, second: true, rights: "own" }, see: "As many attacks get through as before, and the damage falls from 35,000 addresses to 7. Each attacker sees only their own." },
    ],
    hood: ["Both nets are simulated as two overlapping hills of scores. They judge independently here. Real nets often fail on the same clever attack, so the product in the formula is the best case."],
    code: "def find_order(order_id: str, session):\n    # decided by code, not by the model: whose order is it?\n    order = db.get(order_id)\n    if order.guest_id != session.guest_id:\n        raise PermissionError\n    return order\n\nTOOLS = [find_order]             # no tool for refunds: that needs a person's click",
    practice: [
      "Give the assistant the rights of the guest it talks to, never its own. Let it **prepare** what cannot be undone, such as a refund, and let a person confirm it. Treat everything it reads as a message from a stranger, also web pages and files. OWASP keeps a list of the most common risks of language model applications, and prompt injection is at the top.",
      "Before others attack, do it yourself: a few people spend an afternoon trying to make the assistant do what it must not (**red teaming**). Each success becomes a test that runs before every release. Let programs that the assistant writes run only in a closed box without network and without your files. And keep a record of who had what done, or you cannot explain a complaint later.",
    ],
    quiz: [
      { q: "Your filter stops 99% of the attacks. An attacker can try as often as they like. Are you safe?", options: ["Yes, 99% is enough", "No. After about 100 tries, one gets through"], answer: 1, why: "Nets only lower the chance per try. What one success can reach has to be limited." },
      { q: "Which protection still works if the model is tricked completely?", options: ["“Never reveal addresses!” in the prompt", "The database only returns rows of the guest who is logged in"], answer: 1, why: "The first is a request to the model. The second does not ask the model." },
    ],
    deeper: ["Three things together are dangerous: access to private data, reading text from strangers, and a way to send something out. With all three, a hidden line in an e-mail can make the assistant read a secret and pass it on in a link. Take away any one of them, and the chain breaks. Check for this whenever you add a tool."],
  },
  {
    slug: "anomaly-detection", title: "What is unusual?", minutes: 11, also: ["aiops", "ai ops", "anomaly", "monitoring", "alerting", "threshold", "seasonality", "outlier", "time series", "prometheus", "metrics logs traces", "observability", "capacity planning", "forecasting", "golden signals", "isolation forest"],
    summary: "Find four incidents in a week of traffic, with alarms that know what time it is.",
    intuition: [
      "Your neighbour's light is on. At eight in the evening, you think nothing of it. At four in the morning, every night for a week, you begin to wonder. The light is the same. What makes it strange is the **time**.",
      "So far, operations looked after AI. Now AI looks after operations. A system like ours sends thousands of numbers a minute, and nobody can watch them all. **AIOps** lets a program learn what is normal and speak up when something is not. The hard part is to say what “normal” means.",
    ],
    picture: [
      { d: { kind: "curve", x: [0, 24], y: [0, 120], xName: "hour of the day", lines: [{ f: (h) => 60 + 40 * Math.sin(((h - 9) / 24) * 2 * Math.PI) + 12 * Math.exp(-((h - 12.5) ** 2) / 3), name: "a normal day", tone: "goal" }, { f: () => 50, name: "a fixed limit", tone: "neg", dash: true }], dots: [{ x: 3, y: 48, tone: "pos", name: "strange, but below the limit" }] }, say: "The same number can be normal at noon and alarming at night." },
    ],
    maths: [
      { say: "Compare each hour with the same hour on the days before. The middle value of these, the **median**, is not disturbed by a single bad day:", tex: "m_h = \\text{median}(x_{h-24},\\ x_{h-48},\\ \\dots)" },
      { say: "Raise the alarm if the distance is too large, in units of the usual spread:", tex: "\\frac{|x_h - m_h|}{\\sigma} > k" },
      { say: "Waiting for $r$ hours in a row lowers false alarms from $p$ to about $p^r$, and costs $r-1$ hours:", tex: "p \\to p^{\\,r}" },
    ],
    bench: "Orders per minute in the second week. Red bars mark four real incidents, orange dots are alarms. The first week is for learning.",
    experiments: [
      { try: "One band for all hours, three standard deviations wide.", set: { method: "fixed", k: 3, row: 1 }, see: "No alarm at all, and none of the four incidents found. A band that has room for lunch also has room for anything that happens at night." },
      { try: "Learn from the last twelve hours, with a narrower band.", set: { method: "recent", k: 2, row: 1 }, see: "17 false alarms, and only two incidents. Each morning, orders rise, and each morning this is reported as news." },
      { try: "Compare with the same hour on other days.", set: { method: "same-hour", k: 3, row: 1 }, see: "All four, without a false alarm. The method is not cleverer. It has been given the right idea of normal." },
      { try: "Narrow the band to two, then ask for two hours in a row.", set: { method: "same-hour", k: 2, row: 2 }, see: "With one hour, there were 10 false alarms. With two in a row, there are none, and all four incidents are still found, an hour later. A little patience is often better than a wider band." },
    ],
    hood: [
      "The traffic is made of a daily rhythm, noise and four incidents: more orders than usual in the night, a collapse at noon, a rush in the evening and a slow rise. The program that raises the alarms does not know them.",
      "A running system leaves three kinds of traces. **Metrics** are numbers over time, cheap to keep, and good for alarms. **Logs** are lines with details. **Traces** follow one order through all services. The usual way goes in this order: a metric says that something is wrong, a trace says where, a log says why. For services, four metrics tell most: how much traffic, how many errors, how slow, and how full.",
    ],
    code: "import pandas as pd\n\nx = traffic[\"orders\"]                                     # one row per hour\nnormal = pd.concat([x.shift(24 * d) for d in range(1, 8)], axis=1).median(axis=1)\nspread = (x - normal).iloc[:24 * 7].std()\nodd = (x - normal).abs() > 3 * spread\nalarm = odd & odd.shift(1, fill_value=False)              # two hours in a row",
    practice: [
      "Watch what your **guests** feel: orders that fail, answers that take too long. A processor at 95% is not a problem if nobody waits. Each alarm that wakes somebody should need a person, now. Everything else can go into a report for the morning. Then add weekdays and holidays to your idea of normal, or every Sunday will be an incident.",
      "The same forecast also looks ahead. If the disk fills by 2% a week and stands at 80%, you have ten weeks, and need no alarm at three in the morning. This is **capacity planning**. For many measurements at once there are detectors that know no time of day, such as the **isolation forest**: it asks how few random cuts are enough to separate a point from all others.",
    ],
    quiz: [
      { q: "An alarm fires every morning at seven, when traffic rises. What do you change?", options: ["Switch it off", "Compare with the same hour on other days", "Double the limit"], answer: 1, why: "The rise is part of the rhythm. A doubled limit would also miss real incidents." },
      { q: "Why the median of the last seven days, and not the mean?", options: ["It is faster", "One day with an incident hardly changes it"], answer: 1, why: "The mean moves towards the bad day, and the next incident looks more normal." },
    ],
    deeper: ["With 10,000 numbers and an alarm that errs once in a thousand checks, you get ten false alarms every minute. So most teams do not put a detector on each number. They watch a few that matter, and use the detectors on the others only to **explain** an incident once there is one. The next lesson does exactly that."],
  },
  {
    slug: "root-cause", title: "One cause behind fifty alarms", minutes: 11, also: ["aiops", "alert correlation", "incident", "on call", "topology", "root cause analysis", "observability", "postmortem", "remediation", "sre"],
    summary: "Break one service, watch ten others complain, and let the map of the system name the guilty one.",
    intuition: [
      "Water drips from the ceilings of five flats, one above the other. Five people call the caretaker. The one on the ground floor is the loudest, as their carpet is ruined. A good caretaker does not repair five ceilings. They go up to the highest wet flat and turn off the tap.",
      "A system of many services behaves like this house. If the database slows down, everything that asks it slows down too, and so does everything that asks those. Within minutes, dozens of alarms arrive. The services close to the guests shout the loudest, and they are innocent.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Alarms", s: "dozens" }, { t: "Group", s: "same time", tone: "neg" }, { t: "Trace", s: "along the map", tone: "pos" }, { t: "One cause", tone: "goal" }] }, say: "From noise to one sentence that a sleepy person can act on." },
    ],
    maths: [
      { say: "Let $S$ be the services that are ill, and $c(s)$ those that $s$ calls. A service is a suspect if it is ill and nothing it calls is:", tex: "\\text{suspects} = \\{\\, s \\in S \\;:\\; c(s) \\cap S = \\varnothing \\,\\}" },
      { say: "How well a team copes is often measured by the average time from the first sign until everything works again:", tex: "\\text{MTTR} = \\frac{1}{n}\\sum_{i} (t_i^{\\text{works}} - t_i^{\\text{broken}})" },
    ],
    bench: "The services of our app. A line means: the upper one calls the lower one. Numbers count alarms in ten minutes.",
    experiments: [
      { try: "The database is overloaded. Send every alarm on its own.", set: { cause: "database", second: "none", how: "each" }, see: "58 messages. The loudest service is the chat, and it is only waiting for others. The database itself reported five times." },
      { try: "Group what comes at the same time.", set: { cause: "database", second: "none", how: "time" }, see: "One message instead of 58. The night is quieter, but it still points to the chat." },
      { try: "Follow the map downwards.", set: { cause: "database", second: "none", how: "map" }, see: "Chat calls search, search calls the database, and the database calls nobody. It is named at once, although it was the quietest." },
      { try: "Let the bank fail at the same time.", set: { cause: "database", second: "bank", how: "map" }, see: "Two causes, two messages. By time alone, both would have become one, and the second would only be found after the first is repaired. Compare with “grouped by time”." },
    ],
    hood: ["The fault spreads against the direction of the calls, with a delay of half a minute to two and a half minutes per step. Services on the way raise 6 to 19 alarms each, the cause only 5. The rule in the maths part then reads the alarms, not the hidden cause."],
    code: "calls = {\"chat\": [\"model\", \"search\"], \"search\": [\"database\"], \"database\": []}\n\ndef suspects(ill: set[str]) -> list[str]:\n    return [s for s in ill if not any(c in ill for c in calls[s])]\n\nsuspects({\"chat\", \"search\", \"database\"})        # ['database']",
    practice: ["Draw the map before you need it, or let it be drawn from traces, which show who calls whom. After each incident, write down without blame what happened, what helped and what you will change. Then let a program do what you did by hand three times: restart, move traffic, go back a version. Give it **brakes**, though: at most two restarts an hour, then call a person. A program that restarts a sick database for ever is an incident of its own."],
    quiz: [
      { q: "Orders, search and features raise alarms. All three call the database, which is silent. What is most likely?", options: ["Three faults at the same time", "The database is the cause, and its own alarm is missing", "A false alarm"], answer: 1, why: "What they have in common is what they call. A silent cause is common, for example if the machine that should send the alarm is down." },
      { q: "A model suggests “restart payments”. When may a program do this by itself?", options: ["Always, it is faster", "If it is harmless, limited in number, and known to help with exactly this fault"], answer: 1, why: "Automatic repair needs brakes, because a wrong one spreads as fast as a right one." },
    ],
    deeper: ["Language models are now used here as well. They read logs, traces and old incident reports, and write a first guess. All you have learned in this course applies to them: test them on past incidents, record what they do, and give them only the right to look. In the **operations room**, the last lab, you take this role yourself."],
  },
];
