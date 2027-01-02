import type { Lesson } from "../../../types.ts";

const chapter = "Thinking ahead";

export const AHEAD: Lesson[] = [
  {
    slug: "minimax", title: "Minimax", chapter, minutes: 13, also: ["alpha-beta pruning", "game tree", "game theory", "chess engine", "expectimax", "adversarial search", "zero-sum"],
    summary: "Choose the move that is best even if the other player answers perfectly.",
    idea: {
      what: "Minimax is a rule for games with two players: choose the move after which the best answer of the other player hurts you least.",
      problem: "In chess, a move that wins the queen looks wonderful. But if the other player can then give checkmate, it is the worst on the board. You have to judge a move by what the other one can do next.",
      example: {
        say: "You go left or right, and then the other player goes left or right. The numbers are your points at the end.",
        table: { head: ["You go", "They go left", "They go right", "You can count on"], rows: [["left", "9", "2", "2"], ["right", "5", "4", "4"]] },
        then: "The 9 is tempting. But after “left” the other player goes right, and you get 2. After “right” you get at least 4. So go right.",
      },
      words: [
        { term: "Game tree", means: "a drawing of all moves, all answers to them, and so on." },
        { term: "Leaf", means: "an end of the tree, where the result is known." },
        { term: "Depth", means: "how many moves are looked ahead." },
        { term: "Alpha-beta", means: "a way to skip branches that cannot change the choice." },
      ],
    },
    intuition: ["Two children share a cake: one cuts, the other chooses. The one who cuts does not dream of the bigger piece. They know that the other will take it, so they cut in such a way that the smaller piece is as large as possible.", "That is minimax. Expect the best answer, and make the worst case as good as you can."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Your move", s: "take the largest", tone: "pos" }, { t: "Their move", s: "take the smallest", tone: "neg" }, { t: "The end", s: "your points", tone: "goal" }] }, say: "You think forwards to the end, and then carry the numbers back, from the end to the first move." },
      { d: { kind: "grids", items: [{ m: [[9, 2], [5, 4]], name: "your points" }, "→", { m: [[2], [4]], name: "smallest of each row" }, "→", { m: [[4]], name: "largest of these" }] }, say: "Rows are your moves, columns the answers. First the minimum, then the maximum: that is where the name comes from." },
    ],
    bench: "A small game with two moves at each turn. In orange circles you choose, in blue ones the other player. The lime line is what happens if both play well.",
    experiments: [
      { try: "Look three moves ahead.", set: { depth: 3, skip: false, sorted: false, foe: "best", seed: 1 }, see: "There are endings with 9 points, but you can count on 7. Follow the lime line: at the blue circle the other player turns away from the better ending." },
      { try: "Let the other player toss a coin.", set: { depth: 3, skip: false, sorted: false, foe: "random", seed: 1 }, see: "Now you get 8 points on average, and in each single game more or less. Against someone who errs, minimax is too careful." },
      { try: "Look four moves ahead, and skip what cannot matter.", set: { depth: 4, skip: true, sorted: false, foe: "best", seed: 2 }, see: "The result is still 3, but only 9 of the 16 endings were looked at. As soon as one answer makes a move worse than another that you already have, the rest of its answers do not interest you." },
      { try: "Look at good moves first.", set: { depth: 4, skip: true, sorted: true, foe: "best", seed: 2 }, see: "Now 7 of 16 are enough. The sooner you know a good move, the sooner you can throw out the bad ones. That is why chess programs guess an order first." },
    ],
    hood: [
      "**1. Write down all moves**, all answers to them, and so on, as deep as you can afford.",
      "**2. Give each end a number**: your points, or an estimate if the game is not over.",
      "**3. Go one level back.** If the other player is to move, take the smallest number of their choices.",
      "**4. Go one more back.** If you are to move, take the largest.",
      "**5. At the top, choose the move** with the largest number.",
      "**6. Save work.** You already have a move that gives 4. In another branch the other player can force 2. Then you need not know what else is in that branch.",
      "**About the bench.** The points at the ends are drawn by lot. Everything above them is worked out.",
    ],
    maths: [
      { say: "The value of a position $s$:", tex: "V(s) = \\begin{cases} \\max_a V(s_a) & \\text{you move} \\\\ \\min_a V(s_a) & \\text{they move} \\end{cases}", where: [["s_a", "the position after move $a$"], ["V", "the points you can count on. In the example $\\max(\\min(9, 2), \\min(5, 4)) = 4$"]] },
      { say: "The number of endings, and how many remain if you skip with the best order:", tex: "b^d \\;\\rightarrow\\; \\approx 2\\,b^{d/2}", where: [["b", "moves per turn: 2 on the bench, about 35 in chess"], ["d", "moves looked ahead. With $b = 2$ and $d = 4$ there are 16 endings, and 7 are enough"]] },
    ],
    code: `def value(node, mine, low=float("-inf"), high=float("inf")):
    if isinstance(node, (int, float)):
        return node                       # the end: your points
    best = float("-inf") if mine else float("inf")
    for child in node:
        v = value(child, not mine, low, high)
        if mine:
            best = max(best, v); low = max(low, best)
        else:
            best = min(best, v); high = min(high, best)
        if low >= high:
            break                         # the rest cannot change the choice
    return best

print(value([[9, 2], [5, 4]], mine=True))   # 4`,
    detail: {
      use: ["Games in which both see everything and one wins what the other loses.", "Decisions against an opponent who wants to harm you, such as an attacker.", "Small games that can be worked out to the end."],
      avoid: ["Games with so many moves that you cannot look far, such as Go. Use Monte Carlo tree search.", "Situations without an opponent. Nature does not try to harm you, so take the average."],
      mistakes: [
        { see: "The program wins a piece and loses the game two moves later.", fix: "It stopped to look in the middle of an exchange. Go on until the position is quiet." },
        { see: "It takes for ever.", fix: "Try good moves first, and keep positions that you have already worked out." },
        { see: "It gives up in a lost position.", fix: "It assumes perfect answers. Among equal results, prefer the longer way." },
      ],
      compare: { head: ["", "Minimax", "Tree search with games"], rows: [["Judges a position by", "a formula or the end", "many quick games"], ["Looks at", "all moves", "promising moves"], ["Famous for", "chess", "Go"]] },
    },
    practice: ["Deep Blue beat the world champion in chess in 1997 with this method and special chips. It looked at about 200 million positions per second.", "Today's best chess program, Stockfish, still searches in this way. But a small neural network judges the positions."],
    quiz: [
      { q: "Move A leads to 10 or 1, move B to 6 or 5. The other player answers perfectly. What do you choose?", options: ["A, because of the 10 it could win against a weak reply", "B, because at least 5 are certain whatever they answer", "Either; both moves guarantee at least 5 against any reply"], answer: 1, why: "After A they choose the 1. The minimum of B is 5." },
      { q: "Does skipping branches change the result?", options: ["No, it only leaves out branches that cannot matter any more", "Yes, it becomes less exact, though usually still good enough", "Only when the opponent plays perfectly; otherwise it matters"], answer: 0, why: "A branch is dropped only when it is already certain that you will not go there." },
    ],
    deeper: ["Minimax needs a number for positions in which the game is not over. For a long time people wrote these formulas by hand: a rook is worth five pawns. Networks learn them from games today.", "Some games hide cards. There a fixed best move does not exist, and good players have to mix their moves by chance. Poker programs therefore use another method, which learns from **regret**."],
  },
  {
    slug: "planning-search", title: "Monte Carlo tree search", chapter, minutes: 14, also: ["mcts", "planning and search", "alphago", "tree search", "uct", "lookahead", "planning"],
    summary: "Play many quick games in your head, and look more often at moves that go well.",
    idea: {
      what: "Monte Carlo tree search is a way to choose a move by playing many quick games in imagination. Moves that go well are tried more often than the others.",
      problem: "In Go there are about 250 moves at each turn. Nobody can look at all answers to all of them, and nobody has found a simple formula for how good a position is. Minimax gets stuck.",
      example: {
        say: "You have played 20 quick games in your head, starting with one of three moves:",
        table: { head: ["Move", "Games", "Won", "Share"], rows: [["corner", "12", "9", "75%"], ["centre", "6", "3", "50%"], ["edge", "2", "0", "0%"]] },
        then: "The corner looks best and has had the most games. But the edge was only tried twice, so 0% may be bad luck. The next game goes to a move that is good or hardly known.",
      },
      words: [
        { term: "Monte Carlo", means: "working something out with many random tries. The name comes from the casino." },
        { term: "Playout", means: "one quick game to the end with random moves." },
        { term: "Curiosity", means: "how strongly the search prefers moves it knows little about." },
        { term: "Tree", means: "the moves tried so far, with the answers to them." },
      ],
    },
    intuition: ["You are new in a town and look for a good restaurant for every evening. You often go where it was good. But sometimes you try a place you hardly know, since your one bad evening there may have been chance.", "After a hundred evenings you know the good places well, and have not wasted many evenings on the bad ones."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Choose", s: "a promising line", tone: "goal" }, { t: "Add", s: "one new move" }, { t: "Play on", s: "to the end, at random", tone: "neg" }, { t: "Note the result", s: "in every move of the line", tone: "pos" }], back: "hundreds of times" }, say: "One round of the search. The more rounds, the better the notes." },
    ],
    bench: "Noughts and crosses. The computer plays × and knows only the rules. It has no table of good moves. The orange level shows where its imagined games went.",
    experiments: [
      { try: "Let it think 200 games in a position where it must block.", set: { start: "block", games: 200, curious: 1, seed: 1, playing: false }, see: "Most of its games go to the square that stops your row of three. Nobody told it about blocking. Lines without the block kept ending badly." },
      { try: "Give it only 5 games on the empty board.", set: { start: "empty", games: 5, curious: 1, seed: 1, playing: true }, see: "Its choice is mostly luck. Against an opponent that never errs, it loses most of the 40 games. Try to beat it yourself." },
      { try: "Let it think 1,000 games.", set: { start: "empty", games: 1000, curious: 1, seed: 1, playing: true }, see: "Same rules, same program, only more thinking. Now it hardly ever loses, and that is the best possible against such an opponent." },
      { try: "Take away its curiosity.", set: { start: "empty", games: 200, curious: 0, seed: 1, playing: true }, see: "Nearly all games go to the first move that happened to go well. It loses much more often. Looking only at what already seems good is a way to stay wrong." },
    ],
    hood: [
      "**1. Choose.** Start at the present position. Follow the move with the best mix of “went well” and “hardly known”, again and again.",
      "**2. Add.** At the end of the known part, add one new move.",
      "**3. Play on** to the end with random moves.",
      "**4. Note the result** in every move on the way. A win for one player is a loss for the other.",
      "**5. Repeat** hundreds of times.",
      "**6. Play the move with the most games.** It is a steadier sign than the best share.",
      "**About the bench.** For the question “does it keep the best result?”, the bench works out the perfect answer by trying all games to the end. That is possible here, and hopeless in Go.",
    ],
    maths: [
      { say: "Each move collects its number of games $n$ and its average result $\\bar v$. The search follows the move with the largest value of:", tex: "\\bar v + c\\,\\sqrt{\\frac{\\ln N}{n}}", where: [["n", "the games of this move, for the corner 12"], ["N", "the games of all moves together, here 20"], ["c", "the curiosity. On the bench 1 is a good value"]] },
      { say: "The first part says “it went well”. The second says “I hardly know it”: it is large for moves with few games. $N$ is the number of games for all moves together, and $c$ is the curiosity." , tex: "n \\to \\infty \\;\\Rightarrow\\; \\sqrt{\\tfrac{\\ln N}{n}} \\to 0", where: [["\\infty", "with very many games the second part vanishes, and only the average counts"]] },
    ],
    code: "def search(root, games, c=1.0):\n    for _ in range(games):\n        path, node = [root], root\n        while node.fully_expanded() and node.children:\n            node = max(node.children, key=lambda k:\n                       k.value / k.n + c * sqrt(log(node.n) / k.n))\n            path.append(node)\n        if not node.is_end():\n            node = node.expand()\n            path.append(node)\n        result = play_randomly(node.state)\n        for k in path:\n            k.n += 1\n            k.value += result * k.sign      # seen by the player who moved\n    return max(root.children, key=lambda k: k.n)",
    detail: {
      use: ["Games and puzzles with many moves and clear rules.", "Planning a series of steps if you can simulate each of them.", "If you have no good formula for judging a position."],
      avoid: ["If a single wrong move decides everything and is hard to find. Random games miss it.", "If one step costs real money or cannot be undone. It needs a model in which it can try."],
      mistakes: [
        { see: "It always plays the first move that went well.", fix: "There is too little curiosity. Raise c." },
        { see: "It plays well but overlooks a simple trap.", fix: "Random opponents do not see the trap either. Use more games, or a better playout." },
        { see: "It is slow.", fix: "Keep the tree from the last turn. The part below the move that was played is still valid." },
      ],
      compare: { head: ["", "Minimax", "Monte Carlo"], rows: [["Needs a formula for positions", "yes", "no"], ["More time gives", "a deeper look", "better notes"], ["Can stop at any moment", "hardly", "yes"]] },
    },
    practice: [
      "AlphaGo beat the best Go players with this search and two additions. One network suggested which moves to look at, and another judged positions, so that fewer random games were needed.",
      "Afterwards the search taught the networks, and the better networks improved the search. **AlphaZero** learned chess, shogi and Go in this way, only from the rules.",
    ],
    quiz: [
      { q: "What is curiosity good for in the search?", options: ["It makes the games more fun for the model to play through", "It gives a move with a bad start a second chance to prove itself", "It stops the search wasting time on moves that already look good"], answer: 1, why: "A few random games can mislead. Without further tries the mistake would never be noticed." },
      { q: "A move has won 2 of 2 games, another 60 of 80. Which one is played at the end?", options: ["The one with 2 of 2, because 100% is more than 75% overall", "The one with 60 of 80, because it has been tested much more often", "Neither; both should be played equally often at the end"], answer: 1, why: "Two games say almost nothing. A move only gets 80 games if it has kept going well." },
    ],
    deeper: ["Search needs two things: a way to know what an action leads to, and a way to judge the result. In games both come from the rules. In the real world you often have neither. The lesson on world models learns the first from experience."],
  },
  {
    slug: "self-consistency", title: "Self-consistency (majority vote)", chapter, minutes: 12, also: ["majority voting", "test-time compute", "best of n", "reasoning effort", "reasoning model", "sampling several answers", "thinking tokens", "verifier"],
    summary: "Ask a model the same question several times and take the most common answer.",
    idea: {
      what: "Self-consistency means asking a model the same question several times and taking the answer that comes most often.",
      problem: "A model solves a problem in arithmetic in ten steps. Mostly it is right, but sometimes it slips. You see one answer and cannot tell whether this is one of those times.",
      example: {
        say: "“A shop sells 3 boxes of 14 eggs, and 5 are broken. How many are left?” The model is asked five times.",
        table: { head: ["Try", "Its way", "Answer"], rows: [["1", "3 × 14 = 42, − 5", "37"], ["2", "3 × 14 = 45, − 5", "40"], ["3", "42 − 5", "37"], ["4", "3 × 14 = 42, + 5", "47"], ["5", "42 − 5", "37"]] },
        then: "37 comes three times, the others once each. The right way always leads to the same number, and slips lead to different ones. So 37 wins.",
      },
      words: [
        { term: "Sampling", means: "letting the model choose each word partly by chance, so that every try is a little different." },
        { term: "Majority vote", means: "the answer that comes most often wins." },
        { term: "Test-time compute", means: "extra work spent on a question when it is asked, and not in training." },
        { term: "Independent", means: "one try does not know the others, and does not make the same mistakes." },
      ],
    },
    intuition: ["Ask five strangers for the way to the station. Those who know it all say the same. Those who do not know it point in five different directions. So the direction you hear most often is probably right.", "Unless there is an old sign that sends everybody the wrong way. Then asking more people only makes you surer of the mistake."],
    picture: [
      { d: { kind: "bars", items: [{ t: "37", v: 3, tone: "goal", note: "3 votes" }, { t: "40", v: 1, tone: "neg", note: "1" }, { t: "47", v: 1, tone: "neg", note: "1" }] }, say: "Mistakes spread over many wrong answers, and the right one collects the votes." },
      { d: { kind: "flow", nodes: [{ t: "Question" }, { t: "Several tries", s: "each with its own way", tone: "neg" }, { t: "Count the results", tone: "pos" }, { t: "Most common", tone: "goal" }] }, say: "Only the final answers are compared, and not the ways." },
    ],
    bench: "A model answers thousands of questions, several times each. You set how good one try is and what its mistakes look like.",
    experiments: [
      { try: "One try is right in 60% of the cases. Ask five times.", set: { right: 0.6, votes: 5, wrongs: 5, trap: 0 }, see: "The vote is right in 86%. Nothing about the model has improved. You have paid for four more answers." },
      { try: "Take a weak model: 40% right, but 20 different ways to be wrong, and 21 tries.", set: { right: 0.4, votes: 21, wrongs: 20, trap: 0 }, see: "99%. It is wrong more often than right, and the vote still finds the answer, because no single mistake comes as often." },
      { try: "The same model, but the answer is only yes or no.", set: { right: 0.4, votes: 21, wrongs: 1, trap: 0 }, see: "18%. All its mistakes now land on the same wrong answer, and that wins. With two answers the vote only helps those who are right more than half of the time." },
      { try: "Let it misunderstand 30% of the questions, always in the same way, and ask 41 times.", set: { right: 0.6, votes: 41, wrongs: 5, trap: 0.3 }, see: "The curve rises to about 70% and stays there. A vote removes slips. It cannot remove a mistake that every try shares." },
    ],
    hood: [
      "**1. Write one prompt** that asks for the steps and for a short final answer.",
      "**2. Switch on some chance** (temperature 0.7 or so). Without it, all tries are the same.",
      "**3. Ask several times**, each time from the beginning.",
      "**4. Cut out the final answers** and write them in one form: “37”, not “37 eggs” or “thirty-seven”.",
      "**5. Count, and take the most common.**",
      "**6. Use the count as a warning.** 5 of 5 is a good sign. 2 of 5 means: ask a person, or a better model.",
      "**About the bench.** It draws 3,000 questions by lot. A tie is decided by chance.",
    ],
    maths: [
      { say: "With three tries and only two possible answers, the vote is right if at least two are right:", tex: "P = p^3 + 3p^2(1-p)", where: [["p", "the chance that one try is right. With 0.6: $0.216 + 0.432 = 0.648$"]] },
      { say: "If a share $s$ of the questions is always misunderstood, no number of tries gets past:", tex: "P \\le 1 - s", where: [["s", "with 0.3 the limit is 70%"]] },
    ],
    code: `from collections import Counter
import re

def vote(ask, question, tries=5):
    """ask(question) returns the text of one answer, with some chance in it."""
    answers = []
    for _ in range(tries):
        numbers = re.findall(r"-?\\d+(?:\\.\\d+)?", ask(question))
        if numbers:
            answers.append(numbers[-1])        # the last number is the result
    best, votes = Counter(answers).most_common(1)[0]
    return best, votes / tries                 # also a hint at how sure it is

replies = iter(["42 - 5 = 37", "45 - 5 = 40", "so 37", "42 + 5 = 47", "it is 37"])
print(vote(lambda q: next(replies), "How many eggs?"))   # ('37', 0.6)`,
    detail: {
      use: ["Questions with one short answer: numbers, categories, yes or no.", "If a mistake costs more than a few more calls.", "To find out which answers are doubtful."],
      avoid: ["Long texts. Two good letters are never the same, so there is nothing to count.", "Easy questions. If one try is right in 99% of the cases, five cost five times as much for nothing."],
      mistakes: [
        { see: "All tries give the same answer.", fix: "The temperature is 0. Raise it." },
        { see: "The vote is worse than a single try.", fix: "The model has a common wrong answer. Change the prompt or the model." },
        { see: "The right answer comes often but loses.", fix: "It is written in several ways: 0.5, 1/2, 50%. Bring them to one form first." },
      ],
      compare: { head: ["", "Vote", "Check and choose", "Think longer"], rows: [["Needs", "short answers", "a test that says right or wrong", "a reasoning model"], ["Example", "a sum", "a program with tests", "a proof"], ["Cost", "× tries", "× tries, and the test", "more tokens"]] },
    },
    practice: ["In the paper that introduced it in 2022, 40 tries instead of one raised a large model from 57% to 74% on school problems in mathematics.", "Reasoning models build much of this in. They write long thoughts, notice contradictions and start again. How much they think can often be set, and it costs time and money. For reading a form none is needed, and for a stubborn bug a lot pays off."],
    quiz: [
      { q: "You ask a model five times and take the majority. When does that not help?", options: ["If it makes the same mistake every time", "If each try is right in 70% of the cases, independently"], answer: 0, why: "Voting removes random slips. A shared misunderstanding wins the vote." },
      { q: "A try is right in only 40% of the cases. Can a vote still help?", options: ["Never, because a single try below half cannot be rescued", "Yes, if the wrong answers differ from each other enough", "Yes, if the wrong answers are removed before the vote is counted"], answer: 1, why: "It is enough that the right answer is more common than any single wrong one." },
    ],
    deeper: ["If an answer can be checked, for example by running a program, choose by the check and not by the vote. A single right try among a hundred is then enough. That is why progress in mathematics and programming has been so fast.", "The written thoughts are not always the real reasons. In experiments, models used a hint in the question and did not mention it."],
  },
];
