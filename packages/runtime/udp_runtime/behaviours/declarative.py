from __future__ import annotations

from typing import Any

from .base import Behaviour, DeviceEvent, register


@register("declarative")
class DeclarativeBehaviour(Behaviour):
    """Generic behaviour driven entirely by the manifest.

    Each command copies parameters into state keys as declared in
    ``CommandSpec.sets``. This lets imported or manually registered devices run
    without any code, and is the base that AI-generated behaviours will extend.
    """

    def handle(self, command, params, state, config):
        spec = self.manifest.command(command)
        assert spec is not None  # runtime validated it
        new_state = dict(state)
        changed: dict[str, Any] = {}
        for key, param in spec.sets.items():
            if param in params:
                new_state[key] = params[param]
                changed[key] = params[param]
        return new_state, [DeviceEvent("state_changed", {"command": command, "changes": changed})]
