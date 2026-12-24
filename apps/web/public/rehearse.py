#!/usr/bin/env python3
"""Rehearse a change on a throwaway copy of this device.

    sudo python3 rehearse.py --server https://api.example.com CODE     # a rehearsal set up on the website
    sudo python3 rehearse.py --change "apt upgrade" --check "nginx -t"  # offline, nothing is sent

How it works: the device's own disks are layered, read-only, under an empty
scratch disk (Linux overlayfs). The change runs as root inside that copy, so it
sees the real system but everything it writes lands on the scratch disk, which
is deleted afterwards. Checks run in the copy before and after the change, and
the differences are the report.

What the copy does not have: running services, GPIO pins and other hardware,
or a boot. The report says so whenever a change depends on one of those.

This protects against accidents. It is not a sandbox for software you do not
trust: the copy shares the device's network connection.

Needs Linux with Python 3.9+, root, util-linux and e2fsprogs. No other packages.
"""

from __future__ import annotations

import argparse
import ctypes
import filecmp
import json
import os
import platform
import re
import shutil
import signal
import stat
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request

VERSION = "1"
MB = 1024 * 1024
MIN_FREE = 700 * MB
MAX_SCRATCH = 16 * 1024 * MB
CHANGE_TIMEOUT = 60 * 60
CHECK_TIMEOUT = 120
OUTPUT_TAIL = 6000
MAX_LIST = 300

LAYERED_FS = {"ext2", "ext3", "ext4", "btrfs", "xfs", "f2fs", "zfs"}
COPIED_FS = {"vfat", "msdos", "exfat"}  # overlayfs cannot sit on top of FAT, so /boot/firmware is copied
COPY_LIMIT = 600 * MB
NOT_COPIED = ("/proc", "/sys", "/dev", "/run", "/snap", "/var/lib/docker", "/var/lib/containers")

# Capabilities root keeps inside the copy. Left out on purpose: mounting, making
# device nodes, loading modules, rebooting, setting the clock, firewall changes.
KEEP_CAPS = {0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 13, 29, 31}

BOOT_PACKAGES = re.compile(
    r"^(linux-(image|modules|headers)|raspberrypi-(kernel|bootloader)|raspi-firmware|rpi-eeprom|firmware-|grub|u-boot|initramfs-tools|systemd$|systemd-boot)"
)
INTERESTING = ("/etc/", "/boot/", "/home/", "/root/", "/opt/", "/srv/", "/usr/local/", "/var/www/", "/var/spool/cron/")
NOISE = ("/etc/ld.so.cache", "/etc/ssl/certs/", "/etc/alternatives/", "/etc/mailcap", "/root/.cache/")
POLICY = "/usr/sbin/policy-rc.d"
CONFIG_CHECKS = [
    ("SSH server settings", "sshd", "sshd -t"),
    ("sudo rules", "visudo", "visudo -c -q"),
    ("nginx settings", "nginx", "nginx -t -q"),
    ("Apache settings", "apache2ctl", "apache2ctl configtest"),
]
SERVICE_VERBS = "start|stop|restart|reload|try-restart|reload-or-restart|try-reload-or-restart|kill|isolate|daemon-reload|daemon-reexec|reset-failed|reboot|poweroff|halt"


class RehearsalError(Exception):
    """Something stopped the rehearsal itself. Says nothing about the change."""


# ------------------------------------------------------------ building the copy
def run(*cmd: str) -> None:
    p = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    if p.returncode != 0:
        raise RehearsalError(f"{' '.join(cmd[:4])} failed: {p.stdout.strip()[-400:]}")


def other_mounts() -> list[tuple[str, str]]:
    """Mounted disks besides the root one, parents first."""
    found: dict[str, str] = {}
    with open("/proc/self/mountinfo") as f:
        for line in f:
            left, right = line.split(" - ", 1)
            point = re.sub(r"\\(\d{3})", lambda m: chr(int(m.group(1), 8)), left.split()[4])
            found[point] = right.split()[0]
    return sorted(
        (p, t)
        for p, t in found.items()
        if p != "/" and t in LAYERED_FS | COPIED_FS and not any(p == x or p.startswith(x + "/") for x in NOT_COPIED)
    )


