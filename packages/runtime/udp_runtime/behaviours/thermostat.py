from __future__ import annotations

import math
from typing import Any

from .base import Behaviour, CommandError, DeviceEvent, register

DEFAULTS: dict[str, Any] = {
    "outdoor_temperature": 12.0,  # °C
    "ambient_humidity": 45.0,  # %
    "insulation_rate": 0.4,  # 1/h, how fast the room drifts to outdoor temperature
    "heating_rate": 6.0,  # °C/h added by the heater
    "cooling_rate": 5.0,  # °C/h removed by the cooler
    "hysteresis": 0.3,  # °C
    "heater_kw": 2.0,
    "cooler_kw": 1.6,
    "time_scale": 60.0,  # simulated seconds per real second (demo friendly)
}


@register("builtin:thermostat")
class ThermostatBehaviour(Behaviour):
    """Emulated smart thermostat with a simple first-order thermal model."""

    def parameters(self, config):
        p = dict(DEFAULTS)
        p.update(super().parameters(config))
        return p

    def initial_state(self, config):
        p = self.parameters(config)
        state = self.manifest.default_state()
        state.setdefault("current_temperature", p["outdoor_temperature"])
        if state.get("current_temperature") is None:
            state["current_temperature"] = p["outdoor_temperature"]
        if state.get("humidity") is None:
            state["humidity"] = p["ambient_humidity"]
        state["hvac_action"] = self._decide(state, p, state.get("hvac_action") or "off")
        return state

    # ------------------------------------------------------------------ commands
    def handle(self, command, params, state, config):
        p = self.parameters(config)
        s = dict(state)
        events: list[DeviceEvent] = []
        if command == "set_power":
            s["power"] = params["on"]
        elif command == "set_mode":
            s["mode"] = params["mode"]
        elif command == "set_target_temperature":
            if not s.get("power"):
                raise CommandError("thermostat is powered off; turn it on first")
            s["target_temperature"] = round(params["value"], 1)
        elif command == "set_fan":
            s["fan"] = params["fan"]
        else:
            return super().handle(command, params, state, config)
        events.append(DeviceEvent("command_applied", {"command": command, "params": params}))
        events.extend(self._update_action(s, p))
        return s, events

    # ---------------------------------------------------------------- simulation
    def step(self, state, config, dt):
        p = self.parameters(config)
        s = dict(state)
        events: list[DeviceEvent] = []
        sim_seconds = dt * float(p["time_scale"])
        sub = max(1.0, float(self.manifest.simulation_profile.tick_seconds) * float(p["time_scale"]))
        remaining = sim_seconds
        while remaining > 1e-9:
            h = min(sub, remaining) / 3600.0
            remaining -= h * 3600.0
            self._integrate(s, p, h)
            events.extend(self._update_action(s, p))
        s["current_temperature"] = round(s["current_temperature"], 3)
        s["humidity"] = round(s["humidity"], 2)
        s["energy_kwh"] = round(s.get("energy_kwh") or 0.0, 5)
        return s, events

    def _integrate(self, s: dict[str, Any], p: dict[str, Any], h: float) -> None:
        k = max(float(p["insulation_rate"]), 1e-6)
        action = s.get("hvac_action")
        q = 0.0
        kw = 0.0
        if action == "heating":
            q, kw = float(p["heating_rate"]), float(p["heater_kw"])
        elif action == "cooling":
            q, kw = -float(p["cooling_rate"]), float(p["cooler_kw"])
        t_eq = float(p["outdoor_temperature"]) + q / k
        t = float(s.get("current_temperature") or p["outdoor_temperature"])
        s["current_temperature"] = t_eq + (t - t_eq) * math.exp(-k * h)
        hum = float(s.get("humidity") or p["ambient_humidity"])
        hum_target = float(p["ambient_humidity"]) - (12.0 if action == "cooling" else 0.0)
        s["humidity"] = hum_target + (hum - hum_target) * math.exp(-0.5 * h)
        s["energy_kwh"] = float(s.get("energy_kwh") or 0.0) + kw * h

    def _decide(self, s: dict[str, Any], p: dict[str, Any], current: str) -> str:
        if not s.get("power") or s.get("mode") == "off":
            return "off"
        t = float(s.get("current_temperature") or 0.0)
        target = float(s.get("target_temperature") or 20.0)
        hyst = float(p["hysteresis"])
        mode = s.get("mode")
        can_heat = mode in ("heat", "auto")
        can_cool = mode in ("cool", "auto")
        if can_heat and (t < target - hyst or (current == "heating" and t < target)):
            return "heating"
        if can_cool and (t > target + hyst or (current == "cooling" and t > target)):
            return "cooling"
        return "idle"

    def _update_action(self, s: dict[str, Any], p: dict[str, Any]) -> list[DeviceEvent]:
        before = s.get("hvac_action") or "off"
        after = self._decide(s, p, before)
        if after == before:
            return []
        s["hvac_action"] = after
        events = [DeviceEvent("hvac_action_changed", {"from": before, "to": after})]
        if before in ("heating", "cooling") and after == "idle":
            events.append(
                DeviceEvent("target_reached", {"temperature": round(float(s["current_temperature"]), 2)})
            )
        return events

