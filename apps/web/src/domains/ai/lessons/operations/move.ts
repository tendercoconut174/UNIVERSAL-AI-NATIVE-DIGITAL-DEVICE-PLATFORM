import type { Lesson } from "../../../types.ts";

const chapter = "Moving and storing data";

export const MOVE: Lesson[] = [
  {
    slug: "data-pipelines", title: "Data pipelines", chapter, minutes: 13, also: ["dataops", "etl", "elt", "airflow", "dagster", "orchestration", "idempotent", "retry", "dag", "scheduler", "backfill", "dbt", "batch processing"],
    summary: "Programs that move and prepare data every day, and recover when a step fails.",
    idea: {
      what: "Data pipelines are chains of programs that fetch, clean and join data on a schedule. Each job waits for the one before it.",
      problem: "Every night the app fetches the orders, cleans them, joins them with the restaurants and trains the model. Sometimes a server restarts in the middle. Somebody has to notice, start the right job again, and make sure that no order is counted twice. At three in the morning, that should not be a person.",
      example: {
        say: "The job “clean” writes 1,000 rows. It fails after 500 and is started again.",
        table: { head: ["The job", "First try", "Second try", "Rows in the end"], rows: [["adds rows", "+500", "+1,000", "1,500, half of them twice"], ["replaces the day", "500", "clear, then 1,000", "1,000"]] },
        then: "The second job can run as often as you like, and the result is always the same. Only then is it safe to try again automatically.",
      },
      words: [
        { term: "DAG", means: "the plan of the jobs: which one waits for which. No job may wait for itself in a circle." },
        { term: "Idempotent", means: "doing it twice gives the same result as doing it once." },
        { term: "Retry", means: "another try after a failure." },
        { term: "Backfill", means: "running the jobs again for days in the past." },
      ],
    },
    intuition: [
      "You transfer money, and the page hangs. Did it go through? If you press the button again, you may pay twice. Good banks solve this: the second click with the same number does nothing.",
      "Every night, our app fetches the orders, cleans them, joins them with the restaurants, trains the model and publishes it. Sometimes a job fails: a server restarts, a connection breaks. The obvious cure is to **try again**. But that is only safe if a second try leaves the same result as the first. Such a job is called **idempotent**.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Fetch" }, { t: "Clean" }, { t: "Join" }, { t: "Train", tone: "pos" }, { t: "Publish", tone: "goal" }] }, say: "Each job waits for the one before it. One that fails stops everything behind it." },
      { d: { kind: "bars", items: [{ t: "No second try", v: 33, tone: "neg", note: "33%" }, { t: "One more", v: 82, tone: "pos", note: "82%" }, { t: "Three more", v: 99, tone: "goal", note: "99%" }] }, say: "Nights that finish if each job fails one time in five, by the formula below." },
    ],
    bench: "One night from two o'clock on. Red bars failed, green ones succeeded. The numbers below come from 400 nights.",
    experiments: [
      { try: "Each job fails one time in five, and nobody tries again.", set: { fail: 0.2, retries: 0, replace: false, night: 3 }, see: "Only about 3 of 10 nights finish. Five jobs that are each 80% reliable are not 80% reliable together." },
      { try: "Allow three further tries.", set: { fail: 0.2, retries: 3, replace: false, night: 3 }, see: "99% of the nights finish. But look at the third number: over 600 rows a night are written twice, since a job that failed halfway had already written some of them." },
      { try: "Now let each job replace its day instead of adding rows.", set: { fail: 0.2, retries: 3, replace: true, night: 3 }, see: "The same tries, and no row twice. First clear today's place, then write. That is all the magic there is." },
      { try: "Double the failures with five tries.", set: { fail: 0.4, retries: 5, replace: true, night: 3 }, see: "Most nights still finish, but many of them too late. Trying again hides a sick job until there is no time left. So count the tries, and look into it when they rise." },
    ],
    hood: [
      "**1. The scheduler starts the first job** at two o'clock and gives it the day as an input.",
      "**2. The job clears the place of this day** and writes its result there.",
      "**3. If it fails, the scheduler waits** 5, 10, 20 minutes and tries again.",
      "**4. When it is done, the next job starts.** Jobs that do not need each other run side by side.",
      "**5. If all tries fail, everything behind it stops**, and a person is called.",
      "**6. Checks sit between the jobs**, so that wrong data does not travel on.",
      "**ETL or ELT.** ETL cleans the data first and stores only the result. ELT stores everything as it came and cleans it inside the database, with SQL that lives in version control. Storage has become cheap, so ELT is now more usual: if you find a mistake, the raw data is still there.",
      "**About the bench.** Each bar is drawn by chance. A failing job stops halfway and has already written half of its thousand rows.",
    ],
    maths: [
      { say: "A job fails with probability $p$. With $r$ further tries, it only fails for good if all of them do. All $n$ jobs have to succeed:", tex: "P(\\text{night}) = \\left(1 - p^{\\,r+1}\\right)^n", where: [["p", "the chance that one try fails, 0.2 in the first experiment"], ["n", "the number of jobs, here 5. Without a second try $0.8^5 = 0.33$"], ["r", "how many further tries are allowed"]] },
      { say: "Between tries, wait longer each time, so that a struggling server can recover:", tex: "w_k = w_0 \\cdot 2^k", where: [["w_0", "the first wait, 5 minutes on the bench"], ["k", "how many tries have failed before"]] },
      { say: "Idempotent means that doing it twice is the same as doing it once:", tex: "f(f(x)) = f(x)", where: [["f", "the job. “Write today's total into today's row” fits, “add 100” does not"]] },
    ],
    code: "from airflow.sdk import task\nfrom datetime import timedelta\n\n@task(retries=3, retry_delay=timedelta(minutes=5), retry_exponential_backoff=True)\ndef clean(day: str):\n    rows = read_raw(day)\n    # replace the day, never append to it\n    write(f\"clean/day={day}\", tidy(rows), mode=\"overwrite\")",
    detail: {
      use: ["Work that repeats every hour, day or week.", "Several steps that depend on each other.", "When days in the past have to be calculated again."],
      avoid: ["One small job a day. A plain timer is enough.", "Results that are needed within seconds. For these there are streams, two lessons further on."],
      mistakes: [
        { see: "Some rows are there twice.", fix: "The job adds instead of replacing. Let it clear the day first." },
        { see: "The night finishes, but always later.", fix: "Count the tries. Retrying hides a job that is getting sick." },
        { see: "Running last March again gives today's prices.", fix: "The job asks for “now”. Give it the day as an input, and use nothing newer." },
      ],
    },
    practice: ["Give each job the **day** as an input and let it write only the place of that day. Then you can run any day of the past again without fear, which is called a **backfill**. Schedulers such as Airflow, Dagster or Prefect take care of order, tries and waiting, but they cannot make a job idempotent for you."],
    quiz: [
      { q: "A job adds today's rows to a table. It fails halfway and runs again. What do you find?", options: ["All rows once, since the second run replaces the first attempt", "Some rows twice, written by both tries of the same job", "No rows at all, since a failed job rolls everything back"], answer: 1, why: "The first half was written by both tries." },
      { q: "Which job can safely run twice?", options: ["“Add 100 to the total”, since adding is always safe to repeat", "“Write today's total into today's row”, overwriting the same value", "“Append today's rows to the table”, if it runs only twice"], answer: 1, why: "The second run writes the same value into the same place." },
    ],
    deeper: ["Writing takes time, and somebody may read in between. So write into a new place first and then switch the name in a single step, or let the database do both in one transaction. Table formats such as Delta Lake and Apache Iceberg bring this to plain files, and also keep the older versions."],
  },
  {
    slug: "column-storage", title: "Column storage (Parquet)", chapter, minutes: 12, also: ["parquet", "columnar", "column store", "row store", "partition", "partitioning", "compression", "data warehouse", "data lake", "lakehouse", "iceberg", "delta lake", "duckdb", "bigquery", "snowflake", "run-length encoding", "oltp", "olap"],
    summary: "Store a table column by column, so that a question reads only what it needs.",
    idea: {
      what: "Column storage is a way to write a table to disk one column after the other, instead of one row after the other. Parquet is the usual file format for it.",
      problem: "You have 100 million orders and want the average price of yesterday. In an ordinary table, each order lies on the disk as a whole, with address and comment. The computer has to read 20 GB to add up one small column. That takes 40 seconds and costs money each time.",
      example: {
        say: "Three orders, stored in both ways.",
        table: { head: ["Stored", "On the disk"], rows: [["By row", "Pune, 12, no onions | Pune, 9, – | Delhi, 14, ring twice"], ["By column", "Pune, Pune, Delhi | 12, 9, 14 | no onions, –, ring twice"]] },
        then: "For the average price, the second form reads only “12, 9, 14”. And equal values now lie side by side, so “Pune, Pune” can be written as “2 × Pune”.",
      },
      words: [
        { term: "Row store", means: "all fields of one row lie together. Good for apps." },
        { term: "Column store", means: "all values of one column lie together. Good for questions about many rows." },
        { term: "Partition", means: "a part of the table in a folder of its own, usually one for each day." },
        { term: "Compression", means: "writing the same content with fewer bytes." },
      ],
    },
    intuition: ["A school keeps a folder for each pupil. If parents call, you take one folder and have everything. That is storage by row.", "Now the ministry asks for the average height of all pupils. You have to open a thousand folders for one number each. A list with only the heights would have been one page. That is storage by column. A good school keeps both."],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "By row", items: [{ t: "city" }, { t: "price", tone: "goal" }, { t: "note" }, { t: "city" }, { t: "price", tone: "goal" }, { t: "note" }] }, { name: "By column", items: [{ t: "city" }, { t: "city" }, { t: "price", tone: "goal" }, { t: "price", tone: "goal" }, { t: "note" }, { t: "note" }] }] }, say: "Green is what the question needs. By column, it lies in one piece." },
      { d: { kind: "bars", items: [{ t: "By row", v: 20000, tone: "neg", note: "20 GB" }, { t: "By column", v: 416, tone: "pos", note: "0.4 GB" }, { t: "and by day", v: 4.2, tone: "goal", note: "4 MB" }] }, say: "Read for the average price of one day, in the lab below." },
    ],
    bench: "100 days with a million orders each. Choose a question and see what has to be read.",
    experiments: [
      { try: "Ask for the average price on one day, stored row by row.", set: { ask: "price", columns: false, folders: false }, see: "All 20 GB are read, which takes 40 seconds. Two columns of one day would have been enough." },
      { try: "Store the table by column.", set: { ask: "price", columns: true, folders: false }, see: "416 MB instead of 20 GB. Only day and price are read. The whole table has shrunk too, from 20 to 9 GB." },
      { try: "Add a folder for each day.", set: { ask: "price", columns: true, folders: true }, see: "4 MB, in no time. The computer skips 99 folders without opening them. Together, both ideas save a factor of almost 5,000." },
      { try: "Now ask for everything about one order.", set: { ask: "one", columns: true, folders: true }, see: "9 MB for a single order. Stored by row, it would be 200 bytes. So the app keeps its own table by row, and questions go to a copy by column." },
    ],
    hood: [
      "**1. Cut the table into groups of rows**, for example a hundred thousand each.",
      "**2. Within a group, write column after column.**",
      "**3. Pack each column.** Repeats become “3 × Pune”. A few different words become short numbers with a list. Then a general method such as zstd packs the rest.",
      "**4. Note the smallest and largest value** of each column in each group.",
      "**5. Put each day into its own folder**, such as `day=2026-03-01`.",
      "**6. For a question, skip** folders of other days, then groups whose smallest and largest value do not fit, then columns that nobody asked for.",
      "**About the bench.** It assumes that “day” packs down to 2%, “city” to 8%, and the rest to about half. Real tables differ, but the order is typical.",
    ],
    maths: [
      { say: "What has to be read if the table is stored by row:", tex: "R_{\\text{row}} = N\\cdot b", where: [["N", "the number of rows, 100 million"], ["b", "the bytes per row, 200. Together 20 GB"]] },
      { say: "And by column, with folders:", tex: "R_{\\text{col}} = N\\cdot\\frac{d}{D}\\cdot\\sum_{c\\,\\in\\,\\text{asked}} b_c\\,q_c", where: [["d/D", "the days asked for, out of all days: 1 of 100"], ["b_c", "the bytes of column $c$, 8 for the price"], ["q_c", "what is left after packing, 0.5 for the price"]] },
      { say: "A column that is sorted packs best. $n$ values in $g$ runs need only", tex: "g\\cdot(\\text{value} + \\text{count})", where: [["g", "how many runs of equal values. “Pune, Pune, Pune, Delhi” has 2"]] },
    ],
    code: `import pandas as pd

orders = pd.DataFrame({
    "day": ["2026-03-01"] * 3 + ["2026-03-02"] * 2,
    "city": ["Pune", "Pune", "Delhi", "Pune", "Delhi"],
    "price": [12.0, 9.0, 14.0, 10.0, 11.0],
    "comment": ["no onions", "", "ring twice", "", ""],
})
orders.to_parquet("orders", partition_cols=["day"])        # one folder per day

# reads one folder and one column, nothing else
march1 = pd.read_parquet("orders", columns=["price"], filters=[("day", "==", "2026-03-01")])
print(march1["price"].mean())                              # 11.666...`,
    detail: {
      use: ["Reports, dashboards and training data: few columns, many rows.", "Keeping years of data cheaply.", "Passing tables from one tool to another."],
      avoid: ["An app that reads and changes single rows. Use an ordinary database such as PostgreSQL.", "Tiny tables. A CSV file with a hundred rows is easier to open."],
      mistakes: [
        { see: "Thousands of tiny files, and every question is slow.", fix: "Too fine a partition, for example by minute. Aim for files of 100 MB or more." },
        { see: "A question reads everything although there are folders.", fix: "The filter is not on the column of the folders. Ask for `day`, not for a time worked out from another column." },
        { see: "The bill of the data warehouse is high.", fix: "`SELECT *` reads all columns. Name the ones you need." },
      ],
      compare: { head: ["", "By row", "By column"], rows: [["One order with all fields", "very fast", "slow"], ["Sum over a million orders", "slow", "very fast"], ["Changing one value", "easy", "hard, files are written anew"], ["Typical", "PostgreSQL, MySQL", "Parquet, BigQuery, DuckDB"]] },
    },
    practice: ["Data warehouses such as BigQuery and Snowflake store by column. Some of them send a bill for each byte read, so naming your columns saves real money.", "DuckDB answers questions about Parquet files on your own laptop, without any server."],
    quiz: [
      { q: "Which question gains most from storage by column?", options: ["Show order 4711 with all its details on one screen", "Average price of all orders placed during last year", "Find the customer who placed order 4711 yesterday"], answer: 1, why: "It needs one column of many rows. For one order with all fields, rows are better." },
      { q: "Why does a column pack better than a row?", options: ["Neighbours are of the same kind, and often equal to each other", "Columns are shorter than rows, so there is less to store overall", "Compression only works on numbers, and columns hold numbers"], answer: 0, why: "“Pune, Pune, Pune” is easy to shorten. “Pune, 12, no onions” is not." },
    ],
    deeper: ["Files alone have a weakness: if somebody writes while you read, you see half of it. **Table formats** such as Apache Iceberg and Delta Lake add a list of the files that belong to the table at this moment. Changing the list is a single step. So you get safe changes, and you can look at the table as it was last Tuesday.", "A **warehouse** keeps clean tables for questions in SQL. A **lake** keeps raw files of any kind, cheaply. A **lakehouse** puts such table formats on top of a lake. A common order is bronze, silver, gold: raw, cleaned, ready for use."],
  },
  {
    slug: "streaming-data", title: "Streaming data", chapter, minutes: 13, also: ["dataops", "streaming", "batch vs streaming", "flink", "spark", "event time", "watermark", "late data", "window", "change data capture", "cdc"],
    summary: "Work with data while it arrives, instead of once a day.",
    idea: {
      what: "Streaming data is data that is worked on as soon as it arrives, one event after the other. The opposite is a batch, which waits for the end of the day.",
      problem: "The app wants to know now whether orders are piling up in the city centre. Tomorrow morning is too late. But if you count while orders are still on their way, some are missing. A phone in a tunnel reports half an hour later.",
      example: {
        say: "We count orders from 12:00 to 12:15. Four orders were made in this time.",
        table: { head: ["Order made at", "Arrives at", "Counted if we close at 12:15", "Counted if we wait until 12:20"], rows: [["12:03", "12:03", "yes", "yes"], ["12:09", "12:31", "no", "no"], ["12:14", "12:14", "yes", "yes"], ["12:14", "12:17", "no", "yes"]] },
        then: "At once we count 2 of 4. Five minutes later 3 of 4. The one from the tunnel is still missing. You can be fast or complete, and you have to choose.",
      },
      words: [
        { term: "Event", means: "one thing that happened, with its time." },
        { term: "Window", means: "the stretch of time that is counted together, here 15 minutes." },
        { term: "Event time", means: "when it happened. The arrival time is when your computer heard of it." },
        { term: "Watermark", means: "the program's belief that nothing older will come any more." },
      ],
    },
    intuition: [
      "A teacher collects homework on Friday at noon. Anna's comes by post on Monday, though she finished it on Thursday. Does it count for this week? And how long do you wait before you hand out the marks?",
      "A nightly job has it easy: at two in the morning, the day is over. But our app wants to know **now** if orders are piling up. So it counts in short **windows**, while orders are still on their way. Some phones are in a tunnel and report half an hour later. Every live number is a deal between fast and complete.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "It happened", s: "12:09", tone: "goal" }, { t: "on its way", s: "no signal" }, { t: "It arrived", s: "12:31", tone: "neg" }] }, say: "Each event has two times. The first belongs to the world, the second to your computer. Count by the first." },
    ],
    bench: "600 orders of one hour. Most arrive within a minute or two, one in eight takes much longer. Grey is the truth, blue what was counted.",
    experiments: [
      { try: "Count orders when they arrive.", set: { by: "arrival", wait: 0, fix: false }, see: "The totals look good, by luck: late orders of one window fill the gap of the next. But an order from 12:09 now stands at 12:31. Whoever looks for the reason of a rush looks at the wrong minute." },
      { try: "Count by the time of the order, and close at once.", set: { by: "event", wait: 0, fix: false }, see: "Every sixth order is missing, in every window. The number is always too low, and nobody gets an error message." },
      { try: "Wait for ten minutes.", set: { by: "event", wait: 10, fix: false }, see: "Only a few are missing. But the kitchen now hears about a rush ten minutes later." },
      { try: "Publish early and correct later.", set: { by: "event", wait: 2, fix: true }, see: "Fast and in the end complete. The price: the number changes after it was published. All programs that read it must be able to deal with that." },
    ],
    hood: [
      "**1. An event arrives** and carries the time at which it happened.",
      "**2. Put it into the window** of that time, not of its arrival.",
      "**3. Move the watermark:** the latest event time seen, minus the allowance for late ones.",
      "**4. When the watermark passes the end of a window, close it** and publish the result.",
      "**5. If an event comes later still**, drop it, note it, or publish a correction.",
      "**6. Throw the closed window away**, or the memory fills up.",
      "**About the bench.** It waits a fixed time after the end of a window. Real systems use the watermark. If one source falls silent, the watermark stops and all windows wait, which is a frequent fault.",
    ],
    maths: [
      { say: "An event with time $t$ belongs to this window of width $w$:", tex: "\\Big[\\Big\\lfloor \\tfrac{t}{w}\\Big\\rfloor w,\\ \\Big\\lfloor \\tfrac{t}{w}\\Big\\rfloor w + w\\Big)", where: [["t", "the time of the event, for example minute 9"], ["w", "the width of the window, 15 minutes. So minute 9 belongs to 0 to 15"]] },
      { say: "The **watermark** is the program's belief of how far the world has been reported. With an allowance $a$ for late events:", tex: "W = \\max(\\text{event times seen}) - a", where: [["a", "the allowance for late events, 5 minutes in the example"]] },
      { say: "A window with end $e$ is closed and its result published as soon as", tex: "W \\ge e", where: [["e", "the end of the window. 12:15 is closed once an event from 12:20 has been seen"]] },
      { say: "The longer the allowance, the fewer events are lost and the older the result:", tex: "P(\\text{lost}) = P(\\text{delay} > a + \\text{time left in the window})", where: [["\\text{delay}", "how long an event is on its way"]] },
    ],
    code: `WIDTH, ALLOW = 15, 5                       # minutes
events = [(3, 3), (14, 14), (14, 17), (21, 21), (9, 31)]   # (happened, arrived)

open_windows, latest = {}, 0
for happened, arrived in sorted(events, key=lambda e: e[1]):
    start = happened // WIDTH * WIDTH
    if start + WIDTH <= latest - ALLOW:
        print(f"minute {arrived}: too late for the window from {start}")
        continue
    open_windows[start] = open_windows.get(start, 0) + 1
    latest = max(latest, happened)
    for s in [s for s in open_windows if s + WIDTH <= latest - ALLOW]:
        print(f"minute {arrived}: window from {s} has {open_windows.pop(s)} orders")`,
    detail: {
      use: ["Fraud, alarms, arrival times: somebody acts within seconds or minutes.", "Features of a model that have to be fresh.", "Endless sources such as sensors and clicks."],
      avoid: ["A report that somebody reads in the morning. A nightly job is simpler and cheaper.", "If a small job every five minutes would do."],
      mistakes: [
        { see: "The live number is always a little lower than the report of the next day.", fix: "Late events are missing. Wait longer, or publish corrections." },
        { see: "No window closes any more.", fix: "One source is silent and holds the watermark back. Leave silent sources out after a while." },
        { see: "A rush is reported at the wrong time.", fix: "You count by arrival. Use the time of the event." },
      ],
      compare: { head: ["", "Batch", "Stream"], rows: [["Result", "after hours", "after seconds"], ["Late data", "hardly a problem", "the main problem"], ["Repair", "run the day again", "read the log again"], ["Price", "low", "runs day and night"]] },
    },
    practice: ["Do not stream by default. Ask who acts on the number, and how soon. If somebody looks at it in the morning, a nightly job is simpler, cheaper and easier to repair. Many teams run a small job every few minutes and have enough with that. Streams are worth it for fraud, alarms, arrival times and features that have to be fresh."],
    quiz: [
      { q: "Which time should decide to which window an order belongs?", options: ["When it was made", "When it reached the server"], answer: 0, why: "Otherwise a slow network changes your history." },
      { q: "You make the waiting time longer. What gets better and what gets worse?", options: ["More complete, but later", "Faster, but less complete"], answer: 0, why: "This is the basic trade. Correcting results later avoids it, at the price of numbers that change." },
    ],
    deeper: ["Changes in the app's own database can be read from its journal as a stream (**change data capture**), without asking it every minute what is new.", "Between the app and the program usually stands a log that keeps all events for some days. The next lesson takes it apart."],
  },
  {
    slug: "event-logs", title: "Event logs (Kafka)", chapter, minutes: 13, also: ["kafka", "message queue", "event streaming", "offset", "consumer group", "partition", "exactly once", "at least once", "at most once", "pub/sub", "kinesis", "redpanda", "rabbitmq", "consumer lag"],
    summary: "A list of everything that happened, which many programs read at their own pace.",
    idea: {
      what: "Event logs are lists to which new events are only ever added at the end. Programs read them in order and note how far they have come. Apache Kafka is the best-known system for this.",
      problem: "The app sends each order to five programs: kitchen, statistics, billing, fraud check and forecast. If billing is down for ten minutes, its orders are lost. If a sixth program is added, the app has to be changed.",
      example: {
        say: "A log with six orders. Two programs read it, each with its own note.",
        table: { head: ["Place", "Order", "Kitchen, note 6", "Billing, note 3"], rows: [["0", "A", "read", "read"], ["1", "B", "read", "read"], ["2", "C", "read", "read"], ["3", "D", "read", "waits"], ["4", "E", "read", "waits"], ["5", "F", "read", "waits"]] },
        then: "Billing was down. When it comes back, it looks at its note, 3, and goes on with order D. Nothing is lost, and the kitchen has noticed nothing.",
      },
      words: [
        { term: "Offset", means: "the place in the log. A reader's note says which offset comes next." },
        { term: "Partition", means: "one of several parts of the log that can be read at the same time." },
        { term: "Consumer group", means: "several copies of a program that share the parts among them." },
        { term: "Lag", means: "how many events a reader is behind." },
      ],
    },
    intuition: ["A ship's log is written line by line, and nobody tears out a page. The captain reads it in the evening, the engineer once a week, and each has a bookmark of their own. If the engineer is ill, the bookmark stays where it was.", "The question is when to move the bookmark. Move it before reading, and if you fall asleep over the page, you will never read it. Move it afterwards, and if you are called away between reading and moving, you read the page twice."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "App", s: "writes at the end" }, { t: "Log", s: "keeps all for days", tone: "goal" }, { t: "Many readers", s: "each with a bookmark", tone: "neg" }] }, say: "The app does not know who reads. New readers can be added at any time, and can begin at the beginning." },
    ],
    bench: "A program counts 200 orders from a log, in groups. Now and then it crashes in the middle of a group.",
    experiments: [
      { try: "Note the place before doing the work.", set: { commit: "before", crash: 0.2, batch: 10, readers: 1, seed: 3 }, see: "Three crashes, and 23 orders are never counted. The bookmark was already behind them. This is called “at most once”." },
      { try: "Note the place after the work.", set: { commit: "after", crash: 0.2, batch: 10, readers: 1, seed: 3 }, see: "Nothing is missing, but 10 orders are counted again: 210 instead of 200. This is “at least once”, and the usual choice." },
      { try: "Save place and result together.", set: { commit: "together", crash: 0.2, batch: 10, readers: 1, seed: 3 }, see: "Exactly 200, although it crashes. A crash undoes both or neither. This works if the result and the note live in the same database." },
      { try: "Give the log three readers instead of one.", set: { commit: "together", crash: 0.2, batch: 10, readers: 3, seed: 3 }, see: "In the rush, the queue grows to 3,000 instead of 15,000, and it is gone at the end of the hour. With six readers nothing would change: the log has three parts, and a part has one reader at a time." },
    ],
    hood: [
      "**1. The app adds an event** at the end of one part of the log. Which part is decided by a key, for example the number of the guest.",
      "**2. All events with the same key go into the same part**, so they stay in order. Between parts there is no order.",
      "**3. A reader asks for the next events** after its note.",
      "**4. It does its work.**",
      "**5. It saves its note.** Before or after the work makes the difference that you see on the bench.",
      "**6. After a crash, it starts at the last note.**",
      "**7. The log deletes events after some days**, whether they were read or not. So a reader must not stay away longer than that.",
    ],
    maths: [
      { say: "With the note after the work, a crash repeats on average half a group:", tex: "\\text{repeated} \\approx \\text{crashes}\\cdot\\frac{B}{2}", where: [["B", "the events per group"], ["\\text{crashes}", "small groups crash with less damage, but save the note more often"]] },
      { say: "How many events wait:", tex: "L_{t+1} = \\max(0,\\ L_t + \\lambda - c\\cdot\\min(r, P))", where: [["\\lambda", "events that come per minute, 900 in the rush"], ["c", "what one reader can do, 250 per minute"], ["r, P", "readers and parts. More readers than parts do not help"]] },
      { say: "Which part an event goes to:", tex: "\\text{part} = \\text{hash}(\\text{key}) \\bmod P", where: [["\\text{key}", "for example the guest, so that “order” comes before “cancel”"]] },
    ],
    code: `import sqlite3

log = [("A", 12), ("B", 9), ("C", 14)]
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE total (price REAL)"); db.execute("INSERT INTO total VALUES (0)")
db.execute("CREATE TABLE note (place INTEGER)"); db.execute("INSERT INTO note VALUES (0)")

def step(crash=False):
    place = db.execute("SELECT place FROM note").fetchone()[0]
    if place == len(log):
        return
    with db:                                  # both changes, or none
        db.execute("UPDATE total SET price = price + ?", (log[place][1],))
        if crash:
            raise RuntimeError("power cut")
        db.execute("UPDATE note SET place = place + 1")

for crash in [False, True, False, False]:
    try:
        step(crash)
    except RuntimeError as error:
        print(error)
print(db.execute("SELECT price FROM total").fetchone())    # (35.0,)`,
    detail: {
      use: ["Several programs need the same events.", "Readers may be slow or down for a while.", "You want to be able to read the past again, for example after repairing a mistake."],
      avoid: ["One program that sends a few tasks to another. A simple queue or a table in the database is enough.", "If somebody waits for an answer. Then a direct call is better."],
      mistakes: [
        { see: "The lag grows day by day.", fix: "The readers are too slow. Add readers, and parts if there are as many readers as parts." },
        { see: "An order is cancelled before it was made.", fix: "The two events lie in different parts. Use the guest or the order as the key." },
        { see: "One part has a huge lag, the others none.", fix: "One key is far too frequent, or an event crashes the reader each time. Put such events aside after three tries." },
      ],
      compare: { head: ["Place is noted", "After a crash", "Good for"], rows: [["before the work", "some are lost", "measurements where a few do not matter"], ["after the work", "some come twice", "nearly everything, if the work is idempotent"], ["with the result", "all exactly once", "money"]] },
    },
    practice: ["Make the work idempotent, as in the lesson on pipelines. Then “at least once” is as good as “exactly once”: if order B is saved under its own number, a second time changes nothing.", "Put an alarm on the lag. It is the one number that says whether your readers keep up."],
    quiz: [
      { q: "A program notes its place first and then crashes during the work. What happens to these events?", options: ["They come again after the restart, since the work never finished", "They are lost for this program, which resumes behind them", "They are held until the program confirms it has done the work"], answer: 1, why: "After the restart it goes on behind them." },
      { q: "A log has 4 parts. You start 10 copies of a reader. How many of them work?", options: ["10", "4"], answer: 1, why: "Each part is read by one copy of a group at a time. Six have nothing to do." },
    ],
    deeper: ["A log can also be the truth itself. If you keep every event, the present state is only a sum of them: the balance of an account is all its bookings added up. This is called **event sourcing**. You can always say how it came about, and you can calculate it again.", "The computers that keep a log store each part several times. An event only counts as written when enough copies have it."],
  },
];
