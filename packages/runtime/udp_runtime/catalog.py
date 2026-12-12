"""Built-in device catalog shipped with the runtime."""

from __future__ import annotations

import json
from importlib import resources
from typing import Any

from .manifest import DeviceManifest, validate_manifest

BUILTIN_DEVICES = ["smart_thermostat", "smartphone"]


def load_builtin_raw(name: str) -> dict[str, Any]:
    if name not in BUILTIN_DEVICES:
        raise KeyError(name)
    text = resources.files("udp_runtime").joinpath(f"catalog/{name}.json").read_text(encoding="utf-8")
    return json.loads(text)


def load_builtin(name: str) -> DeviceManifest:
    return validate_manifest(load_builtin_raw(name))
