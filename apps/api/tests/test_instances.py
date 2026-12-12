"""The Phase 1 acceptance test lives here: changing one instance must never
change any of the other instances created from the same blueprint."""


def _instances(client, auth):
    return client.get("/api/instances", headers=auth).json()


def _snapshot(client, auth, inst_id):
    detail = client.get(f"/api/instances/{inst_id}", headers=auth).json()
    return {
        "name": detail["name"],
        "state": detail["state"],
        "config": detail["config"],
        "version": detail["version"],
        "status": detail["status"],
        "versions": client.get(f"/api/instances/{inst_id}/versions", headers=auth).json(),
        "events": client.get(f"/api/instances/{inst_id}/events", headers=auth).json(),
    }


def test_five_seeded_instances_share_blueprint_but_not_identity(client, auth):
    insts = _instances(client, auth)
    assert [i["name"] for i in insts] == [f"Thermostat {n:02d}" for n in range(1, 6)]
    assert len({i["id"] for i in insts}) == 5
    assert len({i["blueprint_id"] for i in insts}) == 1
    assert all(i["state"]["target_temperature"] == 21.0 for i in insts)


def test_changing_one_instance_leaves_the_other_four_untouched(client, auth):
    insts = _instances(client, auth)
    target, others = insts[0], insts[1:]
    before = {i["id"]: _snapshot(client, auth, i["id"]) for i in others}

    def cmd(command, **params):
        r = client.post(f"/api/instances/{target['id']}/commands", headers=auth, json={"command": command, "params": params})
        assert r.status_code == 200, r.text
        return r.json()

    cmd("set_target_temperature", value=26.5)
    cmd("set_mode", mode="auto")
    cmd("set_fan", fan="on")
    r = client.patch(
        f"/api/instances/{target['id']}", headers=auth,
        json={"name": "Server room", "config": {"outdoor_temperature": 35, "time_scale": 120}},
    )
    assert r.status_code == 200, r.text
    client.post(f"/api/instances/{target['id']}/fork", headers=auth, json={})
    client.post(f"/api/instances/{target['id']}/archive", headers=auth)

    changed = _snapshot(client, auth, target["id"])
    assert changed["name"] == "Server room"
    assert changed["state"]["target_temperature"] == 26.5
    assert changed["state"]["mode"] == "auto" and changed["state"]["fan"] == "on"
    assert changed["config"] == {"outdoor_temperature": 35, "time_scale": 120}
    assert changed["status"] == "archived"
    assert changed["version"] == 6

    after = {i["id"]: _snapshot(client, auth, i["id"]) for i in others}
    assert after == before
    for snap in after.values():
        assert snap["state"]["target_temperature"] == 21.0
        assert snap["config"] == {}
        assert snap["version"] == 1 and len(snap["versions"]) == 1

    # and the blueprint itself is untouched
    bp = client.get(f"/api/blueprints/{target['blueprint_id']}", headers=auth).json()
    assert bp["latest_version"] == 1
    assert bp["latest"]["manifest"]["state_schema"]["target_temperature"]["default"] == 21.0


def test_simulation_runs_per_instance(client, auth, fake_clock):
    a, b = _instances(client, auth)[:2]
    client.post(f"/api/instances/{a['id']}/commands", headers=auth, json={"command": "set_power", "params": {"on": False}})
    fake_clock.advance(120)  # 2 real minutes = 2 simulated hours at time_scale 60
    sa = client.get(f"/api/instances/{a['id']}/state", headers=auth).json()["state"]
    sb = client.get(f"/api/instances/{b['id']}/state", headers=auth).json()["state"]
    assert sa["hvac_action"] == "off" and sa["current_temperature"] == 12.0
    assert sb["hvac_action"] == "heating" and sb["current_temperature"] > 18
    assert sb["energy_kwh"] > 0 and sa["energy_kwh"] == 0