class Copy:
    """The throwaway copy. Must be built inside its own mount and PID namespace."""

    def __init__(self, work: str):
        self.disk = os.path.join(work, "disk")
        self.root = os.path.join(work, "root")
        self.layers: list[tuple[str, str]] = []  # (mount point, directory holding what was written)
        self.copied: list[str] = []  # mount points copied in full instead of layered
        self.notes: list[str] = []
        os.mkdir(self.disk)
        os.mkdir(self.root)
        run("mount", "-o", "loop,noatime", os.path.join(work, "scratch.img"), self.disk)
        self._layer("/", self.root)
        for point, fstype in other_mounts():
            target = self.root + point
            if not os.path.isdir(point) or not os.path.isdir(target):
                continue
            try:
                if fstype in COPIED_FS:
                    self._copy(point, target)
                else:
                    self._layer(point, target)
            except RehearsalError as e:
                self.notes.append(f"{point} is not in the copy ({e}).")
        self._system_dirs()
        self._hide(self.root + work)

    def _layer(self, point: str, target: str) -> None:
        n = str(len(self.layers))
        upper, workdir = (os.path.join(self.disk, k + n) for k in ("upper", "work"))
        os.mkdir(upper)
        os.mkdir(workdir)
        st = os.stat(point)
        os.chmod(upper, stat.S_IMODE(st.st_mode))
        os.chown(upper, st.st_uid, st.st_gid)
        # overlayfs splits its options on these characters
        lower = re.sub(r"([\\:,])", r"\\\1", point)
        run("mount", "-t", "overlay", "overlay", "-o", f"lowerdir={lower},upperdir={upper},workdir={workdir}", target)
        self.layers.append((point, upper))

    def _copy(self, point: str, target: str) -> None:
        v = os.statvfs(point)
        if (v.f_blocks - v.f_bfree) * v.f_frsize > COPY_LIMIT:
            raise RehearsalError("too large to copy")
        here = os.path.join(self.disk, "copy%d" % len(self.copied))
        shutil.copytree(point, here, symlinks=True)
        run("mount", "--bind", here, target)
        self.copied.append(point)

    def _hide(self, path: str) -> None:
        run("mount", "-t", "tmpfs", "-o", "size=4k,mode=700", "tmpfs", path)

    def _system_dirs(self) -> None:
        r = self.root
        for d in ("proc", "sys", "dev", "run", "tmp"):
            os.makedirs(f"{r}/{d}", exist_ok=True)
        run("mount", "-t", "proc", "proc", f"{r}/proc")
        run("mount", "--bind", f"{r}/proc/sys", f"{r}/proc/sys")
        run("mount", "-o", "remount,bind,ro", f"{r}/proc/sys")
        if os.path.exists(f"{r}/proc/sysrq-trigger"):
            run("mount", "--bind", "/dev/null", f"{r}/proc/sysrq-trigger")
        run("mount", "-t", "sysfs", "-o", "ro", "sysfs", f"{r}/sys")

        # A minimal /dev: no disks, no GPIO, no cameras.
        run("mount", "-t", "tmpfs", "-o", "mode=755,size=1m", "tmpfs", f"{r}/dev")
        for name in ("null", "zero", "full", "random", "urandom", "tty"):
            open(f"{r}/dev/{name}", "w").close()
            run("mount", "--bind", f"/dev/{name}", f"{r}/dev/{name}")
        os.mkdir(f"{r}/dev/pts")
        run("mount", "-t", "devpts", "-o", "newinstance,ptmxmode=0666,mode=620", "devpts", f"{r}/dev/pts")
        os.symlink("pts/ptmx", f"{r}/dev/ptmx")
        os.mkdir(f"{r}/dev/shm", 0o1777)
        os.chmod(f"{r}/dev/shm", 0o1777)
        for i, name in enumerate(("stdin", "stdout", "stderr")):
            os.symlink(f"/proc/self/fd/{i}", f"{r}/dev/{name}")
        os.symlink("/proc/self/fd", f"{r}/dev/fd")

        # An empty /run means the change cannot reach running services through their sockets.
        run("mount", "-t", "tmpfs", "-o", "mode=755,size=64m", "tmpfs", f"{r}/run")
        for d in ("lock", "sshd", "rehearse/bin"):
            os.makedirs(f"{r}/run/{d}")
        os.chmod(f"{r}/run/lock", 0o1777)
        resolv = os.path.realpath("/etc/resolv.conf")
        if resolv.startswith("/run/") and os.path.isfile(resolv):
            os.makedirs(os.path.dirname(r + resolv), exist_ok=True)
            shutil.copyfile(resolv, r + resolv)
        self._helpers(f"{r}/run/rehearse")
        # Debian's agreed way to stop package scripts from starting daemons, which
        # would otherwise take over the real device's network ports.
        with open(r + POLICY, "w") as f:
            f.write("#!/bin/sh\nexit 101\n")
        os.chmod(r + POLICY, 0o755)

    def _helpers(self, d: str) -> None:
        """Stand-ins for commands that need a booted system, so the change carries on without them."""
        def script(name: str, body: str) -> None:
            with open(f"{d}/bin/{name}", "w") as f:
                f.write("#!/bin/sh\n" + body)
            os.chmod(f"{d}/bin/{name}", 0o755)

        open(f"{d}/skipped", "w").close()
        os.chmod(f"{d}/skipped", 0o666)
        log = 'echo "$(basename "$0") $*" >> /run/rehearse/skipped\necho "(rehearsal) skipped: $(basename "$0") $*"\n'
        real = 'PATH="${PATH#/run/rehearse/bin:}"\nexec "$(basename "$0")" "$@"\n'
        script("systemctl", f'for a in "$@"; do case "$a" in {SERVICE_VERBS})\n{log}exit 0;; esac; done\n{real}')
        script("service", f'case "$2" in start|stop|restart|reload|force-reload)\n{log}exit 0;; esac\n{real}')
        for name in ("reboot", "shutdown", "poweroff", "halt"):
            script(name, log)
        # Already root here. Real sudo would reset PATH and lose these stand-ins.
        script("sudo", f'case "$1" in -*|*=*|"") {real};; esac\nexec "$@"\n')
        with open(f"{d}/apt.conf", "w") as f:
            f.write('APT::Get::Assume-Yes "true";\nDpkg::Options { "--force-confdef"; "--force-confold"; };\nDpkg::Use-Pty "0";\nquiet "1";\n')

    # ---------------------------------------------------------- running things in it
    def _enter(self) -> None:
        os.setsid()
        os.chroot(self.root)
        os.chdir("/root" if os.path.isdir("/root") else "/")
        libc = ctypes.CDLL(None, use_errno=True)
        for cap in range(64):
            if cap not in KEEP_CAPS:
                libc.prctl(24, cap, 0, 0, 0)  # PR_CAPBSET_DROP; unknown numbers are refused harmlessly

    def shell(self, command: str, timeout: int, echo: bool = False) -> dict:
        env = {
            "PATH": "/run/rehearse/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
            "HOME": "/root", "USER": "root", "LOGNAME": "root", "SHELL": "/bin/sh", "LANG": "C.UTF-8", "TERM": "dumb",
            "DEBIAN_FRONTEND": "noninteractive", "APT_LISTCHANGES_FRONTEND": "none", "NEEDRESTART_SUSPEND": "1",
            "APT_CONFIG": "/run/rehearse/apt.conf",
        }
        for k in ("http_proxy", "https_proxy", "no_proxy", "HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY"):
            if k in os.environ:
                env[k] = os.environ[k]
        started = time.monotonic()
        shell = "/bin/bash" if os.path.exists("/bin/bash") else "/bin/sh"
        p = subprocess.Popen(
            [shell, "-c", command], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            env=env, preexec_fn=self._enter,
        )
        timed_out = threading.Event()

        def stop() -> None:
            timed_out.set()
            os.killpg(p.pid, signal.SIGKILL)

        timer = threading.Timer(timeout, stop)
        timer.start()
        tail = b""
        try:
            for line in iter(lambda: p.stdout.readline(4096), b""):
                tail = (tail + line)[-OUTPUT_TAIL * 2 :]
                if echo:
                    sys.stderr.write("  | " + line.decode("utf-8", "replace").rstrip("\n") + "\n")
            code = p.wait()
        finally:
            timer.cancel()
            timer.join()
        text = tail.decode("utf-8", "replace")[-OUTPUT_TAIL:].replace("\0", "")
        if timed_out.is_set():
            text += f"\n(stopped after {timeout} seconds)"
        return {"code": code, "output": text.strip(), "seconds": round(time.monotonic() - started, 1)}

    def inside(self, fn):
        """Call ``fn`` in a child process that lives in the copy, and return its result."""
        r, w = os.pipe()
        pid = os.fork()
        if pid == 0:
            code = 1
            try:
                os.close(r)
                self._enter()
                with os.fdopen(w, "w") as f:
                    json.dump(fn(), f)
                code = 0
            except BaseException as e:  # noqa: BLE001 - the child must never return
                sys.stderr.write(f"probe failed: {e}\n")
            finally:
                os._exit(code)
        os.close(w)
        with os.fdopen(r) as f:
            text = f.read()
        os.waitpid(pid, 0)
        if not text:
            raise RehearsalError("could not inspect the copy")
        return json.loads(text)

    def skipped(self) -> list[str]:
        with open(f"{self.root}/run/rehearse/skipped") as f:
            return list(dict.fromkeys(line.strip() for line in f if line.strip()))

    def written_bytes(self) -> int:
        v = os.statvfs(self.disk)
        return (v.f_blocks - v.f_bfree) * v.f_frsize


