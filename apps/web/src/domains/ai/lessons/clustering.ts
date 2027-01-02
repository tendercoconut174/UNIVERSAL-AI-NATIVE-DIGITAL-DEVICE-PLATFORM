import type { Lesson } from "../../types.ts";

const chapter = "Clustering (finding groups in data)";

/** One topic, one idea per lesson. The pattern for every chapter: see Idea and Detail in types.ts. */
export const CLUSTERING: Lesson[] = [
  {
    slug: "clustering", title: "What clustering is", chapter, minutes: 10, also: ["cluster analysis", "customer segmentation", "grouping", "similarity", "standardisation"],
    summary: "Sort things into groups by how alike they are, without anyone naming the groups first.",
    idea: {
      what: "Clustering is a way to let a computer sort items into groups, so that items in the same group are alike and items in different groups are not. Each group is called a **cluster**. Nobody tells the computer what the groups are, or that a certain item belongs to a certain one.",
      problem: "A shop has a list of 10,000 customers: how often they come and how much they spend. The owner wants to treat different kinds of customers differently, but nobody has written down which kinds exist. Reading 10,000 rows does not help. Clustering proposes the groups, and the owner then looks at each one and decides what to call it.",
      example: {
        say: "To find out who is alike, we need a number for it. The usual one is **distance**: draw every customer as a point and measure how far apart two points are. Ana comes 2 times a month and spends 1 thousand rupees. Ben: 3 times, 1 thousand. Chitra: 12 times, 6 thousand. Dev: 13 times, 5 thousand.",
        table: { head: ["Pair", "Difference in visits", "Difference in thousands", "Distance"], rows: [["Ana and Ben", "1", "0", "√(1² + 0²) = 1"], ["Chitra and Dev", "1", "1", "√(1² + 1²) = 1.4"], ["Ana and Chitra", "10", "5", "√(10² + 5²) = 11.2"], ["Ben and Dev", "10", "4", "√(10² + 4²) = 10.8"]] },
        then: "Two distances are small and two are large. So the groups are Ana with Ben, and Chitra with Dev. The computer does the same with thousands of customers.",
      },
      words: [
        { term: "Cluster", means: "a group of items that are more like each other than like the rest." },
        { term: "Feature", means: "one thing that you know about every item, such as visits per month. It is a column in the table." },
        { term: "Distance", means: "a number that says how different two items are. Small means alike." },
        { term: "Label", means: "the right answer for an item, written down by somebody. Clustering works without labels." },
      ],
    },
    intuition: ["You empty a box of mixed buttons on a table and start making piles. Nobody told you which piles to make. You could sort by size, by colour or by the number of holes, and each choice gives different piles. Clustering is the same: the piles depend on what you decide to compare."],
    picture: [{ d: { kind: "flow", nodes: [{ t: "A table", s: "one row per customer" }, { t: "Distances", s: "who is like whom", tone: "neg" }, { t: "Groups", s: "group 1, 2, 3", tone: "pos" }, { t: "Names", s: "a person decides what they mean", tone: "goal" }] }, say: "The computer does the middle part. You choose what to compare at the beginning, and you give the groups a meaning at the end." }],
    bench: "Sixty customers of a shop. The colour shows the group that each one was put in.",
    experiments: [
      { try: "Compare customers by visits and money, with both columns on the same scale.", set: { by: "both", scale: true, k: 3, real: true }, see: "Three groups appear: rare visitors with small bills, regulars with small bills, and rare visitors with large bills. All pairs are judged correctly." },
      { try: "Switch off the common scale.", set: { by: "both", scale: false, k: 3, real: true }, see: "The groups become horizontal bands. A difference of 500 rupees now looks 50 times as large as a difference of 10 visits, so visits hardly count at all." },
      { try: "Compare by visits only.", set: { by: "visits", scale: true, k: 3, real: true }, see: "The big spenders on the left are mixed with other rare visitors. They differ in money, and you told the computer not to look at money." },
      { try: "Now take customers who have no groups at all.", set: { by: "both", scale: true, k: 3, real: false }, see: "You still get three groups. They are farther apart than the points inside them, only about twice and not five times. **Clustering always returns groups, whether they exist or not.**" },
    ],
    hood: [
      "**1. Choose the features.** Decide which columns should count. This choice shapes the result more than the method does. Leave out columns that say nothing about your question, such as a customer number.",
      "**2. Bring them to the same scale.** Subtract the average of each column and divide by its spread. Afterwards every column is centred at 0 and varies by about 1. Without this step, the column with the largest numbers decides alone.",
      "**3. Choose a distance.** For ordinary measurements, take the straight line between two points, called the Euclidean distance. For texts or anything described by long lists of numbers, compare the directions instead (cosine similarity).",
      "**4. Run a method.** The next lessons show four: k-means, hierarchical clustering, DBSCAN and Gaussian mixtures. They differ in what they regard as a group.",
      "**5. Look at the result.** For each group, take the average of every feature and read some real examples. If you cannot describe a group in one sentence, it may not be a real one.",
    ],
    maths: [
      { say: "The straight-line distance between two items. Take the difference in every feature, square it, add up, and take the root:", tex: "d(\\mathbf{x}, \\mathbf{y}) = \\sqrt{\\sum_{j}(x_j - y_j)^2}", where: [["\\mathbf{x}, \\mathbf{y}", "two items, each a list of numbers"], ["x_j", "feature number $j$ of the first item"], ["\\sum_j", "add up over all features"]] },
      { say: "Bringing a feature to the common scale:", tex: "z = \\frac{x - \\mu}{\\sigma}", where: [["\\mu", "the average of the column"], ["\\sigma", "its standard deviation, the usual distance from that average"], ["z", "the new value: 2 means “two usual steps above average”"]] },
    ],
    code: "import numpy as np\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.cluster import KMeans\n\nX = np.array([[2, 1000], [3, 1000], [12, 6000], [13, 5000]])  # visits, rupees\nX = StandardScaler().fit_transform(X)      # same scale for both columns\ngroup = KMeans(n_clusters=2, n_init=10).fit_predict(X)\nprint(group)                               # Ana and Ben share one number, Chitra and Dev the other",
    detail: {
      use: ["You have many items and no labels, and want to know which kinds exist.", "You want a first look at new data before you plan anything else.", "You want to treat items in bulk: one offer per customer group, one answer per kind of question."],
      avoid: ["You already have labels for what you want to know. Then train a classifier, which learns your question instead of guessing one.", "You need one correct answer. Two people with different features get different groups, and both can be right.", "Hardly any items: with 20 rows, look at them yourself."],
      mistakes: [
        { see: "All groups differ in one column only.", fix: "That column has the largest numbers and drowns the others. Bring all columns to the same scale." },
        { see: "Groups look convincing, but nobody can use them.", fix: "The features do not fit the question. If you want to know who may leave, weekday of birth will not help. Choose the columns with somebody who knows the business." },
        { see: "You run it again on new data and the groups are quite different.", fix: "There may be no real groups. Cluster two random halves of the data separately. If they disagree, do not build on the result." },
      ],
    },
    practice: ["Music services group listeners to propose playlists. Support teams group thousands of messages to see which complaints come up most. Biologists group cells by which genes are active, and have found new types of cells this way. In each case a person checks and names the groups afterwards."],
    quiz: [
      { q: "You cluster people by age (20 to 80) and income in rupees (200,000 to 2,000,000), without changing the scale. What happens?", options: ["Both count about equally here", "Income decides almost alone", "Age decides almost alone"], answer: 1, why: "A difference of 100,000 rupees swamps a difference of 40 years. Bring both to the same scale first." },
      { q: "A program returns four clusters. What do you know for certain?", options: ["The data contains four natural groups", "The program was asked for groups and returned some", "The groups are equally sized and well separated"], answer: 1, why: "It returns groups even for random points. Whether they are real has to be checked." },
    ],
    deeper: [
      "**Categories need care.** Cities have no order, so numbering them 1, 2, 3 would claim that city 1 is closer to city 2 than to city 3. Give each city a column of its own with 0 or 1, or use a distance made for mixed tables, such as the Gower distance.",
      "**Many features weaken distances.** With hundreds of columns, all points tend to be about equally far apart, and “near” loses its meaning. It is called the curse of dimensionality. Reduce the number of columns first, for example with PCA, which has a lesson of its own.",
    ],
  },
  {
    slug: "k-means", title: "K-means clustering", chapter, minutes: 12, also: ["centroids", "vector quantization", "codebook", "k-means++", "lloyd's algorithm", "mini-batch k-means", "k-medoids"],
    summary: "Split data into a number of groups that you choose.",
    idea: {
      what: "K-means is a method that sorts data into groups of similar items. You choose how many groups you want, and that number is called **k**. It finds the groups by itself, without anyone labelling the data first.",
      problem: "A shop has 10,000 customers and wants to send three different offers. Nobody has marked who belongs together. With k = 3, k-means puts customers with similar habits into the same group.",
      example: {
        say: "Six customers visit 1, 2, 3, 10, 11 and 12 times a month. We want 2 groups. Each group gets a centre, and we simply start with the centres at 2 and 3. Then we repeat two steps: every customer joins the nearest centre, and every centre moves to the average of its customers.",
        table: { head: ["Round", "Centres", "Group A", "Group B", "New centres"], rows: [["1", "2 and 3", "1, 2", "3, 10, 11, 12", "1.5 and 9"], ["2", "1.5 and 9", "1, 2, 3", "10, 11, 12", "2 and 11"], ["3", "2 and 11", "1, 2, 3", "10, 11, 12", "no change"]] },
        then: "Customer 3 moved to group A in round 2, because 3 is closer to 1.5 than to 9. In round 3 the centres stay where they are, so we stop. The result is one group of rare visitors and one of regulars.",
      },
      words: [
        { term: "k", means: "the number of groups. You choose it." },
        { term: "Centre (centroid)", means: "the average of all items in a group. It need not be a real item." },
        { term: "Assign", means: "put every item into the group with the nearest centre." },
        { term: "Update", means: "move every centre to the average of its items." },
      ],
    },
    intuition: ["Five ice-cream vans park on a beach. Everyone walks to the nearest van. Each van then moves to the middle of its customers. Now some people are closer to a different van, so they switch. Repeat until no van moves. The vans are the centres, and the people around one van are a group."],
    picture: [{ d: { kind: "flow", nodes: [{ t: "Place k centres" }, { t: "Assign", s: "every point joins the nearest", tone: "neg" }, { t: "Update", s: "every centre moves to the middle", tone: "pos" }, { t: "Settled", tone: "goal" }], back: "repeat until nothing moves" }, say: "Both steps can only bring points closer to their centres. So it cannot go round in circles, and it always comes to rest." }],
    bench: "150 points and k centres, drawn as crosses. The shaded areas show which centre is nearest. Step through it slowly the first time.",
    experiments: [
      { try: "Go one step at a time.", set: { k: 5, seed: 1, playing: false }, see: "Points take the colour of the nearest centre, then the centres move. Then again. Most of the improvement comes in the first two or three rounds." },
      { try: "Try other starting positions with the same k.", set: { k: 5, seed: 4, playing: true }, see: "Some starts end in a poor arrangement, with two centres in one crowd and one centre shared by two crowds. It is a **local minimum**: no single step improves it, although a better arrangement exists. The remedy is simple: start several times and keep the best." },
      { try: "Ask for two groups where there are five.", set: { k: 2, seed: 1, playing: true }, see: "It gives you two without complaint. It never tells you that your k was wrong. The next lesson is about choosing it." },
    ],
    hood: [
      "**1. Start.** Pick k points of the data as the first centres. Purely random points can lie close together, so most programs use **k-means++**: the first centre is random, and each further one is likely to be far from those already chosen.",
      "**2. Assign.** For every point, work out the distance to all k centres and take the nearest.",
      "**3. Update.** For every group, average its points, feature by feature. That average is the new centre.",
      "**4. Repeat** steps 2 and 3 until no point changes its group. This often takes 10 to 30 rounds.",
      "**5. Start again** from other positions, about 10 times, and keep the run in which the points are closest to their centres.",
      "**The cost.** One round compares every point with every centre. A million points, 10 groups and 20 features make 200 million small calculations, which a laptop does in about a second. That speed is a main reason for its popularity.",
    ],
    maths: [
      { say: "The number that k-means makes small is the squared distance of every point to its own centre, added up. It is called **inertia**:", tex: "J = \\sum_i \\lVert \\mathbf{x}_i - \\boldsymbol\\mu_{c(i)}\\rVert^2", where: [["\\mathbf{x}_i", "point number $i$"], ["c(i)", "the group that this point is in"], ["\\boldsymbol\\mu_{c(i)}", "the centre of that group"], ["\\lVert\\cdot\\rVert^2", "the squared distance"]] },
      { say: "The assign step chooses the nearest centre. With fixed centres, no other choice gives a smaller $J$:", tex: "c(i) = \\arg\\min_k \\lVert\\mathbf{x}_i-\\boldsymbol\\mu_k\\rVert", where: [["\\arg\\min_k", "“the $k$ for which this is smallest”"]] },
      { say: "The update step takes the average. With fixed groups, the average is the point with the smallest total squared distance to all of them:", tex: "\\boldsymbol\\mu_k = \\frac{1}{n_k}\\sum_{i:\\,c(i)=k} \\mathbf{x}_i", where: [["n_k", "how many points are in group $k$"]] },
      { say: "In the example, the final groups 1, 2, 3 and 10, 11, 12 have the centres 2 and 11:", tex: "J = (1 + 0 + 1) + (1 + 0 + 1) = 4" },
    ],
    code: "import numpy as np\n\ndef kmeans(X, k, rounds=100, seed=0):\n    rng = np.random.default_rng(seed)\n    centres = X[rng.choice(len(X), k, replace=False)]\n    for _ in range(rounds):\n        d = np.linalg.norm(X[:, None] - centres[None], axis=2)   # every point to every centre\n        group = d.argmin(axis=1)                                 # assign\n        new = np.array([X[group == j].mean(axis=0) if (group == j).any() else centres[j] for j in range(k)])\n        if np.allclose(new, centres):                            # nothing moved\n            break\n        centres = new                                            # update\n    return group, centres\n\n# The same from a library, with ten starts:\n# KMeans(n_clusters=3, n_init=10).fit(X).labels_",
    detail: {
      use: ["The groups are compact and roughly round, and of similar size.", "You know about how many groups you want, or can try a few numbers.", "There is a lot of data. Few methods are as fast."],
      avoid: ["Groups are long, curved or one inside the other. K-means cuts space with straight borders. DBSCAN, later in this chapter, follows shapes.", "There are many strays. Every point must join a group, and a few far-away ones drag the average with them.", "The features are categories such as colours or cities. An average of “red” and “blue” means nothing."],
      mistakes: [
        { see: "Two runs give different groups.", fix: "They began at different places. Use k-means++ and at least 10 starts, and set the random seed so that others get your result." },
        { see: "One huge crowd was split, while two small ones share a centre.", fix: "K-means prefers groups of similar size, since splitting the big crowd saves the most distance. Try a Gaussian mixture, or more groups that you merge by hand." },
        { see: "One group contains just one or two points.", fix: "Those are probably strays that caught a centre. Look at them, remove them if they are errors, and run it again." },
      ],
    },
    practice: ["Reduce a photo to 16 colours: cluster its pixels with k = 16 and replace each pixel by its centre. You have compressed the photo. The same trick shrinks vector databases, which store the number of the nearest centre in place of the full vector. Audio and image models use it to turn sound and pictures into a limited set of “words”."],
    quiz: [
      { q: "Data forms a small ring inside a large ring. Will k-means with k = 2 separate them?", options: ["Yes, two centres can follow the two rings", "No, it will cut through both rings", "Yes, if the rings are far enough apart"], answer: 1, why: "It splits space with straight borders halfway between centres. Both rings have the same middle." },
      { q: "Does J always fall when you increase k?", options: ["Yes, down to zero with one centre per point", "No, J rises again once k passes the true number", "No, J is smallest at k = 2 for any data"], answer: 0, why: "That is why J alone cannot choose k for you." },
    ],
    deeper: [
      "**K-medoids** uses a real item as the middle of each group, the one with the smallest total distance to the others. It is slower, but strays pull it less, and it works with any distance.",
      "**Mini-batch k-means** updates the centres from a small random sample each round. It is much faster on millions of rows and only slightly less exact.",
      "Finding the truly best arrangement is a hard problem: nobody knows a method that is always fast. K-means settles for a good one, which is why the start matters.",
    ],
  },
  {
    slug: "choosing-k", title: "Choosing k: elbow and silhouette", chapter, minutes: 11, also: ["elbow method", "silhouette score", "number of clusters", "inertia", "gap statistic", "davies-bouldin"],
    summary: "Two ways to decide how many groups your data really has.",
    idea: {
      what: "Choosing k means deciding how many groups k-means should make. Two common helpers are the **elbow method**, which looks for the point where more groups stop paying off, and the **silhouette score**, which measures how clearly the groups are separated.",
      problem: "K-means does what you ask. Ask for 3 groups and you get 3, even if the data has 5 or none. With two features you can draw the points and count. With twenty you cannot, so you need a number that tells you which k fits.",
      example: {
        say: "The six customers from the last lesson visit 1, 2, 3, 10, 11 and 12 times a month. We run k-means with 1, 2 and 3 groups. For each we note the total squared distance to the centres (smaller is tighter) and the average silhouette (closer to 1 is clearer).",
        table: { head: ["k", "Groups", "Total squared distance", "Silhouette"], rows: [["1", "all six", "125.5", "–"], ["2", "1, 2, 3 and 10, 11, 12", "4", "0.85"], ["3", "1, 2, 3 and 10, 11 and 12", "2.5", "0.50"]] },
        then: "From 1 to 2 groups the distance collapses from 125.5 to 4. From 2 to 3 it saves only 1.5 more. That is the elbow, at k = 2. The silhouette is also highest there, so both say: two groups.",
      },
      words: [
        { term: "Total squared distance (inertia)", means: "square the distance of every point to its centre, and add up. It always falls when k grows." },
        { term: "Elbow", means: "the bend in the curve of that number, after which it falls only slowly." },
        { term: "Silhouette of a point", means: "how much closer it is to its own group than to the next one. 1 is perfect, 0 is on the border, below 0 means it probably sits in the wrong group." },
        { term: "Silhouette score", means: "the average over all points." },
      ],
    },
    intuition: ["You rent boxes to tidy a room. With one box, everything is a jumble. The second and third box help a lot. The tenth box saves you almost nothing, because you are already splitting things that belong together. The elbow is the moment when another box is no longer worth the rent."],
    picture: [
      { d: { kind: "bars", items: [{ t: "k = 1", v: 125.5, tone: "neg" }, { t: "k = 2", v: 4, tone: "goal" }, { t: "k = 3", v: 2.5, tone: "neg" }, { t: "k = 4", v: 1, tone: "neg" }] }, say: "Total squared distance for the six customers. After k = 2 there is nearly nothing left to save." },
    ],
    bench: "Above, the points with the k you chose. Below left, the total distance for every k. Below right, the silhouette score.",
    experiments: [
      { try: "Start with k = 2 for four crowds.", set: { groups: 4, spread: 0.12, k: 2 }, see: "The left curve still falls steeply after 2, and the silhouette score climbs. Both say: more groups." },
      { try: "Go to k = 4.", set: { groups: 4, spread: 0.12, k: 4 }, see: "The left curve bends here, and the silhouette score is at its highest, 0.74. This is the clear case." },
      { try: "Go on to k = 7.", set: { groups: 4, spread: 0.12, k: 7 }, see: "The total distance is even smaller, but the silhouette score has dropped to 0.48. Real crowds are being cut in pieces." },
      { try: "Now let the crowds run into each other.", set: { groups: 4, spread: 0.33, k: 4 }, see: "The bend is gone, and the silhouette score is best at 3, not at the true 4. All scores are below 0.5. The honest answer is that this data has no clear number of groups." },
    ],
    hood: [
      "**1. Run k-means for a range of k**, for example 2 to 10, with several starts for each.",
      "**2. Elbow.** Draw the total squared distance against k. It falls from left to right. Look for the bend: before it, each new group separates real crowds. After it, new groups only cut crowds in pieces.",
      "**3. Silhouette.** For each point, work out $a$, its average distance to its own group, and $b$, its average distance to the nearest other group. Compare the two, and average over all points. Choose the k with the highest score.",
      "**4. Compare.** If both agree, you have a good candidate. If not, look at the groups for both values and ask which ones you can describe.",
      "**5. Ask what it is for.** If the shop can only print four different offers, then k is at most 4, whatever the curve says.",
    ],
    maths: [
      { say: "The silhouette of one point:", tex: "s = \\frac{b - a}{\\max(a, b)}", where: [["a", "average distance to the other points of its own group"], ["b", "average distance to the points of the nearest other group"], ["\\max(a,b)", "the larger of the two. It keeps $s$ between −1 and 1"]] },
      { say: "For the customer with 3 visits, the own group is 1 and 2, and the other group is 10, 11 and 12:", tex: "a = \\frac{2+1}{2} = 1.5 \\qquad b = \\frac{7+8+9}{3} = 8 \\qquad s = \\frac{8-1.5}{8} = 0.81" },
    ],
    code: "from sklearn.cluster import KMeans\nfrom sklearn.metrics import silhouette_score\n\nfor k in range(2, 11):\n    model = KMeans(n_clusters=k, n_init=10, random_state=0).fit(X)\n    print(k, round(model.inertia_, 1), round(silhouette_score(X, model.labels_), 2))",
    detail: {
      use: ["You use a method that needs the number of groups, such as k-means or a Gaussian mixture.", "You want to compare two results on the same data.", "You want to know whether there are clear groups at all: a best score below about 0.25 is a warning."],
      avoid: ["Groups with odd shapes. Both measures reward round, compact groups, so a correct ring can score badly.", "Comparing data sets with each other. The scores depend on the features and on their scale.", "A known purpose already fixes the number."],
      mistakes: [
        { see: "You choose the k with the smallest total distance.", fix: "That is always the largest k. The number falls to zero when every point has a group of its own. Look for the bend, not for the minimum." },
        { see: "The curve has no visible bend.", fix: "This is common. Use the silhouette, and accept that there may be no clear groups." },
        { see: "The silhouette takes for ever.", fix: "It compares every point with every other point. Work it out on a random sample of some thousand points." },
      ],
    },
    practice: ["Real data seldom shows a perfect bend. Teams usually shortlist two or three values of k, print the averages and some examples of each group, and let the people who will use the groups choose. A slightly worse score with groups that everybody understands is the better result."],
    quiz: [
      { q: "The total squared distance for k = 1 to 5 is 900, 420, 130, 115, 104. Where is the elbow?", options: ["k = 2", "k = 3", "k = 5"], answer: 1, why: "Up to 3, each step saves hundreds. After that it saves about 15 and 11." },
      { q: "A point has a silhouette of −0.4. What does it mean?", options: ["It is in the middle of its group, far from others", "It is closer to another group than to its own", "It is noise and belongs to no group at all"], answer: 1, why: "A negative value means b is smaller than a: on average, the next group is nearer." },
    ],
    deeper: [
      "**Gap statistic.** It compares your curve with that of random points without groups. The best k is where yours is furthest below. It can also answer “there are no groups”, which elbow and silhouette (from k = 2) cannot.",
      "**Stability.** Cluster several random samples of the data. With a good k, the same points end up together each time.",
      "**With some labels.** If you know the truth for a part of the data, measure the agreement directly, for example with the adjusted Rand index: it asks for every pair of points whether both divisions treat it alike, and subtracts what luck would give.",
    ],
  },
  {
    slug: "hierarchical-clustering", title: "Hierarchical clustering", chapter, minutes: 11, also: ["agglomerative clustering", "dendrogram", "linkage", "single linkage", "complete linkage", "average linkage", "ward"],
    summary: "Build a family tree of groups, then choose how many you want.",
    idea: {
      what: "Hierarchical clustering is a method that builds groups step by step: it joins the two closest items, then the next two closest, until everything is one group. The result is a tree of groups inside groups, called a **dendrogram**. You decide afterwards where to cut it.",
      problem: "Sometimes one division is not enough. A biologist wants to see that wolves and dogs are close, that both are related to foxes, and that all three are far from cats. K-means gives one flat list of groups for one k. A tree shows all levels at once, and you need not choose the number of groups first.",
      example: {
        say: "Five shops lie along a road at kilometre 1, 2, 6, 7.5 and 15. At first each shop is a group of its own. In every round we join the two groups with the smallest gap between them, measured between their nearest members.",
        table: { head: ["Round", "Joined", "Gap", "Groups afterwards"], rows: [["1", "1 and 2", "1 km", "{1, 2} {6} {7.5} {15}"], ["2", "6 and 7.5", "1.5 km", "{1, 2} {6, 7.5} {15}"], ["3", "{1, 2} and {6, 7.5}", "4 km", "{1, 2, 6, 7.5} {15}"], ["4", "the rest", "7.5 km", "all five"]] },
        then: "The gaps grow: 1, 1.5, 4, 7.5. If you stop before gaps larger than 2 km, you get three groups. If you allow 5 km, you get two. One calculation answers both questions.",
      },
      words: [
        { term: "Merge", means: "joining two groups into one." },
        { term: "Dendrogram", means: "the drawing of all merges as a tree. The higher two branches meet, the more different they are." },
        { term: "Cut", means: "a horizontal line through the tree. The branches just below it are your groups." },
        { term: "Linkage", means: "the rule for the distance between two groups that have several members each." },
      ],
    },
    intuition: ["Think of a family tree. Brothers and sisters meet one level up, cousins two levels up, and distant relatives much higher. Cut the tree low and you get small families. Cut it high and you get a few large clans. The tree itself stays the same."],
    picture: [{ d: { kind: "flow", nodes: [{ t: "Every point alone", s: "n groups" }, { t: "Join the closest two", tone: "neg" }, { t: "One big group", s: "the tree is complete", tone: "pos" }, { t: "Cut", s: "at the height you like", tone: "goal" }], back: "join again until one group is left" }, say: "With n points there are always n − 1 merges." }],
    bench: "33 points above, and the tree of all merges below. The dashed line is the cut. Everything joined below it is one group.",
    experiments: [
      { try: "Cut the tree at 0.6.", set: { form: "crowds", linkage: "average", cut: 0.6 }, see: "Three groups, and a lot of empty space above and below the line. The next merge comes only at 0.97. A long empty stretch means that the groups are clearly apart." },
      { try: "Lower the cut to 0.2.", set: { form: "crowds", linkage: "average", cut: 0.2 }, see: "The crowds fall apart into small families. You did not calculate anything new, you only cut lower." },
      { try: "Two crowds with a thin bridge, and the distance of the nearest pair.", set: { form: "bridge", linkage: "single", cut: 0.165 }, see: "One group of 32 and one single stray point. The nearest-pair rule walks across the bridge from point to point. It is called **chaining**." },
      { try: "The same points with the average distance.", set: { form: "bridge", linkage: "average", cut: 0.85 }, see: "Two groups of 17 and 16, as you would draw them. A few points in between no longer decide, since all pairs count." },
    ],
    hood: [
      "**1. Start** with every point as its own group.",
      "**2. Measure** the distance between every two groups. The **linkage** says how. Single linkage takes the nearest pair of members, complete linkage the farthest pair, average linkage the average over all pairs. Ward linkage asks how much the total squared distance would grow if the two were joined.",
      "**3. Join** the two groups with the smallest distance, and write down the height at which it happened.",
      "**4. Repeat** until one group is left.",
      "**5. Cut.** Choose a height or a number of groups. A good place is the longest stretch without a merge.",
      "**The cost.** All pairs have to be compared. 1,000 points have about half a million pairs, 100,000 points have 5 billion. Beyond some ten thousand points it becomes too slow and needs too much memory.",
    ],
    maths: [
      { say: "Three rules for the distance between group $A$ and group $B$:", tex: "\\begin{aligned} \\text{single:}\\;& \\min_{a \\in A,\\, b \\in B} d(a,b) \\\\ \\text{complete:}\\;& \\max_{a \\in A,\\, b \\in B} d(a,b) \\\\ \\text{average:}\\;& \\frac{1}{|A||B|}\\sum_{a \\in A}\\sum_{b \\in B} d(a,b)\\end{aligned}", where: [["a \\in A", "every member $a$ of group $A$"], ["d(a,b)", "the distance between two points"], ["|A|", "how many members $A$ has"]] },
      { say: "For the groups {1, 2} and {6, 7.5} the four distances are 5, 6.5, 4 and 5.5:", tex: "\\text{single} = 4 \\qquad \\text{complete} = 6.5 \\qquad \\text{average} = \\frac{5+6.5+4+5.5}{4} = 5.25" },
    ],
    code: "from scipy.cluster.hierarchy import linkage, fcluster, dendrogram\n\ntree = linkage(X, method=\"average\")                 # all merges with their heights\ngroup = fcluster(tree, t=0.6, criterion=\"distance\")  # cut at height 0.6\ngroup = fcluster(tree, t=3, criterion=\"maxclust\")    # or ask for three groups\ndendrogram(tree)                                     # draw it",
    detail: {
      use: ["Groups contain smaller groups, and you want to see the levels: species, products, topics.", "You do not know how many groups there are.", "There are at most some thousand items, and people should be able to follow each decision."],
      avoid: ["Large data. Beyond some ten thousand points, use k-means or DBSCAN.", "Data that keeps coming in. A new point means building the tree again.", "Early mistakes would be costly. A merge is never undone."],
      compare: { head: ["Linkage", "Distance between two groups", "Good for", "Weakness"], rows: [["Single", "nearest pair", "long, winding groups", "chaining: a few points between two groups join them"], ["Complete", "farthest pair", "compact groups", "one stray member keeps groups apart"], ["Average", "average of all pairs", "a sensible first choice", "slower to picture in your head"], ["Ward", "growth of the squared distance", "round groups of similar size", "needs ordinary distances"]] },
      mistakes: [
        { see: "One giant group and many groups with a single point.", fix: "That is chaining. Change from single to average or Ward linkage." },
        { see: "People read meaning into which leaves stand side by side.", fix: "Left and right can be swapped at every fork. Only the height at which two branches meet counts." },
      ],
    },
    practice: ["Biologists draw trees of species from their genes. Shops build menus: laptops and tablets meet under computers, computers and phones under electronics. Heat maps in research papers often have a small tree at the side, which puts similar rows next to each other."],
    quiz: [
      { q: "Two branches of the tree meet very high up. What does it mean?", options: ["The two groups are very different", "The two groups contain very many points", "They were joined first, at the start"], answer: 0, why: "The height is the distance at which they were joined. High means far apart, and late." },
      { q: "You have a tree of 500 customers and want 6 groups instead of 4. What do you have to do?", options: ["Calculate everything again with k = 6", "Cut the same tree lower", "Cut the same tree higher up"], answer: 1, why: "The tree holds the answer for every number of groups." },
    ],
    deeper: [
      "Building from single points upwards is called **agglomerative**. The other direction, **divisive**, begins with one group and splits it. It is used less, since there are far more ways to split a group than to join two.",
      "To judge a tree, compare the height at which every pair of points meets with their real distance. If the two go together, the tree tells the truth about the data. It is called the cophenetic correlation.",
    ],
  },
  {
    slug: "dbscan", title: "DBSCAN", chapter, minutes: 11, also: ["density-based clustering", "hdbscan", "optics", "epsilon", "min samples", "noise points", "core point"],
    summary: "Find crowded areas of any shape, and point out what belongs to none.",
    idea: {
      what: "DBSCAN is a method that finds groups by looking for crowded areas: where many points lie close together, there is a group. Points in empty areas belong to no group and are called **noise**. The name stands for “density-based spatial clustering of applications with noise”.",
      problem: "A city has a list of where bicycles were stolen, and wants to know the trouble spots. They may be long, like a street, or curved, like a river bank. Nobody knows how many there are, and single thefts far away should not count. K-means needs the number, prefers round groups, and forces every theft into one.",
      example: {
        say: "Seven thefts along a street, at kilometre 1, 2, 3, 10, 11, 12 and 20. We choose two numbers: a **radius** of 1.5 km, and at least **3 points** inside it, counting the point itself. For each theft we count.",
        table: { head: ["Theft at", "Within 1.5 km", "Count", "So it is"], rows: [["1", "1, 2", "2", "edge: next to a core point"], ["2", "1, 2, 3", "3", "core"], ["3", "2, 3", "2", "edge"], ["10", "10, 11", "2", "edge"], ["11", "10, 11, 12", "3", "core"], ["12", "11, 12", "2", "edge"], ["20", "20", "1", "noise"]] },
        then: "Each core point gathers its neighbours. The groups are 1, 2, 3 and 10, 11, 12, and the theft at 20 is noise. We never said that there are two groups.",
      },
      words: [
        { term: "Radius (epsilon)", means: "how far a point looks for neighbours. You choose it." },
        { term: "Enough points (min samples)", means: "how many must lie inside the circle to call the place crowded. You choose it too." },
        { term: "Core point", means: "a point with enough neighbours. Groups grow from these." },
        { term: "Edge point (border point)", means: "it has too few neighbours itself, but lies in the circle of a core point." },
        { term: "Noise", means: "everything else. It belongs to no group." },
      ],
    },
    intuition: ["You stand in a crowd at a festival and can touch people within arm's length. If enough people are within reach, you all belong together, and so do the people they can reach, and so on through the whole crowd, whatever shape it has. Somebody alone at the far end of the field is reached by nobody."],
    picture: [{ d: { kind: "flow", nodes: [{ t: "Take a point" }, { t: "Count neighbours", s: "inside the radius", tone: "neg" }, { t: "Enough?", s: "it is a core point", tone: "pos" }, { t: "Add its neighbours", s: "and go on from them", tone: "goal" }], back: "until no core point has neighbours left outside the group" }, say: "A group spreads from core point to core point, like news passed on by word of mouth." }],
    bench: "Two moons and some strays. The lime circle shows the radius. Drag it to count neighbours. Hollow points are noise.",
    experiments: [
      { try: "Begin with a radius of 0.15 and 5 points.", set: { form: "moons", strays: 20, radius: 0.15, enough: 5, rival: false }, see: "Two groups, one for each moon, and most strays are called noise. Nobody told it that there are two." },
      { try: "Use k-means on the same points.", set: { form: "moons", strays: 20, radius: 0.15, enough: 5, rival: true }, see: "K-means was told that there are two groups, and still cuts both moons with a straight line. It judges only 68% of the pairs correctly, and every stray is in a group." },
      { try: "Make the radius too small: 0.06.", set: { form: "moons", strays: 20, radius: 0.06, enough: 5, rival: false }, see: "Ten small pieces, and nearly 100 points are called noise. The circle is so small that even inside the moons there are gaps." },
      { try: "Make it too large: 0.25.", set: { form: "moons", strays: 20, radius: 0.25, enough: 5, rival: false }, see: "One single group. The circle reaches from one moon to the other, and that is enough to join them." },
      { try: "Two dense groups and a thin one.", set: { form: "uneven", strays: 0, radius: 0.06, enough: 5, rival: false }, see: "The two dense groups are found, but the thin one is noise. Now raise the radius to 0.2: the thin one appears, and the dense ones melt together. **One radius cannot fit groups of very different density.** This is the main weakness of DBSCAN." },
    ],
    hood: [
      "**1. Count.** For every point, find all points within the radius. If there are enough, it is a core point.",
      "**2. Begin a group** at any core point that has none yet, and add all its neighbours.",
      "**3. Spread.** If one of the added points is a core point too, add its neighbours as well. Go on until nothing new is found.",
      "**4. Next group.** Repeat from another core point without a group.",
      "**5. The rest is noise.** Points that no core point has reached stay without a group.",
      "**Choosing the two numbers.** Begin with “enough points” = 2 × the number of features, and at least 5. For the radius, work out for every point the distance to its 5th neighbour, sort these distances and draw them. The curve is flat at first and then shoots up. Take the radius at the bend.",
      "**The cost.** With a good index of positions, each point only looks at its surroundings. Without one, or with many features, all pairs are compared.",
    ],
    maths: [
      { say: "The neighbourhood of a point is everything within the radius:", tex: "N(\\mathbf{p}) = \\{\\, \\mathbf{q} : d(\\mathbf{p}, \\mathbf{q}) \\le \\varepsilon \\,\\}", where: [["\\varepsilon", "epsilon, the radius"], ["d(\\mathbf{p},\\mathbf{q})", "the distance between two points"], ["\\{\\,\\mathbf q : \\dots\\}", "all points $q$ for which this is true"]] },
      { say: "A point is a core point if its neighbourhood, with itself, is large enough:", tex: "|N(\\mathbf{p})| \\ge m", where: [["|N|", "how many points are in it"], ["m", "the “enough points” that you chose"]] },
      { say: "Two core points are in the same group if you can walk from one to the other over core points, with no step longer than the radius:", tex: "\\mathbf{p} = \\mathbf{p}_1, \\mathbf{p}_2, \\dots, \\mathbf{p}_n = \\mathbf{q} \\qquad d(\\mathbf{p}_i, \\mathbf{p}_{i+1}) \\le \\varepsilon" },
    ],
    code: "from sklearn.cluster import DBSCAN\nfrom sklearn.preprocessing import StandardScaler\n\nX = StandardScaler().fit_transform(X)          # one radius has to fit all columns\ngroup = DBSCAN(eps=0.15, min_samples=5).fit_predict(X)\n\nprint(\"groups:\", len(set(group) - {-1}))\nprint(\"noise:\", (group == -1).sum())           # noise gets the number -1",
    detail: {
      use: ["The groups have odd shapes: streets, rings, rivers.", "You do not know how many groups there are.", "The data contains strays, and you want them pointed out instead of hidden in a group."],
      avoid: ["Some groups are dense and others thin. Use HDBSCAN, which tries all radii.", "There are many features, say more than 20. Distances become too similar for one radius to separate anything.", "Every item must get a group, for example every customer one offer."],
      mistakes: [
        { see: "Everything is noise.", fix: "The radius is too small, or you forgot to bring the columns to the same scale." },
        { see: "Everything is one group.", fix: "The radius is too large. Lower it, or ask for more points inside it, so that a thin bridge no longer joins two groups." },
        { see: "An edge point changes its group when the rows are sorted differently.", fix: "An edge point can lie within reach of two groups, and the first one takes it. Core points and noise never change. Seldom a problem, but good to know." },
      ],
    },
    practice: ["Taxi companies find pick-up places from GPS points. Banks look at the noise, not at the groups: a payment that resembles no other may be fraud. Astronomers separate star clusters from the stars in between. In self-driving research it groups laser points into cars, people and posts."],
    quiz: [
      { q: "What do you have to tell DBSCAN beforehand?", options: ["The number of groups it should find", "A radius and a minimum neighbour count", "Nothing at all needs to be set"], answer: 1, why: "The number of groups is a result. The two settings describe what you regard as crowded." },
      { q: "A point has only 2 neighbours where 5 are needed, but one of them is a core point. What is it?", options: ["Noise, because it has too few neighbours", "An edge point of that group", "A group of its own, with its neighbours"], answer: 1, why: "It lies within reach of a core point, so it joins. It does not pass membership on to others." },
    ],
    deeper: [
      "**HDBSCAN** runs the idea for all radii at once and builds a tree, as in the last lesson. It keeps the groups that survive over a long range of radii. You only say how small a group may be, and groups of different density are no problem. For many projects it is the better first choice.",
      "**OPTICS** puts the points in an order in which neighbours stand together, and shows dense areas as valleys in a curve. You can read groups off at any density.",
    ],
  },
  {
    slug: "gaussian-mixtures", title: "Gaussian mixtures", chapter, minutes: 13, also: ["gmm", "gaussian mixture model", "expectation maximization", "em algorithm", "soft clustering", "bic", "responsibility"],
    summary: "Groups that may overlap: an item can belong 80% to one and 20% to another.",
    idea: {
      what: "A Gaussian mixture is a model that describes data as several bell-shaped clouds laid over each other. For every item it says how likely it is that the item came from each cloud. So an item can belong partly to two groups. This is called **soft clustering**.",
      problem: "A delivery service sees two kinds of trips: short ones by bicycle and long ones by van. Most trips are clear, but one of 4 kilometres could be either. K-means would simply pick one. For planning, “82% bicycle, 18% van” is more honest and more useful.",
      example: {
        say: "Bicycle trips are 2 km long on average, van trips 8 km. Both vary by about 2 km (their standard deviation), and both are equally common. For a trip of a certain length, we read the height of both bell curves at that place and compare. The heights below are relative to the top of each bell.",
        table: { head: ["Trip", "Height of the bicycle bell", "Height of the van bell", "Bicycle", "Van"], rows: [["2 km", "1.000", "0.011", "99%", "1%"], ["4 km", "0.607", "0.135", "82%", "18%"], ["5 km", "0.325", "0.325", "50%", "50%"], ["6 km", "0.135", "0.607", "18%", "82%"]] },
        then: "For 4 km: 0.607 ÷ (0.607 + 0.135) = 0.82. The closer a trip is to the middle between the two, the less certain the answer.",
      },
      words: [
        { term: "Gaussian (normal distribution)", means: "the bell curve: most values near the middle, fewer and fewer further out." },
        { term: "Mixture", means: "several bells added up. Each has a middle, a width and a share of all items." },
        { term: "Responsibility", means: "the share of an item that is credited to one bell. The shares of an item add up to 100%." },
        { term: "Hard or soft", means: "hard clustering puts each item into one group. Soft clustering shares it out." },
      ],
    },
    intuition: ["Two lamps with coloured shades hang over a table, one orange, one blue. Under the orange lamp everything is orange, under the blue lamp everything is blue, and in between you see a mixture. A Gaussian mixture looks at the light on the table and works out where the lamps hang, how wide they shine and how bright they are."],
    picture: [{ d: { kind: "curve", x: [-4, 14], y: [0, 0.12], xName: "km", lines: [{ f: (x) => (0.5 * Math.exp(-((x - 2) ** 2) / 8)) / (2 * Math.sqrt(2 * Math.PI)), name: "bicycle", tone: "pos" }, { f: (x) => (0.5 * Math.exp(-((x - 8) ** 2) / 8)) / (2 * Math.sqrt(2 * Math.PI)), name: "van", tone: "neg" }] }, say: "At 5 km both curves have the same height, so a trip of that length is a coin toss. To the left, bicycles win. To the right, vans do." }],
    bench: "Two bells, drawn as ovals, learn to describe 200 points. The inner oval is one standard deviation wide, the outer one two. Drag the lime point to ask who it belongs to.",
    experiments: [
      { try: "Press Run and watch the ovals.", set: { data: "overlap", seed: 1, hard: false, playing: true, x: 0, y: 0 }, see: "Two round bells become a small tight one and a large wide one. Points in between keep a mixed colour. The lime point in the middle belongs about 85% to one of them." },
      { try: "Take long, slanted groups.", set: { data: "stretched", seed: 1, hard: false, playing: true, x: 0, y: 0 }, see: "It needs more rounds. In the end the ovals lie along the two groups, and all pairs are judged correctly." },
      { try: "Give the same points to k-means.", set: { data: "stretched", seed: 1, hard: true, playing: false, x: 0, y: 0 }, see: "K-means cuts across both groups, and gets about half of the pairs right, which is chance. It only knows distances to a centre, so it sees every group as round." },
      { try: "Now round groups, far apart.", set: { data: "round", seed: 1, hard: false, playing: true, x: 0, y: 0 }, see: "It is done after a few rounds, and k-means would give the same groups. When groups are this simple, use the simpler method." },
    ],
    hood: [
      "There is a circle to break: if we knew which item came from which bell, we could work out the bells. If we knew the bells, we could work out the items. The **EM algorithm** starts with a guess and improves both in turn.",
      "**1. Start** with k bells, often at the centres that k-means found.",
      "**2. E step (expectation).** For every item, compare the heights of all bells at that place, and share the item out among them.",
      "**3. M step (maximisation).** Give each bell a new middle, width and share: the average over all items, where an item that belongs 80% to it counts with a weight of 0.8.",
      "**4. Repeat** until the fit hardly improves. It never gets worse from one round to the next.",
      "Compare it with k-means: assign and update are the same two steps, only with all-or-nothing shares and with bells that are always round and equally wide. K-means is the simple special case.",
    ],
    maths: [
      { say: "The model: how likely a value $x$ is under all bells together:", tex: "p(\\mathbf{x}) = \\sum_{k} \\pi_k\\, \\mathcal{N}(\\mathbf{x} \\mid \\boldsymbol\\mu_k, \\Sigma_k)", where: [["\\pi_k", "the share of all items that come from bell $k$"], ["\\boldsymbol\\mu_k", "the middle of the bell"], ["\\Sigma_k", "its width and slant (the covariance matrix)"], ["\\mathcal{N}(\\dots)", "the height of the bell curve at $\\mathbf{x}$"]] },
      { say: "The E step: the share of item $i$ that belongs to bell $k$ is its height divided by the sum of all heights:", tex: "r_{ik} = \\frac{\\pi_k\\, \\mathcal{N}(\\mathbf{x}_i \\mid \\boldsymbol\\mu_k, \\Sigma_k)}{\\sum_j \\pi_j\\, \\mathcal{N}(\\mathbf{x}_i \\mid \\boldsymbol\\mu_j, \\Sigma_j)}", where: [["r_{ik}", "the responsibility, between 0 and 1"]] },
      { say: "The M step: weighted averages. The new shapes $\\Sigma_k$ are found in the same way:", tex: "\\boldsymbol\\mu_k = \\frac{\\sum_i r_{ik}\\,\\mathbf{x}_i}{\\sum_i r_{ik}} \\qquad \\pi_k = \\frac{1}{n}\\sum_i r_{ik}", where: [["n", "the number of items"]] },
    ],
    code: "from sklearn.mixture import GaussianMixture\n\nmodel = GaussianMixture(n_components=2, n_init=5).fit(X)\nmodel.predict_proba(X_new)      # shares: [[0.82, 0.18], ...]\nmodel.predict(X_new)            # or just the most likely bell\nmodel.means_, model.covariances_, model.weights_\n\n# How many bells? The lowest BIC wins.\nbic = {k: GaussianMixture(k, n_init=5).fit(X).bic(X) for k in range(1, 8)}",
    detail: {
      use: ["Groups overlap, and you want to know how certain each decision is.", "Groups are stretched, slanted or of different sizes.", "You want to know how unusual a new item is: a low height under all bells means it fits nowhere."],
      avoid: ["Groups are curved, like moons or rings. A bell is an oval. Use DBSCAN.", "There is little data and many features. Each bell has to learn a width for every pair of features, and that is a lot of numbers.", "Speed matters more than overlap. K-means is several times faster."],
      compare: { head: ["Method", "You choose", "Shape of groups", "Strays", "An item can be in two groups", "Large data"], rows: [["K-means", "number of groups", "round, similar size", "forced into a group", "no", "very good"], ["Hierarchical", "where to cut, and the linkage", "depends on the linkage", "often end up alone", "no", "up to some thousand"], ["DBSCAN", "radius and enough points", "any, but equally dense", "marked as noise", "no", "good"], ["Gaussian mixture", "number of groups", "ovals of any size", "forced, but with a low height", "yes, in shares", "good"]] },
      mistakes: [
        { see: "One bell shrinks to a tiny spot, and the fit shoots up.", fix: "It has settled on a single point, where a bell can become endlessly high. Keep a smallest width (reg_covar in scikit-learn), or start elsewhere." },
        { see: "Two runs end differently.", fix: "As with k-means, it can settle in a poor arrangement. Use several starts." },
        { see: "More bells always fit better.", fix: "Of course, they have more numbers to adjust. Use the BIC, which charges for every number. The lowest value wins." },
      ],
    },
    practice: ["Banks and factories use it to spot unusual events: whatever has a low height under all bells is worth a look. Speech recognition was built on it for decades, with one mixture for each sound. Video systems keep a small mixture per pixel to separate a moving person from the background."],
    quiz: [
      { q: "An item has a responsibility of 0.9 for bell A. What is it for bell B, if there are only two?", options: ["0.9 for bell B as well", "0.1 for bell B", "It cannot be known from this"], answer: 1, why: "The shares of one item add up to 1." },
      { q: "What do k-means and the EM algorithm have in common?", options: ["Both alternate: assign items, then move groups", "Both find groups of any shape, however bent", "Both work out the number of groups"], answer: 0, why: "The difference is that EM shares items out in parts, and lets each group have its own width." },
    ],
    deeper: [
      "**BIC**, the Bayesian information criterion, helps to choose the number of bells. It takes how well the model fits, and subtracts a price for every number that it had to learn. Try 1 to 10 bells and take the lowest BIC.",
      "**Simpler shapes** save data. You can ask for round bells, for ovals along the axes, or for one shape shared by all bells. In scikit-learn the setting is called covariance_type.",
      "**It can also invent.** Pick a bell by its share, then draw a random point from it, and you get a new item that looks like the data. The same idea on a much larger scale leads to the generative models in the deep learning course.",
    ],
  },
];
