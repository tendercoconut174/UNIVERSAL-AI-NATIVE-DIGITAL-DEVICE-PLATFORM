import copy
import json
import subprocess
import sys

import pytest
from pydantic import ValidationError

from udp_runtime import VirtualDevice, validate_manifest
from udp_runtime.catalog import load_builtin_raw


@pytest.fixture
def raw():
    return load_builtin_raw("smart_thermostat")


def test_builtin_manifest_is_valid(raw):
    m = validate_manifest(raw)
    assert m.behaviour_model.engine == "builtin:thermostat"
    assert m.hardware["enclosure_ip_rating"].provenance.source == "unknown"


def test_unknown_provenance_must_have_zero_confidence(raw):
    bad = copy.deepcopy(raw)
    bad["hardware"]["enclosure_ip_rating"]["provenance"]["confidence"] = 0.5
    with pytest.raises(ValidationError):
        validate_manifest(bad)


def test_ai_inferred_cannot_be_certain(raw):
    bad = copy.deepcopy(raw)
    bad["hardware"]["power_supply"]["provenance"]["confidence"] = 1.0
    with pytest.raises(ValidationError):
        validate_manifest(bad)


def test_capability_must_reference_known_command(raw):
    bad = copy.deepcopy(raw)
    bad["capabilities"][0]["commands"] = ["fly"]
    with pytest.raises(ValidationError):
        validate_manifest(bad)


def test_unsupported_schema_version(raw):
    bad = dict(raw, manifest_version="9.9")
    with pytest.raises(ValidationError):
        validate_manifest(bad)


def test_extra_fields_rejected(raw):
    with pytest.raises(ValidationError):
        validate_manifest(dict(raw, surprise=True))


def test_initial_state(raw):
    d = VirtualDevice(raw)
    s = d.state
    assert s["power"] is True and s["mode"] == "heat"
    assert s["current_temperature"] == 12.0
    assert s["hvac_action"] == "heating"


def test_command_validation(raw):
    d = VirtualDevice(raw)
    assert not d.execute("set_target_temperature", {"value": 99}).ok
    assert not d.execute("set_target_temperature", {}).ok
    assert not d.execute("set_target_temperature", {"value": "hot"}).ok
    assert not d.execute("self_destruct").ok
    assert not d.execute("set_mode", {"mode": "turbo"}).ok
    r = d.execute("set_target_temperature", {"value": 23.25})
    assert r.ok and r.state["target_temperature"] == 23.2


def test_heating_reaches_target_and_goes_idle(raw):
    d = VirtualDevice(raw)
    events = []
    d.subscribe(events.append)
    d.execute("set_target_temperature", {"value": 20})
    d.advance(3 * 60)  # 3 real minutes == 3 simulated hours at time_scale 60
    s = d.state
    assert 19.0 < s["current_temperature"] < 20.5
    assert s["energy_kwh"] > 0
    assert any(e.type == "target_reached" for e in events)


def test_cooling(raw):
    d = VirtualDevice(raw, config={"outdoor_temperature": 32})
    d.execute("set_mode", {"mode": "cool"})
    d.execute("set_target_temperature", {"value": 24})
    assert d.state["hvac_action"] == "cooling"
    d.advance(240)
    assert d.state["current_temperature"] < 25


def test_power_off_blocks_target_changes(raw):
    d = VirtualDevice(raw)
    d.execute("set_power", {"on": False})
    assert d.state["hvac_action"] == "off"
    r = d.execute("set_target_temperature", {"value": 25})
    assert not r.ok and "powered off" in r.error
    assert d.health()["status"] == "degraded"


def test_instances_are_independent(raw):
    a, b = VirtualDevice(raw), VirtualDevice(raw)
    a.execute("set_target_temperature", {"value": 30})
    a.advance(60)
    assert b.state["target_temperature"] == 21.0
    assert b.state["current_temperature"] == 12.0


def test_declarative_engine():
    m = {
        "device_id": "smart_lamp",
        "name": "Smart Lamp",
        "state_schema": {"on": {"type": "boolean", "default": False}, "brightness": {"type": "integer", "minimum": 0, "maximum": 100, "default": 50}},
        "commands": [
            {"name": "switch", "params": {"on": {"type": "boolean"}}, "sets": {"on": "on"}},
            {"name": "dim", "params": {"level": {"type": "integer", "minimum": 0, "maximum": 100}}, "sets": {"brightness": "level"}},
        ],
    }
    d = VirtualDevice(m)
    assert d.execute("switch", {"on": True}).state["on"] is True
    assert d.execute("dim", {"level": 10}).state["brightness"] == 10
    assert not d.execute("dim", {"level": 10.5}).ok


def test_cli_local_mode(tmp_path):
    proc = subprocess.run(
        [sys.executable, "-m", "udp_runtime.cli", "run", "--builtin", "smart_thermostat", "--no-clock"],
        input='set_target_temperature value=22\n{"command": "set_fan", "params": {"fan": "on"}}\nstate\nquit\n',
        capture_output=True,
        text=True,
        check=True,
    )
    assert '"target_temperature": 22.0' in proc.stdout
    assert '"fan": "on"' in proc.stdout
    schema = subprocess.run([sys.executable, "-m", "udp_runtime.cli", "schema"], capture_output=True, text=True, check=True)
    assert json.loads(schema.stdout)["title"] == "DeviceManifest"


def test_smartphone_bridge():
    from udp_runtime.catalog import load_builtin

    m = load_builtin("smartphone")
    d = VirtualDevice(m)
    assert d.is_bridge and d.state["online"] is False and d.state["screen_color"] == "black"
    r = d.execute("show_message", {"text": "hi"})
    assert r.ok and r.state["message"] == "hi" and r.state["last_command"] == "show_message"
    assert not d.execute("show_message", {"text": "x" * 141}).ok
    assert not d.execute("vibrate", {"duration_ms": 10}).ok
    rejected = d.apply_telemetry({"battery_level": 55, "tilt_front_back": 999, "bogus": 1, "motion": "shaking"})
    assert sorted(rejected) == ["bogus", "tilt_front_back"]
    assert d.state["battery_level"] == 55.0 and d.state["motion"] == "shaking"
    before = d.state
    d.advance(100)
    assert d.state == before  # real devices don't simulate


def test_telemetry_rejected_for_simulated_devices(raw):
    import pytest as _p
    from udp_runtime import CommandError

    with _p.raises(CommandError):
        VirtualDevice(raw).apply_telemetry({"power": False})


def test_manifest_appearance_is_optional_and_validated():
    import pytest as _p
    from pydantic import ValidationError

    from udp_runtime.catalog import load_builtin_raw
    from udp_runtime.manifest import validate_manifest

    raw = load_builtin_raw("smartphone")
    assert validate_manifest(raw).appearance is None
    raw["appearance"] = {"pages": [{"kind": "apps", "apps": [{"id": "a", "name": "Mail", "color": "#112233"}]}], "dock": []}
    assert validate_manifest(raw).appearance.pages[0].apps[0].name == "Mail"
    for bad in (
        {"pages": []},
        {"pages": [{"kind": "screenshot"}]},
        {"pages": [{"apps": [{"id": "a", "name": "Mail", "color": "red"}]}]},
        {"pages": [{"kind": "screenshot", "image": "x", "hotspots": [{"id": "h", "name": "A", "x": 0, "y": 0, "w": 0, "h": 5}]}]},
    ):
        raw["appearance"] = bad
        with _p.raises(ValidationError):
            validate_manifest(raw)
