"""The portable virtual device runtime.

``VirtualDevice`` is the common runtime contract: load a manifest, hold state
and config, execute commands, advance simulated time, emit events and report
health. Hosts (the cloud API, ``udp-runtime`` CLI on a laptop, an edge agent)
own persistence and transport; the runtime itself has no web, database or
browser dependency.
"""

from __future__ import annotations

import copy
import time
from dataclasses import dataclass, field
from typing import Any, Callable, Literal

from .behaviours import CommandError, DeviceEvent, load_behaviour
from .manifest import DeviceManifest, validate_manifest

ExecutionMode = Literal["simulation", "local", "cloud", "edge"]
RUNTIME_CONTRACT_VERSION = "1.0"


@dataclass
class CommandResult:
    ok: bool
    command: str
    params: dict[str, Any]
    state: dict[str, Any]
    events: list[DeviceEvent] = field(default_factory=list)
    error: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "ok": self.ok,
            "command": self.command,
            "params": self.params,
            "state": self.state,
            "events": [e.to_dict() for e in self.events],
            "error": self.error,
        }


class VirtualDevice:
    def __init__(
        self,
        manifest: DeviceManifest | dict[str, Any],
        state: dict[str, Any] | None = None,
        config: dict[str, Any] | None = None,
        mode: ExecutionMode = "simulation",
    ) -> None:
        self.manifest = manifest if isinstance(manifest, DeviceManifest) else validate_manifest(manifest)
        self.config: dict[str, Any] = copy.deepcopy(config or {})
        self.mode: ExecutionMode = mode
        self.behaviour = load_behaviour(self.manifest)
        if state is None:
            state = self.behaviour.initial_state(self.config)
        self._state: dict[str, Any] = copy.deepcopy(state)
        self._subscribers: list[Callable[[DeviceEvent], None]] = []
        self.commands_executed = 0
        self.last_error: str | None = None
        self.started_at = time.time()

    # ------------------------------------------------------------------ state
    @property
    def state(self) -> dict[str, Any]:
        return copy.deepcopy(self._state)

    def subscribe(self, callback: Callable[[DeviceEvent], None]) -> Callable[[], None]:
        self._subscribers.append(callback)
        return lambda: self._subscribers.remove(callback)

    def _emit(self, events: list[DeviceEvent]) -> None:
        for e in events:
            for cb in list(self._subscribers):
                cb(e)

    # --------------------------------------------------------------- commands
    def validate_command(self, command: str, params: dict[str, Any] | None) -> dict[str, Any]:
        spec = self.manifest.command(command)
        if spec is None:
            raise CommandError(
                f"unknown command '{command}'. Supported: {[c.name for c in self.manifest.commands]}"
            )
        params = dict(params or {})
        unknown = set(params) - set(spec.params)
        if unknown:
            raise CommandError(f"unknown parameter(s) for '{command}': {sorted(unknown)}")
        clean: dict[str, Any] = {}
        for name, p in spec.params.items():
            if name not in params:
                if p.required:
                    raise CommandError(f"missing required parameter '{name}'")
                continue
            try:
                clean[name] = p.check(name, params[name])
            except ValueError as exc:
                raise CommandError(str(exc)) from exc
        return clean

    def execute(self, command: str, params: dict[str, Any] | None = None) -> CommandResult:
        try:
            clean = self.validate_command(command, params)
            new_state, events = self.behaviour.handle(command, clean, self.state, self.config)
        except CommandError as exc:
            self.last_error = str(exc)
            return CommandResult(False, command, dict(params or {}), self.state, [], str(exc))
        self._state = new_state
        self.commands_executed += 1
        self._emit(events)
        return CommandResult(True, command, clean, self.state, events)

    # ------------------------------------------------------------- simulation
    def advance(self, seconds: float) -> list[DeviceEvent]:
        """Advance simulated time by ``seconds`` of wall-clock time."""
        if seconds <= 0:
            return []
        seconds = min(seconds, self.manifest.simulation_profile.max_catch_up_seconds)
        new_state, events = self.behaviour.step(self.state, self.config, seconds)
        self._state = new_state
        self._emit(events)
        return events

    # ---------------------------------------------------------- live devices
    @property
    def is_bridge(self) -> bool:
        return hasattr(self.behaviour, "merge_telemetry")

    def apply_telemetry(self, reported: dict[str, Any]) -> list[str]:
        """Merge state reported by a bound physical device. Returns rejected keys."""
        if not self.is_bridge:
            raise CommandError(f"engine '{self.behaviour.engine}' does not accept device telemetry")
        self._state, rejected = self.behaviour.merge_telemetry(self.state, reported)  # type: ignore[attr-defined]
        return rejected

    def reset(self) -> dict[str, Any]:
        self._state = self.behaviour.initial_state(self.config)
        return self.state

    # ----------------------------------------------------------------- health
    def health(self) -> dict[str, Any]:
        return {
            "status": "degraded" if self.last_error else "ok",
            "mode": self.mode,
            "engine": self.behaviour.engine,
            "contract_version": RUNTIME_CONTRACT_VERSION,
            "commands_executed": self.commands_executed,
            "last_error": self.last_error,
            "uptime_seconds": round(time.time() - self.started_at, 3),
        }