# -------------------------------------------------------- looking at the system
def quiet(cmd: list[str]) -> tuple[int, str]:
    try:
        p = subprocess.run(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=60)
        return p.returncode, p.stdout.decode("utf-8", "replace")
    except (OSError, subprocess.TimeoutExpired) as e:
        return 127, str(e)


def packages() -> dict[str, list[str]]:
    code, out = quiet(["dpkg-query", "-W", "-f", "${binary:Package}\t${Version}\t${db:Status-Abbrev}\n"])
    result = {}
    for line in out.splitlines() if code == 0 else []:
        name, version, status = (line.split("\t") + ["", ""])[:3]
        if status[1:2] not in ("n", "c", ""):  # not installed, or only settings left behind
            result[name] = [version, status.strip()]
    return result


UNIT_DIRS = ("/etc/systemd/system", "/usr/local/lib/systemd/system", "/usr/lib/systemd/system", "/lib/systemd/system")


def enabled_services() -> list[str]:
    names = set()
    base = UNIT_DIRS[0]
    for d in os.listdir(base) if os.path.isdir(base) else []:
        if d.endswith((".wants", ".requires")) and os.path.isdir(f"{base}/{d}"):
            names.update(n for n in os.listdir(f"{base}/{d}") if n.endswith(".service"))
    return sorted(names)


