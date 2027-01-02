import type { Lesson } from "../../../types.ts";

const chapter = "Vectors (lists of numbers)";

export const VECTORS: Lesson[] = [
  {
    slug: "vectors", title: "Vectors", chapter, minutes: 9, also: ["linear algebra", "vector addition", "scalar", "component", "dimension", "feature vector", "scaling a vector"],
    summary: "A list of numbers that describes one thing, so that a computer can calculate with it.",
    idea: {
      what: "A vector is a list of numbers in a fixed order. Each place in the list has a meaning, for example [rooms, area, age] for a house. A vector with two numbers can also be drawn as an arrow, or as a point on a map.",
      problem: "A computer cannot calculate with “a small old flat”. It can calculate with [2, 45, 60]: 2 rooms, 45 square metres, 60 years. Before any AI can work with a house, a song, a word or a photo, somebody has to turn it into a list of numbers.",
      example: {
        say: "Two orders in a café are written as [coffees, cakes]. Table one ordered a = [2, 1], and table two b = [1, 3]. To add two vectors, add the numbers in the same place. To multiply a vector by a number, multiply every place.",
        table: { head: ["What", "Coffees", "Cakes", "Vector"], rows: [["Order a", "2", "1", "[2, 1]"], ["Order b", "1", "3", "[1, 3]"], ["Both together, a + b", "2 + 1 = 3", "1 + 3 = 4", "[3, 4]"], ["Order a three times, 3 × a", "3 × 2 = 6", "3 × 1 = 3", "[6, 3]"]] },
        then: "The kitchen has to make 3 coffees and 4 cakes. Coffees were never mixed with cakes, because the order of the places stays the same. That is all there is to adding vectors, with 2 numbers or with 2,000.",
      },
      words: [
        { term: "Component", means: "one number in the list. The first component of [2, 1] is 2." },
        { term: "Dimension", means: "how many numbers the list has. [2, 1] has two dimensions." },
        { term: "Scalar", means: "a single number, as opposed to a list." },
        { term: "Zero vector", means: "a list with only zeros. Adding it changes nothing." },
      ],
    },
    intuition: ["Directions to a friend are a vector: “3 streets east, 1 street north” is [3, 1]. Follow a second set of directions from there, and you have added two vectors. It does not matter which one you follow first."],
    picture: [
      { d: { kind: "grids", items: [{ m: [[2], [1]], name: "a" }, "+", { m: [[1], [3]], name: "b" }, "=", { m: [[3], [4]], name: "a + b" }] }, say: "Numbers in the same place are added. A vector is often written as a column like this." },
      { d: { kind: "flow", nodes: [{ t: "A house" }, { t: "[2, 45, 60]", s: "rooms, area, age", tone: "neg" }, { t: "A model", s: "calculates with it", tone: "pos" }, { t: "A price", tone: "goal" }] }, say: "Every AI system begins by turning things into vectors." },
    ],
    bench: "Two arrows, a and b. The lime arrow is the result. Drag the tips.",
    experiments: [
      { try: "Add a = [3, 1] and b = [1, 3].", set: { ax: 3, ay: 1, bx: 1, by: 3, times: 1 }, see: "The result is [4, 4]. On the picture you walk along a and then along b. The dashed lines show that the other order ends at the same place." },
      { try: "Make a twice as long before adding.", set: { ax: 2, ay: 1, bx: -1, by: 2, times: 2 }, see: "Multiplying by 2 doubles both numbers of a. It gets longer and keeps its direction. The result is [3, 4]." },
      { try: "Multiply a by −1.", set: { ax: 3, ay: 1, bx: 3, by: 1, times: -1 }, see: "The arrow turns around. Because b is the same as a here, they cancel and the result is [0, 0]. This is how subtracting works: b − a means adding −1 × a." },
    ],
    hood: [
      "**1. Decide what each place means.** For a house: rooms, area, age. Everybody who uses the vector has to keep that order.",
      "**2. Write down the numbers.** Things that are not numbers need a rule. A yes or no becomes 1 or 0. A colour photo becomes three numbers per pixel: red, green and blue.",
      "**3. Calculate place by place.** Adding, subtracting and multiplying by a number treat every place separately. So a graphics chip can work on thousands of places at the same time.",
      "**4. Stack many vectors.** A table with 1,000 houses is 1,000 vectors below each other. Programs work on the whole table at once instead of going through it row by row.",
    ],
    maths: [
      { say: "A vector with $n$ numbers:", tex: "\\mathbf{a} = [a_1, a_2, \\dots, a_n]", where: [["\\mathbf{a}", "the whole list. Vectors are printed in bold"], ["a_1", "its first number"], ["n", "how many numbers there are: the dimension"]] },
      { say: "Adding works place by place:", tex: "\\mathbf{a}+\\mathbf{b} = [a_1+b_1,\\ a_2+b_2,\\ \\dots,\\ a_n+b_n]" },
      { say: "Multiplying by a single number changes every place:", tex: "k\\,\\mathbf{a} = [k\\,a_1,\\ k\\,a_2,\\ \\dots,\\ k\\,a_n]", where: [["k", "a single number, called a scalar"]] },
      { say: "With the café orders:", tex: "3\\cdot[2,1] + [1,3] = [6,3]+[1,3] = [7,6]" },
    ],
    code: "import numpy as np\n\na = np.array([2, 1])\nb = np.array([1, 3])\n\na + b          # array([3, 4])\n3 * a          # array([6, 3])\na.shape        # (2,)   two dimensions\n\n[2, 1] + [1, 3]   # careful: plain Python lists are joined: [2, 1, 1, 3]",
    detail: {
      use: ["Something is described by several numbers that belong together.", "You want to handle thousands of things in the same way, all at once.", "You want to compare things. The next two lessons show how."],
      avoid: ["The number of values differs from item to item, such as the words of a sentence. Then you need a list of vectors, one for each word.", "The numbers have no fixed meaning by place. A shuffled list is not a vector you can add."],
      mistakes: [
        { see: "The program stops with “shapes (3,) and (4,) do not match”.", fix: "The two vectors have different lengths, so some numbers have no partner. Check which place is missing." },
        { see: "The sum makes no sense.", fix: "Two sources may use another order, such as [area, rooms] and [rooms, area]. The computer cannot notice this. Check the meaning of each place." },
        { see: "In Python, adding two lists makes one long list.", fix: "Plain lists are joined and not added. Use NumPy arrays or tensors." },
      ],
    },
    practice: ["A small grey photo of 28 × 28 pixels is a vector with 784 numbers. A language model describes each word with a vector of several hundred to several thousand numbers. When such a model takes in new information, it adds a vector to the one it already has."],
    quiz: [
      { q: "What is 2 × [1, 4] + [3, 0]?", options: ["[5, 8]", "[8, 8]", "[4, 4]"], answer: 0, why: "2 × [1, 4] = [2, 8]. Then [2, 8] + [3, 0] = [5, 8]." },
      { q: "House A is [rooms, area] and house B is [area, rooms]. Can you add them?", options: ["Yes, both have two numbers in them", "No: the places mean different things", "Yes, if you swap one of them first"], answer: 1, why: "The computer would add rooms to square metres without complaint. The order of the places is part of the meaning." },
    ],
    deeper: [
      "**Row or column.** On paper it matters whether a vector is written lying or standing, because matrices treat the two differently. NumPy arrays with one dimension are neither, which is convenient and sometimes confusing.",
      "**Tensors.** A vector is a list, a matrix is a table, and a block of numbers with three or more sides is called a tensor. A batch of colour photos has four sides: pictures × height × width × colour.",
    ],
  },
  {
    slug: "length-and-distance", title: "Length and distance", chapter, minutes: 9, also: ["norm", "l1 norm", "l2 norm", "euclidean distance", "manhattan distance", "unit vector", "normalising", "pythagoras", "magnitude"],
    summary: "How long a vector is, and how far apart two of them are.",
    idea: {
      what: "The length of a vector is one number that says how large it is as a whole. It is also called the **norm**. The distance between two vectors is the length of their difference, and it says how different two things are.",
      problem: "A property site wants to show “homes like this one”. It needs a number for “like this one”. If each home is a vector, the distance between two vectors is that number: a small distance means similar homes.",
      example: {
        say: "Homes are written as [rooms, hundreds of square metres of garden]. You like home A = [2, 1]. Subtract place by place, square each difference, add, and take the square root. This is the rule of Pythagoras for the long side of a right triangle.",
        table: { head: ["Home", "Vector", "Difference to A", "Distance"], rows: [["B", "[3, 1]", "[1, 0]", "√(1² + 0²) = 1"], ["C", "[5, 5]", "[3, 4]", "√(3² + 4²) = 5"], ["D", "[2, 3]", "[0, 2]", "√(0² + 2²) = 2"]] },
        then: "B is the closest, then D, then C. The site shows B first. With 20 numbers per home the recipe stays the same: there are only more squares to add.",
      },
      words: [
        { term: "Norm", means: "another word for the length of a vector, written with double bars: ‖a‖." },
        { term: "L2 distance", means: "the straight line, by Pythagoras. Also called Euclidean distance." },
        { term: "L1 distance", means: "the differences added up without squaring, like walking along streets." },
        { term: "Unit vector", means: "a vector with a length of exactly 1." },
      ],
    },
    intuition: ["A bird and a taxi travel between the same two places. The bird flies straight, which is the L2 distance. The taxi has to follow the streets, first across and then up, which is the L1 distance. Both are honest answers to “how far is it?”, for two different travellers."],
    picture: [{ d: { kind: "bars", items: [{ t: "Bird (L2)", v: 5, note: "√(3² + 4²) = 5", tone: "goal" }, { t: "Taxi (L1)", v: 7, note: "3 + 4 = 7", tone: "pos" }, { t: "Largest difference", v: 4, note: "4", tone: "neg" }] }, say: "Three ways to measure the same gap of 3 across and 4 up. The straight line is never longer than the way along the streets." }],
    bench: "Two points A and B. The orange and the blue line are the differences sideways and upwards.",
    experiments: [
      { try: "Put B 3 to the right and 4 above A.", set: { ax: -2, ay: -1, bx: 1, by: 3, how: "l2" }, see: "The distance is exactly 5, because 3² + 4² = 25 and the root of 25 is 5." },
      { try: "Measure the same gap along the streets.", set: { ax: -2, ay: -1, bx: 1, by: 3, how: "l1" }, see: "Now it is 3 + 4 = 7. Nothing moved. Only the way of measuring changed." },
      { try: "Make one difference large and the other small.", set: { ax: -4, ay: 0, bx: 4, by: 1, how: "l2" }, see: "The distance is 8.06, hardly more than the large difference alone. Squaring makes large differences count much more than small ones." },
    ],
    hood: [
      "**1. Subtract** the two vectors, place by place.",
      "**2. Square** every difference. Minus signs disappear, and large differences gain weight.",
      "**3. Add** the squares.",
      "**4. Take the square root.** Programs that only look for the nearest item leave out this step, because the order of the items is the same without it.",
      "**Making a unit vector.** Divide every number by the length. [3, 4] has length 5, so [0.6, 0.8] is the unit vector in the same direction. This is called normalising, and it is done when only the direction matters.",
    ],
    maths: [
      { say: "The length of a vector, by Pythagoras in as many dimensions as you like:", tex: "\\lVert \\mathbf{a} \\rVert = \\sqrt{a_1^2 + a_2^2 + \\dots + a_n^2}", where: [["\\lVert \\mathbf{a} \\rVert", "the length (norm) of $\\mathbf{a}$"], ["a_1, a_2", "its numbers"]] },
      { say: "The distance is the length of the difference:", tex: "d(\\mathbf{a},\\mathbf{b}) = \\lVert \\mathbf{a}-\\mathbf{b}\\rVert = \\sqrt{\\textstyle\\sum_i (a_i-b_i)^2}", where: [["\\sum_i", "add up over all places"]] },
      { say: "The way along the streets, and the largest single difference:", tex: "\\lVert\\mathbf{v}\\rVert_1 = \\textstyle\\sum_i |v_i|, \\qquad \\lVert\\mathbf{v}\\rVert_\\infty = \\max_i |v_i|", where: [["|v_i|", "the number without its minus sign"]] },
      { say: "A unit vector keeps the direction and has length 1:", tex: "\\hat{\\mathbf{a}} = \\frac{\\mathbf{a}}{\\lVert\\mathbf{a}\\rVert}, \\qquad \\text{for example } \\frac{[3,4]}{5} = [0.6,\\ 0.8]" },
    ],
    code: "import numpy as np\n\nA = np.array([2, 1])\nhomes = np.array([[3, 1], [5, 5], [2, 3]])   # B, C, D\n\ngaps = homes - A                       # subtract A from every row\nd = np.sqrt((gaps ** 2).sum(axis=1))   # [1. 5. 2.]\nd.argmin()                             # 0, so B is nearest\n\nnp.linalg.norm([3, 4])                 # 5.0\nnp.linalg.norm([3, 4], ord=1)          # 7.0",
    detail: {
      use: ["You want to find the most similar item: homes, photos, customers.", "You want to know how large an error is, when the error has several parts.", "You need vectors of equal size, to compare directions only."],
      avoid: ["The columns have very different units. A difference of 1 room and one of 1 rupee are not alike. Bring them to the same scale first.", "Only the direction matters, as with word vectors. Then use the cosine from the next lesson."],
      mistakes: [
        { see: "One column decides every distance.", fix: "It has the largest numbers. Standardise all columns: subtract the mean and divide by the standard deviation." },
        { see: "One wild value makes everything look far away.", fix: "Squares blow up large differences. The L1 distance is calmer." },
        { see: "Dividing by the length gives NaN.", fix: "The vector was all zeros and has no direction. Check for length 0 before you divide." },
      ],
      compare: { head: ["Measure", "How", "Good for"], rows: [["L2 (straight line)", "root of the added squares", "The usual choice"], ["L1 (streets)", "differences added up", "Data with a few wild values"], ["Largest difference", "only the biggest counts", "Limits that no part may exceed"]] },
    },
    practice: ["A phone that unlocks with your face turns the camera picture into a vector and measures its distance to the stored one. Below a limit, it opens. Setting the limit is a decision: a small one annoys you, a large one lets your cousin in."],
    quiz: [
      { q: "How long is [6, 8]?", options: ["14", "10", "7"], answer: 1, why: "√(36 + 64) = √100 = 10. The answer 14 would be the L1 length." },
      { q: "You normalise [0.6, 0.8]. What happens?", options: ["Nothing: its length is already 1", "It becomes [1, 1] after dividing", "It doubles in length to [1.2, 1.6]"], answer: 0, why: "0.36 + 0.64 = 1, so dividing by the length changes nothing." },
    ],
    deeper: [
      "**Many dimensions are strange.** Between random points in a thousand dimensions, nearly all distances are about the same. “Nearest” then means little. It is called the curse of dimensionality, and it is a reason to describe things with as few meaningful numbers as possible.",
      "**Norms as a brake.** Training often adds the length of the weights to the error, so that they stay small. With the L2 norm all weights shrink. With the L1 norm many become exactly zero. You meet both in the lesson on regularization.",
    ],
  },
  {
    slug: "dot-product", title: "Dot product and cosine similarity", chapter, minutes: 11, also: ["inner product", "scalar product", "cosine similarity", "projection", "orthogonal", "angle between vectors", "weighted sum"],
    summary: "One number that says how much two vectors point the same way.",
    idea: {
      what: "The dot product is a calculation that turns two vectors into one number: multiply the numbers in the same place, then add the results. A large result means that the two point in a similar direction. Divided by both lengths it becomes the **cosine similarity**, which is always between −1 and 1.",
      problem: "A film service knows your taste as [action, romance] = [5, 1], and every film as a vector of the same kind. It needs one number per film that says how well the film fits you. The dot product is that number, and it is fast enough for millions of films.",
      example: {
        say: "You are [5, 1]: you love action and care little for romance. For every film, multiply action by action and romance by romance, and add.",
        table: { head: ["Film", "Vector", "Calculation", "Dot product"], rows: [["Car chase", "[4, 0]", "5×4 + 1×0", "20"], ["Love in the rain", "[0, 5]", "5×0 + 1×5", "5"], ["Spy in love", "[3, 3]", "5×3 + 1×3", "18"]] },
        then: "The car chase fits best and the romance worst. Your strong wish for action counts five times as much as your weak one for romance. A dot product is a **weighted sum**: one vector holds the values, the other says how much each one counts.",
      },
      words: [
        { term: "Dot product", means: "multiply place by place, then add. Written a · b." },
        { term: "Cosine similarity", means: "the dot product divided by both lengths. 1 means the same direction, 0 unrelated, −1 opposite." },
        { term: "Orthogonal", means: "at a right angle. The dot product is then 0." },
        { term: "Projection", means: "the shadow that one arrow throws on the line of the other." },
      ],
    },
    intuition: ["Two people push a car. If both push forward, their strength adds up. If one pushes from the side, it does not help at all. If one pushes against the other, it takes something away. The dot product measures how much of one push goes in the direction of the other."],
    picture: [
      { d: { kind: "grids", items: [{ m: [[3], [1]], name: "a" }, "·", { m: [[1], [3]], name: "b" }, "=", "3×1 + 1×3 = 6"] }, say: "Pair the numbers up, multiply each pair and add the results." },
      { d: { kind: "bars", items: [{ t: "Same direction", v: 1, note: "+1", tone: "pos" }, { t: "Right angle", v: 0, note: "0", tone: "plain" }, { t: "Opposite", v: -1, note: "−1", tone: "neg" }] }, say: "The cosine similarity runs from +1 (the same) through 0 (unrelated) to −1 (opposite)." },
    ],
    bench: "Drag the tips of the two arrows. The thick lime bar is the shadow of b on a.",
    experiments: [
      { try: "Turn b until the dot product is zero. What is special about the angle?", set: { ax: 3, ay: 1, bx: -1, by: 3 }, see: "It is a right angle, whatever the lengths are. A dot product of zero means that the two have nothing to do with each other." },
      { try: "Make b twice as long without turning it.", set: { ax: 3, ay: 1, bx: 2, by: 4 }, see: "Compared with b = [1, 2], the dot product doubles from 5 to 10. Angle and cosine stay the same. If only the direction matters, use the cosine." },
      { try: "Turn b past the right angle.", set: { ax: 3, ay: 1, bx: -3, by: 1 }, see: "The dot product is −8. A minus sign means that the arrows point away from each other." },
    ],
    hood: [
      "**1. Pair up** the numbers in the same place. Both vectors must have the same length.",
      "**2. Multiply** each pair. The pairs do not depend on each other, so a chip does many at once.",
      "**3. Add** all products to one number.",
      "**4. For the cosine**, divide by the length of each vector. Many programs normalise all vectors once, when they store them. Then the plain dot product already is the cosine.",
      "Chips for AI are built around this “multiply, then add”. Most of the electricity spent on AI goes into dot products.",
    ],
    maths: [
      { say: "The dot product by arithmetic:", tex: "\\mathbf{a}\\cdot\\mathbf{b} = \\sum_i a_i b_i = a_1b_1 + a_2b_2 + \\dots + a_nb_n", where: [["\\mathbf{a}\\cdot\\mathbf{b}", "one number, not a vector"], ["a_i b_i", "the product of the two numbers in place $i$"]] },
      { say: "The same number by geometry. The two always agree:", tex: "\\mathbf{a}\\cdot\\mathbf{b} = \\lVert\\mathbf{a}\\rVert\\,\\lVert\\mathbf{b}\\rVert\\cos\\theta", where: [["\\lVert\\mathbf{a}\\rVert", "the length of $\\mathbf{a}$"], ["\\theta", "the angle between the two arrows"], ["\\cos\\theta", "1 at an angle of 0°, 0 at 90° and −1 at 180°"]] },
      { say: "Solve for the cosine, and you have the cosine similarity:", tex: "\\cos\\theta = \\frac{\\mathbf{a}\\cdot\\mathbf{b}}{\\lVert\\mathbf{a}\\rVert\\,\\lVert\\mathbf{b}\\rVert}" },
      { say: "For $\\mathbf{a}=[3,1]$ and $\\mathbf{b}=[1,3]$, both of length $\\sqrt{10}$:", tex: "\\cos\\theta = \\frac{3\\cdot1+1\\cdot3}{\\sqrt{10}\\,\\sqrt{10}} = \\frac{6}{10} = 0.6" },
    ],
    code: "import numpy as np\n\na = np.array([3.0, 1.0])\nb = np.array([1.0, 3.0])\n\na @ b                                             # 6.0\na @ b / (np.linalg.norm(a) * np.linalg.norm(b))   # 0.6, the cosine\n\nyou = np.array([5, 1])\nfilms = np.array([[4, 0], [0, 5], [3, 3]])\nfilms @ you                                       # [20  5 18], all films at once",
    detail: {
      use: ["You want to know how well two things fit together: a person and a film, a question and a document.", "You want a sum in which some values count more than others. Every neuron of a network does this.", "Cosine: you compare texts or pictures by meaning, and length should not matter."],
      avoid: ["Size is what you care about. The cosine says that [1, 1] and [100, 100] are the same.", "You want to know how far apart two points are. Use the distance."],
      mistakes: [
        { see: "Popular or long items always win the comparison.", fix: "Longer vectors give larger dot products in any direction. Divide by the lengths, which gives the cosine." },
        { see: "Two different things have a cosine near 1.", fix: "If all numbers are positive, all arrows point roughly the same way. Subtract the average of every column first." },
        { see: "The result is a vector and not a number.", fix: "In NumPy, a * b multiplies without adding. Write a @ b." },
      ],
      compare: { head: ["Question", "Use"], rows: [["Do they point the same way?", "Cosine similarity"], ["Do they fit, and how strongly?", "Dot product"], ["How far apart are they?", "Distance"]] },
    },
    practice: ["A music app stores each song and each listener as a vector of a few hundred numbers. To recommend something, it takes the dot product of you with every song and plays the largest. Search engines, face recognition and the attention inside language models work the same way."],
    quiz: [
      { q: "What is $[2, 0, 1] \\cdot [1, 5, -2]$?", options: ["0", "4", "9"], answer: 0, why: "2×1 + 0×5 + 1×(−2) = 0. These two are at right angles, although you could not see that from the numbers." },
      { q: "Two word vectors have a cosine of 0.95. What does that suggest?", options: ["One is 95% as long as the other", "The words are used in similar ways", "The words share 95% of their letters"], answer: 1, why: "The cosine compares directions only. Nearly the same direction means that the model treats the words nearly alike." },
    ],
    deeper: [
      "**Room for many ideas.** In high dimensions, two random arrows are almost always close to a right angle. With 1,000 dimensions, their cosine is typically within about 0.03 of zero. So there is room for a huge number of nearly unrelated directions, and a model can keep far more ideas apart than it has dimensions.",
      "**The shadow.** The projection of b on a has the length $\\mathbf{a}\\cdot\\mathbf{b}/\\lVert\\mathbf{a}\\rVert$. Fitting a line to data and reducing the number of columns are both projections.",
    ],
  },
  {
    slug: "basis-and-span", title: "Basis and span", chapter, minutes: 10, also: ["linear combination", "linear independence", "coordinates", "span", "basis vectors", "subspace", "change of basis"],
    summary: "Which places you can reach with a few arrows, and how many arrows you need.",
    idea: {
      what: "A basis is a smallest set of vectors from which you can build every other one, by stretching them and adding them up. The **span** of some vectors is everything that you can build from them, whether that is everything or not.",
      problem: "A table has the columns “price in rupees”, “price in dollars” and “weight”. It looks like three facts about each product, but it holds only two: the second price is the first one times a constant. Span and basis tell you how many facts there really are. Models get confused by repeated columns, and storing them is a waste.",
      example: {
        say: "You may walk only in steps of a = [2, 1] and b = [−1, 2], and you want to reach [3, 4]. How many steps of each? Try a few pairs, and add.",
        table: { head: ["Steps along a", "Steps along b", "You end at", "Reached?"], rows: [["1", "1", "[2, 1] + [−1, 2] = [1, 3]", "no"], ["2", "0", "[4, 2]", "no"], ["2", "1", "[4, 2] + [−1, 2] = [3, 4]", "yes"]] },
        then: "Two steps along a and one along b. No other pair works. With these two arrows you can reach every place on the map, each in exactly one way, so they are a basis. If b were [4, 2], it would lie on the same line as a, and [3, 4] could not be reached at all.",
      },
      words: [
        { term: "Linear combination", means: "stretch some vectors and add them, such as 2a + 1b." },
        { term: "Span", means: "all places that you can reach with linear combinations." },
        { term: "Independent", means: "none of the vectors can be built from the others. Each one adds a new direction." },
        { term: "Coordinates", means: "how much of each basis vector you need. In the example, 2 and 1." },
      ],
    },
    intuition: ["A printer has the inks cyan, magenta and yellow. Mixed in different amounts, they give every other colour it can print. That is their span. A fourth cartridge with green would be no gain, since green is already a mix of cyan and yellow. The three inks are a basis: enough for everything, and none of them is spare."],
    picture: [{ d: { kind: "flow", nodes: [{ t: "1 arrow", s: "reaches a line" }, { t: "2 independent arrows", s: "reach a plane", tone: "neg" }, { t: "3 independent arrows", s: "reach a room", tone: "pos" }, { t: "n arrows", s: "reach n dimensions", tone: "goal" }] }, say: "Each independent arrow adds one dimension. An arrow that is not independent adds none." }],
    bench: "The grid shows every place that whole steps along a and b lead to. Drag the lime point, or the two arrows.",
    experiments: [
      { try: "Reach the point [3, 4] with a = [2, 1] and b = [−1, 2].", set: { ax: 2, ay: 1, bx: -1, by: 2, tx: 3, ty: 4 }, see: "2 steps along a and 1 along b, as in the example. These are the coordinates of the point in this basis." },
      { try: "Take the usual arrows, one to the right and one up.", set: { ax: 1, ay: 0, bx: 0, by: 1, tx: 3, ty: 4 }, see: "Now the coordinates are 3 and 4. The point has not moved. Coordinates only describe it, and they depend on the arrows you use." },
      { try: "Put b on the same line as a.", set: { ax: 2, ay: 1, bx: 4, by: 2, tx: 3, ty: 4 }, see: "The grid collapses to one line. Only one independent direction is left, and the lime point is out of reach." },
    ],
    hood: [
      "**1. Put the vectors side by side** as the columns of a table.",
      "**2. Look for a spare one.** If one column can be built from the others, take it away. The span stays the same.",
      "**3. Repeat** until nothing is spare. What is left is a basis of the span, and the number of vectors is its dimension.",
      "**4. Find coordinates.** To express a point in the basis, solve a small set of equations: how much of each vector gives this point?",
      "Computers do not try combinations by hand. They use Gaussian elimination or the singular value decomposition, which has its own lesson.",
    ],
    maths: [
      { say: "A linear combination of vectors:", tex: "\\mathbf{v} = c_1\\mathbf{b}_1 + c_2\\mathbf{b}_2 + \\dots + c_n\\mathbf{b}_n", where: [["\\mathbf{b}_1, \\mathbf{b}_2", "the vectors you may use"], ["c_1, c_2", "how much of each one: the coordinates"], ["\\mathbf{v}", "the place that you reach"]] },
      { say: "The span is the set of all of them:", tex: "\\text{span}(\\mathbf{b}_1,\\dots,\\mathbf{b}_n) = \\{\\,c_1\\mathbf{b}_1+\\dots+c_n\\mathbf{b}_n\\,\\}" },
      { say: "Vectors are independent if only zeros lead back to the start:", tex: "c_1\\mathbf{b}_1+\\dots+c_n\\mathbf{b}_n = \\mathbf{0} \\;\\Rightarrow\\; c_1=\\dots=c_n=0" },
      { say: "In the example:", tex: "2\\begin{bmatrix}2\\\\1\\end{bmatrix} + 1\\begin{bmatrix}-1\\\\2\\end{bmatrix} = \\begin{bmatrix}3\\\\4\\end{bmatrix}" },
    ],
    code: "import numpy as np\n\na, b = [2, 1], [-1, 2]\nB = np.column_stack([a, b])          # the arrows are the columns\n\nnp.linalg.solve(B, [3, 4])           # [2. 1.]  steps along a and b\nnp.linalg.matrix_rank(B)             # 2, both are needed\nnp.linalg.matrix_rank([[2, 4], [1, 2]])   # 1, one of them is spare",
    detail: {
      use: ["You want to know how many independent facts a table holds.", "The data would be simpler in other directions. PCA finds such directions.", "You want to understand why a model behaves badly with columns that repeat each other."],
      avoid: ["The parts are not simply stretched and added. Curved relations need other tools.", "You only want to compare two things. Distance or cosine is enough."],
      mistakes: [
        { see: "The solver says “singular matrix”.", fix: "Your vectors are not independent, so there is no basis. Remove the column that can be built from the others." },
        { see: "Weights of a linear model are huge and change wildly from run to run.", fix: "Two columns nearly repeat each other. The model can trade one against the other. Drop one, or add regularization." },
        { see: "Coordinates from two programs do not agree.", fix: "They may use different bases. Ask which arrows are the units before you compare the numbers." },
      ],
    },
    practice: ["A screen shows millions of colours with three lamps per pixel: red, green and blue are its basis. JPEG describes small squares of a photo in a basis of stripes, from wide to fine. Most squares need only a few of the 64 stripes, so the rest is thrown away and the file gets small."],
    quiz: [
      { q: "What is the span of [1, 2] and [3, 6]?", options: ["The whole plane", "One line", "Two points"], answer: 1, why: "[3, 6] is 3 × [1, 2]. The second vector adds no new direction." },
      { q: "How many vectors does a basis of a space with 768 dimensions have?", options: ["768 vectors, one per dimension", "2 vectors, as in a plane", "As many vectors as you like"], answer: 0, why: "Fewer cannot reach everything, and with more at least one would be spare." },
    ],
    deeper: ["**Bases at right angles.** If all basis vectors have length 1 and stand at right angles, the basis is called orthonormal. Then no equations are needed: each coordinate is simply the dot product of the point with that vector. PCA, the Fourier transform and the singular value decomposition all deliver such bases."],
  },
];
