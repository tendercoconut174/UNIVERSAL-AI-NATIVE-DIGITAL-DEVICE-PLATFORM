import type { Lesson } from "../../../types.ts";

const chapter = "Recommender systems";

export const RECOMMEND: Lesson[] = [
  {
    slug: "recommender-systems", title: "Recommender systems and collaborative filtering", chapter, minutes: 10, also: ["recommendation", "collaborative filtering", "cold start", "content-based filtering", "user-based", "item-based", "implicit feedback", "personalisation"],
    summary: "Suggest films, products or songs, based on what similar people liked.",
    idea: {
      what: "A recommender system is a program that suggests things to a person, chosen from far more than anybody could look through. **Collaborative filtering** is the classic way: it finds people with a similar taste, and suggests what they liked.",
      problem: "A video service has 10,000 films. Showing everybody the same popular ones is easy, but a fan of science fiction does not want three weddings. Describing each film and each person by hand is too much work. What the service does have is a long list of who liked what.",
      example: {
        say: "Ana has not seen “Heist”. Four people have rated films from 1 to 5. Who has a taste like Ana's, and what did they think of it?",
        table: { head: ["Person", "Robots", "Aliens", "Wedding", "Heist"], rows: [["Ana", "5", "4", "1", "?"], ["Ben", "5", "5", "1", "4"], ["Chitra", "1", "2", "5", "1"], ["Dev", "4", "5", "2", "5"]] },
        then: "Ben and Dev rate like Ana, and Chitra rates the opposite. So we take the average of Ben and Dev: (4 + 5) ÷ 2 = 4.5. Heist goes to the top of Ana's list. The average of all three would have been 3.3, and Ana might never have seen it.",
      },
      words: [
        { term: "Rating", means: "how much somebody liked something, as stars or as a thumb." },
        { term: "Implicit feedback", means: "traces instead of ratings: clicked, watched to the end, bought." },
        { term: "Cold start", means: "a new person or a new film without any ratings. Collaborative filtering then has nothing to go on." },
        { term: "Content-based", means: "the other way: suggest things that are similar to what the person liked, by genre, text or picture." },
      ],
    },
    intuition: ["A friend who loves the same books as you tells you about one you have not read. You trust this more than a list of bestsellers. Collaborative filtering finds such friends for you among millions of strangers, and asks them all at once."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Your ratings" }, { t: "People like you", s: "rated the same films alike", tone: "neg" }, { t: "What they liked", s: "and you have not seen", tone: "pos" }, { t: "Your list", tone: "goal" }] }, say: "Nobody has to know what the films are about. Who liked what is enough." },
    ],
    bench: "14 people and 8 films. You are one of them. Above, your ratings and those of the most similar people who know the suggested film. Below, your real ratings in grey and the guesses in colour.",
    experiments: [
      { try: "Look at person 1, who loves weddings.", set: { who: 1, k: 3, share: 0.7 }, see: "The three neighbours like the same films. “Love in Goa” is suggested with a guess of 3.6. Over all people, the guesses miss by 0.55, and the plain average of each film by 1.20." },
      { try: "Become person 2.", set: { who: 2, k: 3, share: 0.7 }, see: "Another taste, so other neighbours: now “Aliens” comes first with 4.3, and “Letters” is far down. The program was never told what a genre is." },
      { try: "Leave only a third of the ratings.", set: { who: 1, k: 3, share: 0.35 }, see: "The miss climbs to 1.39, worse than the plain average with 1.24. Two people now share hardly any films, so nobody can tell whose taste is alike." },
      { try: "Ask only one person.", set: { who: 1, k: 1, share: 0.7 }, see: "The miss is a little larger than with three, 0.58. With eight it is 0.61, because by then you also ask people who are not very much like you." },
    ],
    hood: [
      "**1. Collect who liked what.** One row for each person, one column for each item. Nearly all cells are empty.",
      "**2. Subtract each person's own average.** Some people give 5 stars to everything. What counts is what they liked more than usual.",
      "**3. Compare people** on the items that both have rated, usually with the correlation or the cosine similarity.",
      "**4. Take the most similar ones** who know the item, and average their opinions. The more alike, the more weight.",
      "**5. Add your own average back.** This is the guess.",
      "**6. Sort,** leave out what the person knows already, and show the top of the list.",
      "**Or turn it round.** Large shops compare items instead of people: “those who bought this also bought …”. Items change less than people, so the similarities can be worked out overnight.",
      "**For the empty start,** use what is popular, ask two or three questions at sign-up, or go by content.",
    ],
    maths: [
      { say: "The guess for person $u$ and item $i$:", tex: "\\hat r_{ui} = \\bar r_u + \\frac{\\sum_{v} s_{uv}\\,(r_{vi}-\\bar r_v)}{\\sum_{v} s_{uv}}", where: [["\\bar r_u", "the average rating that person $u$ gives"], ["v", "the similar people who have rated item $i$"], ["s_{uv}", "how similar $u$ and $v$ are"], ["r_{vi}", "the rating of person $v$ for item $i$"]] },
      { say: "Similarity as a correlation over the items that both have rated:", tex: "s_{uv} = \\frac{\\sum_i (r_{ui}-\\bar r_u)(r_{vi}-\\bar r_v)}{\\sqrt{\\sum_i (r_{ui}-\\bar r_u)^2}\\,\\sqrt{\\sum_i (r_{vi}-\\bar r_v)^2}}" },
      { say: "How empty is the table? With 1 million people, 10,000 films and 50 ratings each:", tex: "\\frac{50}{10\\,000} = 0.5\\%\\ \\text{filled}" },
    ],
    code: "import numpy as np\n\n#              Robots Aliens Wedding Heist\nR = np.array([[5, 4, 1, np.nan],     # Ana\n              [5, 5, 1, 4],          # Ben\n              [1, 2, 5, 1],          # Chitra\n              [4, 5, 2, 5]])         # Dev\n\nana = R[0, :3]\nalike = [np.corrcoef(ana, person[:3])[0, 1] for person in R[1:]]\nprint(np.round(alike, 2))                       # [ 0.97 -1.    0.84]\n\nfriends = [i + 1 for i, s in enumerate(alike) if s > 0]\nprint(R[friends, 3].mean())                     # 4.5",
    detail: {
      use: ["You know who liked, bought or watched what, for many people.", "The items are hard to describe: jokes, songs, recipes.", "Comparing people or items is easy to explain: “because you liked …”."],
      avoid: ["New shops with hardly any customers. Begin with popular items and content.", "Things that people buy once in a lifetime, such as a house.", "News that is old after a day. By the time there are ratings, nobody wants it any more."],
      mistakes: [
        { see: "Everybody gets the same bestsellers.", fix: "Popular items are in everyone's list. Subtract averages, and compare with what is popular anyway." },
        { see: "The empty cells were filled with 0.", fix: "Then the program believes that everybody hates nearly everything. Leave them empty." },
        { see: "Clicks go up, and people are less satisfied.", fix: "Clicks reward shrill titles. Measure whether they watched to the end or came back." },
      ],
    },
    practice: ["Large services work in two stages. A fast stage finds a few hundred candidates among millions. A slow one, often boosted trees or a deep network, puts these in order, using the time of day, the device and what was watched last. Comparing neighbours is often one of the sources in the first stage."],
    quiz: [
      { q: "A film came out today and nobody has rated it. What can collaborative filtering say about it?", options: ["Nothing: this is the cold start problem", "Its genre, from the film's description", "Who will like it, from similar films"], answer: 0, why: "It learns only from ratings. For new items you need content, or you show them to a few people and see." },
      { q: "Ben always gives 5 stars, and Dev gives 3 on average. Both gave this film a 4. Who liked it more?", options: ["Ben, who usually gives 5 stars", "Dev, who usually gives 3 stars", "Both liked it exactly the same"], answer: 1, why: "For Dev, a 4 is more than usual, and for Ben it is less. That is why you subtract each person's average." },
    ],
    deeper: ["What is recommended is seen more, and what is seen more is rated more. This **feedback loop** makes the popular more popular and narrows what each person gets to see. Good systems show a few things at random, correct for what was shown, and measure variety as well as clicks. A click is also not the goal: optimise for it alone, and you get headlines that promise more than they keep."],
  },
  {
    slug: "matrix-factorization", title: "Matrix factorization", chapter, minutes: 11, also: ["matrix factorisation", "latent factors", "svd recommender", "als", "funk svd", "two-tower model", "hidden factors"],
    summary: "Describe each person and each item with a few learned numbers, so that together they explain the ratings.",
    idea: {
      what: "Matrix factorization is a method that fills the gaps in a table of ratings. It gives every person and every item a short list of hidden numbers. The guess for a rating is the dot product of the two lists. The numbers are learned from the ratings that are there.",
      problem: "Comparing people only works if they have rated the same films. In a real table, more than 99% of the cells are empty, and two people often have nothing in common. But Ana and Dev may both resemble Ben in different ways. You need a description of taste that uses all ratings at once.",
      example: {
        say: "One hidden number each. Suppose that learning has found: Ana +1, Chitra −1, Robots +1.5, Wedding −1.5. The average rating is 3. The guess is 3 + person × film.",
        table: { head: ["Person", "Film", "Calculation", "Guess"], rows: [["Ana (+1)", "Robots (+1.5)", "3 + 1 × 1.5", "4.5"], ["Ana (+1)", "Wedding (−1.5)", "3 − 1 × 1.5", "1.5"], ["Chitra (−1)", "Robots (+1.5)", "3 − 1 × 1.5", "1.5"], ["Chitra (−1)", "Wedding (−1.5)", "3 + 1 × 1.5", "4.5"]] },
        then: "Four numbers explain four ratings, and any new person with a number of their own gets guesses for all films. Nobody said that the number means “action against romance”. It came out because it explains the ratings.",
      },
      words: [
        { term: "Factor (latent feature)", means: "one of the hidden numbers. It has no given meaning." },
        { term: "Embedding", means: "the list of hidden numbers of one person or one item." },
        { term: "Bias", means: "here: a person who is generous in general, or a film that everybody likes. It is learned separately." },
        { term: "Factorization", means: "writing a large table as the product of two narrow ones." },
      ],
    },
    intuition: ["Think of two dials on every person: how much action they want, and how much romance. Every film has the same two dials: how much it offers. If the dials match, the person will like the film. Matrix factorization sets all the dials by itself, by turning them until the known ratings come out right."],
    picture: [
      { d: { kind: "grids", items: [{ m: [[1.2, 0.1], [-1, 0.3], [0.9, -0.4]], name: "people", rows: ["Asha", "Ben", "Chen"] }, "×", { m: [[1.1, 0.8, -0.9], [0.2, -0.3, 0.1]], name: "films", cols: ["Robots", "Aliens", "Wedding"] }, "≈", { m: [[1.34, 0.93, -1.07], [-1.04, -0.89, 0.93], [0.91, 0.84, -0.85]], name: "ratings" }] }, say: "Every person and every film gets a few numbers. Their dot product is the guess. Nobody says what the numbers mean. They are learned." },
    ],
    bench: "14 people and 8 films. Green frames are known ratings, and all other cells are guessed. The bench knows the truth and can tell how good the guesses are.",
    experiments: [
      { try: "Look at what is known.", set: { share: 0.5, factors: 1, keep: 0.05, view: "seen" }, see: "Half of the cells are empty. A real table is far emptier: people have rated much less than 1% of what a shop offers." },
      { try: "Give everybody one hidden number.", set: { share: 0.5, factors: 1, keep: 0.05, view: "guess" }, see: "One number per person and film is enough to cut the error in half. It separates those who like robots from those who like weddings, and nobody ever said that these are kinds of film." },
      { try: "Take the hidden numbers away.", set: { share: 0.5, factors: 0, keep: 0.05, view: "guess" }, see: "Only habits are left: strict and generous people, popular and unpopular films. Everybody is offered the same." },
      { try: "Give six numbers and no penalty.", set: { share: 0.5, factors: 6, keep: 0, view: "guess" }, see: "The known ratings are met almost perfectly, and the hidden ones get worse. It is overfitting again, and the penalty is the cure." },
    ],
    hood: [
      "**1. Choose the number of factors,** for example 50. The bench needs one or two.",
      "**2. Start** with small random numbers for every person and every item.",
      "**3. Take a known rating** and work out the guess: overall average, plus how generous the person is, plus how popular the film is, plus the dot product.",
      "**4. Correct a little.** If the guess is too low, turn the person's numbers towards the film's, and the film's towards the person's.",
      "**5. Go through all known ratings** many times. The empty cells are never looked at.",
      "**6. Hold back with a penalty,** because someone with only three ratings could otherwise be explained by anything.",
      "**7. Fill the gaps** with the guesses, and suggest the best.",
      "**Why is it called factorization?** A table of 1 million people and 10,000 films has 10 billion cells. With 50 factors, it is described by two narrow tables with about 50 million numbers together.",
    ],
    maths: [
      { say: "The guess for person $u$ and item $i$:", tex: "\\hat r_{ui} = \\mu + b_u + b_i + \\mathbf{p}_u\\cdot\\mathbf{q}_i", where: [["\\mu", "the average of all ratings"], ["b_u, b_i", "how far the person and the item usually lie above or below it"], ["\\mathbf{p}_u", "the hidden numbers of the person"], ["\\mathbf{q}_i", "the hidden numbers of the item"]] },
      { say: "Learn from the known cells only, with a penalty that keeps the numbers small:", tex: "\\min \\sum_{(u,i)\\ \\text{known}} (r_{ui}-\\hat r_{ui})^2 + \\lambda\\big(\\lVert\\mathbf{p}_u\\rVert^2+\\lVert\\mathbf{q}_i\\rVert^2+b_u^2+b_i^2\\big)", where: [["\\lambda", "the strength of the penalty"]] },
      { say: "For each known rating, take a small step:", tex: "\\mathbf{p}_u \\leftarrow \\mathbf{p}_u + \\eta\\,(e\\,\\mathbf{q}_i - \\lambda\\,\\mathbf{p}_u)", where: [["e", "the error: real rating minus guess"], ["\\eta", "the learning rate"]] },
    ],
    code: "import numpy as np\n\nknown = [(0, 0, 4.5), (0, 1, 1.5), (1, 0, 1.5)]      # person, film, rating\nrng = np.random.default_rng(0)\nP, Q = rng.normal(0, 0.1, (2, 1)), rng.normal(0, 0.1, (2, 1))\n\nfor step in range(3000):\n    for u, i, r in known:\n        e = r - (3 + P[u] @ Q[i])\n        P[u], Q[i] = P[u] + 0.02 * (e * Q[i] - 0.01 * P[u]), Q[i] + 0.02 * (e * P[u] - 0.01 * Q[i])\n\nprint(3 + P @ Q.T)        # the fourth cell, never rated, comes out near 4.5",
    detail: {
      use: ["A large table with many gaps: people and products, but also drugs and proteins, or pupils and exercises.", "You need a short description of each item to find similar ones quickly.", "A solid standard to compare newer methods with."],
      avoid: ["New people and new items. They have no numbers yet.", "You want to use other facts, such as the time of day or the price. Use a model that accepts features.", "A table without gaps. Then the singular value decomposition gives the best answer directly."],
      mistakes: [
        { see: "Known ratings are met perfectly, and hidden ones badly.", fix: "Too many factors or no penalty. It learned by heart." },
        { see: "The guesses lie outside 1 to 5.", fix: "Cut them off, or accept it: for a ranked list only the order counts." },
        { see: "The factors mean something else after each training.", fix: "That is normal. They can be turned without changing the guesses. Do not store old and new ones side by side." },
      ],
    },
    practice: ["This method became famous in the Netflix Prize, a contest from 2006 to 2009 with a million dollars for a tenth less error. Today, a **two-tower** network does the same job in many services: one network turns a person into a list of numbers, another one an item, and the dot product ranks them. Since networks accept any features, new items are no longer a problem."],
    quiz: [
      { q: "What do the hidden numbers mean?", options: ["We set them to genres in advance", "Whatever helps explain the ratings", "The order films were released in"], answer: 1, why: "Often they can be read afterwards, for example as “action against romance”, but nobody chose them." },
      { q: "A person has the numbers [1, 0], a film [0, 2]. What does the taste add to the guess?", options: ["0, since the dot product is zero", "2, from the film's second number", "1, from the person's first number"], answer: 0, why: "The dot product is 1 × 0 + 0 × 2 = 0. The film offers something that this person does not care about, neither for nor against." },
    ],
    deeper: ["**For clicks instead of ratings,** there is no “disliked”. One takes a sample of untouched items as a weak no, and trains for the right order: what was clicked should rank above what was not. This is called Bayesian personalised ranking.", "**Alternating least squares (ALS)** holds the films fixed and solves for the people by formula, and then the other way round. Each half splits into independent pieces, so it runs well on many machines."],
  },
];
