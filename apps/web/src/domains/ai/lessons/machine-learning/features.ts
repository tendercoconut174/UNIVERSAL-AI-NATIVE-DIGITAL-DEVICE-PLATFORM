import type { Lesson } from "../../../types.ts";

const chapter = "Preparing the data (features)";

export const FEATURES: Lesson[] = [
  {
    slug: "feature-engineering", title: "Feature engineering", chapter, minutes: 11, also: ["preprocessing", "feature selection", "feature extraction", "data preparation", "class imbalance", "log transform", "binning", "outliers"],
    summary: "Turn raw data into columns of numbers that a model can use well.",
    idea: {
      what: "Feature engineering is the work of turning raw data into useful columns for a model. You build new columns from old ones, rewrite columns so that their numbers mean something, and drop those that do not help.",
      problem: "A table of flats has the price and the area. You want to know which flats are cheap for their size. Both numbers are in the table, but the answer is in neither. It is in price ÷ area. A person would divide without thinking. A simple model only adds and multiplies by fixed weights, so it will never find the division by itself.",
      example: {
        say: "Three flats. The last column is made from the first two.",
        table: { head: ["Flat", "Price", "Area", "Price per square metre"], rows: [["A", "4,500,000", "90", "50,000"], ["B", "4,000,000", "50", "80,000"], ["C", "9,000,000", "180", "50,000"]] },
        then: "By price alone, B looks cheapest. The new column shows that B is the most expensive for its size, and that A and C are equal. No new information came in. It was only written down in a way that can be used.",
      },
      words: [
        { term: "Feature", means: "one column that the model gets as input." },
        { term: "Raw data", means: "data as it was collected: dates, texts, codes, readings with gaps." },
        { term: "Transformation", means: "a rule that rewrites a column, such as taking the logarithm." },
        { term: "Feature selection", means: "choosing which columns to keep." },
      ],
    },
    intuition: ["You ask a colleague who has never left the office to judge a customer, and hand over a sheet that says “43, 58000, 3”. The 3 stands for Kochi, but to your colleague it is just a number. A model is this colleague. It knows nothing but the numbers that you write down, so write them in a way that says what you mean."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Raw", s: "24 Dec 2026, 18:30" }, { t: "Ask what matters", s: "weekday? hour? holiday?", tone: "neg" }, { t: "Columns", s: "Thursday, 18, day before a holiday", tone: "pos" }, { t: "Model", tone: "goal" }] }, say: "A date as such says little. The weekday, the hour and the distance to a holiday say a lot." },
    ],
    bench: "400 customers, and a logistic regression that must say who buys. Only the way the table is written changes, never the model.",
    experiments: [
      { try: "Give it the table as it is.", set: { scale: false, onehot: false, gaps: "zero" }, see: "It is no better than always giving the same answer. Income runs into the tens of thousands, so its slope swamps the others and every step overshoots." },
      { try: "Bring all columns to one scale.", set: { scale: true, onehot: false, gaps: "zero" }, see: "One line of code, and the same model finds something. Nothing about the customers has changed." },
      { try: "Give each city a column of its own.", set: { scale: true, onehot: true, gaps: "zero" }, see: "A large jump. The number of the city said that Surat is four times Delhi. Now the model can like Delhi and Kochi and dislike the other two." },
      { try: "Fill the gaps with the middle, and say so.", set: { scale: true, onehot: true, gaps: "flag" }, see: "A bit more again. In this town, people with low incomes prefer not to answer. The gap itself is information." },
    ],
    hood: [
      "**1. Look at the raw data.** Read fifty rows. What does each column mean, when is it filled in, and what does an empty cell stand for?",
      "**2. Ask somebody who knows the field:** what would you look at to decide? Each answer is an idea for a column.",
      "**3. Build new columns.** Out of a date: weekday, month, days since the last order. Out of two addresses: the distance. Out of many rows: counts and averages, such as orders in the last 30 days.",
      "**4. Tame wild columns.** Incomes and prices span many sizes. Their logarithm turns equal ratios into equal steps.",
      "**5. Bring everything into the right form:** numbers on one scale, categories as separate columns, gaps filled and marked. The next three lessons take these one at a time.",
      "**6. Drop what does not help.** Leave a column out and test again. If the score stays the same, the model is better off without it.",
      "**7. Put all steps into a pipeline,** so that exactly the same is done to new data, with values learned from the training rows only.",
    ],
    maths: [
      { say: "For amounts that span many sizes, use the logarithm. Adding 1 keeps zero allowed:", tex: "x' = \\log(1+x)", where: [["x", "the old value"], ["x'", "the new value"]] },
      { say: "With logarithms, equal ratios become equal steps. From 10,000 to 100,000 is as far as from 100,000 to a million:", tex: "\\log_{10} 100{,}000 - \\log_{10} 10{,}000 = 5 - 4 = 1" },
      { say: "Things that go round, such as the hour, need two columns. Otherwise 23:00 and 0:00 would look far apart:", tex: "\\Big(\\sin\\frac{2\\pi h}{24},\\ \\cos\\frac{2\\pi h}{24}\\Big)", where: [["h", "the hour, from 0 to 23"], ["2\\pi", "one full turn"]] },
    ],
    code: "import numpy as np\nimport pandas as pd\n\nflats = pd.DataFrame({\"price\": [4_500_000, 4_000_000, 9_000_000], \"area\": [90, 50, 180],\n                      \"sold\": pd.to_datetime([\"2026-12-24\", \"2026-12-26\", \"2026-07-01\"])})\n\nflats[\"per_metre\"] = flats[\"price\"] / flats[\"area\"]        # 50000, 80000, 50000\nflats[\"log_price\"] = np.log1p(flats[\"price\"])\nflats[\"weekday\"]   = flats[\"sold\"].dt.day_name()          # Thursday, Saturday, Wednesday\nflats[\"month\"]     = flats[\"sold\"].dt.month",
    detail: {
      use: ["Data in tables. Here, good features usually bring more than a better model.", "You know something about the field that is not obvious from the numbers.", "There are few examples, so the model cannot discover much by itself."],
      avoid: ["Pictures, sound and long texts. Deep networks learn their own features, better than people can write them.", "Building hundreds of columns at random. Some will fit by luck."],
      mistakes: [
        { see: "The new feature is brilliant in testing and useless in the product.", fix: "In real use it is not known in time, or it is computed differently. See the lesson on data leakage." },
        { see: "One class is very rare, and the model ignores it.", fix: "Give its mistakes more weight, or show it more often in training. Do not judge by plain accuracy." },
        { see: "A few huge values dominate the column.", fix: "Check whether they are errors. If they are real, take the logarithm or cap them." },
      ],
    },
    practice: ["In competitions on tables, the winners often use the same boosted trees as everybody else. What sets them apart is the features. In companies, good features are kept in a shared store, so that the team for fraud and the team for marketing do not both have to build “orders in the last 30 days”."],
    quiz: [
      { q: "You predict taxi demand and have the date and time of each ride. Which feature is most likely to help?", options: ["Seconds since 1970", "Weekday and hour", "The number of the ride"], answer: 1, why: "Demand follows the rhythm of the week and the day. The other two only grow." },
      { q: "Incomes range from 10,000 to 50 million. What does the logarithm do for a linear model?", options: ["It stops a few huge values deciding everything", "It removes the outliers from the data", "It turns income into a category label"], answer: 0, why: "All values stay, but the distance between them now follows ratios and not differences." },
    ],
    deeper: ["**Three ways to choose features.** Filter: keep those that go together with the answer. Wrap: add or drop one at a time and test. Embed: let the model do it, with the lasso or the importances of a forest. The filter is fast and overlooks pairs that only help together.", "**Who needs what?** Trees do not care about the scale of a column or its logarithm, because they only ask whether a value lies above a limit. Ratios and differences between columns help them too."],
  },
  {
    slug: "feature-scaling", title: "Feature scaling", chapter, minutes: 9, also: ["standardization", "standardisation", "normalization", "min-max scaling", "z-score", "robust scaling", "standard scaler"],
    summary: "Bring all columns to a similar size, so that no column counts more only because of its unit.",
    idea: {
      what: "Feature scaling is a step that rewrites each column so that all columns have a similar size. Afterwards a typical difference is about 1 in every column, whether it was measured in years, metres or rupees.",
      problem: "You look for customers who are similar to Ana. Age differs by tens and income by thousands. If you simply measure the distance, income decides alone, because its numbers are larger. A change of unit, from rupees to thousands of rupees, would give you other “similar” customers.",
      example: {
        say: "Ana is 25 and earns 50,000. Ben is 60 and earns 50,500. Chitra is 26 and earns 52,000. Who is more like Ana? Typical differences (standard deviations) are 15 years and 10,000 rupees.",
        table: { head: ["Compare", "Years", "Rupees", "Distance as it is", "Distance after scaling"], rows: [["Ana and Ben", "35", "500", "√(35² + 500²) = 501", "√(2.33² + 0.05²) = 2.33"], ["Ana and Chitra", "1", "2,000", "√(1² + 2000²) = 2,000", "√(0.07² + 0.2²) = 0.21"]] },
        then: "Without scaling, Ben seems four times as close as Chitra, although he is 35 years older. After scaling, Chitra is eleven times as close.",
      },
      words: [
        { term: "Standardising (z-score)", means: "subtract the mean and divide by the standard deviation. A typical value is then between −1 and 1." },
        { term: "Min-max scaling", means: "squeeze the column so that the smallest value becomes 0 and the largest 1." },
        { term: "Robust scaling", means: "subtract the median and divide by the width of the middle half. Extreme values have no influence." },
      ],
    },
    intuition: ["Two judges score a contest. One gives between 0 and 10 points, the other between 0 and 1,000. If you add the points, only the second judge matters. So you first translate both into “better or worse than usual, and by how much”. Then you add."],
    picture: [
      { d: { kind: "bars", items: [{ t: "Age, as it is", v: 0.015, tone: "neg", note: "typical difference 15" }, { t: "Income, as it is", v: 1, tone: "pos", note: "typical difference 10,000" }] }, say: "To a formula that adds up differences, age is invisible here. After scaling, both bars have the same length." },
    ],
    bench: "Whether somebody takes a loan depends on age and income together. A new person is judged by the five nearest. The green lines show who they are. Drag the white dot.",
    experiments: [
      { try: "Leave the columns as they are.", set: { how: "none", rich: false, age: 35, pay: 45 }, see: "Income decides 100%. The five “nearest” people have nearly the same income and any age at all. 55% of new people are judged correctly, hardly better than a coin." },
      { try: "Standardise.", set: { how: "standard", rich: false, age: 35, pay: 45 }, see: "Both columns count, and the five are now really near. 87% are right. Nothing changed but the scale." },
      { try: "Add one person who earns 5 million, and scale from 0 to 1.", set: { how: "minmax", rich: true, age: 35, pay: 45 }, see: "The rich person is 1, and everybody else is squeezed between 0 and 0.02. Now age decides nearly alone, and the score falls to 65%." },
      { try: "Keep the rich person, and use the median and quartiles.", set: { how: "robust", rich: true, age: 35, pay: 45 }, see: "86.8%, as if the rich person were not there. The middle half of the column does not notice a single extreme value." },
    ],
    hood: [
      "**1. Split the data first.** The mean and the spread must come from the training rows only.",
      "**2. Choose the kind.** Standardising is the usual one. Take the robust version if there are extreme values, and 0 to 1 if the values have fixed limits, such as pixels.",
      "**3. Learn the numbers** (mean and spread) for each column from the training rows.",
      "**4. Apply them** to the training, validation and test rows, and later to every new case. Never compute them again on new data.",
      "**5. Save them with the model.** They are part of it. A model without its scaling gives nonsense.",
      "**Who needs it?** Everything that measures distances (nearest neighbours, k-means, support vector machines, PCA), everything that is trained by gradient descent, and everything with a penalty on weights. Trees, forests and boosting do not.",
    ],
    maths: [
      { say: "Standardising:", tex: "z = \\frac{x-\\mu}{\\sigma}", where: [["\\mu", "the mean of the column, from the training rows"], ["\\sigma", "its standard deviation, from the training rows"], ["z", "the new value. 2 means “two usual steps above the mean”"]] },
      { say: "Min-max scaling to the range from 0 to 1:", tex: "x' = \\frac{x-\\min}{\\max-\\min}" },
      { say: "Robust scaling:", tex: "x' = \\frac{x-\\text{median}}{Q_3-Q_1}", where: [["Q_1, Q_3", "the quartiles: a quarter of the values lies below $Q_1$, and a quarter above $Q_3$"]] },
      { say: "Ana and Ben after standardising:", tex: "\\sqrt{\\Big(\\frac{35}{15}\\Big)^2 + \\Big(\\frac{500}{10\\,000}\\Big)^2} = \\sqrt{2.33^2+0.05^2} = 2.33" },
    ],
    code: "import numpy as np\nfrom sklearn.preprocessing import MinMaxScaler, RobustScaler, StandardScaler\n\ntrain = np.array([[25, 50_000], [60, 50_500], [26, 52_000], [45, 71_000]])\nnew   = np.array([[30, 55_000]])\n\nscaler = StandardScaler().fit(train)      # learns mean and spread, here only\nprint(scaler.transform(train).round(2))\nprint(scaler.transform(new).round(2))     # the same numbers are used again",
    detail: {
      use: ["Before nearest neighbours, clustering, PCA, support vector machines and networks.", "Before any penalty on weights, such as ridge or lasso.", "When you want to compare the weights of a linear model."],
      avoid: ["Trees and forests. It does no harm there, but no good either.", "Columns with only 0 and 1. They are fine as they are.", "Columns that share a unit and whose differences matter, such as the pixels of one picture. Scale them all in the same way."],
      mistakes: [
        { see: "The model was good in tests and gives nonsense in the app.", fix: "The app forgot the scaling, or scales with other numbers. Save scaler and model together as one pipeline." },
        { see: "Nearly all values lie between 0 and 0.01.", fix: "One extreme value stretched the range. Use robust scaling, or take the logarithm first." },
        { see: "A column with the same value everywhere gives NaN.", fix: "Its spread is 0, and you divide by it. Drop the column." },
      ],
      compare: { head: ["Method", "Result", "With one extreme value", "Good for"], rows: [["Standardising", "mean 0, spread 1", "somewhat disturbed", "the usual case"], ["Min-max", "from 0 to 1", "ruined", "fixed limits, pixels"], ["Robust", "median 0", "hardly disturbed", "incomes, prices, errors in the data"]] },
    },
    practice: ["Deep networks scale not only their inputs but also the values between the layers, with batch or layer normalization. The reason is the same: if some numbers are far larger than others, training becomes slow and unstable."],
    quiz: [
      { q: "Which model does not care whether income is given in rupees or in thousands?", options: ["K-nearest neighbours", "A decision tree", "K-means"], answer: 1, why: "It only compares each value with a limit, and the limit moves along with the unit. The other two measure distances." },
      { q: "A new customer arrives. With which mean do you scale the income?", options: ["The mean from the training data", "The mean of today's customers", "The mean of all customers ever seen"], answer: 0, why: "The model learned with those numbers. With other ones, the same income would mean something else." },
    ],
    deeper: ["**Scaling is not the same as making values bell-shaped.** Standardising shifts and stretches, but a lopsided column stays lopsided. For that, take the logarithm or a quantile transformation.", "**Scaling a row** is something different again: dividing each row by its length, so that only the direction counts. It is common for texts and embeddings."],
  },
  {
    slug: "encoding-categories", title: "Encoding categories: one-hot and target encoding", chapter, minutes: 10, also: ["one-hot encoding", "categorical features", "target encoding", "ordinal encoding", "label encoding", "dummy variables", "high cardinality", "hashing trick", "mean encoding"],
    summary: "Turn words such as city names into numbers without inventing an order.",
    idea: {
      what: "Encoding means writing a category, such as a city, as numbers. In **one-hot encoding**, each city gets a column of its own with a 1 or a 0. In **target encoding**, the city is replaced by the average result that was seen there.",
      problem: "Models calculate with numbers, and “Kochi” is not a number. If you simply count through, Delhi = 1, Pune = 2, Kochi = 3, the model believes that Kochi is three times Delhi, and that Pune lies in between. That is an invented order, and it learns nonsense from it.",
      example: {
        say: "Four orders from three cities. Here are both ways to write the city down. The average order in Delhi is (40 + 60) ÷ 2 = 50.",
        table: { head: ["City", "Order", "Delhi?", "Pune?", "Kochi?", "Average of the city"], rows: [["Delhi", "40", "1", "0", "0", "50"], ["Pune", "90", "0", "1", "0", "90"], ["Kochi", "30", "0", "0", "1", "30"], ["Delhi", "60", "1", "0", "0", "50"]] },
        then: "One-hot needs three columns, but every city gets a weight of its own. The average needs a single column. But look at Pune: its 90 is the one order itself. The model could read the answer from the feature. This is why target encoding needs care.",
      },
      words: [
        { term: "Category", means: "a value without a size, such as a city, a colour or a brand." },
        { term: "One-hot encoding", means: "one column for each possible value. Exactly one of them is 1." },
        { term: "Target encoding", means: "replace the category by the average answer for it." },
        { term: "High cardinality", means: "a column with very many different values, such as postcodes." },
      ],
    },
    intuition: ["Numbers on football shirts are names, not amounts. Player 10 is not twice player 5. To describe a team, you ask for each player “is this one on the field?”, yes or no. That is one-hot. Or you describe each player by the average number of goals. That is target encoding, and it is unfair to somebody who has played only once."],
    picture: [
      { d: { kind: "tokens", rows: [{ name: "as a number", items: [{ t: "Kochi = 3", tone: "neg" }] }, { name: "one-hot", items: [{ t: "Delhi 0" }, { t: "Pune 0" }, { t: "Kochi 1", tone: "pos" }, { t: "Surat 0" }] }, { name: "average", items: [{ t: "30", tone: "goal" }] }] }, say: "Three ways to write the same city. The first one invents an order. The second is exact and wide. The third is short and has to be made with care." },
    ],
    bench: "400 orders from many towns. Each town has its usual amount, marked in lime, and single orders scatter around it by 20. The bars show what the model answers for each town.",
    experiments: [
      { try: "Write the towns as numbers.", set: { how: "number", towns: 20, extra: 5 }, see: "The model can only draw a straight line through the towns. The bars do not follow the lime marks, and the miss on new orders is 22.2." },
      { try: "Give each of the 20 towns its own column.", set: { how: "onehot", towns: 20, extra: 5 }, see: "The bars meet the marks, and the miss falls to 19.7. That is as good as it gets, because single orders scatter by about 20." },
      { try: "Now take 200 towns.", set: { how: "onehot", towns: 200, extra: 5 }, see: "Many towns have only one or two orders, and their columns learn those by heart. The miss on known orders is 15.2, on new ones 24.2. This is overfitting." },
      { try: "Use the average, mixed with five imaginary ordinary orders per town.", set: { how: "average", towns: 200, extra: 5 }, see: "The miss on new orders falls to 21.0, with one column instead of 200. Small towns stay near the overall mean until there is enough evidence." },
    ],
    hood: [
      "**1. Is there a real order?** Small, medium, large can be 1, 2, 3 (ordinal encoding). Cities cannot.",
      "**2. How many values are there?** Up to about 30: one-hot.",
      "**3. More than that?** Join the rare ones into “other”, or use target encoding, or an embedding in a network.",
      "**4. For target encoding, smooth.** Mix the average of the category with the overall average, more strongly the fewer rows it has.",
      "**5. And do not let a row see its own answer.** Work out the averages for each fold from the other folds, as in cross-validation.",
      "**6. Plan for the unknown.** A new city will turn up. One-hot gives it zeros everywhere, and target encoding the overall average.",
      "**What it costs.** One-hot with 40,000 postcodes makes 40,000 columns. Stored as “which column is 1” (a sparse table) this is fine for linear models, but hard on trees and distances.",
    ],
    maths: [
      { say: "One-hot for a category with $K$ values:", tex: "\\text{Kochi} \\to [0,\\,0,\\,1]", where: [["K", "the number of different values, here 3"]] },
      { say: "Target encoding with smoothing:", tex: "\\text{code}(c) = \\frac{n_c\\,\\bar y_c + m\\,\\bar y}{n_c + m}", where: [["n_c", "the number of rows with category $c$"], ["\\bar y_c", "the average answer in this category"], ["\\bar y", "the average over all rows"], ["m", "how many imaginary average rows are mixed in"]] },
      { say: "Pune in the example, with one order of 90, an overall average of 55 and $m = 4$:", tex: "\\frac{1 \\times 90 + 4 \\times 55}{1+4} = 62" },
    ],
    code: "import pandas as pd\nfrom sklearn.preprocessing import OneHotEncoder, TargetEncoder\n\nX = pd.DataFrame({\"city\": [\"Delhi\", \"Pune\", \"Kochi\", \"Delhi\"] * 5})\ny = [40, 90, 30, 60] * 5\n\nOneHotEncoder(handle_unknown=\"ignore\", sparse_output=False).fit_transform(X)[:2]\n\n# Smooths, and works fold by fold, so that no row sees its own answer\nTargetEncoder(target_type=\"continuous\").fit_transform(X, y)[:2]",
    detail: {
      use: ["One-hot: few different values. It is exact and easy to explain.", "Target encoding: many values, and a table for trees or a linear model.", "Embeddings: very many values, and a neural network."],
      avoid: ["Counting through (1, 2, 3) for categories without an order, except with trees that treat the column as a category.", "One-hot for identity numbers. A column that is 1 for a single customer teaches nothing.", "Target encoding without smoothing and folds."],
      mistakes: [
        { see: "The target-encoded column is by far the most important one, and new data disappoints.", fix: "Rows saw their own answers. Compute the averages fold by fold." },
        { see: "The model crashes on a new city.", fix: "The encoder does not know it. Tell it to ignore unknown values." },
        { see: "The same city appears as “Delhi”, “delhi” and “New Delhi”.", fix: "Clean the names before you encode. Otherwise they become three cities." },
      ],
      compare: { head: ["Method", "Columns", "Risk", "Good for"], rows: [["Ordinal (1, 2, 3)", "1", "an invented order", "small, medium, large"], ["One-hot", "one per value", "very wide", "up to about 30 values"], ["Target encoding", "1", "leakage", "many values"], ["Embedding", "a few, learned", "needs much data", "networks, words, users"]] },
    },
    practice: ["Libraries for boosted trees handle categories themselves. CatBoost is named after them: it uses target averages from earlier rows only, so that no row sees its own answer. In language models each word is a category with 100,000 possible values, and the embedding is what replaces one-hot there."],
    quiz: [
      { q: "Which column may be written as 1, 2, 3?", options: ["Country, coded in alphabetical order", "Size: small, medium, large", "Brand, coded by how common it is"], answer: 1, why: "It has a natural order. Whether the steps are equally large is another question, but the order is real." },
      { q: "A town has a single order of 500, and the overall average is 50. What should target encoding say?", options: ["500, the town's only order", "Much closer to 50", "Exactly 50, the overall average"], answer: 1, why: "One order is weak evidence. Smoothing keeps the town near the average until there are more." },
    ],
    deeper: ["**For linear models, one column is redundant.** If a city is not Delhi, Pune or Kochi, it must be Surat. With a constant in the model, people leave one column out (dummy coding), or use a penalty, which makes this unnecessary.", "**The hashing trick** sends each value to one of, say, 1,000 columns by a fixed rule. It needs no list of the values and accepts that some share a column. It suits streams with ever new values."],
  },
  {
    slug: "missing-values", title: "Missing values", chapter, minutes: 10, also: ["imputation", "missing data", "mcar", "mar", "mnar", "nan", "null", "multiple imputation", "missing indicator"],
    summary: "What to do with empty cells, and why it matters how they became empty.",
    idea: {
      what: "A missing value is an empty cell in your data. Most models cannot calculate with an empty cell, so you have to drop the row or fill in a guess. Filling in is called **imputation**. Which one is right depends on why the value is missing.",
      problem: "A survey asks for the income, and 40% leave it empty. Dropping them loses nearly half of the data. Filling in the average sounds harmless. But if people with high incomes refuse to answer, the average of the others is far too low, and so is every guess you make with it.",
      example: {
        say: "Ana earns 30, Ben 40, Chitra 50 (in thousands), and Dev did not answer. The mean of the known values is 40. Look at what happens in two possible worlds.",
        table: { head: ["Dev really earns", "True mean", "Mean after dropping Dev", "Mean after filling in 40"], rows: [["40 (forgot to answer)", "40", "40", "40"], ["80 (did not want to say)", "50", "40", "40"]] },
        then: "In the first world, both repairs are fine. In the second, both are wrong by 10, and nothing in the table tells you so. The numbers you have look the same in both worlds.",
      },
      words: [
        { term: "Missing completely at random", means: "gaps by pure chance, such as a spilled coffee. Harmless, only fewer data." },
        { term: "Missing at random", means: "a misleading name: the gap depends on something else that you do know, such as age. It can be repaired with that." },
        { term: "Missing not at random", means: "the gap depends on the missing value itself, such as a high income. It cannot be repaired from the data alone." },
        { term: "Flag (indicator)", means: "an extra column that says whether the value was missing." },
      ],
    },
    intuition: ["A teacher collects homework, and three sheets are missing. If they were lost on the bus, the others still show how the class is doing. If those three pupils kept quiet because they could not do it, the pile you hold looks better than the class is. The empty place in the pile is itself a message."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Empty cell" }, { t: "Why?", s: "chance, something known, or the value itself", tone: "neg" }, { t: "Repair", s: "drop, fill or predict", tone: "pos" }, { t: "Mark it", s: "a column “was missing”", tone: "goal" }] }, say: "The second box is a question for people, not for a program. Ask those who collected the data." },
    ],
    bench: "300 people with age and income. Older people earn more. Some incomes were removed: the small grey dots show what they really were, which you would normally not know. Orange dots were filled in.",
    experiments: [
      { try: "Lose 40% by pure chance, and drop those rows.", set: { why: "chance", how: "drop", share: 0.4 }, see: "The mean stays at 35.4, and the truth is 35.5. You have fewer data, but no false picture." },
      { try: "Fill in the mean instead.", set: { why: "chance", how: "mean", share: 0.4 }, see: "The mean is still right. But the orange dots form a flat line: the spread falls from 14.3 to 11.2, and the link between age and income gets weaker." },
      { try: "Now the young answer less often.", set: { why: "age", how: "mean", share: 0.4 }, see: "The mean is 8 too high, because mostly older people are left, and they earn more." },
      { try: "Predict the income from the age.", set: { why: "age", how: "model", share: 0.4 }, see: "Now the mean is off by only 0.8. The reason for the gaps is in the table, so it can be used to repair them." },
      { try: "Finally, the high earners refuse to answer.", set: { why: "itself", how: "model", share: 0.4 }, see: "Even the best repair is 3.3 too low. The reason is hidden in the values that you do not have." },
    ],
    hood: [
      "**1. Find the gaps, also the disguised ones.** −1, 999, “unknown” and 1 January 1970 are often empty cells in costume.",
      "**2. Ask why they are empty.** Compare rows with and without a gap: are they different in age, region or result?",
      "**3. Hardly any gaps, and by chance?** Drop the rows.",
      "**4. Otherwise fill in.** For numbers, the median is a solid start. For categories, use a value of its own, “unknown”.",
      "**5. Add a flag.** An extra column with 1 for “was missing” lets the model learn that the gap itself means something.",
      "**6. If other columns tell you about the value, predict it** from them, for example with nearest neighbours or a small regression.",
      "**7. Learn all of this from the training rows only,** and apply it to the rest.",
      "**Trees can do without.** XGBoost, LightGBM and others learn for each question on which side the empty cells belong.",
    ],
    maths: [
      { say: "Filling in the mean:", tex: "x_i' = \\begin{cases} x_i & \\text{if it is known}\\\\ \\bar x_{\\text{known}} & \\text{if it is missing}\\end{cases}", where: [["\\bar x_{\\text{known}}", "the mean of the known values in the training rows"]] },
      { say: "It leaves the mean as it was, but makes the spread too small. With a share $m$ of gaps by chance:", tex: "\\sigma' = \\sigma\\sqrt{1-m}: \\qquad 14.3\\times\\sqrt{0.6} = 11.1", where: [["\\sigma", "the true standard deviation"], ["m", "the share of missing values, here 40%"]] },
      { say: "The three kinds of gaps, written with probabilities. $M$ stands for “is missing”:", tex: "P(M) \\qquad P(M \\mid \\text{known columns}) \\qquad P(M \\mid \\text{the missing value})", where: [["M", "the event that the value is missing"], ["\\mid", "“depends on”"]] },
    ],
    code: "import numpy as np\nfrom sklearn.impute import KNNImputer, SimpleImputer\n\nX = np.array([[25, 30], [32, 40], [41, 50], [55, np.nan]])   # age, income\n\n# The median, plus a column that says “was missing”\nprint(SimpleImputer(strategy=\"median\", add_indicator=True).fit_transform(X))\n\n# From the two most similar rows\nprint(KNNImputer(n_neighbors=2).fit_transform(X))            # 45 for the gap",
    detail: {
      use: ["Drop rows: few gaps, by chance, and plenty of data.", "Fill in with a flag: the usual start for tables.", "Predict from other columns: they really say something about the missing value."],
      avoid: ["Writing 0 for “unknown”. The model takes it for a real value.", "Dropping a column only because it has gaps. The gaps may be its best information.", "Filling in the answer that you want to predict. Rows without a label are no use for training."],
      mistakes: [
        { see: "The model is excellent, and the most important feature is “was missing”.", fix: "Find out why. Perhaps a test is only ordered for people who are ill. Then the gap leaks the diagnosis." },
        { see: "After filling in, the results look surprisingly certain.", fix: "Guessed values were treated like measured ones. For statistics, use multiple imputation: fill in several times with some randomness and see how far the results differ." },
        { see: "In the app, a column is empty that never was in training.", fix: "Decide beforehand what the program does in this case, and test it." },
      ],
    },
    practice: ["In medicine, the gaps are often the most telling part: nobody orders a rare blood test without a reason. Election polls fight with the third kind of gap, since people who refuse to answer may vote differently from those who do. No formula cures this, only other ways of asking."],
    quiz: [
      { q: "A bathroom scale stops working above 150 kg. What kind of gap is this?", options: ["Pure chance, unrelated to weight", "It depends on the missing value itself", "It depends on the day of the week"], answer: 1, why: "Exactly the high weights are missing. The mean of the rest is too low, whatever you fill in." },
      { q: "Why add a column “was missing”?", options: ["The model can learn that the gap means something", "It makes the filled value correct again", "It lets the model drop those rows later"], answer: 0, why: "The guess stays a guess. But if people with a gap behave differently, the model can now use this." },
    ],
    deeper: ["**Multiple imputation** fills the gaps several times, each time with some randomness, does the whole calculation with each version, and combines the results. The scatter between the versions shows how much the gaps cost you in certainty.", "**You cannot tell from the data alone** whether values are missing by chance or because of themselves. You can only test how much the result would change if the hidden values were, say, 20% higher than you think."],
  },
];
