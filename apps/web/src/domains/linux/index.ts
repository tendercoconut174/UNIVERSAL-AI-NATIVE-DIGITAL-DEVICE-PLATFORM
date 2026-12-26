import type { Domain } from "../types.ts";
import { CALCULATIONS, CODE_TASKS, PREDICTIONS } from "./exercises.ts";
import { basics } from "./lessons/basics.ts";

export const linux: Domain = {
  id: "linux", title: "Linux essentials", short: "Linux",
  promise: "The three ideas that every server, router and small computer rests on.",
  intro: "This is a short course. You need no experience, and nothing you type here can break anything.",
  headline: "Learn Linux by taking it apart.",
  goals: ["Answer questions about a file with one line", "Say who may do what with a file, and why", "Keep a program running after a crash or a power cut"],
  icon: "M4 5h16v14H4zM7.5 9.5l3 2.5-3 2.5M12.5 15h4",
  accent: { light: "#7a3fa0", dark: "#d9a6ff" },
  courses: [{ id: "essentials", title: "Linux essentials", promise: "Text, rights and services: enough to look after a small computer.", goals: ["Join small programs with pipes", "Read and set permissions", "Write a service that comes back by itself"], lessons: basics }],
  connections: {
    pipelines: { why: "Logs, settings and results are lines of text on Linux. With pipes you can question all of them.", needs: {} },
    permissions: { why: "“Permission denied” is the most frequent error on Linux, and the wrong cure opens the computer to everybody.", needs: {}, near: { "networking:ip-addresses": "Both are masks: some bits count, the others do not." } },
    services: { why: "Everything that should run without you is a service, from a web server to a model.", needs: { pipelines: "The journal is text, and you filter it like any other.", permissions: "A service runs as a user, and can do only what this user may." }, near: { "ai:deployment": "A deployed model is a service too." } },
  },
  paths: [{ id: "always-on", title: "A small computer that runs by itself", who: "You have a Raspberry Pi or a server and want to rely on it.", goals: ["services"] }],
  labs: [],
  projects: [
    { slug: "own-service", title: "Turn a script into a service", brief: "Write a script that saves something once a minute, and make it survive everything you do to it.", needs: "Any computer with Linux and systemd, such as a Raspberry Pi.", lessons: ["services", "permissions", "pipelines"],
      steps: ["Write a script that adds the time and the temperature or the free memory to a file.", "Create a user for it and give this user only the rights it needs.", "Write the service file and explain every line in a comment.", "Stop the script with “kill”, then restart the computer. Look in the journal at what happened.", "Count with one pipe how many minutes are missing in the file."], done: "The file has no gap longer than your pause, even after you pull the plug." },
  ],
  exercises: { calculations: CALCULATIONS, predictions: PREDICTIONS, code: CODE_TASKS },
  challenges: [
    { id: "name-the-intruder", slug: "pipelines", kind: "reach", title: "One line, one answer", task: "One address keeps failing to log in. Write a command that prints exactly one line, with the count and the address.", start: { line: "cat access.log", step: 9 },
      goals: [{ what: "Lines at the end", is: "exactly", value: 1 }, { what: "First line at the end", is: "exactly", value: "15 10.0.0.31" }], hint: "Keep the lines with 401, keep the first column, then count equal lines.", solution: { line: "cat access.log | grep 401 | cut -d ' ' -f 1 | sort | uniq -c" }, because: "grep finds the failures, cut keeps the addresses, uniq counts them. Only one address is left." },
    { id: "just-enough", slug: "permissions", kind: "reach", title: "Just enough", task: "Ben must be able to run this script. Give as few rights as possible, and none to others. Asha keeps read and change.", start: { mode: 384, who: "ben", want: "x" },
      goals: [{ what: "May Ben run it?", is: "exactly", value: "yes" }, { what: "Mode", is: "at most", value: 650 }, { what: "Mode", is: "at least", value: 650 }], rules: [{ set: "who", is: "exactly", value: "ben" }, { set: "want", is: "exactly", value: "x" }], hint: "To run a script, the shell has to read it.", solution: { mode: 424 }, because: "650: rw- for Asha, r-x for the group, nothing for others." },
    { id: "ninety-five", slug: "services", kind: "reach", title: "Up again", task: "The program crashes every 20 seconds. Let it do its work for at least 90% of the time.", start: { after: false, restart: "no", wait: 5, life: 20, clean: false, day: 1 },
      goals: [{ what: "Doing its work", is: "at least", value: 90 }], rules: [{ set: "life", is: "exactly", value: 20 }], hint: "The pause counts at every crash. But if it is short, the start must not come too early.", solution: { after: true, restart: "on-failure", wait: 1 }, because: "With a pause of 1 second, 20 out of 21 seconds are used. And because it waits for the network, the first starts are not wasted." },
  ],
  resources: {
    glossary: [
      { term: "Journal", means: "The log in which systemd collects what all services say.", slug: "services" },
      { term: "Mode", means: "The nine bits that say who may read, change and run a file.", slug: "permissions" },
      { term: "Pipe", means: "The connection that hands the output of one program to the next.", slug: "pipelines" },
      { term: "Root", means: "The administrator, for whom the nine bits do not count.", slug: "permissions" },
      { term: "Service", means: "A program that runs in the background without a person.", slug: "services" },
      { term: "Shell", means: "The program that reads your commands and starts others.", slug: "pipelines" },
      { term: "Unit file", means: "The text file that tells systemd how to run a service.", slug: "services" },
    ],
    notation: [{ tex: "\\texttt{a | b}", means: "The output of a becomes the input of b" }, { tex: "640_8", means: "A number in base eight, where each digit stands for three bits" }],
    reading: [
      { kind: "book", title: "The Linux Command Line", by: "William Shotts", url: "https://linuxcommand.org/tlcl.php", why: "From the first command to your own scripts. Free to read." },
      { kind: "tool", title: "ShellCheck", by: "Vidar Holen", url: "https://www.shellcheck.net", why: "Finds mistakes in shell scripts and explains them." },
      { kind: "tool", title: "systemd manual pages", by: "systemd project", url: "https://www.freedesktop.org/software/systemd/man/latest/", why: "Every line that a service file can have." },
    ],
  },
  hero: "Five small programs answer a question that none of them was written for.",
  tastes: [
    { lesson: "pipelines", line: "Find an intruder in sixty lines of log" },
    { lesson: "permissions", line: "Lock an owner out of their own file" },
    { lesson: "services", line: "See why a good program was given up after two seconds" },
  ],
};
