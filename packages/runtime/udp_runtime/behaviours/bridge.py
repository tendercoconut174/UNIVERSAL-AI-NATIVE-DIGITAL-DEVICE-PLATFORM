from __future__ import annotations

from .base import Behaviour, DeviceEvent, register


@register("bridge:phone")
class BridgeBehaviour(Behaviour):
    """Behaviour for a twin that is bound to a real (physical) device.

    The real device owns its sensor state and reports it as telemetry; the
    host merges that into the twin. Commands are validated here, applied
    optimistically to declared state (``CommandSpec.sets``) so the twin stays
    usable while the device is offline, and then delivered to the device by
    the host. There is no simulation step: time does not change a real
    device's state, the device does.
    """

    def handle(self, command, params, state, config):
        spec = self.manifest.command(command)
        assert spec is not None
        new_state = dict(state)
        for key, param in spec.sets.items():
            if param in params:
                new_state[key] = params[param]
        if "last_command" in self.manifest.state_schema:
            new_state["last_command"] = command
        return new_state, [DeviceEvent("command_sent", {"command": command, "params": params})]

    def merge_telemetry(self, state: dict, reported: dict) -> tuple[dict, list[str]]:
        """Validate reported values against the state schema. Returns new state and rejected keys."""
        new_state = dict(state)
        rejected: list[str] = []
        for key, value in reported.items():
            spec = self.manifest.state_schema.get(key)
            if spec is None:
                rejected.append(key)
                continue
            if value is None:
                new_state[key] = None
                continue
            try:
                new_state[key] = spec.check(key, value)
            except ValueError:
                rejected.append(key)
        return new_state, rejected