def exec_start(unit: str) -> list[str] | None:
    """The command a unit starts, or None when the unit file is gone."""
    template = re.sub(r"@.*(\.service)$", r"@\1", unit)
    path = next((f"{d}/{n}" for d in UNIT_DIRS for n in (unit, template) if os.path.isfile(f"{d}/{n}")), None)
    if path is None:
        return None
    files = [path]
    for d in UNIT_DIRS:
        for n in (template, unit):
            extra = f"{d}/{n}.d"
            if os.path.isdir(extra):
                files += sorted(f"{extra}/{f}" for f in os.listdir(extra) if f.endswith(".conf"))
    command = ""
    for f in dict.fromkeys(files):
        with open(f, errors="replace") as fh:
            for line in fh.read().replace("\\\n", " ").splitlines():
                m = re.match(r"\s*ExecStart\s*=\s*(.*)$", line)
                if m:
                    command = m.group(1).strip() or ""
    words = [w.strip("\"'") for w in command.lstrip("@-:+!|").split()]
    return words


# Which modules would `python script.py` fail to find? Nothing in the script is run.
IMPORT_PROBE = """
import ast, importlib.util, os, sys
path = sys.argv[1]
sys.path.insert(0, os.path.dirname(os.path.abspath(path)))
tree = ast.parse(open(path, encoding='utf-8', errors='replace').read())
names = set()
for node in tree.body:
    if isinstance(node, ast.Import): names.update(a.name.split('.')[0] for a in node.names)
    elif isinstance(node, ast.ImportFrom) and node.module and not node.level: names.add(node.module.split('.')[0])
for n in sorted(names):
    if n not in sys.builtin_module_names and importlib.util.find_spec(n) is None: print('missing:' + n)
"""


