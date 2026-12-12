def _ids(client, auth, path="/api/instances"):
    return [x["id"] for x in client.get(path, headers=auth).json()]


def test_bulk_delete_instances_only_touches_selected(client, auth):
    ids = _ids(client, auth)
    r = client.post("/api/instances/bulk-delete", headers=auth, json={"ids": ids[:3] + ["missing"]})
    assert r.status_code == 200
    body = r.json()
    assert sorted(body["deleted"]) == sorted(ids[:3])
    assert body["skipped"] == [{"id": "missing", "reason": "not found"}]
    assert _ids(client, auth) == ids[3:]
    assert client.post("/api/instances/bulk-delete", headers=auth, json={"ids": []}).status_code == 422


def test_bulk_delete_respects_workspaces(client, auth):
    from conftest import register

    other = register(client, "eve@example.com")
    ids = _ids(client, auth)
    r = client.post("/api/instances/bulk-delete", headers=other, json={"ids": ids})
    assert r.json()["deleted"] == []
    assert len(_ids(client, auth)) == 5


def test_bulk_archive_and_unarchive(client, auth):
    ids = _ids(client, auth)
    r = client.post("/api/instances/bulk-archive", headers=auth, json={"ids": ids[:2]})
    assert sorted(r.json()["updated"]) == sorted(ids[:2])
    assert len(_ids(client, auth, "/api/instances?status=archived")) == 2
    client.post("/api/instances/bulk-archive", headers=auth, json={"ids": ids[:2], "archived": False})
    assert len(_ids(client, auth, "/api/instances?status=active")) == 5


def test_duplicates_are_tracked(client, auth):
    src = _ids(client, auth)[0]
    dup = client.post(f"/api/instances/{src}/duplicate", headers=auth, json={}).json()
    fork = client.post(f"/api/instances/{src}/fork", headers=auth, json={}).json()
    assert dup["copied_from_id"] == src and dup["forked_from_id"] is None
    assert fork["forked_from_id"] == src and fork["copied_from_id"] is None


def test_blueprint_fingerprints_flag_duplicates(client, auth):
    bp = client.get("/api/blueprints", headers=auth).json()[0]
    client.post(f"/api/blueprints/{bp['id']}/duplicate", headers=auth, json={"name": "Another name"})
    bps = client.get("/api/blueprints", headers=auth).json()
    assert len(bps) == 2
    assert bps[0]["fingerprint"] == bps[1]["fingerprint"] != ""
    assert bps[0]["engine"] == "builtin:thermostat"


def test_blueprint_bulk_delete_with_and_without_instances(client, auth):
    bp = client.get("/api/blueprints", headers=auth).json()[0]
    dup = client.post(f"/api/blueprints/{bp['id']}/duplicate", headers=auth, json={}).json()
    client.post(f"/api/blueprints/{dup['id']}/metadata", headers=auth, json={"name": "v2 name"})

    r = client.post("/api/blueprints/bulk-delete", headers=auth, json={"ids": [bp["id"], dup["id"]]}).json()
    assert r["deleted"] == [dup["id"]]  # the copy had no instances; all its revisions go too
    assert r["skipped"][0]["instance_count"] == 5

    assert client.delete(f"/api/blueprints/{bp['id']}", headers=auth).status_code == 409
    r = client.post("/api/blueprints/bulk-delete", headers=auth, json={"ids": [bp["id"]], "delete_instances": True}).json()
    assert r["deleted"] == [bp["id"]] and r["instances_deleted"] == 5
    assert client.get("/api/blueprints", headers=auth).json() == []
    assert _ids(client, auth) == []


def test_add_thermostat_back_from_catalog(client, auth):
    assert [c["key"] for c in client.get("/api/blueprints/catalog", headers=auth).json()] == ["smart_thermostat", "smartphone"]
    r = client.post("/api/blueprints/catalog/smart_thermostat", headers=auth)
    assert r.status_code == 201 and r.json()["origin"] == "builtin"
    assert client.post("/api/blueprints/catalog/nope", headers=auth).status_code == 404
