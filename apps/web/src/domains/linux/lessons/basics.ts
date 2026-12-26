import type { Lesson } from "../../types.ts";

export const basics: Lesson[] = [
  {
    slug: "pipelines", title: "Pipes: small programs, big answers", minutes: 9, also: ["grep", "sort", "uniq", "cut", "shell", "bash", "command line", "log analysis", "terminal"],
    summary: "Join five tiny programs and turn sixty log lines into one answer.",
    intuition: [
      "In a kitchen, one person washes, the next peels, the next cuts. None of them knows the recipe. Each takes what comes from the left, does one thing, and passes it to the right. Change the order of the people and you get another dish.",
      "Linux works like this. `grep` keeps lines that contain a word. `cut` keeps a column. `sort` puts lines in order. A **pipe**, written `|`, hands the output of one program to the next. No program was written for your question, and together they answer it.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "cat", s: "60 lines" }, { t: "cut", s: "only addresses", tone: "neg" }, { t: "sort", s: "equal ones together", tone: "neg" }, { t: "uniq -c", s: "count them", tone: "pos" }, { t: "sort -rn", s: "largest first", tone: "goal" }] }, say: "“Who visits most often?” in five steps. This row of programs is worth learning by heart." },
    ],
    maths: [
      { say: "Each program is a function from lines to lines, and a pipe is one function after another:", tex: "\\texttt{a | b | c} \\;=\\; c(b(a))" },
      { say: "The order matters. `uniq` only compares a line with the one before it, so equal lines must stand together first:", tex: "\\text{uniq}(\\text{sort}(x)) \\ne \\text{sort}(\\text{uniq}(x))" },
    ],
    bench: "A web server's log with 60 lines: address, time, page, answer. Type a command, or build one from the pieces.",
    experiments: [
      { try: "Find out who visits most often.", set: { line: "cat access.log | cut -d ' ' -f 1 | sort | uniq -c | sort -rn", step: 9 }, see: "10.0.0.7 comes first with 20 visits. Tap the steps from left to right: sixty lines, sixty addresses, and then only four." },
      { try: "Leave out the first sort.", set: { line: "cat access.log | cut -d ' ' -f 1 | uniq -c | sort -rn", step: 9 }, see: "Now there are 50 lines, and the same address appears again and again. `uniq` counts only neighbours. This is the most common mistake with pipes, and there is no error message." },
      { try: "Look at everything that did not go well.", set: { line: "cat access.log | grep -v 200 | cut -d ' ' -f 4 | sort | uniq -c", step: 9 }, see: "`-v` turns the search round. 15 times 401, which means “not allowed”. That is far more than all other errors together." },
      { try: "Who is behind the 401?", set: { line: "cat access.log | grep 401 | cut -d ' ' -f 1 | sort | uniq -c", step: 9 }, see: "All 15 come from one address. Somebody, or some program, is trying to log in every four minutes. One more pipe turned a number into a suspect." },
    ],
    hood: [
      "The bench runs a small shell of its own, with `cat`, `grep`, `cut`, `sort`, `uniq`, `head`, `tail` and `wc`. It knows only the most useful options. The words mean the same as on a real computer, so you can take the lines with you. Real `grep` also understands patterns.",
      "On Linux, all programs of a pipe run at the same time. The first lines are already through before the last ones have been read. Therefore a pipe can handle a file that is larger than the memory. Only `sort` has to wait for the end.",
    ],
    practice: ["`journalctl -u ssh | grep Failed | wc -l` counts failed logins. `ps aux | sort -rnk 3 | head -5` shows which programs keep the processor busy. Whoever knows six small programs rarely has to look for a large one."],
    quiz: [
      { q: "Why does `sort` stand before `uniq -c`?", options: ["uniq needs numbers", "uniq only sees equal lines that follow each other", "It is faster"], answer: 1, why: "It remembers a single line, the last one." },
      { q: "What does `grep -v 200` keep?", options: ["Lines with 200", "Lines without 200", "The first 200 lines"], answer: 1, why: "-v turns the condition round." },
    ],
    deeper: ["Each program has two outputs: one for results and one for errors. A pipe carries only the first, so an error still appears on the screen instead of disturbing the count. With `2>&1` you join them. For questions with sums and conditions, `awk` is a small language of its own that replaces several steps at once."],
  },
  {
    slug: "permissions", title: "Who may do what", minutes: 8, also: ["chmod", "chown", "rwx", "octal", "777", "umask", "file permissions", "permission denied"],
    summary: "Switch nine bits and see who can read, change or run a file.",
    intuition: [
      "A house has three kinds of people: the owner, the family and everybody else. For each of them there is a rule: may they look in, may they move the furniture, may they use the machine? Three times three rules, and nothing more.",
      "Every file in Linux carries these nine rules. `rw-r-----` means that the **owner** may read and write, the **group** may read, and **others** may do nothing. Whoever asks is put into exactly one of the three kinds.",
    ],
    picture: [
      { d: { kind: "grids", items: [{ m: [[1, 1, 0], [1, 0, 0], [0, 0, 0]], name: "mode 640", rows: ["owner", "group", "others"], cols: ["r", "w", "x"] }] }, say: "Read each row as a number: 4 for r, 2 for w, 1 for x. That makes 6, 4 and 0." },
    ],
    maths: [
      { say: "Each row is a number in base two:", tex: "\\texttt{rw-} = 4 + 2 + 0 = 6" },
      { say: "Three of them side by side make the mode. In base eight, each digit is one row:", tex: "\\texttt{rw-r-----} = 640_8" },
      { say: "New files do not get the bits that are set in the mask of the user:", tex: "666_8 \\;\\&\\; \\overline{022_8} = 644_8" },
    ],
    bench: "The file backup.sh belongs to Asha and the group staff. Tap a bit, then change who asks.",
    experiments: [
      { try: "Let Ben, who is in the group, read the file.", set: { mode: 416, who: "ben", want: "r" }, see: "The group has an r, so he may. Change the question to “change” and the answer is no." },
      { try: "Take the right to read away from the owner, but leave it to the group.", set: { mode: 32, who: "asha", want: "r" }, see: "Asha may not read her own file, although she might be in the group too. Only the first row that fits counts. But as the owner she may change the bits at any time." },
      { try: "Give everybody everything, with 777.", set: { mode: 511, who: "cara", want: "w" }, see: "The trouble is gone, and so is the protection. Anybody on this computer can now write into the script, and if the backup runs it at night as the administrator, they run whatever they like." },
      { try: "Find the smallest mode with which the owner can run it.", set: { mode: 320, who: "asha", want: "x" }, see: "500 is enough: a script must be read in order to be run. For a file that is not a script, the x alone would do." },
    ],
    hood: [
      "The administrator, `root`, may read and write everything, whatever the bits say. This is why services should run as users of their own. A mistake in the program then reaches only as far as this user does.",
      "For a directory, the letters mean something else: r lists the names, w creates and deletes files in it, x lets you pass through. To delete a file, you need the w of the directory, not that of the file.",
    ],
    practice: ["“Permission denied” is a question with a clear answer: who am I (`id`), whose is it (`ls -l`), and which row applies to me? Then change exactly one bit, or the owner. Do not reach for 777. The key files of `ssh` refuse to work unless they have mode 600."],
    quiz: [
      { q: "What does mode 755 mean for others?", options: ["Read and run", "Everything", "Nothing"], answer: 0, why: "5 is 4 + 1, so r and x." },
      { q: "The owner has no r, but the group has. The owner is also in the group. May the owner read the file?", options: ["Yes, through the group", "No, only the owner's row counts"], answer: 1, why: "The first class that fits decides alone." },
    ],
    deeper: ["Nine bits are not always enough. **Access control lists** (`setfacl`) add rules for single users. **Capabilities** cut the power of root into pieces, so that a web server may open port 80 and nothing else. SELinux and AppArmor add rules that even root has to obey."],
  },
  {
    slug: "services", title: "Services that stay up", minutes: 10, also: ["systemd", "systemctl", "daemon", "restart=always", "journalctl", "unit file", "autostart", "raspberry pi autostart"],
    summary: "Write six lines that start a program, wait for the network and bring it back after a crash.",
    intuition: [
      "A shop needs somebody who opens in the morning, waits until there is electricity, and comes back after falling ill. If they fall ill five times in one hour, you stop calling them and call a doctor.",
      "On most Linux systems, **systemd** does this for programs that should always run, called **services**. A small text file says what to start, what to wait for and what to do if it stops. The rules are simple, but the defaults surprise people.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Wait", s: "After=", tone: "pos" }, { t: "Run", s: "ExecStart=", tone: "goal" }, { t: "It stopped", s: "with an error?", tone: "neg" }, { t: "Pause", s: "RestartSec=", tone: "pos" }], back: "Restart=, but at most 5 starts in 10 seconds" }, say: "The life of a service. The limit at the bottom is there by default." },
    ],
    maths: [
      { say: "If a program runs for $T$ seconds on average and needs $P$ seconds to come back, it is available for this share of the time:", tex: "\\frac{T}{T + P}" },
      { say: "systemd gives up if there were five starts in the last ten seconds. A pause is safe if:", tex: "5 \\cdot P > 10\\,\\text{s}" },
    ],
    bench: "The first ten minutes after switching on. The network needs 8 seconds, and the program crashes now and then.",
    experiments: [
      { try: "Begin with “restart on failure” and the usual pause of 0.1 seconds.", set: { after: false, restart: "on-failure", wait: 0.1, life: 120, clean: false, day: 1 }, see: "It runs for 0% of the time. The network was not there yet, five starts were used up within two seconds, and systemd gave up for good. It would have worked eight seconds later." },
      { try: "Let it wait for the network.", set: { after: true, restart: "on-failure", wait: 0.1, life: 120, clean: false, day: 1 }, see: "Two more lines, and it works for 99% of the time. Crashes are repaired so fast that you hardly see the gaps." },
      { try: "Take the waiting away again, but pause for 5 seconds.", set: { after: false, restart: "on-failure", wait: 5, life: 120, clean: false, day: 1 }, see: "The first starts still fail, but too slowly to hit the limit. The third one succeeds. A pause makes a service robust against things you did not think of." },
      { try: "Let the program stop without an error.", set: { after: true, restart: "on-failure", wait: 5, life: 120, clean: true, day: 1 }, see: "After the first stop it stays off. It said “finished”, so nothing had failed. For a program that must never end, choose `always`." },
    ],
    hood: [
      "The bench follows the default limits of systemd, five starts in ten seconds, and writes journal lines in its wording. When the program stops is drawn by chance, with the average that you set.",
      "`systemctl enable` makes a service start with the computer, `systemctl start` starts it now. They are two different things, and forgetting the first one shows only after the next power cut.",
    ],
    practice: ["To run your own program, save such a file as `/etc/systemd/system/camera.service`, then type `systemctl daemon-reload` and `systemctl enable --now camera`. If it does not run, `systemctl status camera` shows the state, and `journalctl -u camera -e` the last lines."],
    quiz: [
      { q: "The state is “failed” and the journal says “start request repeated too quickly”. What happened?", options: ["The program is missing", "It failed five times within ten seconds", "The computer is too slow"], answer: 1, why: "The first failure is further up in the journal. That is the one to read." },
      { q: "A service with Restart=on-failure ends with status 0. What does systemd do?", options: ["It starts it again", "Nothing"], answer: 1, why: "Status 0 means success." },
    ],
    deeper: ["A program can hang without stopping, and then no restart rule helps. With `WatchdogSec=`, the program must report regularly, and systemd restarts it if it falls silent. Containers know the same ideas under other names: restart policies, and health checks that decide whether a program that runs is also working."],
  },
];