def program_problem(words: list[str]) -> str | None:
    """Why this command could not start, as far as can be told without starting it."""
    prog = words[0]
    if not prog.startswith("/"):
        prog = shutil.which(prog, path="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin") or prog
    if not os.path.exists(prog):
        return f"{prog} is missing"
    if not os.access(prog, os.X_OK):
        return f"{prog} is not executable"
    with open(prog, "rb") as f:
        head = f.read(256)
    interpreter, script = "", ""
    if head.startswith(b"#!"):
        parts = head[2:].split(b"\n")[0].decode("utf-8", "replace").split()
        if parts and not os.path.exists(parts[0]):
            return f"{prog} needs {parts[0]}, which is missing"
        if parts and "python" in parts[0]:
            interpreter, script = parts[0], prog
    elif head.startswith(b"\x7fELF"):
        missing = re.findall(r"^\s*(\S+) => not found", quiet(["ldd", prog])[1], re.M)
        if missing:
            return f"{prog} needs {', '.join(missing[:5])}, which is missing"
        if "python" in os.path.basename(prog):
            interpreter = prog
            script = next((w for w in words[1:] if w.startswith("/") and w.endswith(".py")), "")
    if script:
        if not os.path.exists(script):
            return f"{script} is missing"
        code, out = quiet([interpreter, "-c", IMPORT_PROBE, script])
        lost = re.findall(r"^missing:(\S+)", out, re.M)
        if lost:
            return f"{script} imports {', '.join(lost[:5])}, which is not installed for {interpreter}"
        if code != 0:
            return f"{interpreter} cannot read {script}: {out.strip().splitlines()[-1][:200] if out.strip() else 'unknown error'}"
    return None


def services() -> dict[str, str | None]:
    """Enabled services, each with the reason it could not start (None when it looks fine)."""
    result: dict[str, str | None] = {}
    for unit in enabled_services():
        words = exec_start(unit)
        if words is None:
            result[unit] = "its unit file is missing"
        elif words:
            result[unit] = program_problem(words)
    return result


def look() -> dict:
    return {"packages": packages(), "services": services()}


# ------------------------------------------------------------ what was different
def changed_files(copy: Copy) -> dict:
    listed, counts = [], {"added": 0, "changed": 0, "removed": 0}

    def note(path: str, kind: str) -> None:
        if path == POLICY or path.startswith(("/run/", "/tmp/", "/var/tmp/")):
            return
        counts[kind] += 1
        if path.startswith(INTERESTING) and not path.startswith(NOISE):
            listed.append({"path": path, "kind": kind})

    def join(point: str, rel: str) -> str:
        return os.path.normpath(os.path.join(point, rel))

    def same(a: str, b: str) -> bool:
        if os.path.islink(a) or os.path.islink(b):
            return os.path.islink(a) and os.path.islink(b) and os.readlink(a) == os.readlink(b)
        if not (os.path.isfile(a) and os.path.isfile(b)):
            return False
        sa, sb = os.stat(a), os.stat(b)
        same_owner = (sa.st_mode, sa.st_uid, sa.st_gid) == (sb.st_mode, sb.st_uid, sb.st_gid)
        return same_owner and filecmp.cmp(a, b, shallow=False)

    for point, upper in copy.layers:
        for d, dirs, files in os.walk(upper):
            rel = os.path.relpath(d, upper)
            for name in files + [x for x in dirs if os.path.islink(os.path.join(d, x))]:
                mine, real = os.path.join(d, name), join(point, os.path.join(rel, name))
                st = os.lstat(mine)
                if stat.S_ISCHR(st.st_mode) and st.st_rdev == 0:  # how overlayfs records a deletion
                    if os.path.lexists(real):
                        note(real, "removed")
                elif not os.path.lexists(real):
                    note(real, "added")
                elif not same(mine, real):
                    note(real, "changed")
    for point in copy.copied:
        ours = copy.root + point
        for base, kind in ((ours, "added"), (point, "removed")):
            for d, _, files in os.walk(base):
                for name in files:
                    rel = os.path.relpath(os.path.join(d, name), base)
                    a, b = os.path.join(ours, rel), os.path.join(point, rel)
                    if not (os.path.exists(a) and os.path.exists(b)):
                        note(join(point, rel), kind)
                    elif kind == "added" and not filecmp.cmp(a, b, shallow=False):
                        note(join(point, rel), "changed")
    listed.sort(key=lambda f: f["path"])
    return {**counts, "listed": listed[:MAX_LIST], "more": max(0, len(listed) - MAX_LIST)}


