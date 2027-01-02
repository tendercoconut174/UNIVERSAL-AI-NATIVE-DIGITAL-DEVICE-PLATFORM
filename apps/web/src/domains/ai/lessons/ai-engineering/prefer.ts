import type { Lesson } from "../../../types.ts";

const chapter = "Alignment (teaching a model what people want)";

export const PREFER: Lesson[] = [
  {
    slug: "rlhf", title: "Learning from human feedback (RLHF)", chapter, minutes: 14, also: ["rlhf", "reward model", "ppo", "preference tuning", "alignment", "sycophancy", "reward hacking", "constitutional ai", "scalable oversight"],
    summary: "Train a model to give the answers that people prefer.",
    idea: {
      what: "Learning from human feedback is a way to train a language model on what people prefer. People compare answers, a second model learns their taste, and the first model learns to please it. The usual name is RLHF, for reinforcement learning from human feedback.",
      problem: "A model that has only read the web continues texts. It does not know that you want a short, honest and polite answer. Writing perfect answers for every case would take forever. But nearly everybody can say which of two answers is better.",
      example: {
        say: "The reward model has given points to three answers. The chance that people prefer one to another depends on the difference.",
        table: { head: ["Pair", "Points", "Difference", "Chance that the first wins"], rows: [["A against B", "2.0 and 1.0", "1.0", "73%"], ["A against C", "2.0 and −1.0", "3.0", "95%"], ["B against B", "1.0 and 1.0", "0", "50%"]] },
        then: "The sigmoid turns the difference into a chance. If people disagree with it, the points are corrected.",
      },
      words: [
        { term: "Preference", means: "one vote: this answer is better than that one." },
        { term: "Reward model", means: "a model that gives an answer points, as people would." },
        { term: "Policy", means: "the model that writes the answers." },
        { term: "Reward hacking", means: "getting many points without doing what was meant." },
      ],
    },
    intuition: [
      "It is hard to write the perfect answer. It is easy to say which of two answers is better. That is the idea: do not ask people for solutions, ask them for **comparisons**.",
      "From many comparisons, a second model learns to predict what people like. It becomes the judge (the **reward model**). The assistant then practises against the judge, thousands of times faster than any human could vote.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Two answers" }, { t: "A person picks one", tone: "neg" }, { t: "Reward model", s: "learns the taste", tone: "pos" }, { t: "Assistant", s: "learns to score well", tone: "goal" }], back: "new answers to compare" }, say: "RLHF: **reinforcement learning from human feedback**." },
    ],
    bench: "Eight answers to one question. You are the judge. The assistant below follows the reward model.",
    experiments: [
      { try: "Vote about ten times yourself. Try to be consistent.", set: { voter: "you", push: 1 }, see: "After a few votes the middle panel shows what you seem to value, and the list below shifts. It judges you by your votes, not by your intentions." },
      { try: "Let careful people vote.", set: { voter: "careful", push: 2 }, see: "Being correct gets a high reward, and the right answers take over nearly everything." },
      { try: "Let people vote who are easily charmed.", set: { voter: "charmed", push: 1 }, see: "Friendly and certain now counts for more than correct. The share of right answers goes **down**, although the reward goes up." },
      { try: "Push harder in the same direction.", set: { voter: "charmed", push: 4 }, see: "Almost every reply is now cheerful, sure of itself and wrong. When a measure becomes the target, it stops being a good measure. This is **Goodhart's law**, and it is why the assistant is held close to the original model." },
    ],
    hood: [
      "**1. Start with a model that can follow instructions**, from fine-tuning.",
      "**2. Let it write two answers** to the same question, many times.",
      "**3. People choose the better one.**",
      "**4. Train the reward model** until its points agree with the votes.",
      "**5. Let the policy write answers, and give them points.** Reinforcement learning, often with an algorithm called PPO, makes answers with many points more likely.",
      "**6. Hold it back.** A penalty grows when it moves too far from the model it started as. Without it, the policy finds nonsense that the reward model happens to like.",
      "**7. Test with new people**, not with the reward model.",
      "**About the bench.** With eight answers, the best policy can be calculated directly. A real model has too many possible answers and has to be trained.",
    ],
    maths: [
      { say: "The reward model gives each answer a number $r$. The chance that A beats B depends on the difference:", tex: "P(A \\succ B) = \\sigma\\big(r(A) - r(B)\\big)", where: [["r(A), r(B)", "the points of the answers"], ["\\sigma", "the sigmoid. $\\sigma(1) = 0.73$"]] },
      { say: "That is logistic regression on pairs. Fit it to all votes:", tex: "L = -\\sum_{\\text{votes}} \\log\\sigma\\big(r(\\text{winner}) - r(\\text{loser})\\big)" },
      { say: "Then raise the reward, but stay close to the original model $\\pi_0$. The best policy has a simple form:", tex: "\\pi(y) \\propto \\pi_0(y)\\, e^{\\,r(y)/\\beta}", where: [["\\pi_0", "the model at the start"], ["\\beta", "how strongly it is held back. Large means: change little"]] },
    ],
    code: `import torch.nn.functional as F

def reward_loss(reward_model, prompt, winner, loser):
    """The winner of a vote should get more points than the loser."""
    better = reward_model(prompt, winner)      # one number per answer
    worse = reward_model(prompt, loser)
    return -F.logsigmoid(better - worse).mean()`,
    detail: {
      use: ["Tone, helpfulness and safety, where no rule says what is right.", "You can collect many votes, and you have the machines for reinforcement learning."],
      avoid: ["Results that a program can check. Use checkable rewards, two lessons further on.", "A small team with a list of votes. DPO, the next lesson, is much simpler."],
      mistakes: [
        { see: "Answers become longer and longer.", fix: "Voters like length. Correct for it when you train the reward model." },
        { see: "It agrees with everything the user says.", fix: "Voters reward agreement. Add pairs in which the honest answer wins." },
        { see: "Points rise, and people like it less.", fix: "The policy has found holes in the reward model. Hold it closer to the start, and collect new votes on its present answers." },
      ],
    },
    practice: ["This step turned clumsy language models into helpful assistants.", "It also explains some of their weaknesses. Flattery, long answers and too much certainty are things that voters tend to reward."],
    quiz: [
      { q: "Why ask for comparisons, not for marks from 1 to 10?", options: ["People agree more on which answer is better than on a number", "Comparisons produce more training data from each click people make", "Marks from 1 to 10 cannot be averaged across different raters"], answer: 0, why: "One person's 7 is another's 9. “This one is better” travels well." },
      { q: "Voters prefer longer answers, whatever they say. What will the assistant do?", options: ["Become more thorough", "Pad its answers"], answer: 1, why: "It optimises what is rewarded. You can correct for length when you train the judge." },
    ],
    deeper: ["In **constitutional AI**, a model judges answers by a written set of principles. People write the rules and not each vote. This scales better when millions of comparisons are needed.", "An open question is **scalable oversight**: how do you give feedback on work that you could no longer check yourself?"],
  },
  {
    slug: "preference-optimization", title: "Preference optimization (DPO)", chapter, minutes: 14, also: ["dpo", "direct preference optimization", "alignment", "ipo", "kto", "orpo"],
    summary: "Teach a model from pairs of better and worse answers, without a separate reward model.",
    idea: {
      what: "Preference optimization is training a model directly on pairs of a better and a worse answer. The best known method is direct preference optimization, or DPO.",
      problem: "Classic RLHF needs a reward model, reinforcement learning and up to four large networks in memory at once. That is hard to run and easy to break. If the votes are there, it should be possible to learn from them in an ordinary training loop.",
      example: {
        say: "Two votes, with β = 1. The question is how much more the model favours the winner now than it did at the start.",
        table: { head: ["Vote", "Winner over loser, at the start", "Now", "Change", "Push: 1 − σ(change)"], rows: [["1", "0", "0", "0", "0.50"], ["2", "0", "3", "3", "0.05"]] },
        then: "The first pair is still undecided, so it pushes hard. The second is settled and hardly pushes any more. This keeps the model from drifting without end.",
      },
      words: [
        { term: "Pair", means: "two answers to one question, with the better one marked." },
        { term: "Starting model", means: "a frozen copy of the model before this training. It is the point of reference." },
        { term: "β", means: "how early the push fades. Large keeps the model closer to its start." },
      ],
    },
    intuition: [
      "To teach a cook your taste, you could first train a food critic on your opinions and then let the cook please the critic. Or you could say directly: “this dish rather than that one”, again and again.",
      "**Direct preference optimization** (DPO) does the second. For every pair of answers it makes the preferred one more likely and the other one less likely, and it stops pushing once the model is clearly further in favour of the winner than it was at the start.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "pair of answers", s: "winner and loser" }, { t: "starting model", s: "how much did it favour the winner?" }, { t: "model now", s: "how much does it now?", tone: "goal" }, { t: "push the difference", tone: "pos" }] }, say: "What counts is the change compared with the starting model, not how likely an answer is in itself." },
    ],
    bench: "The eight answers from the last lesson. This time the votes change the model directly.",
    experiments: [
      { try: "Learn from 40 votes by people who check the facts.", set: { voter: "careful", beta: 1, votes: 40, playing: true }, see: "Correct answers become much more frequent. No reward model was trained, and no answer had to be sampled." },
      { try: "The same with voters who like charm.", set: { voter: "charmed", beta: 1, votes: 40, playing: true }, see: "The friendly, confident and wrong answer rises. The method is only as good as the votes." },
      { try: "Loosen the tie to the starting model.", set: { voter: "careful", beta: 0.2, votes: 40, playing: true }, see: "The drift is larger. With a small β the winner has to be far ahead before the push fades." },
      { try: "Tighten it.", set: { voter: "careful", beta: 5, votes: 40, playing: true }, see: "The push fades early. The model changes less and keeps more of its old habits, good and bad." },
    ],
    hood: [
      "**1. Collect pairs:** a question, a better and a worse answer.",
      "**2. Copy the model and freeze the copy.**",
      "**3. For each pair**, work out how likely each answer is, in both models. For a language model, this is the sum over all words of the answer.",
      "**4. Compare the changes.** How much further is the winner ahead than at the start?",
      "**5. Push** the winner up and the loser down, less strongly the further ahead the winner is.",
      "**6. Repeat** for one to three passes over the pairs, and test other skills as well.",
      "**On the bench**, the model is a list of eight scores, and each vote moves two of them. In a language model, the same loss is sent back through the whole network.",
    ],
    maths: [
      { say: "How much more the model favours an answer $y$ than the starting model did. This takes the place of a reward:", tex: "r(y) = \\beta\\,\\ln\\frac{\\pi(y)}{\\pi_{\\text{start}}(y)}", where: [["\\pi(y)", "how likely the model finds the answer now"], ["\\pi_{\\text{start}}(y)", "how likely the frozen copy finds it"]] },
      { say: "The loss for a pair with winner $w$ and loser $l$ is a logistic regression on the difference:", tex: "\\mathcal{L} = -\\ln\\sigma\\big(r(y_w)-r(y_l)\\big)", where: [["y_w, y_l", "the winner and the loser"], ["\\sigma", "the sigmoid"]] },
      { say: "Its slope fades as the winner pulls ahead, so pairs that are already settled stop pushing:", tex: "\\text{push} = \\beta\\,\\big(1-\\sigma(r(y_w)-r(y_l))\\big)", where: [["1-\\sigma", "0.50 and 0.05 in the example"]] },
    ],
    code: "def dpo_loss(model, start, prompt, win, lose, beta=0.1):\n    now   = logp(model, prompt, win) - logp(model, prompt, lose)\n    with torch.no_grad():\n        before = logp(start, prompt, win) - logp(start, prompt, lose)\n    return -F.logsigmoid(beta * (now - before)).mean()",
    detail: {
      use: ["You have a list of pairs and an ordinary training setup.", "Tone, style and format, after fine-tuning."],
      avoid: ["Results that can be checked by a program.", "Your pairs come from a very different model. The model then learns to judge answers that it would never write."],
      mistakes: [
        { see: "The loss falls and answers get worse.", fix: "The votes reward something else, such as length. Read fifty pairs yourself." },
        { see: "The model becomes less likely to give either answer.", fix: "The loss looks only at the difference. Stop earlier, or add some ordinary fine-tuning on the winners." },
        { see: "Other skills suffer.", fix: "Raise β, use fewer passes, and test general skills after each run." },
      ],
    },
    practice: ["DPO is popular for open models, because it needs only pairs and an ordinary training loop.", "The usual order is: pretrain, fine-tune on good examples, then a round or two of DPO. Keep some pairs aside to measure agreement."],
    quiz: [
      { q: "What does DPO leave out, compared with RLHF?", options: ["The human preferences, which DPO no longer needs at all", "The separate reward model and the reinforcement learning stage", "The starting model, which DPO replaces with the tuned one"], answer: 1, why: "The preferences go straight into the loss. The starting model stays, as the point of reference." },
      { q: "The loss is falling, but answers get worse. What is a likely reason?", options: ["The votes reward something other than quality, such as length", "β is exactly right, so the loss falls while quality must fall", "The starting model is too strong and pulls answers back to itself"], answer: 0, why: "The loss measures agreement with the votes. If voters prefer length or charm, the model learns that." },
    ],
    deeper: ["The formula is not a guess. The best model for a reward with a penalty for drifting is $\\pi^*(y) \\propto \\pi_{\\text{start}}(y)\\,e^{r(y)/\\beta}$. Solve it for $r$, put it into the usual model for votes, and the part that cannot be computed cancels out.", "**KTO** needs no pairs, only a thumb up or down for single answers. Use it if that is what your users give you. **IPO** changes the loss so that settled pairs cannot be driven to extremes, which helps with few and clean votes."],
  },
  {
    slug: "grpo", title: "GRPO (learning from checkable rewards)", chapter, minutes: 14, also: ["rlvr", "verifiable rewards", "group relative policy optimization", "reasoning models", "reinforcement fine-tuning", "reward hacking", "verifier"],
    summary: "Let a model try a task many times, check the results by program, and learn from what worked.",
    idea: {
      what: "GRPO is a training method in which a model answers the same question several times, a program checks the answers, and the ways that did better than the others become more likely. The letters stand for group relative policy optimization.",
      problem: "For mathematics and code, you do not need people to vote. The result is right or wrong. But the check only says whether the answer is right and not how to get there. The model has to find good ways by itself.",
      example: {
        say: "Four answers to one question. One was right and gets 1 point, the others 0. The average is 0.25 and the standard deviation 0.43.",
        table: { head: ["Way", "Points", "(points − average) / 0.43", "Effect"], rows: [["guess at once", "0", "−0.58", "less often"], ["step by step", "1", "+1.73", "more often"], ["guess at once", "0", "−0.58", "less often"], ["short working", "0", "−0.58", "less often"]] },
        then: "Nobody said that working step by step is good. It simply beat its group. If all four had been right, or all four wrong, nothing would change.",
      },
      words: [
        { term: "Group", means: "several answers of the model to the same question." },
        { term: "Verifier", means: "the program that checks a result, for example by running tests." },
        { term: "Advantage", means: "how much better an answer did than its group." },
        { term: "Reasoning model", means: "a language model trained to write out long working before it answers." },
      ],
    },
    intuition: ["A class solves the same riddle, everybody in their own way. The teacher only says “right” or “wrong”. Afterwards, the children copy those who got it. No one needed to explain the method. But if the riddle is so easy that all get it, or so hard that none do, the lesson teaches nothing."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "One question" }, { t: "Several answers", tone: "neg" }, { t: "Check by program", s: "right or wrong", tone: "pos" }, { t: "Compare in the group", tone: "goal" }], back: "better ways become more likely" }, say: "There is no reward model and no vote. The check is a program." },
    ],
    bench: "A model can solve a sum in six ways. It does not know which one is good. It tries, and the checker says whether the result was accepted.",
    experiments: [
      { try: "Train for 60 steps on tasks that are just possible.", set: { task: "middle", check: "answer", group: 8, train: 60 }, see: "Right answers rise from 34% to 73%. The model now nearly always works step by step. Checking the result as well would be even better, but it was tried so rarely that it hardly had a chance." },
      { try: "Give it tasks that are far too hard.", set: { task: "hard", check: "answer", group: 8, train: 60 }, see: "Nothing changes. In 98% of the groups all answers were wrong, so none was better than the others." },
      { try: "Use groups of only two.", set: { task: "middle", check: "answer", group: 2, train: 60 }, see: "In more than half of the groups both answers have the same result. Learning is slower: 69%." },
      { try: "Take a careless checker.", set: { task: "middle", check: "stamp", group: 8, train: 60 }, see: "Rewarded answers rise to 94%, and right answers fall to 15%. The model has learned to write “checked” and to stop calculating. This is reward hacking." },
    ],
    hood: [
      "**1. Take a question with a result that can be checked.**",
      "**2. Let the model answer it several times**, for example 16 times, with some randomness.",
      "**3. Check each result by program:** compare the number, run the tests.",
      "**4. Subtract the average of the group** and divide by its spread.",
      "**5. Make each answer more or less likely** by this amount, word by word.",
      "**6. Hold the model near its start**, as in RLHF.",
      "**7. Go on with the next question.**",
      "**Why no second network is needed.** Older methods train a network that estimates how good a situation is. Here, the other answers of the group do this job.",
      "**About the bench.** The model has only six ways to choose from, with fixed chances of success. A language model has endlessly many, but the rule for learning is the same.",
    ],
    maths: [
      { say: "The advantage of answer $i$ is its reward compared with its group:", tex: "A_i = \\frac{r_i - \\bar r}{\\sigma_r}", where: [["r_i", "1 if the result was accepted, otherwise 0"], ["\\bar r", "the average of the group, 0.25 in the example"], ["\\sigma_r", "the standard deviation of the group, 0.43"]] },
      { say: "Each answer is pushed up or down by its advantage:", tex: "\\Delta\\mathbf{w} = \\eta\\,\\frac1G\\sum_{i=1}^{G} A_i\\,\\nabla \\ln \\pi_{\\mathbf{w}}(y_i)", where: [["G", "answers per group"], ["\\eta", "the learning rate"], ["\\pi_{\\mathbf{w}}(y_i)", "how likely the model finds answer $i$"]] },
      { say: "If all rewards in a group are equal, every advantage is zero:", tex: "r_i = \\bar r \\ \\Rightarrow\\ A_i = 0" },
    ],
    code: `import statistics

def advantages(rewards):
    mean, spread = statistics.mean(rewards), statistics.pstdev(rewards)
    if spread == 0:
        return [0.0] * len(rewards)            # all did the same: nothing to learn
    return [(r - mean) / spread for r in rewards]

def reward(answer, expected):
    """Compares only the final number, so that nice words earn nothing."""
    return 1.0 if answer.split("=")[-1].strip() == expected else 0.0

answers = ["= 41", "17 + 25 = 42", "= 32", "= 43"]
print(advantages([reward(a, "42") for a in answers]))   # [-0.577, 1.732, -0.577, -0.577]`,
    detail: {
      use: ["Mathematics, code, logic, and extracting data with known answers.", "The model already gets some of the tasks right."],
      avoid: ["Tone and taste. No program can check them.", "Tasks that it never solves. Begin with easier ones."],
      mistakes: [
        { see: "The reward stays flat.", fix: "Count the groups in which all rewards are equal. If it is most of them, choose easier or harder tasks." },
        { see: "The reward rises, but the results are bad.", fix: "The checker has a hole. Read the answers with the highest reward, and close it." },
        { see: "It changes the tests instead of the program.", fix: "Keep the tests out of its reach." },
      ],
    },
    practice: ["Reasoning models are trained like this. They learn to write longer, to check themselves and to start again, because this leads to right results more often.", "The checker is the most important part. Spend more time on it than on the settings of the training."],
    quiz: [
      { q: "All eight answers to a question were right. What does the model learn from it?", options: ["That all eight ways are good and should be made more likely", "Nothing; none did better than its group, so advantages are zero", "That the question is too easy and should be made harder next time"], answer: 1, why: "None did better than its group, so every advantage is zero." },
      { q: "Your checker accepts any program that ends without an error. What will happen?", options: ["The model learns to write correct programs that pass real tests", "The model learns to write programs that do nothing and exit cleanly", "The checker rejects empty programs, so nothing changes at all"], answer: 1, why: "A program that does nothing ends without an error. The model learns what is rewarded, not what you meant." },
    ],
    deeper: ["GRPO became widely known with DeepSeek-R1 in early 2025. Later variants change the details. **DAPO**, for example, skips groups in which all rewards are equal and draws new questions instead. This saves the most when many tasks are too easy or too hard.", "Learning only from the final result can reward working that is wrong but lucky. A **process reward** gives points for each step. It needs a judge for steps, and that judge can be fooled as well."],
  },
];
