def _clone(client, auth, name=None):
    r = client.post("/api/clone/phone", headers=auth, json={"name": name} if name else {})
    assert r.status_code == 201, r.text
    return r.json()


def _dev(token):
    return {"Authorization": f"Device {token}"}


def test_clone_phone_creates_twin_and_pairing(client, auth):
    c = _clone(client, auth)
    assert c["connect_path"] == f"/connect/{c['token']}"
    inst = c["instance"]
    assert inst["name"] == "My Phone" and inst["supports_binding"] is True
    assert inst["binding"]["paired"] is False and inst["binding"]["online"] is False
    assert _clone(client, auth)["instance"]["name"] == "My Phone 2"
    phone_bps = [b for b in client.get("/api/blueprints", headers=auth).json() if b["engine"] == "bridge:phone"]
    assert len(phone_bps) == 1  # reused, not duplicated


def test_phone_connects_streams_and_receives_commands(client, auth, fake_clock):
    c = _clone(client, auth)
    iid, dev = c["instance_id"], _dev(c["token"])

    hello = client.post("/api/device-link/hello", headers=dev, json={"info": {"model": "Pixel 8", "os": "Android 16", "screen": "412x915"}})
    assert hello.status_code == 200 and hello.json()["name"] == "My Phone"

    detail = client.get(f"/api/instances/{iid}", headers=auth).json()
    assert detail["binding"]["paired"] and detail["binding"]["online"] and detail["execution_mode"] == "live"
    assert detail["binding"]["info"]["model"] == "Pixel 8"

    r = client.post("/api/device-link/sync", headers=dev, json={
        "state": {"battery_level": 77, "charging": False, "tilt_front_back": 12.5, "motion": "shaking", "tilt_left_right": 400, "message": "hack"},
        "events": [{"type": "shake_detected", "payload": {"intensity": 25}}, {"type": "evil"}],
    })
    assert r.status_code == 200
    assert r.json()["commands"] == [] and r.json()["rejected"] == ["tilt_left_right"]
    state = client.get(f"/api/instances/{iid}/state", headers=auth).json()["state"]
    assert state["battery_level"] == 77 and state["motion"] == "shaking" and state["online"] is True
    assert state["message"] == ""  # the twin owns message/screen colour, not the phone
    types = [e["type"] for e in client.get(f"/api/instances/{iid}/events", headers=auth).json()]
    assert "shake_detected" in types and "evil" not in types and "device_connected" in types

    cmd = client.post(f"/api/instances/{iid}/commands", headers=auth, json={"command": "show_message", "params": {"text": "Hello phone"}})
    assert cmd.status_code == 200 and cmd.json()["delivery"] == "queued"
    client.post(f"/api/instances/{iid}/commands", headers=auth, json={"command": "vibrate", "params": {"duration_ms": 300}})

    out = client.post("/api/device-link/sync", headers=dev, json={"state": {}}).json()
    assert [x["command"] for x in out["commands"]] == ["show_message", "vibrate"]
    assert out["message"] == "Hello phone"
    ids = [x["id"] for x in out["commands"]]
    # delivered once only
    assert client.post("/api/device-link/sync", headers=dev, json={}).json()["commands"] == []

    client.post("/api/device-link/sync", headers=dev, json={"acks": [{"id": ids[0], "status": "done"}, {"id": ids[1], "status": "unsupported", "result": {"reason": "no vibration API"}}]})
    cmds = client.get(f"/api/instances/{iid}/device-commands", headers=auth).json()
    assert {c["command"]: c["status"] for c in cmds} == {"show_message": "done", "vibrate": "unsupported"}

    # goes offline after 10s of silence
    fake_clock.advance(15)
    state = client.get(f"/api/instances/{iid}/state", headers=auth).json()["state"]
    assert state["online"] is False
    assert client.get(f"/api/instances/{iid}", headers=auth).json()["binding"]["online"] is False
    q = client.post(f"/api/instances/{iid}/commands", headers=auth, json={"command": "play_sound", "params": {"tone": "beep"}})
    assert q.json()["delivery"] == "waiting_for_device"
    # stale commands expire instead of firing much later
    fake_clock.advance(400)
    assert client.post("/api/device-link/sync", headers=dev, json={}).json()["commands"] == []


def test_tokens_are_secret_and_revocable(client, auth):
    c = _clone(client, auth)
    assert client.post("/api/device-link/sync", json={}).status_code == 401
    assert client.post("/api/device-link/sync", headers=_dev("wrong"), json={}).status_code == 401
    assert client.post("/api/device-link/sync", headers={"Authorization": f"Bearer {c['token']}"}, json={}).status_code == 401
    new = client.post(f"/api/instances/{c['instance_id']}/pairing", headers=auth).json()
    assert client.post("/api/device-link/hello", headers=_dev(c["token"]), json={}).status_code == 401
    assert client.post("/api/device-link/hello", headers=_dev(new["token"]), json={}).status_code == 200
    assert client.delete(f"/api/instances/{c['instance_id']}/pairing", headers=auth).status_code == 204
    assert client.post("/api/device-link/sync", headers=_dev(new["token"]), json={}).status_code == 401
    d = client.get(f"/api/instances/{c['instance_id']}", headers=auth).json()
    assert d["binding"] is None and d["execution_mode"] == "simulation"


def test_thermostat_cannot_be_paired(client, auth):
    inst = client.get("/api/instances", headers=auth).json()[0]
    assert client.post(f"/api/instances/{inst['id']}/pairing", headers=auth).status_code == 409


def test_unpaired_phone_twin_still_works(client, auth):
    c = _clone(client, auth)
    client.delete(f"/api/instances/{c['instance_id']}/pairing", headers=auth)
    r = client.post(f"/api/instances/{c['instance_id']}/commands", headers=auth, json={"command": "set_screen_color", "params": {"color": "red"}})
    assert r.json()["ok"] and r.json()["delivery"] == "twin_only" and r.json()["state"]["screen_color"] == "red"