def package_changes(before: dict, after: dict) -> list[dict]:
    rows = []
    for name in sorted(set(before) | set(after)):
        a, b = (x.get(name, [None])[0] for x in (before, after))
        if a != b:
            rows.append({"name": name, "before": a, "after": b})
    return rows


def judge(r: dict, before: dict, after: dict, notes: list[str]) -> None:
    """Turn the raw differences into problems (it would break) and cautions (a copy cannot tell)."""
    problems, cautions = [], []
    if r["change"]["code"] != 0:
        problems.append(f"The change itself failed with exit code {r['change']['code']}.")
    for name, (_, status) in after["packages"].items():
        if status not in ("ii", "hi") and before["packages"].get(name, ["", "ii"])[1] in ("ii", "hi"):
            problems.append(f"The package {name} was left half installed.")
    for unit, reason in after["services"].items():
        if reason and not before["services"].get(unit):
            problems.append(f"{unit} would not start: {reason}.")
    for unit in before["services"]:
        if unit not in after["services"]:
            cautions.append(f"{unit} would no longer start by itself after a reboot.")
    for c in r["checks"]:
        if c["before"]["code"] == 0 and c["after"]["code"] != 0:
            problems.append(f"“{c['name']}” worked before the change and fails after it.")
        elif c["before"]["code"] != 0 and c["after"]["code"] != 0:
            cautions.append(f"“{c['name']}” already fails in the copy before the change, so it proves nothing here.")

    changed = r["packages"]
    boot = [p["name"] for p in changed if BOOT_PACKAGES.match(p["name"])]
    files = [f["path"] for f in r["files"]["listed"]]
    if boot or any(f.startswith("/boot/") for f in files) or "/etc/fstab" in files:
        what = ", ".join(boot[:4]) if boot else "boot files"
        cautions.append(f"This touches how the device starts ({what}). A copy cannot be booted, so have a backup and a way in before you reboot.")
    kept = [f["path"] for f in r["files"]["listed"] if f["path"].endswith((".dpkg-dist", ".ucf-dist", ".dpkg-new"))]
    if kept:
        cautions.append(f"New default settings were set aside and yours were kept: {', '.join(kept[:5])}.")
    removed = [p["name"] for p in changed if p["after"] is None]
    if removed:
        cautions.append(f"{len(removed)} package{'s' if len(removed) != 1 else ''} would be removed: {', '.join(removed[:8])}{'…' if len(removed) > 8 else ''}.")
    if r["skipped"]:
        cautions.append(f"Nothing is running in the copy, so these were skipped: {'; '.join(r['skipped'][:6])}.")
    if not r["checks"] and not after["services"]:
        cautions.append("There was nothing to check: no enabled services were found and no checks were given.")
    if not changed and not any(r["files"][k] for k in ("added", "changed", "removed")) and not problems:
        cautions.append("The change did not alter anything.")
    r["problems"], r["cautions"] = problems[:50], (cautions + notes)[:50]
    r["result"] = "failed" if problems else "caution" if r["cautions"] else "passed"


def rehearse_inside(work: str, recipe: dict) -> dict:
    copy = Copy(work)
    wanted = [{"name": c, "command": c, "auto": False} for c in recipe["checks"]]
    for name, binary, command in CONFIG_CHECKS:
        if copy.inside(lambda b=binary: shutil.which(b, path="/usr/sbin:/usr/bin:/sbin:/bin")):
            wanted.append({"name": name, "command": command, "auto": True})

    say("Looking at the device before the change")
    before = copy.inside(look)
    checks = [{**c, "before": copy.shell(c["command"], CHECK_TIMEOUT)} for c in wanted]
    # Automatic checks are only useful where they work in the first place.
    checks = [c for c in checks if not c["auto"] or c["before"]["code"] == 0]

    say("Making the change in the copy")
    baseline = copy.written_bytes()
    # One command per line, stopping at the first that fails.
    change = copy.shell("set -e\n" + recipe["change"], CHANGE_TIMEOUT, echo=True)

    say("Checking what still works")
    after = copy.inside(look)
    for c in checks:
        c["after"] = copy.shell(c["command"], CHECK_TIMEOUT)
    report = {
        "change": change,
        "checks": checks,
        "packages": package_changes(before["packages"], after["packages"])[:2000],
        "services_checked": len(after["services"]),
        "files": changed_files(copy),
        "skipped": copy.skipped()[:50],
        "written_bytes": max(0, copy.written_bytes() - baseline),
    }
    judge(report, before, after, copy.notes)
    return report


