import type { Lesson } from "../../types.ts";

export const basics: Lesson[] = [
  {
    slug: "pipelines", title: "Pipes: combining commands", minutes: 10, also: ["grep", "sort", "uniq", "cut", "shell", "bash", "command line", "log analysis", "terminal", "redirect", "stdout", "stderr", "awk", "sed", "find", "regular expression", "shell script"],
    summary: "Connect small programs, so that the output of one is the input of the next.",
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
      "Instead of the screen, the output can go into a file: `>` overwrites it, `>>` adds to the end, and `<` reads from one. Two more programs are worth knowing. `find . -name '*.log' -mtime +30` finds files by name and age. `sed 's/old/new/g'` replaces text in every line. Lines that you type often go into a file that begins with `#!/bin/bash`. That is a script, and you have written your first program for the shell.",
    ],
    practice: ["`journalctl -u ssh | grep Failed | wc -l` counts failed logins. `ps aux | sort -rnk 3 | head -5` shows which programs keep the processor busy. Whoever knows six small programs rarely has to look for a large one."],
    quiz: [
      { q: "Why does `sort` stand before `uniq -c`?", options: ["uniq sorts the lines itself before it counts them", "uniq only sees equal lines that follow each other", "sort removes the equal lines so uniq can count faster"], answer: 1, why: "It remembers a single line, the last one." },
      { q: "What does `grep -v 200` keep?", options: ["Lines with 200", "Lines without 200", "The first 200 lines"], answer: 1, why: "-v turns the condition round." },
    ],
    deeper: ["Each program has two outputs: one for results and one for errors. A pipe carries only the first, so an error still appears on the screen instead of disturbing the count. With `2>&1` you join them. For questions with sums and conditions, `awk` is a small language of its own that replaces several steps at once."],
  },
  {
    slug: "files", title: "Files, folders and links", minutes: 9, also: ["path", "absolute path", "relative path", "inode", "hard link", "symbolic link", "symlink", "ln", "mount", "df", "du", "home", "etc", "var", "proc", "file system"],
    summary: "How Linux stores files, and how one file can have several names.",
    intuition: [
      "In a library, each book has a number, and in the catalogue there are cards with titles that lead to the number. One book may have two cards. If you tear up one of them, the book is still there and can be found with the other.",
      "Linux keeps files in the same way. What lies on the disk is a numbered file, called an **inode**. The name is only an entry in a folder that leads to it. Copying, renaming and deleting make sense at once if you keep the two apart.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "/home/asha/report.txt", s: "a path: the way through the folders", tone: "goal" }, { t: "no. 812", s: "owner, mode, size, time" }, { t: "Content", s: "blocks on the disk", tone: "neg" }] }, say: "The name is not part of the file. It stands in the folder." },
    ],
    maths: [
      { say: "A file lives as long as somebody leads to it, by a name or because a program has it open:", tex: "\\text{keep} \\iff \\text{names} + \\text{open} > 0" },
      { say: "A path from “/” is **absolute**. Any other starts where you are, and “..” goes up one folder:", tex: "\\texttt{/home/asha/notes} + \\texttt{../photos} = \\texttt{/home/asha/photos}" },
    ],
    bench: "One file and a second name for it. Choose what kind of second name, and what happens to the first.",
    experiments: [
      { try: "Make a symbolic link, then rename the original.", set: { link: "soft", deed: "rename", open: false }, see: "The link still points to “report.txt”, and nobody has this name now. A symbolic link knows only a path, not the file." },
      { try: "Do the same with a hard link.", set: { link: "hard", deed: "rename", open: false }, see: "Nothing breaks. Both names lead to number 812, whatever they are called. There is no original and no copy, only two names." },
      { try: "Change the original.", set: { link: "copy", deed: "edit", open: false }, see: "The copy still says “draft 1” and takes 40 kB of its own. Switch to a link of either kind: it shows “draft 2” and takes no space." },
      { try: "Delete a file that a program still has open.", set: { link: "soft", deed: "delete", open: true }, see: "The name is gone, but the 40 kB are not free. This is how a disk stays full after the giant log file was deleted. The program has to be restarted." },
    ],
    hood: [
      "Many programs do not change a file but write a new one and give it the old name. Try “replaced by a new file” with a hard link: the second name keeps the old text. The advantage of this way is that others see either the old or the new file, never a half-written one.",
      "“Everything is a file” is meant seriously. A disk is /dev/sda, a sensor may be /dev/i2c-1, and /proc/meminfo looks like a text file though the kernel makes it up at the moment you read it. So cat and grep work with all of them.",
    ],
    practice: ["Where things are: settings in **/etc**, data that changes such as logs in **/var**, programs in **/usr**, people in **/home**, short-lived things in **/tmp**. Disks and memory cards are hung into this one tree with **mount**. There are no drive letters. “df -h” shows how full they are, “du -sh *” what takes the space. A common use of symbolic links: “current” leads to the folder of the version in use, and an update only turns the link."],
    quiz: [
      { q: "A file has two hard links. You delete one with rm. What happens?", options: ["The other name still leads to the full content", "The other name leads nowhere", "Both names are removed, because they share one inode"], answer: 0, why: "rm removes a name. The content goes only when the last name is gone and no program has the file open." },
      { q: "You are in /var/log. Which path leads to /var/lib?", options: ["./lib", "../lib", "/lib"], answer: 1, why: "“..” goes up to /var, and from there to lib." },
    ],
    deeper: ["Hard links work only within one disk, because the numbers count only there, and not for folders, since that could make circles. The count of names stands in the second column of “ls -l”, the number in “ls -i”. A disk can also run out of **numbers** although there is space, for example with millions of tiny files: “df -i” shows it. And data that was written may still be in memory: before you pull out a card, unmount it, or it will be missing something."],
  },
  {
    slug: "permissions", title: "File permissions", minutes: 9, also: ["chmod", "chown", "rwx", "octal", "777", "umask", "file permissions", "permission denied", "sudo", "setuid", "sticky bit", "groups", "capabilities", "selinux", "least privilege"],
    summary: "Who may read, change or run a file.",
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
      "Somebody has to change what belongs to root. `sudo` runs a single command as root, asks for **your** password, and writes down who did what. So nobody needs the password of root. Two special bits: a program with **setuid** runs with the rights of its owner, which is how `passwd` can change a file that you may not touch. The **sticky bit** on /tmp lets everybody create files there but delete only their own.",
    ],
    practice: ["“Permission denied” is a question with a clear answer: who am I (`id`), whose is it (`ls -l`), and which row applies to me? Then change exactly one bit, or the owner. Do not reach for 777. The key files of `ssh` refuse to work unless they have mode 600."],
    quiz: [
      { q: "What does mode 755 mean for others?", options: ["Read and run", "Everything", "Nothing"], answer: 0, why: "5 is 4 + 1, so r and x." },
      { q: "The owner has no r, but the group has. The owner is also in the group. May the owner read the file?", options: ["Yes, through the group", "No, only the owner's row counts", "Yes, the widest row counts"], answer: 1, why: "The first class that fits decides alone." },
    ],
    deeper: ["Nine bits are not always enough. **Access control lists** (`setfacl`) add rules for single users. **Capabilities** cut the power of root into pieces, so that a web server may open port 80 and nothing else. SELinux and AppArmor add rules that even root has to obey."],
  },
  {
    slug: "processes", title: "Processes and signals", minutes: 9, also: ["process", "pid", "ps", "top", "htop", "kill", "sigterm", "sigkill", "signal", "nice", "load average", "out of memory", "oom killer", "swap", "cgroup", "scheduler", "free"],
    summary: "The programs that are running, what they use, and how to stop them.",
    intuition: [
      "A kitchen has two cooks and five orders. They do not finish one dish after the other. They stir here, turn something there, and every dish gets a bit of their time. With twice as many orders, each dish takes twice as long.",
      "Processor cores are the cooks, and running programs, called **processes**, are the dishes. The kernel changes between them hundreds of times a second, so that all seem to run at once. Space on the table is another matter. When it is full, something has to go.",
    ],
    picture: [
      { d: { kind: "flow", nodes: [{ t: "Waiting", s: "for data or a click" }, { t: "Ready", s: "wants a core", tone: "pos" }, { t: "Running", s: "has a core", tone: "goal" }], back: "its time is up, or it has to wait" }, say: "Most processes wait nearly all the time. Only those that are ready or running count for the load." },
    ],
    maths: [
      { say: "The **load** is the average number of processes that run or want to. More than the number of cores means that they queue:", tex: "\\text{load} > \\text{cores} \\Rightarrow \\text{waiting}" },
      { say: "If too many want to run, time is shared by weight. Each step of the **nice** value lowers the weight by a fifth:", tex: "w = 1.25^{-\\text{nice}}, \\qquad \\text{share}_i = \\frac{w_i}{\\sum_j w_j}\\cdot\\text{cores}" },
      { say: "Memory cannot be shared by turns. It has to be enough:", tex: "\\sum_i \\text{memory}_i \\le \\text{RAM}\\;(+\\,\\text{swap})" },
    ],
    bench: "A web server that needs 80% of one core, and photo jobs that take whatever they get.",
    experiments: [
      { try: "Start four photo jobs on two cores.", set: { cores: 2, jobs: 4, nice: 0, gb: 0.5, stop: "none" }, see: "The load is 4.8, and the web server gets only half of what it needs. Its pages take much longer now." },
      { try: "Make the jobs nice.", set: { cores: 2, jobs: 4, nice: 10, gb: 0.5, stop: "none" }, see: "The web server gets everything, and the jobs share the rest. The load is as high as before. A high load is no harm if the right ones are waiting." },
      { try: "Let each job take 2 GB.", set: { cores: 2, jobs: 4, nice: 10, gb: 2, stop: "none" }, see: "Nine gigabytes do not fit into eight. The kernel kills a job. If the web server were the largest process, it would be the one to go." },
      { try: "Stop a job by force.", set: { cores: 2, jobs: 4, nice: 0, gb: 0.5, stop: "KILL" }, see: "It cannot clean up and leaves half a file behind. Use “ask it” first. Force is for programs that no longer listen." },
    ],
    hood: [
      "“kill” sends a **signal**. TERM (15) is a request: the program may finish and save. KILL (9) does not reach the program at all, the kernel simply takes it away. Ctrl+C sends INT, a request as well.",
      "The bench kills by size alone. The real kernel works out a score, mostly from the memory used, and you can shift it for each service. A process that waits for a disk counts for the load on Linux too. So a high load with idle processors points to a slow disk.",
    ],
    code: `$ uptime                       # load over 1, 5 and 15 minutes
$ ps aux --sort=-%mem | head -5  # who takes the most memory?
$ free -h                      # look at “available”, not at “free”
$ nice -n 10 ./photos.sh       # start politely
$ renice -n 10 -p 4711         # or later
$ kill 4711                    # ask
$ kill -9 4711                 # force, only if asking did not help`,
    practice: ["When a computer is slow, ask in this order: is a core overloaded (top), is memory short (free), is the disk busy (iostat), or is the program waiting for the network? “Free” memory is often close to zero on a healthy system, because Linux uses it to remember files and gives it back when needed. To keep one service from starving the others, limit it with systemd: **MemoryMax=** and **CPUWeight=**. Containers use the same means."],
    quiz: [
      { q: "A computer has 8 cores and a load of 6. What does this mean?", options: ["It is overloaded", "Everybody gets a core at once", "Six cores are switched off"], answer: 1, why: "The load has to be compared with the number of cores. Up to 8, nobody has to queue." },
      { q: "Why should you not begin with kill -9?", options: ["The program cannot save or tidy up", "It does not work with all programs", "It deletes the program file"], answer: 0, why: "Open files, locks and half-finished work stay behind." },
    ],
    deeper: ["Every process has a parent that started it, and at the top is number 1, usually systemd. If a parent does not ask for the result of a child that has ended, the child stays in the list as a **zombie**: it takes no memory, only a number. If the parent ends first, process 1 takes over the children. **Swap** moves memory that is rarely used to the disk. A little of it softens peaks. If a system is constantly swapping, it is so slow that being killed would be kinder."],
  },
  {
    slug: "services", title: "Services and systemd", minutes: 11, also: ["systemd", "systemctl", "daemon", "restart=always", "journalctl", "unit file", "autostart", "raspberry pi autostart", "cron", "systemd timer", "ssh", "ssh key", "container", "docker"],
    summary: "Programs that start with the computer and are restarted when they crash.",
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
    practice: [
      "To run your own program, save such a file as `/etc/systemd/system/camera.service`, then type `systemctl daemon-reload` and `systemctl enable --now camera`. If it does not run, `systemctl status camera` shows the state, and `journalctl -u camera -e` the last lines.",
      "Things that run now and then, such as a backup at night, need no service that runs all the time. A **timer** starts one (`OnCalendar=daily`), and with `Persistent=true` it makes up for a night when the computer was off. The older way is a line in `crontab`. To look after a computer from afar, use **SSH** with a key pair: the public half lies on the server, the private one stays with you. Then switch off logging in with passwords, because programs try them all day long.",
    ],
    quiz: [
      { q: "The state is “failed” and the journal says “start request repeated too quickly”. What happened?", options: ["The program is missing, so systemd cannot start it at all", "It failed five times within ten seconds", "The computer is too slow to start it within ten seconds"], answer: 1, why: "The first failure is further up in the journal. That is the one to read." },
      { q: "A service with Restart=on-failure ends with status 0. What does systemd do?", options: ["It starts it again at once", "Nothing, it stays stopped", "It starts it again after a delay"], answer: 1, why: "Status 0 means success." },
    ],
    deeper: ["A program can hang without stopping, and then no restart rule helps. With `WatchdogSec=`, the program must report regularly, and systemd restarts it if it falls silent. Containers know the same ideas under other names: restart policies, and health checks that decide whether a program that runs is also working."],
  },
];
