import type { Lesson } from "../../../types.ts";

const chapter = "The night shift (alarms and causes)";

export const NIGHT: Lesson[] = [
  {
    slug: "anomaly-detection", title: "Anomaly detection", chapter, minutes: 13, also: ["aiops", "ai ops", "anomaly", "monitoring", "alerting", "threshold", "seasonality", "outlier", "prometheus", "golden signals", "isolation forest"],
    summary: "Spot unusual values in measurements, such as a sudden rise in errors.",
    idea: {
      what: "Anomaly detection is finding values that do not fit what is normal. The difficult part is to say what normal means, because it changes with the hour and the day.",
      problem: "The app gets 90 orders a minute at noon and 20 at night. If it gets 48 at three in the morning, something strange is going on. A fixed limit of 100 will never notice it. With a limit of 40, the alarm rings every day at lunch.",
      example: {
        say: "It is 3 o'clock, and 48 orders come per minute. We look at the same hour on other days, and at noon for comparison.",
        table: { head: ["Day", "Orders at 3:00", "Orders at 12:00"], rows: [["Mon", "19", "88"], ["Tue", "22", "92"], ["Wed", "20", "90"], ["Thu", "18", "87"], ["Fri", "21", "93"], ["Today", "48", "91"]] },
        then: "At 3:00 the middle value is 20 and the usual spread is about 5. Today is 28 above it, more than five spreads. That is an alarm, although 48 would be quiet at noon.",
      },
      words: [
        { term: "Median", means: "the middle value after sorting. One strange day hardly moves it." },
        { term: "Seasonality", means: "a pattern that repeats, each day or each week." },
        { term: "False alarm", means: "an alarm on a normal day." },
        { term: "AIOps", means: "using data and models to look after computers." },
      ],
    },
    intuition: [
      "Your neighbour's light is on. At eight in the evening, you think nothing of it. At four in the morning, every night for a week, you begin to wonder. The light is the same. What makes it strange is the **time**.",
      "So far, operations looked after AI. Now AI looks after operations. A system like ours sends thousands of numbers a minute, and nobody can watch them all. **AIOps** lets a program learn what is normal and speak up when something is not. The hard part is to say what “normal” means.",
    ],
    picture: [
      { d: { kind: "curve", x: [0, 24], y: [0, 120], xName: "hour of the day", lines: [{ f: (h) => 60 + 40 * Math.sin(((h - 9) / 24) * 2 * Math.PI) + 12 * Math.exp(-((h - 12.5) ** 2) / 3), name: "a normal day", tone: "goal" }, { f: () => 50, name: "a fixed limit", tone: "neg", dash: true }], dots: [{ x: 3, y: 48, tone: "pos", name: "strange, but below the limit" }] }, say: "The same number can be normal at noon and alarming at night." },
    ],
    bench: "Orders per minute in the second week. Red bars mark four real incidents, orange dots are alarms. The first week is for learning.",
    experiments: [
      { try: "One band for all hours, three standard deviations wide.", set: { method: "fixed", k: 3, row: 1 }, see: "No alarm at all, and none of the four incidents found. A band that has room for lunch also has room for anything that happens at night." },
      { try: "Learn from the last twelve hours, with a narrower band.", set: { method: "recent", k: 2, row: 1 }, see: "17 false alarms, and only two incidents. Each morning, orders rise, and each morning this is reported as news." },
      { try: "Compare with the same hour on other days.", set: { method: "same-hour", k: 3, row: 1 }, see: "All four, without a false alarm. The method is not cleverer. It has been given the right idea of normal." },
      { try: "Narrow the band to two, then ask for two hours in a row.", set: { method: "same-hour", k: 2, row: 2 }, see: "With one hour, there were 10 false alarms. With two in a row, there are none, and all four incidents are still found, an hour later. A little patience is often better than a wider band." },
    ],
    hood: [
      "**1. Choose what to watch:** something that guests feel.",
      "**2. For each hour, collect the same hour** of the last seven days.",
      "**3. Take the median.** This is the normal value.",
      "**4. Measure the usual spread** around it.",
      "**5. How far is the new value away**, in spreads?",
      "**6. If it is too far, wait for a second one in a row**, and then ring.",
      "**7. After an incident, leave these hours out** of the normal values.",
      "**About the bench.** The traffic is made of a daily rhythm, noise and four incidents: more orders than usual in the night, a collapse at noon, a rush in the evening and a slow rise. The program that raises the alarms does not know them.",
    ],
    maths: [
      { say: "Compare each hour with the same hour on the days before. The middle value of these, the **median**, is not disturbed by a single bad day:", tex: "m_h = \\text{median}(x_{h-24},\\ x_{h-48},\\ \\dots)", where: [["m_h", "the normal value for this hour, 20 in the example"]] },
      { say: "Raise the alarm if the distance is too large, in units of the usual spread:", tex: "\\frac{|x_h - m_h|}{\\sigma} > k", where: [["\\sigma", "the usual spread, 5"], ["k", "the limit, often 3. Here $28 / 5 = 5.6$"]] },
      { say: "Waiting for $r$ hours in a row lowers false alarms from $p$ to about $p^r$, and costs $r-1$ hours:", tex: "p \\to p^{\\,r}", where: [["r", "how many hours in a row"], ["p", "with $p$ = 0.05 and two in a row about 0.0025, if the hours are independent"]] },
    ],
    code: "import pandas as pd\n\nx = traffic[\"orders\"]                                     # one row per hour\nnormal = pd.concat([x.shift(24 * d) for d in range(1, 8)], axis=1).median(axis=1)\nspread = (x - normal).iloc[:24 * 7].std()\nodd = (x - normal).abs() > 3 * spread\nalarm = odd & odd.shift(1, fill_value=False)              # two hours in a row",
    detail: {
      use: ["Numbers with a rhythm: orders, visits, power, temperature.", "When you do not know beforehand what can go wrong.", "Fraud and broken machines, where bad examples are rare."],
      avoid: ["A clear limit exists: a full disk is full at any hour.", "An alarm on every single number that you have."],
      mistakes: [
        { see: "Alarm every Sunday.", fix: "Compare with the same hour of the same weekday." },
        { see: "Yesterday's incident hides today's.", fix: "It has become a part of the normal values. Use the median, or leave it out." },
        { see: "A slow rise over weeks is never reported.", fix: "The normal value rises with it. Compare with last month as well." },
      ],
    },
    practice: ["Watch what your **guests** feel: orders that fail, answers that take too long. A processor at 95% is not a problem if nobody waits.", "Each alarm that wakes somebody should need a person, now. Everything else can go into a report for the morning."],
    quiz: [
      { q: "An alarm fires every morning at seven, when traffic rises. What do you change?", options: ["Switch it off; an alarm that fires daily carries no information", "Compare with the same hour on other days, not with the night", "Double the limit, so the morning rise no longer crosses it"], answer: 1, why: "The rise is part of the rhythm. A doubled limit would also miss real incidents." },
      { q: "Why the median of the last seven days, and not the mean?", options: ["It is faster to compute than the mean over seven days of data", "One day with an incident hardly changes the median at all", "The mean ignores weekends, and the median counts them twice"], answer: 1, why: "The mean moves towards the bad day, and the next incident looks more normal." },
    ],
    deeper: ["With 10,000 numbers and an alarm that errs once in a thousand checks, you get ten false alarms every minute. So watch a few numbers that matter, and use detectors on the others only to **explain** an incident once there is one.", "For many measurements at once there are detectors that know no time of day, such as the **isolation forest**. It asks how few random cuts are enough to separate a point from all others."],
  },
  {
    slug: "capacity-planning", title: "Capacity planning", chapter, minutes: 12, also: ["forecasting", "scaling", "autoscaling", "load", "utilization", "queueing", "headroom", "servers", "growth", "saturation", "traffic forecast", "little's law"],
    summary: "Forecast when the servers will be full, and order more in time.",
    idea: {
      what: "Capacity planning is working out when your computers will no longer be enough, early enough to do something about it.",
      problem: "Orders grow a little every week. On average the servers are half empty, and nobody worries. Then comes a Saturday evening with 1,000 orders an hour, and all guests wait. New servers take two weeks. You should have known it two weeks ago.",
      example: {
        say: "Ten servers can do 1,000 orders an hour. Today's busiest hour has 700, and each day brings 5 more.",
        table: { head: ["Question", "Calculation", "Answer"], rows: [["Average day: full in", "(1000 − 700) / 5", "60 days"], ["Saturdays are 30% higher: full in", "(1000 / 1.3 − 700) / 5", "14 days"]] },
        then: "The average says two months, and Saturday says two weeks. Plan for the busiest hour of the busiest day.",
      },
      words: [
        { term: "Capacity", means: "how much your system can do in an hour." },
        { term: "Load", means: "the share of it that is in use." },
        { term: "Headroom", means: "room that you leave free on purpose." },
        { term: "Trend", means: "the slow growth below the ups and downs of the week." },
      ],
    },
    intuition: ["A restaurant does not buy chairs for the average evening. It looks at Saturday, and it looks at how Saturday has grown since spring.", "And it does not wait until the last chair is taken. When nine of ten chairs are occupied, guests already have to wait at the door, because people do not come evenly."],
    picture: [
      { d: { kind: "curve", x: [0, 0.95], y: [0, 20], xName: "load", lines: [{ f: (u) => 1 / (1 - u), name: "waiting, compared with an empty server", tone: "pos" }], dots: [{ x: 0.5, y: 2, name: "2 times", tone: "goal" }, { x: 0.9, y: 10, name: "10 times", tone: "neg" }] }, say: "From 50% to 90% load, the wait grows five times. The last part of the capacity is the most expensive." },
      { d: { kind: "flow", nodes: [{ t: "Past weeks" }, { t: "Trend", tone: "neg" }, { t: "Rhythm of the week", tone: "pos" }, { t: "Full on day …", tone: "goal" }] }, say: "Growth and rhythm are measured separately, and then put together again." },
    ],
    bench: "The busiest hour of each of the last 60 days. The dashed line is a forecast, the orange line what your servers can do.",
    experiments: [
      { try: "Put a straight line through all 60 days.", set: { servers: 10, week: false, spare: 0, past: 60 }, see: "Full in 56 days, says the line. The real first bad day comes after 15. The line knows the average day, and nobody complains on an average day." },
      { try: "Let the forecast know the days of the week.", set: { servers: 10, week: true, spare: 0, past: 60 }, see: "Now it says 15 days, and that is right. It is a Saturday." },
      { try: "Learn from the last 7 days only.", set: { servers: 10, week: true, spare: 0, past: 7 }, see: "The line falls by 40 orders a day, and the servers are never full. Seven days that end on a quiet weekday look like a decline. Use whole weeks, and many of them." },
      { try: "Keep 20% free, and buy 13 servers.", set: { servers: 13, week: true, spare: 0.2, past: 60 }, see: "Enough for 22 days with room to spare. On day 75, the load is 78% and a guest waits about 4 times as long as on an empty server. Without the spare room, you would only act at 100%, when the queue no longer ends." },
    ],
    hood: [
      "**1. Measure what one server can do**, with a test under load.",
      "**2. Take the busiest hour of each day**, not the average.",
      "**3. Find the trend:** a line through whole weeks.",
      "**4. Find the rhythm:** how far is each weekday above or below the line?",
      "**5. Continue both into the future.**",
      "**6. Subtract the headroom:** aim at 70 to 80% at most, and enough to lose one server.",
      "**7. When is this line crossed?** Subtract the time that new servers take. That is the day to order.",
      "**8. Add what no line knows:** holidays, advertising, a festival.",
      "**About the bench.** Orders grow by 5 a day, and Saturday lies 30% above the trend. The wait uses the simplest rule for one queue.",
    ],
    maths: [
      { say: "The forecast for day $d$:", tex: "\\hat y_d = (a + b\\,d)\\cdot s_{d \\bmod 7}", where: [["b", "the growth per day, about 5"], ["s", "the factor of the weekday: 1.3 on Saturday, 0.9 on Monday"]] },
      { say: "How long people wait, compared with an empty server:", tex: "\\frac{1}{1-u}", where: [["u", "the load. 0.5 gives 2, 0.9 gives 10, and 1 has no end"]] },
      { say: "How many are in the system at once (Little's law):", tex: "L = \\lambda\\, W", where: [["\\lambda", "arrivals per second, for example 20"], ["W", "seconds that each one stays, 0.5. So 10 requests at once"]] },
    ],
    code: `import numpy as np

rng = np.random.default_rng(0)
days = np.arange(56)
week = np.array([0.90, 0.88, 0.92, 0.98, 1.20, 1.30, 1.10])
peak = (400 + 5 * days) * week[days % 7] + rng.normal(0, 15, 56)

b, a = np.polyfit(days, peak, 1)                               # the trend
factor = np.array([(peak / (a + b * days))[days % 7 == k].mean() for k in range(7)])

def forecast(d):
    return (a + b * d) * factor[d % 7]

room = 10 * 100 * 0.8                                          # ten servers, 20% kept free
full = next(d for d in range(56, 400) if forecast(d) > room)
print("growth per day:", round(b, 1), "| full in", full - 56, "days")`,
    detail: {
      use: ["Things that take time to get: machines, contracts, people.", "Slow growth: storage, databases, number of guests.", "To set limits for programs that add servers automatically."],
      avoid: ["A sudden rush in an hour. No trend shows it. Add servers automatically, or turn guests away politely.", "A forecast for two years from three weeks of data."],
      mistakes: [
        { see: "The servers were never above 60% on average, and guests waited.", fix: "Look at the busiest minutes, not at the average of the day." },
        { see: "More servers, and it is still slow.", fix: "Something else is full, usually the database. Find the narrowest place first." },
        { see: "The forecast was right until the festival.", fix: "Keep a list of special days, and plan for them by hand." },
      ],
    },
    practice: ["If a disk fills by 2% a week and stands at 80%, you have ten weeks. You need a note in the calendar, and no alarm at three in the morning.", "In the cloud, servers can be added in minutes. Planning still matters: limits of the provider, the bill, and graphics cards, which are often not available at once."],
    quiz: [
      { q: "Your servers are at 50% load. The load rises to 75%. How does the waiting time change?", options: ["It rises by half", "It doubles", "It stays the same"], answer: 1, why: "1 / (1 − 0.5) = 2 and 1 / (1 − 0.75) = 4." },
      { q: "On average there is room for 60 more days. New servers take 14 days. When do you order?", options: ["In 46 days, leaving exactly the 14 days the servers take", "First look at the busiest day; it may already be time to order", "When average load reaches 90%, which is the usual trigger point"], answer: 1, why: "The average hides the peak. In the example, Saturday was full after 14 days." },
    ],
    deeper: ["**Autoscaling** adds servers when the load rises, and removes them when it falls. It needs a good sign and a head start, because a new server takes minutes until it helps, and a model on a graphics card even longer. Many teams therefore add servers by forecast, before the evening rush, and leave only the rest to the automatic rule.", "If it does get too full, it is better to refuse some requests at once than to let all of them wait. A queue in which everybody gives up before their turn does work for nobody. This is called **load shedding**."],
  },
  {
    slug: "logs-and-traces", title: "Metrics, logs and traces", chapter, minutes: 12, also: ["observability", "metrics", "logging", "distributed tracing", "opentelemetry", "prometheus", "grafana", "percentile", "p95", "sampling", "tail sampling", "cardinality", "monitoring", "golden signals"],
    summary: "Three kinds of records: numbers say when, traces say where, logs say why.",
    idea: {
      what: "Metrics, logs and traces are the three records that a running system leaves. Metrics are numbers over time, logs are lines of text, and traces follow one request through all its parts.",
      problem: "At 20:30 the first guests complain: “It does not work.” The app has forty parts on a hundred computers. You cannot look at them all. You need to know when it began, in which part it happens, and why, in this order and within minutes.",
      example: {
        say: "The same fault, seen in three ways.",
        table: { head: ["Record", "What it shows", "Answers"], rows: [["Metric", "failed orders: 0%, 0%, 18%", "when: since 20:30"], ["Trace", "app 20 ms, menu 60 ms, payments 1,500 ms", "where: payments"], ["Log", "“no answer from bank after 2,000 ms”", "why: the bank"]] },
        then: "Each one alone would leave you guessing. Together they take three looks.",
      },
      words: [
        { term: "Observability", means: "being able to find out from outside what goes on inside." },
        { term: "p95", means: "95 of 100 requests are faster than this. The slowest 5 are above it." },
        { term: "Sampling", means: "keeping only some of the traces, to save money." },
        { term: "Cardinality", means: "how many different values a label has. A metric for each guest is far too many." },
      ],
    },
    intuition: ["Somebody is ill. The thermometer says 39 degrees: something is wrong, since this morning. The X-ray shows where: the lung. The laboratory says why: this bacterium. No doctor starts with the laboratory, and none stops at the thermometer.", "Metrics are the thermometer. They are cheap, so you can measure all the time. The other two are for when it rises."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Metric", s: "when?", tone: "neg" }, { t: "Trace", s: "where?", tone: "pos" }, { t: "Log", s: "why?", tone: "goal" }] }, say: "From cheap and rough to expensive and exact." },
    ],
    bench: "600 orders in one hour go through four parts of the app. Choose a fault, and look for it with each of the three records.",
    experiments: [
      { try: "Something is wrong with payments. Look at the metrics.", set: { fail: "payments", view: "metrics", keep: 1 }, see: "From minute 30 on, orders fail, and the slowest 5 in 100 take over two seconds. You know when it began, and not where." },
      { try: "Open the trace of one bad order.", set: { fail: "payments", view: "trace", keep: 1 }, see: "Three parts took their usual time, and payments took nearly all the rest. Now you know where to look." },
      { try: "Now a new version of chat has a fault. Look at its lines.", set: { fail: "release", view: "logs", keep: 1 }, see: "Every line names “chat 8” and a missing field. The trace would not have helped, because nothing is slow. So you need all three." },
      { try: "One restaurant has an empty menu. Look at the metrics, and keep only 1% of the good traces.", set: { fail: "guest", view: "metrics", keep: 0.01 }, see: "The numbers look healthy: 10 failures in 600. But for the guests of shop 17 nothing works. And although only 16 traces are kept, all 10 bad ones are among them, because bad ones are always kept." },
    ],
    hood: [
      "**1. Every request gets a number** at the front door.",
      "**2. Each part passes the number on**, and writes it into its lines.",
      "**3. Each part reports its time** under this number. Together these are the trace.",
      "**4. Counters add up** requests, errors and times, for each part and each minute. These are the metrics.",
      "**5. An alarm watches the metrics**, never the lines.",
      "**6. When it rings, go down the ladder:** metric, a trace from that time, the lines with its number.",
      "**7. Keep all bad traces and a few good ones.** Decide this at the end of a request, when you know how it went. This is called tail sampling.",
      "**Which metrics?** For a service, four tell most: how much traffic, how many errors, how slow, and how full.",
    ],
    maths: [
      { say: "Why not the average time? With 95 fast and 5 very slow orders:", tex: "\\bar t = \\frac{95\\cdot 250 + 5\\cdot 2000}{100} = 337.5\\ \\text{ms}", where: [["\\bar t", "looks harmless, while 5 guests in 100 wait for two seconds"]] },
      { say: "If a page needs $n$ parts at once, the slow ones show up more often:", tex: "P(\\text{at least one slow}) = 1 - 0.95^n", where: [["n", "with 10 parts already 40%"]] },
      { say: "How many traces are kept:", tex: "K = N_{\\text{bad}} + s\\,N_{\\text{good}}", where: [["s", "the share of good ones, 0.01"], ["N", "10 bad and 590 good orders give about 16"]] },
    ],
    code: `import json, random
from collections import Counter

random.seed(1)

def order(i):
    ms = {"menu": random.gauss(60, 10), "payments": random.gauss(80, 10)}
    if i >= 30 and random.random() < 0.5:                      # the bank becomes slow
        ms["payments"] += 1500
        print(json.dumps({"trace": i, "part": "payments", "text": "no answer from bank"}))
    return {"trace": i, "ms": {k: round(v) for k, v in ms.items()}}

traces = [order(i) for i in range(40)]
slow = [t for t in traces if sum(t["ms"].values()) > 1000]

print("metric:", len(slow), "of", len(traces), "are slow, the first is number", slow[0]["trace"])
print("trace: ", slow[0]["ms"])
print("where: ", Counter(max(t["ms"], key=t["ms"].get) for t in slow))`,
    detail: {
      use: ["Everything that runs without a person watching.", "Apps made of several parts that call each other.", "After an incident, to find out what really happened."],
      avoid: ["Writing down everything “just in case”. Storing it can cost more than the app.", "Passwords, addresses or card numbers in the lines."],
      mistakes: [
        { see: "The average time is fine, and guests complain.", fix: "Look at p95 and p99. The average hides the slow ones." },
        { see: "Lines of different parts cannot be matched.", fix: "Write the number of the request into every line." },
        { see: "The system for metrics is slow and expensive.", fix: "A label has too many values, such as one for each guest. This belongs into logs or traces." },
      ],
      compare: { head: ["", "Metrics", "Traces", "Logs"], rows: [["Form", "numbers over time", "one request, step by step", "lines of text"], ["Answers", "when, how much", "where", "why"], ["Price", "low", "middle", "high"], ["Used for", "alarms", "slow or broken paths", "details"]] },
    },
    practice: ["Write lines as data, for example JSON with fixed fields, and not as sentences. Then you can search for all lines with `shop = 17`.", "OpenTelemetry is the common standard for all three. Your program reports once, and you can change the tool that shows it later."],
    quiz: [
      { q: "An alarm says that 5% of the orders fail. Where do you look next?", options: ["At all the lines of the last hour", "At a trace of one failed order"], answer: 1, why: "It shows the part in which it happens. Then you only have to read the lines of this part." },
      { q: "You keep 1 in 100 traces, chosen at the start of each request. What is the trouble?", options: ["It is too expensive to keep traces that nobody will ever read", "Most of the bad ones are thrown away before anyone knows they are bad", "The kept traces all come from the same few users every day"], answer: 1, why: "Decide at the end instead: keep every failure and every slow one, and a few of the rest." },
    ],
    deeper: ["Averages of p95 values are wrong: the p95 of two computers together is not the mean of both. Metrics systems therefore store how many requests fell into each range of times, a **histogram**, and work out the p95 from the sum.", "There is a fourth record: **profiles**. They show in which line of the program a computer spends its time, and run all the time with little cost."],
  },
  {
    slug: "root-cause", title: "Alert correlation and root cause analysis", chapter, minutes: 13, also: ["aiops", "alert correlation", "incident", "on call", "topology", "root cause analysis", "postmortem", "remediation", "sre"],
    summary: "Find the one fault behind many alarms.",
    idea: {
      what: "Alert correlation is putting alarms that belong together into one group. Root cause analysis is finding the one fault that started them.",
      problem: "The database becomes slow. Search waits for it, chat waits for search, and guests wait for chat. Within ten minutes 58 alarms arrive from six services. The loudest is chat, which is perfectly healthy. Whoever repairs chat loses an hour.",
      example: {
        say: "Three services raise alarms. We know who calls whom.",
        table: { head: ["Service", "Alarms", "Calls", "Is something it calls ill?"], rows: [["chat", "19", "search", "yes"], ["search", "11", "database", "yes"], ["database", "5", "nobody", "no"]] },
        then: "Chat and search have an excuse: something that they need is ill. The database has none. It is the cause, although it was the quietest.",
      },
      words: [
        { term: "Dependency", means: "a service that another one needs to do its work." },
        { term: "Incident", means: "something is broken for guests, and somebody has to act now." },
        { term: "MTTR", means: "the average time until everything works again." },
        { term: "Postmortem", means: "a report after an incident: what happened, and what will change. Without blame." },
      ],
    },
    intuition: [
      "Water drips from the ceilings of five flats, one above the other. Five people call the caretaker. The one on the ground floor is the loudest, as their carpet is ruined. A good caretaker does not repair five ceilings. They go up to the highest wet flat and turn off the tap.",
      "A system of many services behaves like this house. If the database slows down, everything that asks it slows down too, and so does everything that asks those. Within minutes, dozens of alarms arrive. The services close to the guests shout the loudest, and they are innocent.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Alarms", s: "dozens" }, { t: "Group", s: "same time", tone: "neg" }, { t: "Trace", s: "along the map", tone: "pos" }, { t: "One cause", tone: "goal" }] }, say: "From noise to one sentence that a sleepy person can act on." },
    ],
    bench: "The services of our app. A line means: the upper one calls the lower one. Numbers count alarms in ten minutes.",
    experiments: [
      { try: "The database is overloaded. Send every alarm on its own.", set: { cause: "database", second: "none", how: "each" }, see: "58 messages. The loudest service is the chat, and it is only waiting for others. The database itself reported five times." },
      { try: "Group what comes at the same time.", set: { cause: "database", second: "none", how: "time" }, see: "One message instead of 58. The night is quieter, but it still points to the chat." },
      { try: "Follow the map downwards.", set: { cause: "database", second: "none", how: "map" }, see: "Chat calls search, search calls the database, and the database calls nobody. It is named at once, although it was the quietest." },
      { try: "Let the bank fail at the same time.", set: { cause: "database", second: "bank", how: "map" }, see: "Two causes, two messages. By time alone, both would have become one, and the second would only be found after the first is repaired. Compare with “grouped by time”." },
    ],
    hood: [
      "**1. Collect the alarms** of the last ten minutes.",
      "**2. Group those that come at the same time** and are connected on the map.",
      "**3. For each ill service, look at what it calls.** If something there is ill too, it is only a victim.",
      "**4. What remains are the suspects.**",
      "**5. Ask what has changed** shortly before: a release, a setting, a rush. Most incidents follow a change.",
      "**6. Stop the harm first**, for example by going back a version. Look for the deeper reason afterwards.",
      "**7. Write the postmortem.**",
      "**About the bench.** The fault spreads against the direction of the calls, with a delay of half a minute to two and a half minutes per step. Services on the way raise 6 to 19 alarms each, the cause only 5. The rule reads the alarms, not the hidden cause.",
    ],
    maths: [
      { say: "Let $S$ be the services that are ill, and $c(s)$ those that $s$ calls. A service is a suspect if it is ill and nothing it calls is:", tex: "\\text{suspects} = \\{\\, s \\in S \\;:\\; c(s) \\cap S = \\varnothing \\,\\}", where: [["S", "chat, search and database in the example"], ["c(s)", "what service $s$ calls. For the database it is empty"]] },
      { say: "How well a team copes is often measured by the average time from the first sign until everything works again:", tex: "\\text{MTTR} = \\frac{1}{n}\\sum_{i} (t_i^{\\text{works}} - t_i^{\\text{broken}})", where: [["n", "the number of incidents"], ["t_i", "the times of incident $i$. A few very long ones decide the average"]] },
    ],
    code: "calls = {\"chat\": [\"model\", \"search\"], \"search\": [\"database\"], \"database\": []}\n\ndef suspects(ill: set[str]) -> list[str]:\n    return [s for s in ill if not any(c in ill for c in calls[s])]\n\nsuspects({\"chat\", \"search\", \"database\"})        # ['database']",
    detail: {
      use: ["Many services that call each other.", "Nights with dozens of alarms at once.", "To decide whom to wake: the owner of the cause, and not of the loudest service."],
      avoid: ["One program on one computer. Read its log.", "An old map. A wrong one points at the wrong service with great confidence."],
      mistakes: [
        { see: "The named cause is healthy.", fix: "A service is missing on the map, or the real cause raises no alarm." },
        { see: "Two faults are treated as one.", fix: "Do not group by time alone. Check whether they are connected." },
        { see: "The same incident returns every month.", fix: "Only the symptom was repaired. Give the actions of the postmortem an owner and a date." },
      ],
    },
    practice: ["Draw the map before you need it, or let it be drawn from traces, which show who calls whom. After each incident, write down without blame what happened, what helped and what you will change. Then let a program do what you did by hand three times: restart, move traffic, go back a version. Give it **brakes**, though: at most two restarts an hour, then call a person. A program that restarts a sick database for ever is an incident of its own."],
    quiz: [
      { q: "Orders, search and features raise alarms. All three call the database, which is silent. What is most likely?", options: ["Three separate faults that happened to start at the same time", "The database is the cause, and its own alarm is missing", "A false alarm in all three, triggered by the same deploy"], answer: 1, why: "What they have in common is what they call. A silent cause is common, for example if the machine that should send the alarm is down." },
      { q: "A model suggests “restart payments”. When may a program do this by itself?", options: ["Always; restarting quickly is faster than waiting for a person", "If it is harmless, limited, and known to help with exactly this fault", "Whenever the model is confident, since confidence means correctness"], answer: 1, why: "Automatic repair needs brakes, because a wrong one spreads as fast as a right one." },
    ],
    deeper: ["Language models are now used here as well. They read logs, traces and old incident reports, and write a first guess. All you have learned in this course applies to them: test them on past incidents, record what they do, and give them only the right to look. In the **operations room**, the last lab, you take this role yourself."],
  },
];
