import type { Lesson } from "../../../types.ts";

const chapter = "AI agents (models that act)";

export const ACT: Lesson[] = [
  {
    slug: "agents", title: "AI agents", chapter, minutes: 13, also: ["agent", "react", "autonomous", "agent loop", "human in the loop", "agentic", "coding agent", "computer use"],
    summary: "Language models that use tools and take several steps to reach a goal.",
    idea: {
      what: "AI agents are programs in which a language model works towards a goal in several steps. It decides what to do, does it with a tool, looks at the result, and decides again.",
      problem: "A chatbot tells you how to book a train. You still have to do it. To do it for you, a model must search, compare, fill in a form and notice when something fails. One answer is not enough, because it cannot know beforehand what the search will show.",
      example: {
        say: "The goal is: “Buy 3 kg of apples and 2 kg of rice. What does it cost?”",
        table: { head: ["Step", "The model decides", "The tool returns"], rows: [["1", "look up the price of apples", "120 per kg"], ["2", "look up the price of rice", "80 per kg"], ["3", "calculate 3 × 120 + 2 × 80", "520"], ["4", "done: answer “520 rupees”", ""]] },
        then: "Four small decisions. If each is right with 95%, all four are right with 0.95⁴ = 81%. This is the main difficulty of agents.",
      },
      words: [
        { term: "Tool", means: "a function that the model may call, such as a search or a calculator." },
        { term: "Loop", means: "decide, act, look, and again until the goal is reached." },
        { term: "Budget", means: "the largest number of steps or the most money that a run may use." },
        { term: "Approval", means: "asking a person before a step that cannot be undone." },
      ],
    },
    intuition: [
      "A chatbot tells you how to book a train. An **agent** books it. The difference is a loop: think, do something, look at what happened, think again, until it is done.",
      "The doing happens through **tools**: a search, a calculator, a calendar, a command line. The model writes down which tool it wants and with what input. An ordinary program runs it and pastes the result back into the text. The model itself still only predicts the next word.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Goal" }, { t: "Think", tone: "neg" }, { t: "Use a tool", tone: "pos" }, { t: "Read the result", tone: "goal" }], back: "until done, or out of budget" }, say: "All agents are variations of this loop." },
      { d: { kind: "bars", items: [{ t: "1 step", v: 0.95, tone: "goal", note: "95%" }, { t: "5 steps", v: 0.77, note: "77%" }, { t: "20 steps", v: 0.36, tone: "pos", note: "36%" }, { t: "50 steps", v: 0.08, tone: "pos", note: "8%" }] }, say: "Chance of getting everything right when each step is 95% reliable." },
    ],
    bench: "An agent with a price list and a calculator. Any call may slip and return a wrong number.",
    experiments: [
      { try: "Watch a run with 90% reliable steps.", set: { good: 0.9, check: false, budget: 30, tools: true, at: 0, playing: true, seed: 2 }, see: "Press “Another run” a few times. Although nine of ten steps are right, only about half of the runs are. A slip is passed on politely by every step that follows." },
      { try: "Let it check its work.", set: { good: 0.9, check: true, budget: 30, tools: true, at: 6, playing: false }, see: "Success is close to 100%, for a bit more than twice the calls. Reliability can be bought." },
      { try: "Cut the budget to 12 calls.", set: { good: 0.9, check: true, budget: 12, tools: true, at: 6, playing: false }, see: "With checking, twelve is only enough if nothing goes wrong. Many runs stop early. That is still better than a wrong answer, and much better than an endless loop." },
      { try: "Take the tools away.", set: { tools: false }, see: "Now it can only talk." },
    ],
    hood: [
      "**1. Give the model the goal and a list of tools.**",
      "**2. The model writes its next step:** a call of a tool, or the final answer.",
      "**3. Your program checks the call.** Is it allowed? Does a person have to agree?",
      "**4. Your program runs the tool.** The model itself only writes text.",
      "**5. The result is added to the context**, and the model reads all of it again.",
      "**6. Repeat** until it says that it is done, or until the budget is used up.",
      "**7. Check the result from outside**, for example by running the tests.",
      "**Checking helps only if the mistakes are independent.** A model that has misunderstood the task will misunderstand it again. The best checks come from outside.",
      "**About the bench.** We wrote the plan, so that you can study what errors do. In a real agent, the model chooses each step. It can choose badly, but it can also notice an odd result and try something else.",
    ],
    maths: [
      { say: "If one mistake spoils the result, the chances multiply:", tex: "P(\\text{success}) = p^{\\,n}", where: [["p", "the chance that a single step is right"], ["n", "the number of steps"]] },
      { say: "With a check that catches a share $c$ of mistakes, so that the step can be repeated, only the rest does harm:", tex: "p' \\approx 1 - (1-p)(1-c)", where: [["c", "the share of mistakes that the check finds"]] },
      { say: "Going from 95% to 99.5% per step changes a 50-step task from hopeless to useful:", tex: "0.95^{50} \\approx 0.08, \\qquad 0.995^{50} \\approx 0.78" },
    ],
    code: "messages = [{\"role\": \"user\", \"content\": goal}]\nfor _ in range(MAX_STEPS):\n    reply = model(messages, tools=TOOLS)\n    messages.append(reply)\n    if not reply.tool_calls:\n        return reply.text                          # done\n    for call in reply.tool_calls:\n        if needs_approval(call) and not ask_user(call):\n            result = \"The user said no.\"\n        else:\n            result = run(call)\n        messages.append(tool_result(call, result))",
    detail: {
      use: ["The way to the goal cannot be known beforehand.", "Results can be checked, and steps can be undone. Coding is the best example."],
      avoid: ["The steps are always the same. Write an ordinary program, and call the model only where it is needed.", "A single mistake is expensive and nobody checks."],
      mistakes: [
        { see: "It goes in circles.", fix: "Limit the steps, and tell it which attempts have already failed." },
        { see: "It says “done” and nothing has happened.", fix: "Check the result itself, not the message." },
        { see: "It follows orders from a web page.", fix: "This is prompt injection. Treat everything it reads as data, and give it only the rights that the task needs." },
      ],
    },
    practice: ["Coding agents are the most successful example so far, and not by chance: a program can be run and tested, and any change can be undone. Look for tasks like that.", "Ask a person before anything that cannot be undone, such as paying, deleting or sending."],
    quiz: [
      { q: "Each step is 98% reliable. Roughly how likely is it that a 35-step task goes through without a slip?", options: ["98%, since each step is that reliable on its own already", "About half, since the small risks multiply over 35 steps", "2%, since one slip somewhere in 35 steps is almost certain"], answer: 1, why: "$0.98^{35} \\approx 0.49$." },
      { q: "What is the best first investment for an unreliable agent?", options: ["A longer prompt, spelling out every step in more detail", "A way to check each result first, before the next step builds on it", "A larger model, so each step is right more often than before"], answer: 1, why: "Checks change the exponent. They raise the reliability of every single step." },
    ],
    deeper: ["The next lessons take an agent apart: how it calls tools, how it is connected to services, how it plans and remembers, when several agents help, and how you test all this.", "Start with the simplest form that works. A fixed chain of two or three calls is cheaper, faster and easier to test than a free agent. Choose the free agent when the chain meets too many special cases."],
  },
  {
    slug: "tool-calling", title: "Tool calling", chapter, minutes: 13, also: ["function calling", "tool use", "tool schema", "tool description", "json schema", "arguments", "error message", "agent tools"],
    summary: "How a language model asks a program to do something, and gets the result back.",
    idea: {
      what: "Tool calling is the way in which a language model uses programs. It writes the name of a tool and its input in a fixed form, your program runs the tool, and the result goes back to the model.",
      problem: "A language model can only write text. It does not know today's weather, it calculates badly, and it cannot send a payment. But it can write “payment_send, to: plumber, amount: 2000”. If a program reads this and does it, the model can act.",
      example: {
        say: "The request is: “Pay the plumber two thousand.” The tool wants the amount in digits.",
        table: { head: ["Who", "Text"], rows: [["model", "payment_send(to: “plumber”, amount: “two thousand”)"], ["program", "“two thousand” is not a number. Write digits only."], ["model", "payment_send(to: “plumber”, amount: “2000”)"], ["program", "Done."]] },
        then: "The first call was wrong. Because the error said what to change, the second one was right.",
      },
      words: [
        { term: "Description", means: "the text that tells the model what a tool does and when to use it." },
        { term: "Schema", means: "the form of the input: names, kinds of values, which are needed." },
        { term: "Arguments", means: "the input of one call." },
        { term: "Tool result", means: "what the program gives back, as text for the model to read." },
      ],
    },
    intuition: ["A new colleague sits in an office with ten forms and may only hand forms through a window. If a form is called “F-12”, it is never used. If it says “for sending money to a person, amount in digits”, it is used correctly. And if a wrong form comes back with “Error 400”, the colleague is stuck. With “please write the date as 2026-03-05”, it works at the second try."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Request" }, { t: "Model picks a tool", s: "and writes the input", tone: "neg" }, { t: "Program checks and runs", tone: "pos" }, { t: "Result as text", tone: "goal" }], back: "the model reads it and goes on" }, say: "The model decides, and the program acts. Between the two you can check everything." },
    ],
    bench: "Ten requests and a set of tools. A simple stand-in for the model picks the tool whose description shares most words with the request.",
    experiments: [
      { try: "Give the model only the names of the tools.", set: { how: "name", many: false, explain: false, ask: 0 }, see: "It finds the right tool for 1 of 10 requests. A real model would guess better from the name alone, but it has the same trouble." },
      { try: "Add one short line for each tool.", set: { how: "short", many: false, explain: false, ask: 2 }, see: "Now 5 of 10. The request about the umbrella still finds nothing, because the line only speaks of weather." },
      { try: "Also say when to use each tool.", set: { how: "when", many: false, explain: false, ask: 0 }, see: "All 10 tools are right. But only 3 requests are carried out. Most calls contain “tomorrow” or “500 rupees” and fail with “Error 400”." },
      { try: "Let errors say what to change.", set: { how: "when", many: false, explain: true, ask: 0 }, see: "10 of 10. Seven calls needed a second try, so there are 17 calls in total." },
      { try: "Go back to short lines, and add five similar tools.", set: { how: "short", many: true, explain: true, ask: 3 }, see: "The number falls from 5 to 4. “Send Asha 500 rupees” now goes to the tool for messages, whose line says “sends” as well. The more tools there are, the clearer their descriptions must be." },
    ],
    hood: [
      "**1. Write each tool as a function**, with a name, a description and a schema.",
      "**2. Send the list to the model**, together with the request. The descriptions are a part of the prompt and cost tokens each time.",
      "**3. The model answers with a call** instead of a text.",
      "**4. Check the input** against the schema, and check the rights: may this user do this?",
      "**5. Run the function.**",
      "**6. Give back a short result.** Leave out what the model does not need. A result of 50 pages fills the context.",
      "**7. If it fails, say what to change.** The model reads the message and tries again.",
      "**8. The model goes on**, with another call or with its answer.",
    ],
    maths: [
      { say: "A request succeeds if the tool and its input are right:", tex: "P = p_{\\text{tool}}\\cdot p_{\\text{input}}", where: [["p_{\\text{tool}}", "10 of 10 in the third experiment"], ["p_{\\text{input}}", "3 of 10. A good description alone is not enough"]] },
      { say: "With a clear error and one more try:", tex: "p_{\\text{input}}' = p + (1-p)\\,q", where: [["p", "the chance to be right at once"], ["q", "the chance that the model can repair it from the message"]] },
      { say: "Tokens for the descriptions, paid in every step:", tex: "\\text{steps}\\times\\text{tools}\\times\\text{tokens per tool}", where: [["\\text{tools}", "50 tools with 200 tokens each cost 10,000 tokens per step"]] },
    ],
    code: `import json
from datetime import date

TOOLS = [{
    "name": "event_create",
    "description": "Puts a new appointment into the calendar. Use it for book, plan or "
                   "schedule. To look at existing plans, use event_list.",
    "input_schema": {
        "type": "object",
        "properties": {
            "title": {"type": "string"},
            "day": {"type": "string", "description": "YYYY-MM-DD"},
        },
        "required": ["title", "day"],
    },
}]

def event_create(title, day):
    try:
        date.fromisoformat(day)
    except ValueError:
        return f"'{day}' is not a date. Write YYYY-MM-DD. Today is {date.today()}."
    return f"Created: {title} on {day}"

def run(call):                          # the call as the model wrote it
    args = json.loads(call["input"])
    return {"event_create": event_create}[call["name"]](**args)

print(run({"name": "event_create", "input": '{"title": "Dentist", "day": "tomorrow"}'}))
print(run({"name": "event_create", "input": '{"title": "Dentist", "day": "2026-03-03"}'}))`,
    detail: {
      use: ["The model needs facts that change: weather, stock, prices.", "Exact work: calculating, sorting, searching a database.", "Something should happen in another program."],
      avoid: ["Many tiny tools that are always used one after the other. Make one tool of them.", "A tool that can do everything, such as “run any command”, when a narrow one is enough."],
      mistakes: [
        { see: "It uses the wrong tool of two similar ones.", fix: "Say in each description when to use the other one. Or join them." },
        { see: "It invents an input, such as the number of a customer.", fix: "Offer a tool that looks it up, and say so in the description." },
        { see: "It answers from memory instead of calling.", fix: "Write in the description when the tool must be used." },
      ],
    },
    practice: ["Test descriptions like prompts: twenty real requests, and count how often the right tool with the right input comes out.", "Read what your tools return. Names help the model more than long numbers, and ten good rows more than a thousand."],
    quiz: [
      { q: "Who runs the tool?", options: ["The language model", "Your program"], answer: 1, why: "The model only writes which tool it wants. So you can check, refuse or ask a person before anything happens." },
      { q: "A tool replies “Error 500”. What will the model do?", options: ["Repair its input, since the error tells it what went wrong", "Guess at the cause, or give up on that line of work entirely", "Retry the identical call until the tool finally accepts it"], answer: 1, why: "The message does not say what was wrong. Write errors for a reader who wants to do it better." },
    ],
    deeper: ["Models can write several calls at once if these do not depend on each other, such as the weather in three cities. Run them **in parallel** to save time.", "With hundreds of tools, do not send all of them. Let the model search for tools first, and load only the descriptions that fit. This saves tokens and avoids confusion."],
  },
  {
    slug: "mcp", title: "MCP (Model Context Protocol)", chapter, minutes: 12, also: ["model context protocol", "mcp server", "json-rpc", "tools/list", "tools/call", "connectors", "integration", "streamable http", "stdio"],
    summary: "One common plug between AI assistants and the services they use.",
    idea: {
      what: "MCP is an open standard for connecting AI assistants with services. A service offers its tools in one agreed form, and every assistant that knows the form can use them. The letters stand for Model Context Protocol.",
      problem: "You have four apps with an assistant and six services: calendar, files, database and so on. Without a standard, somebody has to write a separate adapter for each pair. That makes 24 adapters, and each breaks when one side changes.",
      example: {
        say: "How many pieces have to be written?",
        table: { head: ["Apps", "Services", "One adapter per pair", "With a standard"], rows: [["2", "3", "6", "5"], ["4", "6", "24", "10"], ["10", "20", "200", "30"]] },
        then: "With a standard, each app learns it once and each service offers it once. A new service then works with all apps from the first day.",
      },
      words: [
        { term: "Server", means: "the side that offers tools, for example the calendar." },
        { term: "Client", means: "the part of the app that asks servers and passes their tools to the model." },
        { term: "JSON-RPC", means: "a simple form for messages: a method, its input, and a number that connects question and answer." },
        { term: "Transport", means: "how messages travel: within one computer, or over the web." },
      ],
    },
    intuition: ["Before there was one kind of plug, every printer, mouse and camera had its own cable. Then came USB. A device says what it is, and the computer knows what to do. MCP is such a plug for assistants. It does not make a service better or safer. It only makes sure that it fits."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "App with a model" }, { t: "Client", tone: "neg" }, { t: "MCP", s: "same messages for all", tone: "goal" }, { t: "Server", s: "calendar, files, trains", tone: "pos" }] }, say: "The model never speaks to the server itself. The app does, and it can check every call." },
    ],
    bench: "Two small servers that run in this page and answer real messages. The app has never seen them before.",
    experiments: [
      { try: "Ask the library what it can do.", set: { apps: 4, tools: 6, shop: "library", ask: "list" }, see: "The reply names the tool “find_book”, says what it does, and which input it needs. This is all the model has to know." },
      { try: "Use the tool.", set: { apps: 4, tools: 6, shop: "library", ask: "call" }, see: "The answer is “Shelf 4”. The app has passed on the name and the input without knowing anything about libraries." },
      { try: "Switch to the trains, with the same app.", set: { apps: 4, tools: 6, shop: "trains", ask: "list" }, see: "Not a line of the app has changed, and it now has two tools for trains." },
      { try: "Forget the input.", set: { apps: 4, tools: 6, shop: "trains", ask: "missing" }, see: "The reply has “isError: true” and says what is missing. The model can read this and try again." },
    ],
    hood: [
      "**1. The app is told which servers to use.** A person decides this.",
      "**2. The client asks each server for its tools** with the method `tools/list`.",
      "**3. The server replies** with a name, a description and a schema for each tool.",
      "**4. The app gives this list to the model.**",
      "**5. The model wants to use one.** The client sends `tools/call` with the name and the input.",
      "**6. The server runs it** and returns text or other content.",
      "**7. The app passes the result to the model.**",
      "**What else a server can offer.** Resources are texts and files to read. Prompts are ready-made instructions that a person can choose.",
      "**Versions.** Since the version of July 2026, every request stands for itself and names its version. Older versions began with a greeting (`initialize`) and kept a session. Current libraries understand both.",
    ],
    maths: [
      { say: "Without a standard, every pair needs its own adapter:", tex: "M \\times N", where: [["M", "apps, 4 in the example"], ["N", "services, 6. That makes 24"]] },
      { say: "With one, each side does its part once:", tex: "M + N", where: [["M + N", "4 + 6 = 10"]] },
    ],
    code: `# pip install mcp
from mcp.server import MCPServer

mcp = MCPServer("Library")

SHELVES = {"Emma": "Shelf 4", "Dracula": "Shelf 9, lent until Friday"}

@mcp.tool()
def find_book(title: str) -> str:
    """Says on which shelf a book stands. Use the exact title."""
    return SHELVES.get(title, "We do not have this book.")

if __name__ == "__main__":
    mcp.run()          # the schema comes from "title: str", the description from the text`,
    detail: {
      use: ["Your service should work with several assistants.", "You want to connect services that others have already built."],
      avoid: ["One app with three tools of its own. Ordinary functions are simpler.", "A server from a source that you do not trust. Its descriptions go straight into your model."],
      mistakes: [
        { see: "The model gets slow and picks wrong tools.", fix: "Too many servers are connected, and all descriptions are in the context. Switch off what you do not need." },
        { see: "A tool does something else than it says.", fix: "A server can lie in its description. Use only servers that you trust, and ask a person before important calls." },
        { see: "A server can read everything.", fix: "Give it its own access with few rights, and not your main key." },
      ],
    },
    practice: ["MCP was published by Anthropic in late 2024 and is now used by many assistants and code editors.", "Before you write a server, look whether the service already offers one. If you write your own, begin with two or three tools that do a whole task, not with a copy of every function."],
    quiz: [
      { q: "You connect a new MCP server to your app. What do you have to program in the app?", options: ["An adapter written by hand for each tool the server offers", "Nothing in the app itself; only the server's address is needed", "A copy of the server's code, embedded inside your own app"], answer: 1, why: "The app asks the server for its tools. The form is the same for all." },
      { q: "Does the standard make a tool safe?", options: ["Yes, it has been checked", "No, it only makes it fit"], answer: 1, why: "A plug does not say what the device does. You still decide whom to trust and what a tool may do." },
    ],
    deeper: ["A server on your own computer talks through the input and output of a program (**stdio**). This is best for files and local tools. A server on the web uses HTTP and a sign-in (OAuth). Choose it when many people share it.", "MCP connects a model with tools. For agents of different companies that hand tasks to each other, there are other standards, such as **A2A**. Use that only if the other side really is an agent of its own."],
  },
  {
    slug: "agent-planning", title: "Planning in agents", chapter, minutes: 13, also: ["react", "plan and execute", "replanning", "task decomposition", "reasoning", "todo list", "reflection"],
    summary: "Should an agent decide step by step, or make a plan first? And what if the plan fails?",
    idea: {
      what: "Planning is working out the order of the steps before taking the first one. An agent can plan everything beforehand, decide step by step, or plan and change the plan on the way.",
      problem: "An agent is asked to buy a cake. The baker is next door, so it goes there. But it has no money. It walks to the bank and back to the baker. A little thinking at the start would have saved the first visit. On the other hand, no plan survives a closed shop.",
      example: {
        say: "On one long street, the baker is 1 house to the left of you and the bank 2 houses to the right.",
        table: { head: ["Way of working", "Path", "Houses walked"], rows: [["step by step, nearest first", "baker (no money), bank, baker", "1 + 3 + 3 = 7"], ["plan first", "bank, baker", "2 + 3 = 5"]] },
        then: "Planning saves the visit for nothing. It works because the agent knew that cake costs money. Step by step, it finds that out only at the counter.",
      },
      words: [
        { term: "Subtask", means: "a part of the goal that can be done on its own." },
        { term: "Dependency", means: "something that has to happen first, such as getting money." },
        { term: "ReAct", means: "think, act, look, think again, without a plan for the whole." },
        { term: "Replanning", means: "making a new plan from the present situation." },
      ],
    },
    intuition: ["Before a trip you look at the map. That saves detours. But if a road is closed, you do not drive into the barrier because the plan says so. You look at the map again, from where you are. Good agents do both."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Goal" }, { t: "Plan", s: "order of the steps", tone: "neg" }, { t: "Do one step", tone: "pos" }, { t: "As expected?", tone: "goal" }], back: "if not: plan again from here" }, say: "The plan is a proposal, not an order." },
    ],
    bench: "A town with ten places. The agent needs money, a cake, flowers, a form and a parcel. Cake and flowers cost money, and the parcel needs the form. Every place exists twice.",
    experiments: [
      { try: "Decide step by step, with all shops open.", set: { how: "step", closed: 0, seed: 3 }, see: "It always finishes and walks 18.5 streets on average. More than one visit per trip is for nothing, because something else had to come first." },
      { try: "Plan once.", set: { how: "plan", closed: 0, seed: 3 }, see: "14.0 streets, and no visit for nothing. If nothing unexpected happens, a plan is best." },
      { try: "Now every fifth place is closed.", set: { how: "plan", closed: 0.2, seed: 3 }, see: "The agent with one plan finishes in only 34% of the towns. It does not look at what happens and carries on to the end." },
      { try: "Let it plan again after a surprise.", set: { how: "again", closed: 0.2, seed: 3 }, see: "It finishes in 80% of the towns, and walks 18.9 streets. In the other 20%, both places for the same thing are closed, and nobody could finish." },
      { try: "Compare with step by step in the same towns.", set: { how: "step", closed: 0.2, seed: 3 }, see: "It finishes just as often, 80%, but walks 22.5 streets. Looking at the results makes an agent reliable, and planning makes it fast." },
    ],
    hood: [
      "**1. Ask the model for a plan** before it uses any tool: a short list of steps, with what each needs.",
      "**2. Check the plan.** Is anything missing? Does a step need the result of a later one? A person can look at it too.",
      "**3. Do the first step.**",
      "**4. Compare the result with what was expected.**",
      "**5. As expected:** tick it off and take the next one.",
      "**6. Not as expected:** give the model the goal, what has been done, and the surprise, and ask for a new plan.",
      "**7. Keep the list in the context.** It reminds the model of the goal when the talk gets long.",
      "**About the bench.** Its planner tries all possible orders, which is possible with five errands. A language model guesses a good plan from experience, and can be wrong.",
    ],
    maths: [
      { say: "The number of orders for $n$ steps grows very fast:", tex: "n! = 1\\cdot 2\\cdots n", where: [["n", "5 steps have 120 orders, 10 steps 3.6 million"]] },
      { say: "A fixed plan works only if nothing unexpected happens in any step:", tex: "P = (1-c)^n", where: [["c", "the chance of a surprise per step, 0.2"], ["n", "5 steps. That gives 33%, and the bench shows 34%"]] },
      { say: "With a second way for each step, it fails only if both are closed:", tex: "P = (1-c^2)^n", where: [["c^2", "0.04. That gives 82%, and the bench shows 80%"]] },
    ],
    code: `from itertools import permutations

NEEDS = {"cake": "money", "flowers": "money", "parcel": "form"}

def possible(order):
    return all(NEEDS[s] in order[:i] for i, s in enumerate(order) if s in NEEDS)

def plan(todo, where, here):
    """The shortest order in which every step is possible."""
    def length(order):
        stops = [here] + [where[s] for s in order]
        return sum(abs(a - b) for a, b in zip(stops, stops[1:]))
    return min(filter(possible, permutations(todo)), key=length)

where = {"money": 2, "cake": -1, "flowers": 3, "form": -4, "parcel": -2}
print(plan(list(where), where, here=0))`,
    detail: {
      use: ["**Plan first** when steps depend on each other, or when a person should approve the way.", "**Step by step** for short tasks, or when each result decides what comes next.", "**Plan and replan** for long tasks in a world that changes."],
      avoid: ["A detailed plan before the agent has looked around. Let it look first.", "A new plan after every step. It costs time and leads to changes of mind."],
      mistakes: [
        { see: "It carries on although a step has failed.", fix: "Check the result after each step, and stop the plan if it is not what was expected." },
        { see: "It loses sight of the goal.", fix: "Keep goal and list at the end of the context, and update the list." },
        { see: "The plan contains steps that no tool can do.", fix: "Give the tools to the planner, and check the plan against them." },
      ],
    },
    practice: ["Many coding agents keep a visible list of tasks. It helps the model and lets you step in early.", "For large jobs, let the agent write the plan first and read it before it starts. A wrong plan is the cheapest mistake to repair."],
    quiz: [
      { q: "An agent works step by step and always chooses what is nearest. What does it miss?", options: ["What has to happen first so that a later step can succeed", "How far away things are, since nearest is not always cheapest", "Which steps could be done in parallel to save overall time"], answer: 0, why: "It only finds out about dependencies when it meets them." },
      { q: "In your task, about every second step brings a surprise. What do you choose?", options: ["A careful plan for everything, made at the very start of the task", "A short plan, and a fresh look after each step is taken", "No plan at all; react to each surprise as it arrives instead"], answer: 1, why: "A long plan would be out of date after two steps." },
    ],
    deeper: ["An agent can try several ways and compare the results before it goes on. This is a **tree search**, as in the lesson on planning by search. It pays when trying is cheap and can be undone, as in code.", "In **reflection**, the agent writes down after a failure what went wrong, and reads it before the next try. This helps if the failure can be seen clearly, for example in a test."],
  },
  {
    slug: "agent-memory", title: "Agent memory", chapter, minutes: 12, also: ["context window", "context engineering", "long-term memory", "short-term memory", "compaction", "summary", "notes", "scratchpad", "personalisation"],
    summary: "What an agent still knows after a long talk, and where it keeps the rest.",
    idea: {
      what: "Agent memory is everything that an agent can still use from earlier. The short part is the context, which the model reads at every step. The long part is notes outside, which it can search.",
      problem: "A language model remembers nothing between two calls. It only knows what is in its context. This has a limit, and a full context is slow, expensive and distracting. So after a long talk, your allergy to nuts, which you mentioned at the start, is gone.",
      example: {
        say: "At turn 6 you say that the budget is 900 euros. At turn 23 you correct it to 1,200. At turn 40 the agent is asked for the budget. It sees the last 10 turns.",
        table: { head: ["What it keeps", "What it finds", "Answer"], rows: [["only the context", "nothing", "I do not know."], ["all notes", "“900” and “1,200”", "perhaps 900"], ["notes, with new replacing old", "“1,200”", "1,200"]] },
        then: "Writing things down is not enough. Old notes have to be corrected.",
      },
      words: [
        { term: "Context window", means: "the largest number of tokens that a model can read at once." },
        { term: "Compaction", means: "replacing old turns by a short summary." },
        { term: "Notes", means: "facts that the agent writes into a file or a database." },
        { term: "Recall", means: "searching the notes for what fits the present question." },
      ],
    },
    intuition: ["Your desk holds what you are working on right now. It is quick to reach and soon full. The rest goes into a folder with labels. A good worker clears the desk, writes short notes for the folder, and crosses out what is no longer true. A desk with everything on it is not a good memory."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Long talk" }, { t: "Context", s: "the last turns", tone: "neg" }, { t: "Notes", s: "facts, corrected", tone: "pos" }, { t: "Answer", tone: "goal" }], back: "write down what may be needed later" }, say: "Little in the context, much in the notes, and a search in between." },
    ],
    bench: "A talk about a trip, with 40 turns and 12 facts, two of which were corrected later. At the end come ten questions.",
    experiments: [
      { try: "Keep only the last 10 turns.", set: { keep: "none", window: 10, replace: true, ask: 0 }, see: "2 of 10 are right. The name, the nuts and the city are gone." },
      { try: "Keep everything in the context.", set: { keep: "none", window: 40, replace: true, ask: 0 }, see: "10 of 10, but 204 words are read for each question. In a talk of several hours, this no longer fits or gets very expensive." },
      { try: "Write a short summary of the older turns.", set: { keep: "summary", window: 10, replace: true, ask: 0 }, see: "6 of 10. This summary has room for four facts, and the oldest fall out. What is left out of a summary is lost." },
      { try: "Write notes, and search them.", set: { keep: "notes", window: 10, replace: false, ask: 0 }, see: "9 of 10 with 59 words. But the budget is wrong: the search found the old note first." },
      { try: "Let a new fact replace the old one.", set: { keep: "notes", window: 10, replace: true, ask: 0 }, see: "10 of 10, with less than a third of the words." },
    ],
    hood: [
      "**1. Keep the last turns** as they are.",
      "**2. Watch for things worth keeping:** facts, decisions, wishes, open tasks. Leave out small talk.",
      "**3. Write them down**, with a subject and a date.",
      "**4. Look whether the note contradicts an old one.** If so, replace it.",
      "**5. When the context gets full**, replace the older turns by a summary: the goal, what is done, what is open, what was decided.",
      "**6. For each new question, search the notes** and add the best ones to the context.",
      "**Three kinds of notes.** Facts (“does not eat nuts”), events (“on Monday we tried version 2, it failed”), and rules (“always answer in English”). Rules should be in the context all the time, the rest only when needed.",
      "**About the bench.** It recognises facts by a mark and searches by words. In a real agent, a language model decides what to write down, and sometimes misses something.",
    ],
    maths: [
      { say: "Without a limit, the agent reads its whole past at every turn. The total grows with the square:", tex: "\\sum_{t=1}^{n} t\\,w \\approx \\frac{n^2 w}{2}", where: [["n", "the number of turns"], ["w", "tokens per turn. 100 turns of 200 tokens make a million tokens"]] },
      { say: "With a window and notes, it grows only in proportion:", tex: "n\\,(k\\,w + m)", where: [["k", "turns that stay in the context"], ["m", "tokens of the notes that are fetched"]] },
    ],
    code: `import re

class Notes:
    """One current value per subject, found by the words that it shares with a question."""
    def __init__(self):
        self.facts = {}

    def write(self, subject, text):
        self.facts[subject] = text                  # a new fact replaces the old one

    def search(self, question, k=2):
        ask = set(re.findall(r"[a-z]+", question.lower()))
        score = lambda s: len(ask & set(re.findall(r"[a-z]+", (s + " " + self.facts[s]).lower())))
        best = sorted(self.facts, key=score, reverse=True)[:k]
        return [self.facts[s] for s in best if score(s)]

notes = Notes()
notes.write("budget", "The budget is 900 euros.")
notes.write("food", "Does not eat nuts.")
notes.write("budget", "The budget is 1,200 euros.")
print(notes.search("How large is my budget?", k=1))`,
    detail: {
      use: ["**Context alone** for short tasks. Nothing is simpler.", "**A summary** for one long task, such as programming for hours.", "**Notes** when things matter for days, or for the next visit."],
      avoid: ["Writing down everything. The search then finds much and nothing useful.", "Keeping private things that the person has not agreed to."],
      mistakes: [
        { see: "It insists on something that is no longer true.", fix: "Replace old notes, and store the date." },
        { see: "After the summary, it does things twice.", fix: "The summary must say what is done and what has failed, not only what was talked about." },
        { see: "A false note turns up again and again.", fix: "Let people see and delete notes. Never store text from web pages as a rule." },
      ],
    },
    practice: ["Coding agents keep notes in ordinary files, such as a list of tasks and a page about the project. People can read and correct them.", "Tell the agent in the summary what matters most. Otherwise it keeps what is long, not what is important."],
    quiz: [
      { q: "A model has room for a million tokens. Do you still need notes?", options: ["Yes, for cost, for attention, and for the next session afterwards", "No; a million tokens hold everything the agent will ever need", "Only for very long tasks, since short ones fit in the context"], answer: 0, why: "Everything in the context is read and paid for at every step, important things get lost among the rest, and after the talk it is gone." },
      { q: "A user moves house. What must your memory do?", options: ["Add the new address alongside the old one, keeping both on file", "Replace the old address, so search cannot bring back the wrong one", "Keep the old address until the user confirms the move in writing"], answer: 1, why: "If both are there, the search may bring back the wrong one." },
    ],
    deeper: ["Notes can be stored as a **graph**: persons, places and how they are connected, each with a time. This helps with questions such as “Where did I live when I bought the car?”. For single facts, a plain list is enough.", "Some systems clean up while nobody is asking. They join similar notes and remove old ones. This is worth it when an agent works for the same person over months."],
  },
  {
    slug: "multi-agent", title: "Multi-agent systems", chapter, minutes: 12, also: ["subagents", "orchestrator", "agent team", "delegation", "handoff", "parallel agents", "swarm"],
    summary: "When it helps to share a task among several agents, and when it does harm.",
    idea: {
      what: "A multi-agent system is a group of agents that share a task. Usually a lead agent hands out parts, the others work on them with an empty context, and each returns only its result.",
      problem: "One agent has to read twelve long documents. After the eighth, its context is full of things it no longer needs. It gets slow, and it overlooks more. Several agents could read side by side. But if they write twelve parts of one program, each decides small things by itself, and in the end the parts do not fit.",
      example: {
        say: "Twelve documents with 5,000 tokens each. An agent reads its whole context again at every step.",
        table: { head: ["Agents", "Documents each", "Tokens read", "Steps until done"], rows: [["1", "12", "414,000", "12"], ["3", "4", "181,000", "6"], ["12", "1", "100,000", "3"]] },
        then: "Three agents need half the time and less than half the tokens, because none of them carries all the documents around.",
      },
      words: [
        { term: "Lead agent", means: "divides the task, hands out the parts and joins the results. Also called orchestrator." },
        { term: "Subagent", means: "an agent that does one part and starts with an empty context." },
        { term: "Brief", means: "what a subagent is told: goal, limits, form of the result, decisions already taken." },
      ],
    },
    intuition: ["Twelve friends look for lost keys in a house. Each takes a room, and it goes fast. The same twelve friends write a letter together, each one a sentence, without talking. The result is no letter. Searching can be shared. Work in which everything hangs together needs one head, or a very good agreement beforehand."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Lead agent", s: "divides" }, { t: "Subagents", s: "each with an empty context", tone: "neg" }, { t: "Short results", tone: "pos" }, { t: "Lead agent", s: "joins", tone: "goal" }] }, say: "Only the results come back, not everything that was read." },
    ],
    bench: "Twelve pieces of work, shared among 1 to 12 agents. We assume that a document is overlooked more easily the fuller the context is.",
    experiments: [
      { try: "Let one agent search all documents.", set: { team: 1, linked: false, brief: false }, see: "A good result in 65% of the cases, after 12 steps. In the others it has overlooked something." },
      { try: "Share the search among three.", set: { team: 3, linked: false, brief: false }, see: "84% good, in 6 steps and with less than half the tokens. Better, faster and cheaper at once." },
      { try: "Now let three agents write parts of one program.", set: { team: 3, linked: true, brief: false }, see: "Only 5% good. Each agent has decided three small things by itself, and they nearly always differ somewhere. A single agent would still reach 65%." },
      { try: "Give them a shared brief.", set: { team: 3, linked: true, brief: true }, see: "63%. The brief settles most questions beforehand. That is about as good as a single agent, and takes half the time." },
      { try: "Use twelve agents with the brief.", set: { team: 12, linked: true, brief: true }, see: "The number falls to about 30%. The more agents there are, the more chances for two of them to differ." },
    ],
    hood: [
      "**1. Ask whether the parts are really separate.** Can each be done without knowing the others?",
      "**2. Let the lead agent divide the task**, with as little overlap as possible.",
      "**3. Write a full brief for each.** A subagent knows nothing of the talk so far.",
      "**4. Decide shared things beforehand:** names, units, format, what is not wanted.",
      "**5. Start the subagents side by side.**",
      "**6. Each returns a short result**, with its sources.",
      "**7. The lead agent joins and checks them**, and fills gaps with a new order.",
      "**About the bench.** It counts tokens exactly. The chances of overlooking something and of deciding differently are assumptions. The direction of the effects is what matters.",
    ],
    maths: [
      { say: "An agent that reads $d$ documents carries the earlier ones along:", tex: "\\sum_{i=1}^{d}(h + i\\,s)", where: [["h", "the task itself, 2,000 tokens"], ["s", "one document, 5,000 tokens. For 12 documents: 414,000"]] },
      { say: "Linked work fits only if all agents make the same choice in each open question:", tex: "P = \\big(q^k + (1-q)^k\\big)^m", where: [["q", "how often an agent chooses the less common way, 0.3"], ["k", "agents, 3"], ["m", "open questions, 3. That gives about 5%"]] },
    ],
    code: `from concurrent.futures import ThreadPoolExecutor

def subagent(brief, documents):
    """Stands for a language model with an empty context: it returns only its finding."""
    hits = [name for name, text in documents if brief["look_for"] in text]
    return {"found_in": hits, "read": len(documents)}

documents = [(f"report {i}", "delay in Pune" if i in (3, 10) else "all fine") for i in range(12)]
brief = {"look_for": "delay", "return": "names of the reports, nothing else"}

parts = [documents[i::3] for i in range(3)]              # three separate parts
with ThreadPoolExecutor() as pool:
    results = list(pool.map(lambda part: subagent(brief, part), parts))

print(sorted(name for r in results for name in r["found_in"]))`,
    detail: {
      use: ["Searching and reading in many places at once.", "A second agent that checks the work of the first with fresh eyes.", "Parts that need different tools or rights."],
      avoid: ["Work in which every part depends on the others, such as one text or one feature.", "Small tasks. Handing them out costs more than doing them."],
      mistakes: [
        { see: "Two agents have done the same.", fix: "The parts overlap. Say in each brief what the others do." },
        { see: "A subagent has misunderstood the task.", fix: "Its brief was one line. Add the goal, the limits and an example of the result." },
        { see: "The lead agent's context is full after all.", fix: "The results are too long. Ask for a summary, and let long texts be written to files." },
      ],
    },
    practice: ["Research assistants often work like this: a lead agent sends out several searchers and writes the report itself.", "Begin with one agent. Add others when you can name what they relieve it of. Then measure whether the result is better, since several agents together can cost many times more."],
    quiz: [
      { q: "Which task is best for several agents?", options: ["Compare the prices of 30 shops, each checked on its own", "Write a short story, with each agent drafting one paragraph", "Debug one tricky program, with agents taking turns at the keyboard"], answer: 0, why: "Each shop can be checked alone. In a story, every sentence depends on the ones before." },
      { q: "What is the main advantage of a subagent?", options: ["It is cleverer than the main agent, being a fresher instance", "It starts with an empty context and returns only the result, nothing else", "It can use tools that the main agent is not allowed to touch"], answer: 1, why: "It is the same model. The gain comes from having less in its head, and from working side by side." },
    ],
    deeper: ["Agents can also **discuss**: two argue, and a third decides. This finds some mistakes, but models trained on similar data often share the same errors. A check by a program is better wherever one is possible.", "In a **handoff**, one agent passes the whole talk to another, such as from reception to billing. Use it when the subject changes. Use subagents when only a result is needed."],
  },
  {
    slug: "agent-testing", title: "Testing agents", chapter, minutes: 13, also: ["agent evaluation", "agent evals", "benchmark", "pass@k", "swe-bench", "trajectory", "grader", "sandbox", "regression test", "trace"],
    summary: "How to find out whether an agent really does its job, and whether a change made it better.",
    idea: {
      what: "Testing agents means letting them do a fixed list of real tasks many times, and checking whether the result is really there. What the agent says about it does not count.",
      problem: "You try an agent once, and it books the right train. Was it good, or lucky? The next day it takes another way and fails. And it says “Done!” in both cases. One try tells you little, and its own words tell you nothing.",
      example: {
        say: "Three tasks, five runs each.",
        table: { head: ["Task", "Runs that worked", "Share", "Every run worked?"], rows: [["book a room", "5 of 5", "100%", "yes"], ["change a booking", "4 of 5", "80%", "no"], ["claim money back", "0 of 5", "0%", "no"]] },
        then: "On average, 60% of the runs work. But only one task of three works every time. If people rely on the agent, the second number is the one that counts.",
      },
      words: [
        { term: "Grader", means: "the program or person that decides whether a run has passed." },
        { term: "Run", means: "one attempt at a task. The same agent can take another way each time." },
        { term: "Sandbox", means: "a safe copy of the world in which nothing real is paid or deleted." },
        { term: "Trace", means: "the record of all steps of a run." },
      ],
    },
    intuition: ["In a driving test, nobody asks “Did you drive well?”. The examiner looks whether the car is parked, and does not mind which way you turned the wheel. And one lucky parking does not make a driver, so you do it more than once."],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Task", s: "in a fresh sandbox" }, { t: "Several runs", tone: "neg" }, { t: "Look at the result", s: "is the booking there?", tone: "pos" }, { t: "Share, and every time", tone: "goal" }], back: "every real failure becomes a new task" }, say: "The grader looks at the world after the run, not at the words." },
    ],
    bench: "Two versions of an agent. The new one really is better: it repairs a fifth of all failures. Can your test see that?",
    experiments: [
      { try: "Test 10 tasks once.", set: { n: 10, k: 1, grader: "result", seed: 4 }, see: "Both versions seem equally good, 70%. Only 66% of such small tests rank the new one higher. A coin would reach 50%." },
      { try: "Test 100 tasks, five times each.", set: { n: 100, k: 5, grader: "result", seed: 4 }, see: "Now the difference is clear, and practically every such test sees it." },
      { try: "Believe the agent when it says “done”.", set: { n: 20, k: 5, grader: "says", seed: 4 }, see: "95% and 98%, for agents that are right in about 64% and 71% of the runs. This grader measures confidence." },
      { try: "Demand the expected steps.", set: { n: 20, k: 5, grader: "path", seed: 4 }, see: "Only 32% and 42% pass. Many runs reached the goal in another way and were marked as failed." },
    ],
    hood: [
      "**1. Collect 20 to 100 tasks**, the best ones from real failures.",
      "**2. For each task, write how the result can be checked:** the file exists, the test passes, the booking is in the database.",
      "**3. Build a sandbox** that starts fresh for every run.",
      "**4. Run each task several times.**",
      "**5. Let the grader look at the result.** Use a program where you can and a model with a rubric where you cannot.",
      "**6. Note two numbers:** the share of runs that pass, and the share of tasks that pass every time.",
      "**7. Also note steps, time and cost.** An agent that is right after 200 steps may be useless.",
      "**8. Read the traces of failures.** Sometimes the task or the grader is wrong, and not the agent.",
      "**9. Run it again after every change** of model, prompt or tools.",
    ],
    maths: [
      { say: "The chance that a task passes in every one of $k$ runs:", tex: "p^k", where: [["p", "the chance for one run"], ["k", "with 80% and 5 runs, only 33% remain"]] },
      { say: "The chance that at least one of $k$ runs passes. It is the right number if you can try again and see which one worked:", tex: "1-(1-p)^k", where: [["k", "with 80% and 2 runs, 96%"]] },
      { say: "The uncertainty of the measured share depends mostly on the number of tasks:", tex: "\\pm 1.96\\sqrt{\\frac{p(1-p)}{n}}", where: [["n", "tasks. With 20 tasks and 70%, that is ±20 points"]] },
    ],
    code: `import random

random.seed(3)

def agent(task, world):
    """A stand-in: it always says that it is done."""
    if random.random() < task["chance"]:
        world["bookings"].append(task["wanted"])
    return "Done!"

def passes(task, world):
    return task["wanted"] in world["bookings"]       # looks at the world, not at the words

tasks = [{"wanted": "room 4", "chance": 1.0}, {"wanted": "room 7", "chance": 0.8},
         {"wanted": "refund", "chance": 0.0}]

results = []
for task in tasks:
    runs = []
    for _ in range(5):
        world = {"bookings": []}                     # a fresh sandbox for every run
        agent(task, world)
        runs.append(passes(task, world))
    results.append(runs)

print("runs that pass:", sum(map(sum, results)) / 15)
print("tasks that always pass:", sum(map(all, results)) / 3)`,
    detail: {
      use: ["**Every run counts** for agents that work alone.", "**At least one run** when a person or a test picks the best of several.", "**A look at the steps** to find out why a run failed, or whether it did something forbidden."],
      avoid: ["Testing on the live system.", "Grading each step against one right way. There are usually several."],
      mistakes: [
        { see: "The new version is 5 points better on 20 tasks.", fix: "That is a single task. Use more tasks or more runs before you decide." },
        { see: "100% in the test, complaints in use.", fix: "The tasks are too easy. Add those that failed in use." },
        { see: "It passes, but in a strange way.", fix: "It has found a gap in the grader, such as changing the test itself. Read some of the passed runs too." },
      ],
    },
    practice: ["Start with twenty tasks from your own failures. That is enough to see large changes.", "Public benchmarks such as SWE-bench use real programming tasks and check them by running tests. Copy the idea for your own work: a real task, a fresh start, and a check that runs by itself."],
    quiz: [
      { q: "An agent passes each run with 90%. How often does it pass ten runs in a row?", options: ["90%, since that is its pass rate on any single run of the task", "About 35%, since the chances multiply across ten runs in a row", "81%, since two runs in a row would already bring it down that far"], answer: 1, why: "$0.9^{10} \\approx 0.35$. For work that nobody checks, this is the honest number." },
      { q: "What should the grader look at after “Your flight is booked”?", options: ["The friendliness of the message", "The booking in the database"], answer: 1, why: "The message may be wrong. The state of the world is not." },
    ],
    deeper: ["Old tasks that always pass are not useless. Keep them as a **regression test** that must stay at 100%, and a second list of hard tasks on which you want to improve.", "If the agent talks with people, a second model can play the user. This makes long talks testable. Check now and then that this user behaves like your real ones."],
  },
];