# ------------------------------------------------------------------ the outside
def say(text: str) -> None:
    sys.stderr.write(f"\n› {text}\n")
    sys.stderr.flush()


def device_info() -> dict:
    info = {"name": platform.node(), "arch": platform.machine(), "kernel": platform.release(), "model": "", "os": ""}
    try:
        with open("/proc/device-tree/model") as f:
            info["model"] = f.read().strip("\0\n ")
    except OSError:
        pass
    try:
        with open("/etc/os-release") as f:
            info["os"] = dict(re.findall(r'^(\w+)="?(.*?)"?$', f.read(), re.M)).get("PRETTY_NAME", "")
    except OSError:
        pass
    return {k: v[:200] for k, v in info.items()}


def rehearse(recipe: dict) -> dict:
    """Build the copy, run the recipe in it, throw the copy away, return the report."""
    missing = [t for t in ("unshare", "mount", "mkfs.ext4") if not shutil.which(t, path=os.environ.get("PATH", "") + ":/usr/sbin:/sbin")]
    if missing:
        raise RehearsalError(f"This device lacks {', '.join(missing)} (packages util-linux and e2fsprogs).")
    os.environ["PATH"] = os.environ.get("PATH", "") + ":/usr/sbin:/sbin"
    work = tempfile.mkdtemp(prefix="rehearse-", dir="/var/tmp")
    try:
        v = os.statvfs(work)
        free = v.f_bavail * v.f_frsize
        if free < MIN_FREE:
            raise RehearsalError(f"Only {free // MB} MB is free. A rehearsal needs at least {MIN_FREE // MB} MB.")
        # The scratch disk is a sparse file: it only takes the space the change writes,
        # and its size limit means a runaway change cannot fill the real disk.
        image = os.path.join(work, "scratch.img")
        with open(image, "wb") as f:
            f.truncate(min(int(free * 0.8), MAX_SCRATCH))
        run("mkfs.ext4", "-q", "-F", "-m", "0", image)
        with open(os.path.join(work, "recipe.json"), "w") as f:
            json.dump(recipe, f)
        r, w = os.pipe()
        p = subprocess.Popen(
            ["unshare", "--mount", "--pid", "--ipc", "--uts", "--fork", "--kill-child", "--propagation", "private",
             sys.executable, os.path.abspath(__file__), "--inside", work, str(w)],
            pass_fds=(w,), stdin=subprocess.DEVNULL,
        )
        os.close(w)
        try:
            with os.fdopen(r) as f:
                text = f.read()
            p.wait()
        except BaseException:
            p.terminate()
            p.wait()
            raise
        out = json.loads(text) if text else {"error": "The rehearsal stopped unexpectedly."}
        if "error" in out:
            raise RehearsalError(out["error"])
        return out
    finally:
        # Every mount lived in the namespace that just ended, so this only sees plain files.
        shutil.rmtree(work, ignore_errors=True)


def call(server: str, code: str, path: str, body: dict | None = None) -> dict:
    req = urllib.request.Request(
        f"{server.rstrip('/')}/api/rehearse/{path}",
        data=None if body is None else json.dumps(body).encode(),
        headers={"Authorization": f"Rehearsal {code}", "Content-Type": "application/json", "User-Agent": f"rehearse/{VERSION}"},
        method="GET" if body is None else "POST",
    )
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=90) as res:
                return json.load(res)
        except urllib.error.HTTPError as e:
            if e.code < 500:
                try:
                    detail = json.load(e).get("detail")
                except ValueError:
                    detail = None
                raise RehearsalError(detail if isinstance(detail, str) else f"The website answered {e.code}.")
            problem = f"The website answered {e.code}."
        except OSError as e:
            problem = f"Could not reach the website: {e}"
        if attempt < 3:
            time.sleep(5 * 2**attempt)
    raise RehearsalError(problem)


