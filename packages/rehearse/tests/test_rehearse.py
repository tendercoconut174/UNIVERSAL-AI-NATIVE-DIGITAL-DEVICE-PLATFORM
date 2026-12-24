"""Tests for the device program, apps/web/public/rehearse.py.

The rehearsals need root on a Linux machine with overlayfs: run with
``sudo python -m pytest packages/rehearse``. They change nothing outside the copy,
and every one of them asserts that.
"""

import importlib.util
import json
import os
import subprocess
import sys
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[3] / "apps/web/public/rehearse.py"
spec = importlib.util.spec_from_file_location("rehearse", SCRIPT)
rehearse = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rehearse)

needs_root = pytest.mark.skipif(not hasattr(os, "geteuid") or os.geteuid() != 0, reason="needs root")


def run(change, *checks):
    cmd = [sys.executable, str(SCRIPT), "--yes", "--json", "--change", change]
    for c in checks:
        cmd += ["--check", c]
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    assert p.returncode in (0, 1), p.stderr
    assert not [d for d in os.listdir("/var/tmp") if d.startswith("rehearse-")], "the copy was not deleted"
    return json.loads(p.stdout)


@pytest.fixture
def service(tmp_path_factory):
    """A real enabled service that runs a Python script, removed again afterwards."""
    home = Path("/opt/rehearse-test")
    unit = Path("/etc/systemd/system/rehearse-test.service")
    wants = Path("/etc/systemd/system/multi-user.target.wants")
    made = not wants.exists()
    wants.mkdir(parents=True, exist_ok=True)
    home.mkdir()
    (home / "helper_mod.py").write_text("X = 1\n")
    (home / "app.py").write_text("import json, helper_mod\nraise SystemExit('must never be run')\n")
    unit.write_text(f"[Service]\nExecStart=/usr/bin/python3 {home}/app.py\n[Install]\nWantedBy=multi-user.target\n")
    link = wants / unit.name
    link.symlink_to(unit)
    yield home
    for f in (link, unit, home / "helper_mod.py", home / "app.py"):
        f.unlink()
    home.rmdir()
    if made:
        wants.rmdir()


@needs_root
def test_writes_stay_in_the_copy():
    before = Path("/etc/hosts").read_bytes()
    r = run("echo changed >> /etc/hosts\ntouch /etc/rehearse-new\nrm /etc/passwd", "test -f /etc/passwd")
    assert Path("/etc/hosts").read_bytes() == before
    assert Path("/etc/passwd").exists() and not Path("/etc/rehearse-new").exists()
    kinds = {f["path"]: f["kind"] for f in r["files"]["listed"]}
    assert kinds["/etc/hosts"] == "changed" and kinds["/etc/rehearse-new"] == "added" and kinds["/etc/passwd"] == "removed"
    assert r["result"] == "failed" and "worked before the change and fails after it" in " ".join(r["problems"])


@needs_root
def test_touching_a_file_without_changing_it_is_not_a_change():
    r = run("cp -p /etc/hosts /tmp/h && cat /tmp/h > /etc/hosts")
    assert "/etc/hosts" not in [f["path"] for f in r["files"]["listed"]]


@needs_root
def test_a_failing_line_stops_the_change():
    r = run("false\ntouch /etc/rehearse-later")
    assert r["change"]["code"] == 1 and r["result"] == "failed"
    assert not any(f["path"] == "/etc/rehearse-later" for f in r["files"]["listed"])


@needs_root
@pytest.mark.parametrize(
    "command",
    ["mount -t tmpfs none /mnt", "mknod /tmp/disk b 8 0", "hostname other", "ls /proc/1/root/", "echo 1 > /proc/sys/vm/swappiness"],
)
def test_the_copy_cannot_reach_out(command):
    assert run(command)["change"]["code"] != 0


@needs_root
@pytest.mark.skipif(not os.path.exists("/proc/sysrq-trigger"), reason="this kernel has no sysrq")
def test_the_instant_reboot_switch_is_disconnected():
    """Writes to it succeed but go to /dev/null (character device 1:3)."""
    assert run("stat -c 'is %t:%T' /proc/sysrq-trigger")["change"]["output"] == "is 1:3"


@needs_root
def test_restarts_and_reboots_are_skipped_and_reported():
    r = run("sudo systemctl restart nginx\nreboot\ntouch /etc/rehearse-new")
    assert r["change"]["code"] == 0
    assert r["skipped"] == ["systemctl restart nginx", "reboot"] and r["result"] == "caution"


@needs_root
def test_services_that_would_no_longer_start_are_found(service):
    ok = run("touch /etc/rehearse-new")
    assert not ok["problems"]  # the script was inspected, never run
    lost_module = run(f"rm {service}/helper_mod.py")
    assert any("rehearse-test.service" in p and "helper_mod" in p for p in lost_module["problems"])
    lost_script = run(f"rm {service}/app.py")
    assert any("rehearse-test.service" in p and "app.py is missing" in p for p in lost_script["problems"])


@needs_root
def test_boot_changes_come_with_a_warning():
    r = run("mkdir -p /boot && echo x > /boot/rehearse-test")
    assert r["result"] == "caution" and any("cannot be booted" in c for c in r["cautions"])


def judged(**over):
    r = {"change": {"code": 0}, "checks": [], "packages": [], "files": {"added": 1, "changed": 0, "removed": 0, "listed": []}, "skipped": []}
    before = {"packages": {"a": ["1", "ii"]}, "services": {"x.service": None}}
    after = {"packages": {"a": ["1", "ii"]}, "services": {"x.service": None}}
    r.update(over.pop("report", {}))
    before.update(over.pop("before", {}))
    after.update(over.pop("after", {}))
    rehearse.judge(r, before, after, [])
    return r


def test_judging():
    assert judged()["result"] == "passed"
    assert judged(after={"packages": {"a": ["2", "iF"]}})["problems"] == ["The package a was left half installed."]
    # already broken before: not this change's fault
    assert judged(before={"services": {"x.service": "gone"}}, after={"services": {"x.service": "gone"}})["result"] == "passed"
    kernel = judged(report={"packages": [{"name": "linux-image-rpi-v8", "before": "1", "after": "2"}]})
    assert kernel["result"] == "caution" and "linux-image-rpi-v8" in kernel["cautions"][0]


@needs_root
def test_disks_that_cannot_be_layered_are_copied(tmp_path):
    """/boot/firmware is FAT, which not every test machine can mount, so stand in ext4 for it."""
    script = tmp_path / "rehearse.py"
    script.write_text(SCRIPT.read_text().replace('COPIED_FS = {"vfat"', 'COPIED_FS = {"ext4"').replace('"ext3", "ext4", ', '"ext3", '))
    inner = f"""
truncate -s 32M {tmp_path}/disk.img && mkfs.ext4 -qF {tmp_path}/disk.img && mount -o loop {tmp_path}/disk.img /media
echo gpio=1 > /media/config.txt; echo old > /media/old
{sys.executable} {script} --yes --json --change 'echo spi=on >> /media/config.txt; rm /media/old; touch /media/new'
cat /media/config.txt /media/old >&2"""
    p = subprocess.run(["unshare", "-m", "--propagation", "private", "sh", "-c", inner], capture_output=True, text=True, timeout=120)
    files = json.loads(p.stdout)["files"]
    assert (files["added"], files["changed"], files["removed"]) == (1, 1, 1)
    assert p.stderr.endswith("gpio=1\nold\n")
