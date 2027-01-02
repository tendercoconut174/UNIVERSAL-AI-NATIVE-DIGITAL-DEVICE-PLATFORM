import type { Lesson } from "../../../types.ts";

const chapter = "Matrices (tables of numbers)";

export const MATRICES: Lesson[] = [
  {
    slug: "matrices", title: "Matrices", chapter, minutes: 11, also: ["linear transformation", "transpose", "identity matrix", "matrix times vector", "rows and columns", "linear map", "shape"],
    summary: "A table of numbers that turns one vector into another.",
    idea: {
      what: "Matrices are tables of numbers, and a matrix is used as a machine: put a vector in, and a new vector comes out. Each row of the table holds the recipe for one number of the result.",
      problem: "A café sells two set menus and wants to know its shopping list. It would have to work out every ingredient by hand for every order. A matrix stores all recipes in one table. Multiply it by the order, and the whole shopping list comes out at once.",
      example: {
        say: "Menu 1 needs 2 eggs and 1 roll. Menu 2 needs 1 egg and 3 rolls. The order is [4, 5]: four times menu 1 and five times menu 2. For each ingredient, take its row and the order, multiply place by place, and add. That is a dot product.",
        table: { head: ["Ingredient", "Menu 1", "Menu 2", "Row × order", "Needed"], rows: [["Eggs", "2", "1", "2×4 + 1×5", "13"], ["Rolls", "1", "3", "1×4 + 3×5", "19"]] },
        then: "The matrix [[2, 1], [1, 3]] turned the order [4, 5] into the shopping list [13, 19]. A layer of a neural network does the same with thousands of rows: each row is a recipe, and the numbers in it are learned.",
      },
      words: [
        { term: "Row, column", means: "rows lie, columns stand. A 2 × 3 matrix has 2 rows and 3 columns, always in this order." },
        { term: "Entry", means: "one number in the table. $A_{12}$ is the one in row 1, column 2." },
        { term: "Transpose", means: "the table with rows and columns swapped, written $A^\\top$." },
        { term: "Identity", means: "the matrix that changes nothing. It has ones on the diagonal and zeros elsewhere." },
      ],
    },
    intuition: ["Imagine a rubber sheet with a grid drawn on it. You may stretch it, turn it, slant it or flip it, as long as straight lines stay straight and the centre stays put. Every such move is a matrix. To describe the move, you only need to say where two arrows land: one step right and one step up. Every other point follows from those two."],
    picture: [
      { d: { kind: "grids", items: [{ m: [[1, 0.5], [0, 1]], name: "matrix" }, "×", { m: [[2], [2]], name: "point" }, "=", { m: [[3], [2]], name: "where it lands" }] }, say: "Each number of the result is a dot product: one row of the matrix with the point. Here 1×2 + 0.5×2 = 3, and 0×2 + 1×2 = 2." },
    ],
    bench: "A grid moved by a matrix. The orange arrow is its first column and the blue arrow its second. Drag them.",
    experiments: [
      { try: "Stretch sideways and shrink upwards.", set: { a: 2, b: 0, c: 0, d: 0.5 }, see: "The first column is [2, 0]: one step to the right now lands at 2. The second is [0, 0.5]: one step up lands at half the height. The columns say where the two basic steps land." },
      { try: "Turn everything by 45°.", set: { a: 0.71, b: -0.71, c: 0.71, d: 0.71 }, see: "Nothing gets longer, and a square keeps its area. A turn is just four numbers." },
      { try: "Press the plane flat.", set: { a: 1, b: 0.5, c: 0.5, d: 0.25 }, see: "The second column is half the first, so both arrows lie on one line. The whole plane lands on that line. Such a matrix cannot be undone. This is the subject of a later lesson in this chapter." },
    ],
    hood: [
      "**1. Check the sizes.** A matrix with 3 columns takes vectors with 3 numbers. Its number of rows is the length of the result.",
      "**2. Take the first row** and the vector, and form the dot product. This is the first number of the result.",
      "**3. Do the same for every row.** The rows do not depend on each other, so a graphics chip handles them all together.",
      "**4. Or think in columns.** The result is also a mix of the columns: so much of the first, so much of the second. Both ways give the same numbers.",
      "A layer of a neural network is a matrix. Its rows are patterns, and multiplying by an input asks for every pattern how well it fits.",
    ],
    maths: [
      { say: "Each number of the result is a dot product of a row with the vector:", tex: "\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}\\begin{bmatrix} x \\\\ y \\end{bmatrix} = \\begin{bmatrix} ax+by \\\\ cx+dy \\end{bmatrix}", where: [["a, b", "the first row"], ["c, d", "the second row"], ["x, y", "the vector that goes in"]] },
      { say: "Written by columns, it is a mix of them:", tex: "= x\\begin{bmatrix} a \\\\ c \\end{bmatrix} + y\\begin{bmatrix} b \\\\ d \\end{bmatrix}" },
      { say: "For any size, number $i$ of the result is:", tex: "(A\\mathbf{x})_i = \\sum_j A_{ij}\\,x_j", where: [["A_{ij}", "the entry in row $i$ and column $j$"], ["x_j", "number $j$ of the vector"]] },
      { say: "The identity changes nothing, and the transpose swaps rows and columns:", tex: "I\\mathbf{x}=\\mathbf{x}, \\qquad (A^\\top)_{ij} = A_{ji}" },
    ],
    code: "import numpy as np\n\nrecipes = np.array([[2, 1],     # eggs per menu\n                    [1, 3]])    # rolls per menu\norder = np.array([4, 5])\n\nrecipes @ order                 # array([13, 19])\nrecipes.shape                   # (2, 2)  rows first, then columns\nrecipes.T                       # the transpose\n\npoints = np.random.randn(2, 1000)\n(recipes @ points).shape        # (2, 1000): a thousand points at once",
    detail: {
      use: ["Every result is a weighted sum of the inputs.", "The same calculation has to be done for thousands of vectors.", "You want to turn, stretch, slant or flip points, as in graphics."],
      avoid: ["The relation is curved, for example a price that first falls and then rises. A matrix alone only makes straight relations. Networks add a bend after each matrix for this reason.", "The table is just a list of records that you want to look up. Then it is data and not a move."],
      mistakes: [
        { see: "“Shapes (3, 4) and (3,) not aligned.”", fix: "The matrix has 4 columns, but the vector has 3 numbers. Perhaps you need the transpose, or a row is stored as a column." },
        { see: "The result looks right but every number is wrong.", fix: "Rows and columns were mixed up. Test it with a vector like [1, 0]: the answer must be the first column." },
        { see: "A * x gives a table instead of a vector.", fix: "In NumPy, * multiplies entry by entry. For matrix times vector, write A @ x." },
      ],
    },
    practice: ["A photo filter that turns colour into grey is a matrix with one row, which mixes red, green and blue. Games use matrices to place every object on the screen. In a large language model, nearly all of the billions of parameters are entries of matrices."],
    quiz: [
      { q: "A matrix has 3 rows and 4 columns. What goes in, and what comes out?", options: ["4 numbers in, 3 out", "3 numbers in, 4 out", "4 numbers in, 4 out"], answer: 0, why: "Each row needs one number per column, so 4 go in. Each of the 3 rows gives one result." },
      { q: "A matrix is multiplied by [0, 1]. What is the result?", options: ["Its second row, read across", "Its second column, top to bottom", "Its diagonal, top to bottom"], answer: 1, why: "None of the first column and one of the second. That is why the columns show where the basic arrows land." },
    ],
    deeper: ["**Why “linear”?** A matrix treats sums and multiples fairly: $A(\\mathbf{x}+\\mathbf{y}) = A\\mathbf{x}+A\\mathbf{y}$ and $A(k\\mathbf{x}) = kA\\mathbf{x}$. Any rule with these two properties can be written as a matrix. A shift is not among them, since it moves the centre. That is why a network layer is a matrix plus a separate list of shifts, called the bias."],
  },
  {
    slug: "matrix-multiplication", title: "Matrix multiplication", chapter, minutes: 10, also: ["matmul", "matrix product", "composition of transformations", "inner dimensions", "gemm", "associative"],
    summary: "Combine two matrices into one that does both jobs in a single step.",
    idea: {
      what: "Matrix multiplication is a way to combine two matrices into a new one, which has the same effect as using both, one after the other. Each entry of the new matrix is the dot product of a row of the first with a column of the second.",
      problem: "A game turns a figure, then makes it larger, then moves on to the next of 100,000 points. Doing two matrix steps for every point is twice the work. Multiply the two matrices once, and every point needs just one step.",
      example: {
        say: "A = [[1, 2], [3, 4]] and B = [[5, 6], [7, 8]]. For the entry in row 1 and column 2 of the result, take row 1 of A, which is [1, 2], and column 2 of B, which is [6, 8].",
        table: { head: ["Entry", "Row of A", "Column of B", "Calculation", "Result"], rows: [["row 1, column 1", "[1, 2]", "[5, 7]", "1×5 + 2×7", "19"], ["row 1, column 2", "[1, 2]", "[6, 8]", "1×6 + 2×8", "22"], ["row 2, column 1", "[3, 4]", "[5, 7]", "3×5 + 4×7", "43"], ["row 2, column 2", "[3, 4]", "[6, 8]", "3×6 + 4×8", "50"]] },
        then: "So A × B = [[19, 22], [43, 50]]. Try it the other way round: B × A = [[23, 34], [31, 46]]. The order matters.",
      },
      words: [
        { term: "Product", means: "the result of multiplying two matrices, written AB or A @ B." },
        { term: "Inner sizes", means: "the columns of the first and the rows of the second. They must be equal." },
        { term: "Outer sizes", means: "the rows of the first and the columns of the second. They are the size of the result." },
      ],
    },
    intuition: ["Put on your socks, then your shoes. Now try it in the other order. Two moves done one after the other make a new move, and swapping them usually gives something else. In AB, the right-hand matrix B is put on first, because it stands next to the vector."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "point" }, { t: "B moves it", tone: "neg" }, { t: "A moves it again", tone: "pos" }, { t: "AB does both at once", tone: "goal" }] }, say: "Multiplying two matrices gives one matrix that does both moves, the right-hand one first." },
    ],
    bench: "A letter F after two moves. The orange one follows your order. The blue one had the same two moves in the other order.",
    experiments: [
      { try: "Stretch first, then turn.", set: { first: "stretch", then: "rotate" }, see: "The letter was made wider and then turned, so it is now stretched upwards. In the other order it is turned first and then made wider. The two matrices are different." },
      { try: "Make two quarter turns.", set: { first: "rotate", then: "rotate" }, see: "The product is [[−1, 0], [0, −1]], which is half a turn. No angle was used, only multiplying and adding." },
      { try: "Flip it twice.", set: { first: "flip", then: "flip" }, see: "The product is the identity [[1, 0], [0, 1]], so the letter is back where it began. Some matrices undo themselves." },
      { try: "Halve it and then slant it.", set: { first: "half", then: "shear" }, see: "Here both orders give the same result. Making everything smaller by the same factor can be done at any time." },
    ],
    hood: [
      "**1. Check the sizes.** (2 × 3) times (3 × 4) works, because the inner 3s match. The result is 2 × 4.",
      "**2. For each row of the first and each column of the second**, form the dot product and write it where that row and column cross.",
      "**3. Count the work.** Two n × n matrices need about n³ multiplications. For n = 1,000 that is a billion. A graphics chip does it in a small fraction of a second, because all entries can be worked out side by side.",
      "**4. Choose the brackets well.** (AB)C and A(BC) give the same result, but the work can differ a lot. With a vector at the end, always start from the vector.",
    ],
    maths: [
      { say: "Entry $i,j$ of the product is row $i$ of the first with column $j$ of the second:", tex: "(AB)_{ij} = \\sum_k A_{ik}B_{kj}", where: [["A_{ik}", "row $i$, column $k$ of the first matrix"], ["B_{kj}", "row $k$, column $j$ of the second"], ["\\sum_k", "add up over the size that both share"]] },
      { say: "The inner sizes must match, and the outer sizes remain:", tex: "(m\\times \\mathbf{n})\\,(\\mathbf{n}\\times p) \\;\\to\\; (m\\times p)" },
      { say: "The brackets may be moved, but the order may not be changed:", tex: "(AB)C = A(BC), \\qquad AB \\neq BA \\text{ in general}" },
      { say: "Swapping rows and columns of a product turns the order around:", tex: "(AB)^\\top = B^\\top A^\\top" },
    ],
    code: "import numpy as np\n\nA = np.array([[1, 2], [3, 4]])\nB = np.array([[5, 6], [7, 8]])\n\nA @ B          # [[19 22] [43 50]]\nB @ A          # [[23 34] [31 46]]   another result\nA * B          # [[ 5 12] [21 32]]   entry by entry: something else\n\nX = np.random.randn(64, 784)      # 64 pictures, 784 pixels each\nW = np.random.randn(784, 10)      # a layer with 10 outputs\n(X @ W).shape                     # (64, 10)",
    detail: {
      use: ["Several linear steps follow each other and you want them as one.", "A whole batch of inputs goes through the same layer.", "You need every row of one table compared with every column of another, as in attention."],
      avoid: ["You mean entry times entry, for example to mask out some values. That is the elementwise product.", "One matrix is huge and mostly zeros. Use a sparse format, which skips the zeros."],
      mistakes: [
        { see: "“mat1 and mat2 shapes cannot be multiplied (64×784 and 10×784)”.", fix: "The inner sizes are 784 and 10. The second matrix has to be turned: use its transpose." },
        { see: "Turning and shifting an object puts it in the wrong place.", fix: "The order is wrong. The move that should happen first stands on the right." },
        { see: "A long product is very slow.", fix: "Look at the brackets. A(B(Cx)) needs three matrix-times-vector steps, and ((AB)C)x needs two full matrix products first." },
      ],
    },
    practice: ["When a language model reads your question, it multiplies matrices for every layer and every word, and nearly all of its computing time goes there. Chips for AI are compared by how many of these multiplications they manage in a second."],
    quiz: [
      { q: "A is 3×4 and B is 4×2. What size is AB?", options: ["4×4, from the inner numbers", "3×2, from the outer numbers", "They cannot be multiplied at all"], answer: 1, why: "The 4s match and disappear. What is left is 3×2." },
      { q: "Is AB the same as BA?", options: ["Always, order never matters", "Usually not; the order matters here", "Only when both are square"], answer: 1, why: "Turning and then stretching is not the same as stretching and then turning." },
    ],
    deeper: ["**Fewer multiplications than you would think.** In 1969 Volker Strassen found that two 2 × 2 matrices can be multiplied with 7 multiplications instead of 8. Repeated on blocks, this beats n³ for large sizes. In practice, chips mostly use the plain method, because moving the numbers through memory costs more time than multiplying them."],
  },
  {
    slug: "inverse-and-rank", title: "Inverse, determinant and rank", chapter, minutes: 11, also: ["inverse matrix", "determinant", "rank", "singular matrix", "invertible", "system of equations", "ill-conditioned", "pseudo-inverse"],
    summary: "Whether a matrix can be undone, and how to do it.",
    idea: {
      what: "The inverse of a matrix is the matrix that undoes it. Not every matrix has one. Two numbers tell you: the **determinant**, which says how much areas grow, and the **rank**, which counts how many independent directions survive.",
      problem: "You know the bill and want the prices. Table one had 2 coffees and 1 cake and paid 7. Table two had 1 coffee and 1 cake and paid 5. The matrix [[2, 1], [1, 1]] turns prices into bills. To get from bills back to prices, you need its inverse.",
      example: {
        say: "For a 2 × 2 matrix [[a, b], [c, d]] there is a short recipe. The determinant is ad − bc. Swap a and d, change the signs of b and c, and divide everything by the determinant.",
        table: { head: ["Step", "Calculation", "Result"], rows: [["Determinant", "2×1 − 1×1", "1"], ["Inverse", "swap 2 and 1, change the signs of the others, divide by 1", "[[1, −1], [−1, 2]]"], ["Price of a coffee", "1×7 + (−1)×5", "2"], ["Price of a cake", "(−1)×7 + 2×5", "3"]] },
        then: "Check it: 2 coffees and 1 cake cost 2×2 + 3 = 7. If table two had ordered exactly half of table one, the determinant would be 0. The second bill would tell us nothing new, and the prices could not be found.",
      },
      words: [
        { term: "Inverse", means: "the matrix $A^{-1}$ that leads back: first A, then the inverse, and nothing has changed." },
        { term: "Determinant", means: "how many times larger areas become. 0 means that everything is pressed flat." },
        { term: "Rank", means: "how many independent directions are left after the matrix." },
        { term: "Singular", means: "a matrix without an inverse." },
      ],
    },
    intuition: ["You can unfold a folded letter, and you can blow a squeezed ball back into shape. But a shadow on the wall cannot tell you how thick the object was: one direction is gone. A matrix that presses a plane onto a line makes such a shadow, and no inverse can bring the lost direction back."],
    picture: [{ d: { kind: "bars", items: [{ t: "Determinant 2", v: 2, note: "areas double", tone: "pos" }, { t: "Determinant 1", v: 1, note: "areas stay", tone: "plain" }, { t: "Determinant 0.1", v: 0.1, note: "nearly flat", tone: "neg" }, { t: "Determinant 0", v: 0, note: "flat: no way back", tone: "neg" }] }, say: "A negative determinant means that the plane was also flipped over, like a page seen from behind." }],
    bench: "Left: a letter after the matrix, with small errors added. Right: the same letter after the inverse. The dotted outline is the original.",
    experiments: [
      { try: "Squash it a little and undo it.", set: { squash: 0.5, error: 0.02 }, see: "The determinant is 0.75. The letter comes back almost perfectly, with an average error of 0.047." },
      { try: "Squash it a lot, with the same small errors.", set: { squash: 0.95, error: 0.02 }, see: "The determinant is 0.098. The inverse exists, but it blows the errors up about ten times, to 0.461. The letter is ruined. In theory there is a way back, in practice hardly." },
      { try: "Take the errors away.", set: { squash: 0.95, error: 0 }, see: "Now it comes back exactly. The inverse was never wrong. It only made existing errors larger." },
      { try: "Press it completely flat.", set: { squash: 1, error: 0 }, see: "The determinant is 0 and the rank is 1. There is no inverse, however exact your numbers are." },
    ],
    hood: [
      "**1. Write the equations** as matrix times unknowns equals results: $A\\mathbf{x}=\\mathbf{b}$.",
      "**2. Eliminate.** Subtract a multiple of the first row from the others, so that the first unknown disappears from them. Go on with the next row. This is Gaussian elimination.",
      "**3. Read the rank.** Rows that turn into zeros carried nothing new. The rows that are left are the rank.",
      "**4. Solve backwards.** The last row has one unknown. Put its value into the row above, and so on.",
      "**Programs avoid the inverse.** They solve the equations directly, which is faster and more exact than computing $A^{-1}$ first and then multiplying.",
    ],
    maths: [
      { say: "The inverse undoes the matrix, from either side:", tex: "A^{-1}A = AA^{-1} = I", where: [["A^{-1}", "the inverse of $A$"], ["I", "the identity, which changes nothing"]] },
      { say: "For two by two:", tex: "\\begin{bmatrix}a&b\\\\c&d\\end{bmatrix}^{-1} = \\frac{1}{ad-bc}\\begin{bmatrix}d&-b\\\\-c&a\\end{bmatrix}", where: [["ad-bc", "the determinant. If it is 0, you would divide by zero"]] },
      { say: "It solves a system of equations:", tex: "A\\mathbf{x}=\\mathbf{b} \\;\\Rightarrow\\; \\mathbf{x}=A^{-1}\\mathbf{b}" },
      { say: "Determinants multiply along a chain of moves:", tex: "\\det(AB) = \\det A\\cdot\\det B, \\qquad \\det(A^{-1}) = \\frac{1}{\\det A}" },
    ],
    code: "import numpy as np\n\nA = np.array([[2, 1], [1, 1]])      # coffees and cakes per table\nbills = np.array([7, 5])\n\nnp.linalg.det(A)                    # 1.0\nnp.linalg.inv(A)                    # [[ 1. -1.] [-1.  2.]]\nnp.linalg.solve(A, bills)           # [2. 3.]  the better way\n\nnp.linalg.matrix_rank([[2, 1], [4, 2]])   # 1: the second row is no news\nnp.linalg.cond([[1, .95], [.95, 1]])      # 39: errors may grow a lot",
    detail: {
      use: ["You know the results and look for the causes: prices from bills, forces from movements.", "You want to know whether your columns are independent.", "You want to check that a problem has exactly one answer."],
      avoid: ["There are more equations than unknowns, with noise in them. Then look for the best fit with least squares.", "The matrix is nearly singular. Any answer is mostly noise. Collect other data or add regularization.", "The matrix is not square. Only square ones have an inverse. For others there is the pseudo-inverse."],
      mistakes: [
        { see: "“Singular matrix”.", fix: "One row or column can be built from the others. Look for repeated or constant columns." },
        { see: "No error message, but absurdly large numbers.", fix: "The matrix is almost singular. Look at its condition number: 10⁸ means that about 8 digits are lost." },
        { see: "You judge a matrix by its determinant alone.", fix: "The size of the determinant depends on the units. Use the rank or the condition number." },
      ],
    },
    practice: ["Navigation satellites tell your phone its position by solving a small set of equations. If all the satellites stand close together in the sky, the matrix is nearly singular and your position on the map jumps about. Linear regression, too, can be solved in one step this way."],
    quiz: [
      { q: "A matrix has the determinant 0. What does that mean?", options: ["It changes nothing: every arrow stays where it was", "It flattens everything and cannot be undone", "All of its entries are exactly zero"], answer: 1, why: "Areas become 0. Many points land on the same place, so nobody can tell where they came from." },
      { q: "What is the rank of [[1, 2], [3, 6]]?", options: ["1, since rows are multiples", "2, since there are two rows", "0, since the determinant is zero"], answer: 0, why: "The second row is three times the first. Only one independent direction is left." },
    ],
    deeper: ["**Low rank saves space.** A table of 1,000 × 1,000 numbers whose rows are all multiples of one row has rank 1. It can be stored as two lists of 1,000 numbers, which is 2,000 instead of a million. Recommendations and LoRA, a cheap way to adapt large models, rest on this. The next but one lesson shows how to find the best copy of low rank."],
  },
  {
    slug: "eigenvectors", title: "Eigenvectors and eigenvalues", chapter, minutes: 12, also: ["eigenvalue", "eigenvector", "eigendecomposition", "diagonalisation", "power iteration", "covariance matrix", "positive definite", "characteristic polynomial"],
    summary: "The directions that a matrix only stretches and never turns.",
    idea: {
      what: "The eigenvectors of a matrix are special: an eigenvector is an arrow that the matrix makes longer or shorter without turning it. The factor by which it is stretched is called its **eigenvalue**.",
      problem: "Every year some people move from town to village and some from village to town. The same matrix is applied again and again. Where does this lead after 50 years? You could multiply 50 times. Or you find the eigenvectors, and see the answer at once.",
      example: {
        say: "Take the matrix [[2, 1], [1, 2]] and try some arrows. Multiply, and look whether the result points in the same direction as before.",
        table: { head: ["Arrow", "After the matrix", "Turned?", "Stretched by"], rows: [["[1, 0]", "[2, 1]", "yes", "–"], ["[1, 1]", "[3, 3]", "no", "3"], ["[1, −1]", "[1, −1]", "no", "1"]] },
        then: "[1, 1] is an eigenvector with the eigenvalue 3, and [1, −1] is one with the eigenvalue 1. Along these two directions a complicated matrix is plain multiplication by 3 or by 1. After ten rounds, [1, 1] has grown by 3¹⁰ = 59,049, without any matrix work.",
      },
      words: [
        { term: "Eigenvector", means: "an arrow that keeps its line when the matrix is applied." },
        { term: "Eigenvalue", means: "the factor by which it gets longer or shorter. Written λ (lambda)." },
        { term: "Power iteration", means: "apply the matrix again and again until the arrow stops turning. This finds the strongest eigenvector." },
        { term: "Symmetric", means: "a matrix that equals its own transpose. Its eigenvectors stand at right angles to each other." },
      ],
    },
    intuition: ["Spin a globe. Every place on it moves, except the two poles. To describe the spin, name the axis and you are done. Eigenvectors are the axes of a matrix: the few directions that hold still while everything else is swung around."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Any arrow" }, { t: "Split it", s: "along the special directions", tone: "neg" }, { t: "Stretch each part", s: "by its eigenvalue", tone: "pos" }, { t: "Add up", tone: "goal" }] }, say: "Written in terms of its eigenvectors, a matrix does nothing but stretch." },
    ],
    bench: "A blue arrow, and in orange what the matrix makes of it. Turn the blue one until both lie on one line.",
    experiments: [
      { try: "Point the arrow at 45°, which is the direction [1, 1].", set: { m: "stretch", angle: 45, times: 1 }, see: "It is made three times as long and does not turn. This is the first special direction. The second is at 135°, where the length stays as it was." },
      { try: "Start elsewhere, and apply the matrix eight times.", set: { m: "stretch", angle: 100, times: 8 }, see: "The arrow ends almost exactly at 45°. The part along the strong direction was tripled eight times, the other part never grew. This is how the strongest eigenvector is found in practice." },
      { try: "Take the matrix that shrinks.", set: { m: "fade", angle: 120, times: 12 }, see: "One eigenvalue is 1, the other 0.5. What lies along the weak direction halves at every step and is soon gone." },
      { try: "Take the one that turns.", set: { m: "turn", angle: 30, times: 1 }, see: "No arrow keeps its line. The equation has no real solution, only complex ones, and those describe a rotation." },
    ],
    hood: [
      "**1. Small matrices.** Solve the equation below for λ. For two by two it is a quadratic equation. Then find the arrow that belongs to each solution.",
      "**2. Large matrices.** Nobody solves the equation. Power iteration multiplies any starting arrow by the matrix, divides by its length, and repeats until it stops turning. Refined relatives of it (QR, Lanczos) find many directions at once.",
      "**3. Check.** Multiply the matrix by the arrow. The result must be λ times the arrow.",
      "**Read the eigenvalues.** Above 1: this direction grows with every round. Below 1: it fades. Exactly 1: it stays. Negative: it flips every time.",
    ],
    maths: [
      { say: "The direction stays, and only the length changes:", tex: "A\\mathbf{v} = \\lambda\\mathbf{v}", where: [["\\mathbf{v}", "the eigenvector, which must not be the zero vector"], ["\\lambda", "its eigenvalue, a single number"]] },
      { say: "This works only if $A-\\lambda I$ presses some direction flat, so its determinant must be 0. For two dimensions:", tex: "\\det(A-\\lambda I) = \\lambda^2 - (a+d)\\,\\lambda + (ad-bc) = 0" },
      { say: "In the example, $a+d=4$ and $ad-bc=3$:", tex: "\\lambda^2 - 4\\lambda + 3 = (\\lambda-3)(\\lambda-1) = 0 \\;\\Rightarrow\\; \\lambda = 3 \\text{ or } 1" },
      { say: "Repeating the matrix raises the eigenvalues to a power, so the largest one soon drowns the others:", tex: "A^n\\mathbf{v} = \\lambda^n\\mathbf{v}" },
    ],
    code: "import numpy as np\n\nA = np.array([[2., 1.], [1., 2.]])\nvalues, vectors = np.linalg.eigh(A)      # eigh is for symmetric matrices\nprint(values)                            # [1. 3.]\n\n# Power iteration by hand\nv = np.array([1.0, 0.2])\nfor _ in range(50):\n    v = A @ v\n    v = v / np.linalg.norm(v)\nprint(v, np.linalg.norm(A @ v))          # [0.707 0.707] 3.0",
    detail: {
      use: ["The same matrix is applied many times: populations, page rankings, recurrent networks.", "You want the main directions of a cloud of data. They are the eigenvectors of its covariance matrix.", "You want to know whether a repeated process grows, settles or dies out."],
      avoid: ["The matrix is not square. Then use singular values, from the next lesson.", "You only want to solve equations once. That needs no eigenvectors."],
      mistakes: [
        { see: "The library returns complex numbers.", fix: "The matrix turns things. If it should be symmetric, rounding has made it slightly uneven: use eigh, or average it with its transpose." },
        { see: "Two programs return opposite arrows.", fix: "Both are right. If v is an eigenvector, so is −v. Fix the sign yourself if you compare." },
        { see: "Power iteration never settles.", fix: "The two largest eigenvalues are equally strong, or nearly. Then no single direction wins." },
      ],
    },
    practice: ["Google's first ranking of web pages was the strongest eigenvector of a giant matrix of links: follow links at random for long enough, and the share of time spent on each page settles. The natural frequencies of a bridge are eigenvalues too, and engineers make sure that wind and footsteps do not hit them."],
    quiz: [
      { q: "A matrix has the eigenvalues 0.9 and 0.5. What happens to any arrow after a hundred steps?", options: ["It grows without limit", "It shrinks to almost nothing", "It keeps turning, same size"], answer: 1, why: "Every part is multiplied by at most 0.9 a hundred times, and 0.9 to the power of 100 is about 0.00003." },
      { q: "A matrix turns [2, 1] into [8, 4]. What do you know?", options: ["[2, 1] is an eigenvector, eigenvalue 4", "[2, 1] is not an eigenvector, since it grew", "The eigenvalue is 8, the first entry"], answer: 0, why: "[8, 4] is 4 × [2, 1]. The direction stayed the same." },
    ],
    deeper: ["**Positive definite.** If a symmetric matrix has only positive eigenvalues, it is called positive definite, and the landscape that it describes is a bowl. Then there is exactly one lowest point. In training, the ratio of the largest to the smallest eigenvalue says how stretched the bowl is, and so how slowly gradient descent crawls."],
  },
  {
    slug: "singular-values", title: "Singular value decomposition (SVD)", chapter, minutes: 11, also: ["svd", "singular value", "low-rank approximation", "matrix factorisation", "eckart-young", "condition number", "latent factors"],
    summary: "Split any table into layers, from the most important to the least.",
    idea: {
      what: "The singular value decomposition, or SVD, is a way to write any matrix as a sum of simple layers, sorted by importance. Each layer is one column times one row, and its **singular value** says how strong it is. Keep the strong layers, drop the weak ones, and you have a smaller copy that is nearly the same.",
      problem: "A film service has a table of 1 million users and 10,000 films: ten billion numbers. But tastes repeat. A few patterns, such as “likes action” or “likes old films”, explain most of it. The SVD finds these patterns and stores the table with a small part of the numbers.",
      example: {
        say: "Look at this small table: how much three people like three films. Every row is a multiple of [1, 2, 3], so one row and one column can rebuild all nine numbers.",
        table: { head: ["", "Film 1", "Film 2", "Film 3", "Rebuilt as"], rows: [["Asha", "1", "2", "3", "1 × [1, 2, 3]"], ["Bilal", "2", "4", "6", "2 × [1, 2, 3]"], ["Carla", "3", "6", "9", "3 × [1, 2, 3]"]] },
        then: "The column [1, 2, 3] and the row [1, 2, 3] are 6 numbers instead of 9. One layer was enough, so the rank is 1. For a table with 1,000 rows and columns, a layer needs 2,001 numbers instead of a million. Real tables need more than one layer, but often far fewer than their size suggests.",
      },
      words: [
        { term: "Layer", means: "one column times one row, which gives a full table of the simplest kind." },
        { term: "Singular value", means: "the strength of a layer, written σ (sigma). Never negative, sorted from large to small." },
        { term: "Rank", means: "how many layers have a strength above zero." },
        { term: "Low-rank approximation", means: "the copy that you get from the strongest few layers." },
      ],
    },
    intuition: ["Describe a face to someone who draws it. You begin with the outline, then the eyes and the mouth, and last the small lines. After a few sentences the picture is already recognisable. The SVD orders its layers in the same way: the largest shapes first, then ever finer detail. You may stop whenever it is good enough."],
    picture: [{ d: { kind: "flow", nodes: [{ t: "Table" }, { t: "Layer 1", s: "strongest", tone: "pos" }, { t: "+ layer 2", s: "weaker", tone: "neg" }, { t: "+ layer 3 …", s: "weaker still" }, { t: "The table again", tone: "goal" }] }, say: "Add up all layers and you get the table back exactly. Stop early and you get a good copy." }],
    bench: "A picture of 24 × 24 pixels is a table with 576 numbers. The bars show the strength of its layers, and the lime ones are kept.",
    experiments: [
      { try: "Take the checked pattern and keep two layers.", set: { picture: "checks", keep: 2 }, see: "Two layers rebuild it exactly, with 98 numbers instead of 576. The pattern is so regular that its rank is only 2." },
      { try: "Take the ring and keep one, two and then three layers.", set: { picture: "ring", keep: 3 }, see: "One layer keeps 65% and looks like a soft square. Two keep 94.7%, and three keep 99.6% and look like the ring." },
      { try: "Take noise and keep three layers.", set: { picture: "noise", keep: 3 }, see: "The first layer is just the average grey. After it, all layers are about equally weak, and the copy looks nothing like the original. Pure chance has no pattern that could be shortened." },
      { try: "Keep twelve layers of the noise.", set: { picture: "noise", keep: 12 }, see: "Twelve layers need 588 numbers, more than the original has. A smaller copy only pays off if a few layers are enough." },
    ],
    hood: [
      "**1. Multiply the table by its own transpose.** $A^\\top A$ tells how strongly the columns go together.",
      "**2. Find its eigenvectors.** They are the rows of the layers. The square roots of the eigenvalues are the singular values.",
      "**3. Get the columns** by applying A to each of these rows and dividing by the singular value.",
      "**4. Sort** by strength and keep the first k layers.",
      "Libraries use a more exact method that avoids $A^\\top A$. For very large tables they estimate only the first few layers with random samples, which is much faster.",
    ],
    maths: [
      { say: "Any matrix, square or not, can be split like this:", tex: "A = U\\Sigma V^\\top = \\sum_i \\sigma_i\\,\\mathbf{u}_i\\mathbf{v}_i^\\top", where: [["\\sigma_i", "singular value number $i$, with $\\sigma_1\\ge\\sigma_2\\ge\\dots\\ge0$"], ["\\mathbf{u}_i", "the column of layer $i$, with length 1"], ["\\mathbf{v}_i^\\top", "the row of layer $i$, with length 1"]] },
      { say: "The best copy with $k$ layers simply stops early. No other matrix of rank $k$ is closer (Eckart and Young):", tex: "A_k = \\sum_{i=1}^{k} \\sigma_i\\,\\mathbf{u}_i\\mathbf{v}_i^\\top" },
      { say: "The share that is kept:", tex: "\\frac{\\sigma_1^2+\\dots+\\sigma_k^2}{\\sigma_1^2+\\sigma_2^2+\\dots+\\sigma_r^2}", where: [["r", "the rank: how many layers there are"]] },
      { say: "The numbers to store for a table with $m$ rows and $n$ columns:", tex: "k\\,(m+n+1) \\quad\\text{instead of}\\quad m\\,n" },
    ],
    code: "import numpy as np\n\nA = np.random.randn(100, 20)\nU, s, Vt = np.linalg.svd(A, full_matrices=False)\ns[:3]                                   # the three largest singular values\n\nk = 5\ncopy = (U[:, :k] * s[:k]) @ Vt[:k]      # the best copy with 5 layers\n(s[:k] ** 2).sum() / (s ** 2).sum()     # share that is kept",
    detail: {
      use: ["You want a smaller copy of a large table and can accept a small loss.", "You look for hidden patterns, such as tastes in a table of ratings.", "You want to see how many independent facts a table really holds."],
      avoid: ["Most entries are missing. The SVD needs a full table. Recommenders use a relative of it that skips the gaps.", "The singular values fall slowly, as with noise. Then no few layers are enough.", "You need layers that a person can name. They often mix several things."],
      mistakes: [
        { see: "The first layer only shows the average.", fix: "Subtract the mean of each column first. Then you have PCA, which has its own lesson." },
        { see: "The program runs out of memory.", fix: "By default some libraries return full square matrices. Ask for the thin version (full_matrices=False), or for the first k layers only." },
        { see: "One column controls everything.", fix: "It has the largest numbers. Bring the columns to the same scale." },
      ],
      compare: { head: ["", "Eigenvectors", "SVD"], rows: [["Works for", "square matrices, not all", "every matrix"], ["Factors can be", "negative or complex", "zero or positive"], ["Best for", "repeating the same matrix", "splitting and shrinking tables"]] },
    },
    practice: ["LoRA adapts a large language model by learning a change of low rank, often 8 or 16, instead of changing millions of numbers per matrix. Early search engines split a table of words and documents this way, so that a search for “car” also found pages about “automobile”."],
    quiz: [
      { q: "What does a small singular value say about a layer?", options: ["It hardly matters and can be dropped", "It is the most important one", "It matters more than the rest"], answer: 0, why: "Dropping the smallest ones gives the best possible copy with fewer layers." },
      { q: "A table has 1,000 rows and 1,000 columns. How many numbers does a copy with 10 layers need?", options: ["About 1,000,000 numbers in all", "About 20,000 numbers in all", "About 10 numbers, one per layer"], answer: 1, why: "10 × (1,000 + 1,000 + 1) = 20,010, which is 2% of a million." },
    ],
    deeper: ["**Condition number.** The largest singular value divided by the smallest says how much errors can grow when you undo the matrix. That is what ruined the letter in the lesson on the inverse. **Pseudo-inverse.** Turn every layer around and use 1/σ in place of σ, skipping the zeros. The result gives the best answer to equations that have none or many."],
  },
];