def show(r: dict) -> None:
    title = {"passed": "It works on the copy.", "caution": "It works on the copy, with things to know first.", "failed": "This would break something."}
    print(f"\n{title[r['result']]}")
    for p in r["problems"]:
        print(f"  ✗ {p}")
    for c in r["cautions"]:
        print(f"  ! {c}")
    f = r["files"]
    print(f"  {len(r['packages'])} packages and {f['added'] + f['changed'] + f['removed']} files would change. {r['services_checked']} services looked at.")
    print("\nYour device was not changed. The copy has been deleted.")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Rehearse a change on a throwaway copy of this device.")
    ap.add_argument("code", nargs="?", help="the code from the website")
    ap.add_argument("--server", help="the website's API address, used with a code")
    ap.add_argument("--change", help="the command to rehearse, without the website")
    ap.add_argument("--check", action="append", default=[], help="a command that should still work afterwards (repeatable)")
    ap.add_argument("--json", action="store_true", help="print the full report as JSON")
    ap.add_argument("--yes", action="store_true", help="do not ask before starting")
    a = ap.parse_args(argv)
    if bool(a.change) == bool(a.code) or (a.code and not a.server):
        ap.error("give either a code with --server, or --change")
    if not sys.platform.startswith("linux"):
        ap.error("this runs on Linux devices such as a Raspberry Pi")
    if os.geteuid() != 0:
        ap.error("run it with sudo: building the copy needs root")

    online = bool(a.code)
    try:
        recipe = call(a.server, a.code, "recipe") if online else {"change": a.change, "checks": a.check}
        if not a.yes:
            print("\nThis will be tried on a throwaway copy of this device:\n")
            print("\n".join("    " + line for line in recipe["change"].splitlines()))
            for c in recipe["checks"]:
                print(f"    then check: {c}")
            print("\nThe copy still uses your real network, so a change that talks to other machines does so for real.")
            if online:
                print("Sent to the website afterwards: the result, the end of each command's output, names of changed packages\nand settings files, and this device's name, model and system version. File contents are not sent.")
            if input("\nStart? [y/N] ").strip().lower() not in ("y", "yes"):
                print("Nothing was done.")
                return 1
    except (RehearsalError, EOFError) as e:
        print(f"\nCould not start: {e or 'no answer was given'}", file=sys.stderr)
        return 2

    began = time.monotonic()
    try:
        if online:
            call(a.server, a.code, "start", {"device": device_info()})
        report = rehearse(recipe)
        report.update(agent_version=VERSION, device=device_info(), seconds=round(time.monotonic() - began, 1))
    except (RehearsalError, KeyboardInterrupt) as e:
        message = str(e) or "Stopped from the keyboard."
        print(f"\nThe rehearsal could not finish: {message}\nYour device was not changed.", file=sys.stderr)
        if online:
            try:
                call(a.server, a.code, "stopped", {"message": message[:1000]})
            except RehearsalError:
                pass
        return 2
    if a.json:
        print(json.dumps(report, indent=2))
    else:
        show(report)
    if online:
        try:
            print(f"\nReport: {call(a.server, a.code, 'report', report).get('message', 'sent')}")
        except RehearsalError as e:
            path = os.path.abspath("rehearsal-report.json")
            with open(path, "w") as f:
                json.dump(report, f, indent=2)
            print(f"\nThe report could not be sent ({e}). It is saved in {path}.", file=sys.stderr)
    return 1 if report["result"] == "failed" else 0


def inside_main(work: str, fd: int) -> None:
    try:
        with open(os.path.join(work, "recipe.json")) as f:
            out = rehearse_inside(work, json.load(f))
    except (RehearsalError, OSError, shutil.Error) as e:
        out = {"error": str(e)[:1000]}
    with os.fdopen(fd, "w") as f:
        json.dump(out, f)


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "--inside":
        inside_main(sys.argv[2], int(sys.argv[3]))
    else:
        sys.exit(main())
