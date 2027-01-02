import type { Lesson } from "../../../types.ts";

const chapter = "Learning to act";

export const ACTING: Lesson[] = [
  {
    slug: "imitation-learning", title: "Imitation learning", chapter, minutes: 13, also: ["behaviour cloning", "behavior cloning", "dagger", "learning from demonstrations", "robot learning", "self-driving", "distribution shift", "expert demonstrations", "teleoperation"],
    summary: "Learn to act by copying what an expert does.",
    idea: {
      what: "Imitation learning means that a program learns to act by watching an expert and copying what they do in each situation.",
      problem: "A robot should learn to drive along a corridor. Trying things out would cost a hundred crashes, and nobody can write down a formula for good steering. But a person can simply show it.",
      example: {
        say: "The teacher has shown four moments. Now the car is 0.2 m to the left of the middle and points straight ahead.",
        table: { head: ["Place", "Direction", "The teacher steered"], rows: [["0 m", "straight", "0°"], ["0.1 m left", "straight", "3° to the right"], ["0.1 m right", "straight", "3° to the left"], ["0 m", "a little left", "5° to the right"]] },
        then: "The most similar moment is “0.1 m left”, so the pupil steers 3° to the right. At 0.8 m to the left it would do just the same, which is far too little. Nobody has ever shown it what to do there.",
      },
      words: [
        { term: "Demonstration", means: "a recording of an expert: what they saw and what they did." },
        { term: "Behaviour cloning", means: "the simplest form: learn from the recording what to do in each situation." },
        { term: "State", means: "the situation at one moment, here the place and the direction." },
        { term: "DAgger", means: "letting the pupil act, and the teacher say what would have been right there." },
      ],
    },
    intuition: ["You learn to cook from videos of a famous chef. In the videos nothing ever burns. So you know how to make the sauce, but not what to do when it burns. And yours will.", "It helps to cook yourself, with the chef beside you. Then you are shown exactly what you need: the way out of your own mistakes."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "A small mistake", tone: "neg" }, { t: "A place never shown", s: "a little beside the middle" }, { t: "A larger mistake", tone: "pos" }], back: "further and further out" }, say: "In ordinary learning each mistake stands alone. Here every mistake changes what comes next." },
      { d: { kind: "flow", nodes: [{ t: "Teacher shows" }, { t: "Pupil drives", s: "and gets into trouble", tone: "neg" }, { t: "Teacher writes", s: "what would have been right", tone: "pos" }, { t: "Learn from all of it", tone: "goal" }], back: "one more round" }, say: "The cure, called DAgger: collect the data where the pupil really goes." },
    ],
    bench: "A teacher keeps a car in the middle of a road. The pupil copies the most similar moment it was shown. Then it drives alone, and the wind blows harder than on the day of the lesson.",
    experiments: [
      { try: "Show 120 moments and let the pupil drive.", set: { shown: 120, rounds: 0, nudge: false, wind: 0.15, seed: 1 }, see: "Only 2 of 20 drives arrive. Look at the lower picture: all moments lie in one spot, in the middle. As soon as the wind pushes it out of there, it is lost." },
      { try: "Show ten times as much.", set: { shown: 1200, rounds: 0, nudge: false, wind: 0.15, seed: 1 }, see: "5 of 20. The spot has become denser, but hardly larger. More of the same does not help much." },
      { try: "Go back to 120, and let the teacher correct the pupil in one round.", set: { shown: 120, rounds: 1, nudge: false, wind: 0.15, seed: 1 }, see: "20 of 20, with a total of 344 moments. The orange ones come from the pupil's own drives, from the very places where it had gone wrong." },
      { try: "Or push the car now and then while the teacher drives.", set: { shown: 120, rounds: 0, nudge: true, wind: 0.15, seed: 1 }, see: "20 of 20 with only 120 moments. The pushes forced the teacher to show how to come back." },
      { try: "Let the wind drop, as on the day of the lesson.", set: { shown: 120, rounds: 0, nudge: false, wind: 0.05, seed: 1 }, see: "Everything arrives. In a test under the same easy conditions, the weak pupil looks perfect." },
    ],
    hood: [
      "**1. Record the expert**: for each moment, what they saw and what they did.",
      "**2. Learn from it as from any table**: the situation is the input, the action is the label.",
      "**3. Let the pupil act alone**, first in a simulation or with a person who can take over.",
      "**4. Record where it goes.** These are situations that the expert never got into.",
      "**5. Ask the expert** what would have been right in each of them.",
      "**6. Add this to the data and learn again.** Two or three rounds are often enough.",
      "**About the bench.** The pupil has no network. It looks for the most similar moment and does the same. One drive has 120 steps, and beyond the white lines it is over.",
    ],
    maths: [
      { say: "Learning looks harmless. For each recorded moment, the action should be the one of the expert:", tex: "\\min_\\pi \\sum_t \\lVert \\pi(s_t) - a_t \\rVert^2", where: [["\\pi", "the pupil: a rule from situation to action"], ["s_t", "the situation at moment $t$"], ["a_t", "what the expert did there"]] },
      { say: "But mistakes add up. If the pupil errs with a small chance in each step, the damage over $T$ steps grows like:", tex: "\\varepsilon\\,T^2 \\quad\\text{instead of}\\quad \\varepsilon\\,T", where: [["\\varepsilon", "the chance of a mistake per step, for example 0.01"], ["T", "the number of steps. Twice the way costs up to four times the damage, because after a mistake all later steps suffer. With DAgger it is only twice"]] },
    ],
    code: `import numpy as np

teacher = lambda s: np.clip(-0.5 * s[0] - 1.2 * s[1], -0.4, 0.4)
rng = np.random.default_rng(0)

def drive(policy, wind, steps=120):
    s, seen = np.zeros(2), []                   # place and direction
    for _ in range(steps):
        seen.append(s.copy())
        s[1] += policy(s) + rng.normal(0, wind)
        s[0] += 0.25 * s[1]
        if abs(s[0]) > 1:
            break                               # off the road
    return np.array(seen)

def pupil(states, actions):
    weight = np.array([1, 4])
    return lambda s: actions[np.argmin(((states - s) ** 2 @ weight))]

states = drive(teacher, wind=0.02)
for round in range(3):
    actions = np.array([teacher(s) for s in states])       # the teacher labels everything
    policy = pupil(states, actions)
    print(round, np.mean([len(drive(policy, 0.15)) for _ in range(20)]))
    states = np.vstack([states] + [drive(policy, 0.15) for _ in range(3)])   # DAgger`,
    detail: {
      use: ["If showing is easy and describing is hard: driving, gripping, surgery.", "If trying things out is dangerous or expensive.", "As a start for reinforcement learning, which then improves on the expert."],
      avoid: ["If you want to be better than the expert. A copy is at best as good.", "If the expert sees things that the program cannot see, such as a sound."],
      mistakes: [
        { see: "The error on the recordings is tiny, and the robot fails at once.", fix: "Do not judge it by the recordings. Let it act and count how often it arrives." },
        { see: "It copies something silly: it brakes whenever the brake light is on.", fix: "It has taken a result for a cause. Hide the light, or let the expert correct it." },
        { see: "Two experts pass a tree on different sides, and the robot drives into it.", fix: "It has taken the average. Use a model that can choose one of several actions." },
      ],
      compare: { head: ["", "Imitation", "Reinforcement"], rows: [["Learns from", "an expert", "rewards"], ["Dangerous tries", "few", "many"], ["Can beat the expert", "no", "yes"]] },
    },
    practice: ["The first car that learned to steer by imitation drove in 1989. Its makers already shifted the camera pictures sideways, so that it also saw how to come back.", "Robots for the home learn from people who guide their arms by remote control. Language models begin in the same way: they first copy good answers written by people."],
    quiz: [
      { q: "The pupil makes 1% mistakes on the recordings. Why can it still fail on every long drive?", options: ["After a mistake it is somewhere it was never shown, and errs more", "The 1% figure is a lie; the real error rate must be far higher", "Long drives contain more turns than the recordings ever did"], answer: 0, why: "The recordings only contain situations into which the expert got." },
      { q: "What is the best way to use 100 more minutes of the expert's time?", options: ["100 more perfect drives, to cover more of the road network", "Corrections for the situations into which the pupil got itself", "The same drives again, so the pupil can memorise them better"], answer: 1, why: "On the bench ten times as many perfect moments helped little, and one round of corrections solved it." },
    ],
    deeper: ["Instead of the actions you can also learn the goal: which reward would make the expert act like that? This is called **inverse reinforcement learning**. The robot can then find its own way when the situation is new.", "A round of DAgger needs an expert who can say what they would have done. In a moving car this is hard without holding the wheel. So people often let the car drive, and record only the moments in which the driver takes over."],
  },
  {
    slug: "world-models", title: "World models", chapter, minutes: 14, also: ["model-based reinforcement learning", "dreamer", "model predictive control", "mpc", "imagination", "simulation", "robotics", "dynamics model"],
    summary: "Models that learn how their surroundings behave, so that they can plan in imagination.",
    idea: {
      what: "World models are networks that have learned what happens next: given the present situation and an action, they predict the next situation.",
      problem: "A robot should push a cup to the edge of a table, but not over it. It cannot try this a thousand times with real cups. It would like to try it in its head first.",
      example: {
        say: "The cup stands at 10 cm, and the goal is 30 cm. The model has learned that a push moves it by 8 cm, and a hard push by 15 cm. Three plans in imagination:",
        table: { head: ["Plan", "Predicted places", "Distance to the goal"], rows: [["push, push", "18, 26", "4 cm"], ["push, hard push", "18, 33", "3 cm"], ["hard push, hard push", "25, 40", "10 cm"]] },
        then: "The second plan ends nearest. The robot does only its first push, looks again, and plans anew. If the cup is at 17 and not at 18, the next plan takes this into account.",
      },
      words: [
        { term: "State", means: "everything about the situation that matters, here the place of the cup." },
        { term: "Dream", means: "a series of predicted states, each made from the one before." },
        { term: "Planner", means: "the part that tries many plans in the model and picks the best." },
        { term: "Model predictive control", means: "do the first step of the best plan, look, and plan again." },
      ],
    },
    intuition: [
      "Close your eyes and imagine pushing a glass over the edge of a table. You know what happens without trying. You carry a small model of the world in your head, and it saves you many glasses.",
      "A **world model** is a network that has learned just that: given the present and an action, what comes next? With it, a machine can try out plans in imagination and carry out only the best.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Try things out", s: "in the real world", tone: "neg" }, { t: "Learn", s: "what follows from what" }, { t: "Dream", s: "many plans", tone: "goal" }, { t: "Do", s: "the first step of the best", tone: "pos" }], back: "look again and plan anew" }, say: "Planning again after each step is called **model predictive control**. It forgives small errors of the model, because each new look corrects them." },
    ],
    bench: "A room with a puck that slides and a fan in the middle that blows it round. The puck is never told about the fan. It learns from random pushes, then drives to the goal.",
    experiments: [
      { try: "Learn from 600 pushes, then drive.", set: { tries: 600, ahead: 4, fan: 3, today: 3, real: false, seed: 1, playing: true }, see: "It goes almost straight to the goal in about a dozen moves, although it never practised this journey. It learned how the room works, not a route." },
      { try: "Learn from only 20 pushes.", set: { tries: 20, ahead: 4, fan: 3, today: 3, real: false, seed: 1, playing: true }, see: "It has seen one small part of the room and believes the rest is alike. The dream strays far from the truth, and the puck does not find the goal." },
      { try: "Think 15 steps ahead.", set: { tries: 600, ahead: 15, fan: 3, today: 3, real: false, seed: 1, playing: true }, see: "Now it wanders about and does not arrive within 60 moves. Errors of the model add up along a long dream, and 60 random plans are too few to find a good one among so many possibilities." },
      { try: "Switch the fan on only after it has learned.", set: { tries: 600, ahead: 4, fan: 0, today: 3, real: false, seed: 1, playing: true }, see: "Its dreams are now wrong near the fan. It still arrives, because it looks again after every step. Frequent looking makes up for a poor model, up to a point." },
      { try: "Let it plan with the true laws.", set: { tries: 20, ahead: 4, fan: 3, today: 3, real: true, seed: 1, playing: true }, see: "The planning was never the problem. With the right model of the room, the same planner needs no experience at all." },
    ],
    hood: [
      "**1. Try things out** at random in the real world, and write down: situation, action, next situation.",
      "**2. Train a network** to predict the next situation.",
      "**3. Draw many random plans**, each a few actions long.",
      "**4. Run each plan through the model**, step by step, feeding it its own predictions.",
      "**5. Pick the plan** that comes nearest to the goal.",
      "**6. Do its first action only.** Look at the real world, and go back to step 3.",
      "**About the bench.** The network has 24 units and predicts only the change of speed. It trains 1,500 steps on the recorded pushes, and at each step of the drive it tries 60 random plans. Large systems learn from camera pictures. They first squeeze each picture into a summary, and dream in summaries.",
    ],
    maths: [
      { say: "The model $f$ learns from recorded steps to predict the next state $s$ after an action $a$:", tex: "L = \\lVert f(s_t, a_t) - s_{t+1} \\rVert^2", where: [["f", "the world model"], ["s_t, a_t", "situation and action at moment $t$, for example 10 cm and a push"]] },
      { say: "To look further ahead, it is fed with its own predictions:", tex: "\\hat s_{t+2} = f\\big(f(s_t, a_t),\\, a_{t+1}\\big)", where: [["\\hat s", "a predicted situation. The hat means: not measured"]] },
      { say: "Of many random plans it takes the one that stays closest to the goal $g$ on the whole way:", tex: "\\min_{a_1 \\dots a_H} \\; \\sum_{t=1}^{H} \\lVert \\hat s_t - g \\rVert", where: [["H", "how many steps are planned ahead, on the bench 4"], ["g", "the goal"]] },
    ],
    code: "def act(state, goal, model, H=4, plans=60):\n    a = random_plans(plans, H)               # (plans, H, action)\n    s = state.expand(plans, -1)\n    cost = torch.zeros(plans)\n    for t in range(H):\n        s = model(s, a[:, t])                # one step of the dream\n        cost += (s[:, :2] - goal).norm(dim=1)\n    return a[cost.argmin(), 0]               # do only the first action\n\nwhile not done:\n    state = env.step(act(state, goal, model))",
    detail: {
      use: ["If real tries are slow, expensive or dangerous.", "If the goal changes often. The model of the world stays the same, and only the plan is new.", "To practise rare situations that you hope never to meet."],
      avoid: ["If you have an exact simulator. Then use that.", "If the world depends on things that you cannot measure, such as the mood of other drivers."],
      mistakes: [
        { see: "The plan is perfect in the dream and fails in reality.", fix: "The planner has found a flaw in the model. Train several models, and distrust plans on which they disagree." },
        { see: "Long plans are worse than short ones.", fix: "The errors add up. Plan fewer steps ahead, and look more often." },
        { see: "It fails in a corner it has never visited.", fix: "Send it there to explore. The model only knows what it has seen." },
      ],
      compare: { head: ["", "With a world model", "Without"], rows: [["Real tries needed", "few", "very many"], ["Work per decision", "much, it plans", "little"], ["A new goal", "plan anew", "learn anew"]] },
    },
    practice: ["Experience in the real world is slow and expensive: a robot wears out, and a car must not learn by crashing. In imagination, practice is cheap. DreamerV3 learned to find diamonds in Minecraft from scratch by practising in its own dreams. Makers of self-driving cars use learned simulators for rare and dangerous situations."],
    quiz: [
      { q: "Why does it plan anew after every step?", options: ["Looking again corrects the errors that grow inside the dream", "To use more electricity, which keeps the hardware fully busy", "Because the plan is forgotten as soon as one step is taken"], answer: 0, why: "Errors grow with the length of the dream. A fresh look sets them back to zero." },
      { q: "A plan looks wonderful in the dream and fails in reality. What is a typical reason?", options: ["The planner found a flaw in the model and made use of it", "Reality is wrong whenever it disagrees with a good plan", "The dream was too short to include the difficult final steps"], answer: 0, why: "A search looks for the best score, and errors of the model can look like opportunities. It is reward hacking against your own imagination." },
    ],
    deeper: ["Against that last problem, people train several models and distrust plans on which they disagree. The same disagreement tells an explorer where to look next. Is a language model a world model? It can predict what follows from many actions described in words, and some studies find maps and board positions inside such models. How reliable these are for planning is an open question."],
  },
];
