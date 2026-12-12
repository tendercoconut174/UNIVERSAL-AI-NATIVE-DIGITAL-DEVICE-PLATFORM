from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Callable

from ..manifest import DeviceManifest


class CommandError(Exception):
    """Raised when a command is rejected (unknown, invalid params, device off...)."""


@dataclass
class DeviceEvent:
    type: str
    payload: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return {"type": self.type, "payload": self.payload}


class Behaviour:
    """Executable behaviour of a device type.

    Behaviours are pure: they receive state and config and return new state
    plus events. Persistence, transport and scheduling belong to the host
    (cloud API, local CLI, edge agent), which keeps the runtime portable.
    """

    engine: str = "base"

    def __init__(self, manifest: DeviceManifest) -> None:
        self.manifest = manifest

    def parameters(self, config: dict[str, Any]) -> dict[str, Any]:
        """Merge simulation defaults < behaviour defaults < instance config."""
        merged: dict[str, Any] = {}
        merged.update(self.manifest.simulation_profile.parameters)
        merged.update(self.manifest.behaviour_model.parameters)
        merged.update(config or {})
        return merged

    def initial_state(self, config: dict[str, Any]) -> dict[str, Any]:
        return self.manifest.default_state()

    def handle(
        self, command: str, params: dict[str, Any], state: dict[str, Any], config: dict[str, Any]
    ) -> tuple[dict[str, Any], list[DeviceEvent]]:
        raise CommandError(f"command '{command}' is not implemented by engine '{self.engine}'")

    def step(
        self, state: dict[str, Any], config: dict[str, Any], dt: float
    ) -> tuple[dict[str, Any], list[DeviceEvent]]:
        return state, []


_REGISTRY: dict[str, Callable[[DeviceManifest], Behaviour]] = {}


def register(engine: str):
    def deco(cls):
        cls.engine = engine
        _REGISTRY[engine] = cls
        return cls

    return deco


def load_behaviour(manifest: DeviceManifest) -> Behaviour:
    engine = manifest.behaviour_model.engine
    factory = _REGISTRY.get(engine)
    if factory is None:
        raise CommandError(f"unknown behaviour engine '{engine}'. Available: {sorted(_REGISTRY)}")
    return factory(manifest)


def available_engines() -> list[str]:
    return sorted(_REGISTRY)
