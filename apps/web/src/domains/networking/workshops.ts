import type { Workshop } from "../types.ts";

export const WORKSHOPS: Workshop[] = [
  {
    slug: "troubleshooter", title: "Troubleshooter", also: ["no internet", "diagnosis", "ping", "network faults", "helpdesk"],
    summary: "Thirty computers without internet. Find each fault with as few commands as you can.",
    start: "Read the complaint, choose a command, and watch how many faults still fit.",
    experiments: [
      { try: "Take patient 3 and begin with a ping to the outside.", set: { patient: 3, used: "outside", say: "" }, see: "It works. Radio, address, router and line are cleared at once, and only two faults remain. One more command decides between them." },
      { try: "Take patient 1 and go through the ladder from the bottom.", set: { patient: 1, used: "link,addr,gateway", say: "" }, see: "Link and address are fine, but the router does not answer. Nothing else would look like this, so you are done after three commands." },
      { try: "Take patient 8 and look only at its address.", set: { patient: 8, used: "addr", say: "" }, see: "169.254: nobody handed out an address. One command, one fault. If you know the outputs, you need fewer commands than the ladder has rungs." },
    ],
    tasks: [
      { t: "Diagnose ten patients in a row without a mistake.", see: "diagnostics" },
      { t: "Do it with no more than two commands each. Which command is the best first one?", see: "diagnostics" },
      { t: "For each fault, write down the one output that proves it.", see: "dhcp" },
    ],
    real: "The rules behind the faults. Each command's output follows from the fault that the patient has, and the count of remaining faults compares the outputs of all of them.",
    simpler: "There is exactly one fault at a time, and it does not change. Real networks have several, and some come and go. The addresses are made up.",
    lessons: ["diagnostics", "dhcp", "dns", "routing", "radio-signal"],
  },
];
