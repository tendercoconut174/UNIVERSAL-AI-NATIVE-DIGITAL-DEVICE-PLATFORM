import copy

DEVICE = {"name": "garden-pi", "model": "Raspberry Pi 4 Model B", "os": "Debian 13", "arch": "aarch64", "kernel": "6.12"}
RAN = {"code": 0, "output": "ok", "seconds": 0.1}
REPORT = {
    "result": "failed",
    "problems": ["garden.service would not start"],
    "cautions": [],
    "change": RAN,
    "checks": [{"name": "c", "command": "c", "auto": False, "before": RAN, "after": {"code": 1, "output": "no", "seconds": 0.1}}],
    "packages": [{"name": "python3", "before": "3.11", "after": "3.13"}],
    "services_checked": 4,
    "files": {"added": 1, "changed": 2, "removed": 0, "listed": [{"path": "/etc/x", "kind": "added"}], "more": 0},
    "skipped": [],
    "written_bytes": 10,
    "seconds": 12,
    "agent_version": "1",
    "device": DEVICE,
}


def _make(client, auth, **over):
    r = client.post("/api/rehearsals", headers=auth, json={"change": "apt upgrade\r\n", "checks": ["nginx -t"], **over})
    assert r.status_code == 201, r.text
    d = r.json()
    return d["id"], {"Authorization": f"Rehearsal {d['code']}"}, d


def test_full_round_trip(client, auth):
    rid, dev, made = _make(client, auth)
    assert made["status"] == "waiting" and made["title"] == "apt upgrade"
    assert client.get("/api/rehearse/recipe", headers=dev).json() == {"title": "apt upgrade", "change": "apt upgrade", "checks": ["nginx -t"]}
    assert client.post("/api/rehearse/start", headers=dev, json={"device": DEVICE}).status_code == 200
    assert client.get(f"/api/rehearsals/{rid}", headers=auth).json()["status"] == "running"
    assert client.post("/api/rehearse/report", headers=dev, json=REPORT).status_code == 200

    got = client.get(f"/api/rehearsals/{rid}", headers=auth).json()
    assert got["status"] == "failed" and got["device"]["name"] == "garden-pi"
    assert got["report"]["packages"][0]["after"] == "3.13" and "code" not in got
    assert client.get("/api/rehearsals", headers=auth).json()[0]["id"] == rid
    # a code works for one rehearsal, and a finished report cannot be replaced
    assert client.post("/api/rehearse/report", headers=dev, json={**REPORT, "result": "passed"}).status_code == 409
    assert client.post(f"/api/rehearsals/{rid}/code", headers=auth).status_code == 409


def test_codes_expire_and_can_be_replaced(client, auth, fake_clock):
    rid, dev, _ = _make(client, auth)
    fake_clock.advance(25 * 3600)
    assert client.get("/api/rehearse/recipe", headers=dev).status_code == 401
    new = {"Authorization": f"Rehearsal {client.post(f'/api/rehearsals/{rid}/code', headers=auth).json()['code']}"}
    assert client.get("/api/rehearse/recipe", headers=dev).status_code == 401
    assert client.get("/api/rehearse/recipe", headers=new).status_code == 200
    # one that started in time may still report late
    client.post("/api/rehearse/start", headers=new, json={"device": DEVICE})
    fake_clock.advance(25 * 3600)
    assert client.post("/api/rehearse/report", headers=new, json=REPORT).status_code == 200


def test_a_stopped_rehearsal_can_be_started_again(client, auth):
    rid, dev, _ = _make(client, auth)
    client.post("/api/rehearse/start", headers=dev, json={"device": DEVICE})
    client.post("/api/rehearse/stopped", headers=dev, json={"message": "Only 10 MB is free."})
    got = client.get(f"/api/rehearsals/{rid}", headers=auth).json()
    assert got["status"] == "stopped" and got["message"] == "Only 10 MB is free."
    assert client.post("/api/rehearse/start", headers=dev, json={"device": DEVICE}).status_code == 200


def test_rehearsals_are_private_to_a_workspace(client, auth, make_user):
    rid, dev, _ = _make(client, auth)
    other = make_user("other@example.com")
    assert client.get("/api/rehearsals", headers=other).json() == []
    for method, path in (("get", ""), ("delete", ""), ("post", "/code")):
        assert getattr(client, method)(f"/api/rehearsals/{rid}{path}", headers=other).status_code == 404
    assert client.get("/api/rehearsals").status_code == 401
    assert client.get("/api/rehearse/recipe").status_code == 401
    # a device code is not a login, and a login is not a device code
    assert client.get("/api/rehearsals", headers=dev).status_code == 401
    assert client.get("/api/rehearse/recipe", headers=auth).status_code == 401
    assert client.delete(f"/api/rehearsals/{rid}", headers=auth).status_code == 204
    assert client.get("/api/rehearse/recipe", headers=dev).status_code == 401


def test_bad_input_is_refused(client, auth):
    for body in ({"change": "   "}, {"change": "x", "checks": ["a\nb"]}, {"change": "x" * 5000}, {"change": "x", "checks": ["c"] * 21}):
        assert client.post("/api/rehearsals", headers=auth, json=body).status_code == 422, body
    _, dev, _ = _make(client, auth)
    huge = copy.deepcopy(REPORT)
    huge["change"]["output"] = "x" * 9000
    assert client.post("/api/rehearse/report", headers=dev, json=huge).status_code == 422