def test_invalid_command_is_rejected_and_logged(client, auth):
    inst = _instances(client, auth)[0]
    r = client.post(f"/api/instances/{inst['id']}/commands", headers=auth, json={"command": "set_target_temperature", "params": {"value": 80}})
    assert r.status_code == 422 and not r.json()["ok"] and "<= 35" in r.json()["error"]
    events = client.get(f"/api/instances/{inst['id']}/events", headers=auth).json()
    assert events[0]["type"] == "command_rejected"
    assert client.get(f"/api/instances/{inst['id']}", headers=auth).json()["version"] == 1


def test_history_restore_and_reset(client, auth, fake_clock):
    inst = _instances(client, auth)[0]
    url = f"/api/instances/{inst['id']}"
    client.post(f"{url}/commands", headers=auth, json={"command": "set_target_temperature", "params": {"value": 24}})
    client.post(f"{url}/commands", headers=auth, json={"command": "set_target_temperature", "params": {"value": 28}})
    versions = client.get(f"{url}/versions", headers=auth).json()
    assert [v["version"] for v in versions] == [3, 2, 1]
    assert versions[1]["state"]["target_temperature"] == 24

    restored = client.post(f"{url}/restore", headers=auth, json={"version": 2}).json()
    assert restored["state"]["target_temperature"] == 24 and restored["version"] == 4

    fake_clock.advance(60)
    reset = client.post(f"{url}/reset", headers=auth).json()
    assert reset["state"]["target_temperature"] == 21.0 and reset["state"]["current_temperature"] == 12.0
    assert client.post(f"{url}/restore", headers=auth, json={"version": 99}).status_code == 404


def test_duplicate_fork_compare_archive_delete(client, auth):
    src = _instances(client, auth)[0]
    url = f"/api/instances/{src['id']}"
    client.post(f"{url}/commands", headers=auth, json={"command": "set_target_temperature", "params": {"value": 25}})

    dup = client.post(f"{url}/duplicate", headers=auth, json={}).json()
    fork = client.post(f"{url}/fork", headers=auth, json={"name": "Experiment"}).json()
    assert dup["name"] == "Thermostat 01 (copy)" and dup["state"]["target_temperature"] == 21.0
    assert fork["name"] == "Experiment" and fork["state"]["target_temperature"] == 25
    assert fork["forked_from_id"] == src["id"] and fork["forked_from_version"] == 2

    # forks are independent too
    client.post(f"/api/instances/{fork['id']}/commands", headers=auth, json={"command": "set_target_temperature", "params": {"value": 30}})
    assert client.get(url, headers=auth).json()["state"]["target_temperature"] == 25

    cmp = client.get(f"/api/instances/compare?a={src['id']}&b={fork['id']}", headers=auth).json()
    row = next(r for r in cmp["state"] if r["key"] == "target_temperature")
    assert row == {"key": "target_temperature", "a": 25, "b": 30, "equal": False}
    assert cmp["same_blueprint_revision"] is True

    client.post(f"{url}/archive", headers=auth)
    r = client.post(f"{url}/commands", headers=auth, json={"command": "set_fan", "params": {"fan": "on"}})
    assert r.status_code == 409
    assert len(client.get("/api/instances?status=archived", headers=auth).json()) == 1
    client.post(f"{url}/unarchive", headers=auth)
    assert client.post(f"{url}/commands", headers=auth, json={"command": "set_fan", "params": {"fan": "on"}}).status_code == 200

    assert client.delete(f"/api/instances/{dup['id']}", headers=auth).status_code == 204
    assert client.get(f"/api/instances/{dup['id']}", headers=auth).status_code == 404
    assert len(_instances(client, auth)) == 6


def test_summary(client, auth):
    inst = _instances(client, auth)[0]
    client.post(f"/api/instances/{inst['id']}/commands", headers=auth, json={"command": "set_fan", "params": {"fan": "on"}})
    s = client.get("/api/workspace/summary", headers=auth).json()
    assert s["blueprints"] == 1 and s["instances"] == 5 and s["active_instances"] == 5
    assert s["recent_events"][0]["instance_name"] == "Thermostat 01"
