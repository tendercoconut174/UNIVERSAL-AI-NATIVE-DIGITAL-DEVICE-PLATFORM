"""``udp-runtime``: run a device locally, without the cloud platform.

Examples::

    udp-runtime schema > manifest.schema.json
    udp-runtime validate my_device.json
    udp-runtime run --builtin smart_thermostat
    udp-runtime run my_device.json --state state.json --config config.json

In ``run`` mode, type commands as ``<command> key=value ...`` (values are
parsed as JSON when possible), ``state``, ``advance <seconds>``, ``health``
or ``quit``. Lines starting with ``{`` are read as JSON
``{"command": ..., "params": {...}}`` so other programs can drive the device
over stdin/stdout.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path
from typing import Any

from pydantic import ValidationError

from .catalog import BUILTIN_DEVICES, load_builtin_raw
from .manifest import manifest_json_schema, validate_manifest
from .runtime import VirtualDevice


def _load_json(path: str | None) -> Any:
    if not path:
        return None
    return json.loads(Path(path).read_text(encoding="utf-8"))


def _parse_value(raw: str) -> Any:
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return raw


def _print(obj: Any) -> None:
    print(json.dumps(obj, indent=2, default=str), flush=True)


def cmd_validate(args: argparse.Namespace) -> int:
    try:
        m = validate_manifest(_load_json(args.manifest))
    except ValidationError as exc:
        print(exc, file=sys.stderr)
        return 1
    print(f"OK: {m.name} ({m.device_id}), manifest_version {m.manifest_version}, engine {m.behaviour_model.engine}")
    return 0


def cmd_run(args: argparse.Namespace) -> int:
    raw = load_builtin_raw(args.builtin) if args.builtin else _load_json(args.manifest)
    if raw is None:
        print("give a manifest path or --builtin", file=sys.stderr)
        return 2
    device = VirtualDevice(raw, state=_load_json(args.state), config=_load_json(args.config), mode="local")
    device.subscribe(lambda e: _print({"event": e.to_dict()}))
    print(f"Running '{device.manifest.name}' locally. Commands: {[c.name for c in device.manifest.commands]}")
    last = time.monotonic()
    for line in sys.stdin:
        now = time.monotonic()
        if not args.no_clock:
            device.advance(now - last)
        last = now
        line = line.strip()
        if not line:
            continue
        if line in ("quit", "exit"):
            break
        if line == "state":
            _print(device.state)
            continue
        if line == "health":
            _print(device.health())
            continue
        if line.startswith("advance"):
            parts = line.split()
            device.advance(float(parts[1]) if len(parts) > 1 else 1.0)
            _print(device.state)
            continue
        if line.startswith("{"):
            msg = json.loads(line)
            result = device.execute(msg["command"], msg.get("params") or {})
        else:
            name, *pairs = line.split()
            params = {k: _parse_value(v) for k, v in (p.split("=", 1) for p in pairs)}
            result = device.execute(name, params)
        _print(result.to_dict())
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="udp-runtime", description=__doc__.split("\n\n")[0])
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("schema", help="print the Device Manifest JSON Schema")
    v = sub.add_parser("validate", help="validate a manifest file")
    v.add_argument("manifest")
    r = sub.add_parser("run", help="run a device locally on stdin/stdout")
    r.add_argument("manifest", nargs="?")
    r.add_argument("--builtin", choices=BUILTIN_DEVICES)
    r.add_argument("--state")
    r.add_argument("--config")
    r.add_argument("--no-clock", action="store_true", help="only advance time with 'advance <s>'")
    args = parser.parse_args(argv)
    if args.cmd == "schema":
        _print(manifest_json_schema())
        return 0
    if args.cmd == "validate":
        return cmd_validate(args)
    return cmd_run(args)


if __name__ == "__main__":
    sys.exit(main())
