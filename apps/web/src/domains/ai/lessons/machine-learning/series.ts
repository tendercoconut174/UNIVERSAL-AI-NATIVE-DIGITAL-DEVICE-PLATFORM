import type { Lesson } from "../../../types.ts";

const chapter = "Time series (data over time)";

export const SERIES: Lesson[] = [
  {
    slug: "time-series", title: "Time series: trend and season", chapter, minutes: 10, also: ["time series", "seasonality", "trend", "decomposition", "autocorrelation", "moving average", "stationarity", "stl"],
    summary: "Take data over time apart into a trend, a repeating pattern and the rest.",
    idea: {
      what: "A time series is a list of values in the order of time, such as the sales of each day. Most of them can be taken apart into three pieces: a slow **trend**, a repeating **season**, and a **rest** that follows no pattern.",
      problem: "Sales rose by 40% from Thursday to Saturday. Good news? Perhaps not: they do that every week. And a bad Monday need not be a bad sign. As long as trend, week and accident are mixed together, you cannot tell what really changed.",
      example: {
        say: "Six days of sales. The rhythm repeats every 3 days. To find the trend, take the average of each day and its two neighbours. This covers one full rhythm, so the ups and downs cancel out.",
        table: { head: ["Day", "Sales", "Average of three (trend)", "Difference (season)"], rows: [["1", "8", "–", "–"], ["2", "11", "(8 + 11 + 14) ÷ 3 = 11", "0"], ["3", "14", "(11 + 14 + 11) ÷ 3 = 12", "+2"], ["4", "11", "13", "−2"], ["5", "14", "14", "0"], ["6", "17", "–", "–"]] },
        then: "The sales jump up and down, but the trend rises by exactly 1 each day. The season is −2, 0, +2, again and again. Nothing is left over, so here the rest is zero.",
      },
      words: [
        { term: "Trend", means: "the slow movement up or down over a long time." },
        { term: "Season", means: "a pattern that repeats after a fixed time: a day, a week or a year." },
        { term: "Rest (residual)", means: "what is left when trend and season are taken out." },
        { term: "Moving average", means: "the average over a window that slides along the series." },
        { term: "Autocorrelation", means: "how much a series resembles itself some steps earlier. High at 7 days means that weeks repeat." },
      ],
    },
    intuition: ["You stand on the beach and want to know whether the tide is coming in. The waves run up and down and tell you nothing. Watch for ten minutes and average the waves out in your mind, and you see the water creeping up. The tide is the trend, the waves are the season, and the splash of a passing boat is the rest."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Series" }, { t: "Trend", s: "slowly up or down", tone: "pos" }, { t: "+ season", s: "what repeats", tone: "goal" }, { t: "+ rest", s: "accident", tone: "neg" }] }, say: "Added together, the three pieces give back the series exactly. Nothing is lost, only sorted." },
    ],
    bench: "Twelve weeks of daily sales, and the three pieces below them. The bars at the bottom show how much the series resembles itself some days earlier.",
    experiments: [
      { try: "Assume the right rhythm of 7 days.", set: { rhythm: 7, rise: 0.5, week: 10, noise: 3 }, see: "The season shows a clean weekly wave, and 88% of the movement around the trend is explained. The bar at 7 days stands out: 0.81." },
      { try: "Assume 6 days.", set: { rhythm: 6, rise: 0.5, week: 10, noise: 3 }, see: "The season is nearly flat and explains 1%. Weekdays are mixed up, so the waves end up in the rest. The length has to be right, not nearly right." },
      { try: "Take the weekly rhythm out of the data.", set: { rhythm: 7, rise: 0.5, week: 0, noise: 3 }, see: "The method still finds a “season” that explains 10%. It is averaged noise. The bar at 7 days is close to zero (0.03) and tells you that nothing repeats." },
      { try: "Add a lot of noise.", set: { rhythm: 7, rise: 0.5, week: 10, noise: 12 }, see: "Only 36% is explained now, though the wave can still be seen. With more weeks, the noise would average out better." },
    ],
    hood: [
      "**1. Draw the series.** Look for jumps, gaps and strange days first.",
      "**2. Find the rhythm.** You often know it: 24 hours, 7 days, 12 months. If not, look at the autocorrelation and take the length of the first high peak.",
      "**3. Find the trend** with a moving average that covers exactly one rhythm. If the length is even, count the two days at the ends half.",
      "**4. Subtract the trend.** What is left is season plus rest.",
      "**5. Find the season:** average all Mondays, all Tuesdays, and so on.",
      "**6. Subtract that too.** What is left is the rest. Look at it: a large value on a certain day is worth a question.",
      "**Adding or multiplying?** If the waves grow along with the level, such as 20% more in December, take logarithms first. Then a percentage becomes a fixed amount.",
    ],
    maths: [
      { say: "The three pieces add up:", tex: "y_t = T_t + S_t + R_t", where: [["y_t", "the value at time $t$"], ["T_t", "the trend"], ["S_t", "the season"], ["R_t", "the rest"]] },
      { say: "The trend as a moving average over a rhythm of 3, for day 2 of the example:", tex: "T_2 = \\frac{y_1+y_2+y_3}{3} = \\frac{8+11+14}{3} = 11" },
      { say: "The autocorrelation at a distance of $k$ steps:", tex: "r_k = \\frac{\\sum_t (y_t-\\bar y)(y_{t-k}-\\bar y)}{\\sum_t (y_t-\\bar y)^2}", where: [["k", "how many steps back, called the lag"], ["\\bar y", "the mean of the series"]] },
      { say: "Many methods expect a series that does not drift, called **stationary**. Taking the changes from step to step often makes it so:", tex: "\\Delta y_t = y_t - y_{t-1}" },
    ],
    code: "import numpy as np\n\ny = np.array([8, 11, 14, 11, 14, 17])\n\ntrend = np.convolve(y, np.ones(3) / 3, mode=\"valid\")\nprint(trend)                  # [11. 12. 13. 14.]\nprint(y[1:-1] - trend)        # [ 0.  2. -2.  0.]\n\n# For real data\n# from statsmodels.tsa.seasonal import STL\n# parts = STL(sales, period=7).fit()      # parts.trend, parts.seasonal, parts.resid",
    detail: {
      use: ["Before any forecast, to see what there is to forecast.", "To compare fairly: “after taking out the week, sales fell”.", "To find odd days: look for large values in the rest."],
      avoid: ["Fewer than two or three full rhythms. You cannot learn a year from eight months.", "Series without any regular pattern, such as share prices from day to day.", "Events at irregular times, such as single visits. Count them per hour or per day first."],
      mistakes: [
        { see: "The rest shows a clear wave.", fix: "There is a second rhythm, such as a year on top of the week, or the length is wrong." },
        { see: "A holiday upsets the whole season.", fix: "Mark special days and leave them out of the averages, or use a robust method such as STL." },
        { see: "The trend stops a few days before the end.", fix: "A centred average needs values on both sides. For the newest days, use a method that looks back only." },
      ],
    },
    practice: ["Official figures for jobs and prices are nearly always “seasonally adjusted”: the season has been taken out so that January can be compared with December. Monitoring systems do the same with the load of servers. An alarm at 9 on Monday morning is only justified if it is more than on other Mondays at 9."],
    quiz: [
      { q: "Ice cream sells three times as much in July as in January. What kind of piece is this?", options: ["Trend, rising over the years", "Season, repeating yearly", "Rest, left over noise"], answer: 1, why: "It repeats each year. A trend would be growth from one July to the next." },
      { q: "You have hourly data with a daily rhythm. How long should the moving average be?", options: ["24 values", "7 values", "60 values"], answer: 0, why: "It has to cover exactly one full rhythm, so that ups and downs cancel out." },
    ],
    deeper: ["**Several rhythms at once** are common: electricity follows the day, the week and the year. Methods such as MSTL or Prophet take them out one after another.", "**A high correlation between two series proves little.** Two series that both grow always go together, such as the number of mobile phones and the price of rent. Compare their changes instead of their values."],
  },
  {
    slug: "forecasting", title: "Forecasting", chapter, minutes: 12, also: ["time series forecasting", "exponential smoothing", "arima", "autoregression", "backtesting", "holt-winters", "demand forecasting", "naive forecast", "prophet", "mase"],
    summary: "Predict future values from past ones, such as next week's orders.",
    idea: {
      what: "Forecasting means predicting the next values of a time series from the ones so far. A forecast continues what has a pattern, the trend and the season, and gives a range for what has none.",
      problem: "A restaurant buys vegetables on Friday for the whole weekend. Too few means disappointed guests, and too many means waste. Somebody has to say how many people will come on Sunday. The question is not whether the guess is perfect, but whether it beats “like last Sunday”.",
      example: {
        say: "Four days of orders. **Exponential smoothing** keeps a running level, and each new day moves it halfway towards the new value. The level is the forecast for the next day. We compare it with “tomorrow will be like today”.",
        table: { head: ["Day", "Orders", "Level says", "Off by", "New level", "“Like yesterday” is off by"], rows: [["1", "100", "–", "–", "100", "–"], ["2", "110", "100", "10", "(110 + 100) ÷ 2 = 105", "10"], ["3", "90", "105", "15", "(90 + 105) ÷ 2 = 97.5", "20"], ["4", "120", "97.5", "22.5", "108.75", "30"]] },
        then: "The level misses by 15.8 on average, and “like yesterday” by 20. The level is calmer because it does not take each jump at face value. The forecast for day 5 is 108.75.",
      },
      words: [
        { term: "Horizon", means: "how far ahead you forecast." },
        { term: "Naive forecast", means: "the simplest one: like yesterday, or like the same day last week. Everything else has to beat it." },
        { term: "Exponential smoothing", means: "a running average in which older days count less and less." },
        { term: "Backtest", means: "pretend to stand in the past, forecast from there, and compare with what came." },
      ],
    },
    intuition: ["What will the weather be tomorrow? “Like today” is a good answer. How many people will come to the restaurant on Saturday? “Like last Saturday” is a good answer. Anything clever has to beat these two. Surprisingly often, it does not."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Series" }, { t: "Trend", s: "slowly up or down", tone: "pos" }, { t: "Season", s: "what repeats", tone: "goal" }, { t: "Rest", s: "noise, partly with memory", tone: "neg" }] }, say: "The first two can be continued into the future. The rest fades within a few steps." },
    ],
    bench: "Half a year of daily orders, made of a slow rise, a weekly rhythm and noise. The last days are hidden from the method.",
    experiments: [
      { try: "Forecast that every day will be like yesterday.", set: { how: "last", ahead: 14, alpha: 0.3, noise: 4 }, see: "A flat line. It misses the whole weekly rhythm. For the weather this would be a fine method, for a restaurant it is not." },
      { try: "Copy last week.", set: { how: "week", ahead: 14, alpha: 0.3, noise: 4 }, see: "Two lines of code and a decent forecast. It repeats all the noise of last week, though, and it does not know about growth." },
      { try: "Take the season out and smooth the rest.", set: { how: "smooth", ahead: 14, alpha: 0.3, noise: 4 }, see: "The noise is averaged out. Move the weight of the newest day: close to 1 it chases every wobble, close to 0 it is still living in spring." },
      { try: "Add the trend, and look four weeks ahead.", set: { how: "lines", ahead: 28, alpha: 0.3, noise: 4 }, see: "The farther you look, the more the trend counts and the less it matters what happened yesterday. But a trend is a bet: it may stop tomorrow." },
    ],
    hood: [
      "**1. Write down the naive forecast** and measure it. This is the mark to beat.",
      "**2. Decide the horizon.** Tomorrow and next month are different tasks, often with different methods.",
      "**3. Take the season out,** so that the days can be compared.",
      "**4. Forecast what is left:** the smoothed level, or a line if there is a trend.",
      "**5. Put the season back in.**",
      "**6. Backtest.** Stand at many days in the past, forecast from there without looking ahead, and average the misses. Never test on random days: a model that knows Tuesday and Thursday guesses Wednesday easily, and in real life Thursday has not happened yet.",
      "**7. Give a range.** The scatter of the misses in the backtest tells you how wide it must be.",
      "**What is ARIMA?** A classic family of methods. **AR** uses past values, **I** works on changes instead of values so that a drift disappears, and **MA** uses past surprises.",
    ],
    maths: [
      { say: "Exponential smoothing keeps a level that forgets the past little by little:", tex: "\\ell_t = \\alpha\\,y_t + (1-\\alpha)\\,\\ell_{t-1}", where: [["\\ell_t", "the level after day $t$"], ["y_t", "the value of day $t$"], ["\\alpha", "the weight of the newest day, between 0 and 1. In the example 0.5"]] },
      { say: "Written out, each day further back counts $(1-\\alpha)$ times as much. For $\\alpha = 0.5$ the weights are:", tex: "0.5,\\ 0.25,\\ 0.125,\\ \\dots" },
      { say: "**Autoregression** predicts the next value from the last one. A surprise fades by the factor $\\phi$ at each step:", tex: "y_t = c + \\phi\\,y_{t-1} + \\varepsilon_t", where: [["c", "a constant"], ["\\phi", "how much of the last value stays (phi)"], ["\\varepsilon_t", "the surprise at time $t$"]] },
      { say: "Compare a method with copying the last season. Below 1 it is worth having:", tex: "\\text{score} = \\frac{\\text{mean}\\,|y-\\hat y|}{\\text{mean}\\,|y-y_{\\text{a week ago}}|}" },
    ],
    code: "import numpy as np\n\norders = [100, 110, 90, 120]\nlevel, misses, naive = orders[0], [], []\nfor yesterday, today in zip(orders, orders[1:]):\n    misses.append(abs(today - level))          # forecast first\n    naive.append(abs(today - yesterday))\n    level = 0.5 * today + 0.5 * level          # then learn\nprint(level, np.mean(misses), np.mean(naive))  # 108.75  15.83  20.0\n\n# For real data, with trend and week\n# from statsmodels.tsa.holtwinters import ExponentialSmoothing\n# ExponentialSmoothing(y, trend=\"add\", seasonal=\"add\", seasonal_periods=7).fit().forecast(14)",
    detail: {
      use: ["The past has a pattern that is likely to go on.", "Smoothing: single series, short horizons, quick answers.", "Boosted trees on a table of past values: thousands of related series, and extra facts such as holidays and prices."],
      avoid: ["The rules have just changed: a new competitor, a law, a pandemic. The past then says little.", "You need to know what would happen if you did something. A forecast continues, it does not explain causes.", "Horizons much longer than the history that you have."],
      mistakes: [
        { see: "Your model is off by 9 orders on average, and nobody knows whether that is good.", fix: "Compare it with “like last week”. Without that, the number says nothing." },
        { see: "The backtest is excellent, and the real forecast is poor.", fix: "Something from the future got in, such as the weather that was really measured. On the day of the forecast you only have the weather forecast." },
        { see: "A straight trend leads to absurd numbers after a year.", fix: "Trends rarely last. Use a damped trend that flattens out." },
      ],
      compare: { head: ["Method", "Idea", "Good for"], rows: [["Like last week", "copy", "the mark to beat"], ["Exponential smoothing", "a level that forgets", "single series"], ["ARIMA", "past values and surprises", "series with memory"], ["Boosted trees", "a table of past values and facts", "thousands of series"], ["Large pretrained models", "learned from many series", "a new series without history"]] },
    },
    practice: ["Give a **range** and not a single number: “between 90 and 130, in four of five cases”. Whoever buys the vegetables needs to know the bad case. For thousands of products at once, people build a table with the value 7 days ago, the mean of the last 28, the weekday and the holidays, and train boosted trees on it. This way won large public competitions."],
    quiz: [
      { q: "Your model is off by 9 orders on average. Is it good?", options: ["Yes, 9 orders is a small error", "It depends on the simple baseline's error", "No, 9 orders is always too many"], answer: 1, why: "Without a simple method to compare with, the number says nothing." },
      { q: "Why must a time series not be split at random?", options: ["Neighbouring days give away the answer", "There are too few days to split", "Random splits are always slower"], answer: 0, why: "In real use the future is unknown. The test has to respect this: train on the past, test on what came later." },
    ],
    deeper: ["LSTMs, temporal convolutions and transformers can learn from thousands of related series at once. Recently, **foundation models** for time series have appeared, trained on huge collections of all kinds, which forecast a new series without any training on it. They are worth a try, and so is comparing them with the copy of last week. And some events were never in the data. No forecast from 2019 had 2020 in it."],
  },
];
