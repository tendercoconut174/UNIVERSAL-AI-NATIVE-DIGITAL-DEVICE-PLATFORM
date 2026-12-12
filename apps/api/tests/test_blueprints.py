import copy

import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from app.db import engine


def _bp(client, auth):
    bps = client.get("/api/blueprints", headers=auth).json()
    assert len(bps) == 1
    return bps[0]


def test_seeded_thermostat_blueprint(client, auth):
    bp = _bp(client, auth)
    assert bp["name"] == "Smart Thermostat"
    assert bp["origin"] == "builtin" and bp["latest_version"] == 1 and bp["instance_count"] == 5
    detail = client.get(f"/api/blueprints/{bp['id']}", headers=auth).json()
    m = detail["latest"]["manifest"]
    assert m["manifest_version"] == "1.0"
    assert m["hardware"]["power_supply"]["provenance"]["source"] == "ai_inferred"


def test_metadata_edit_creates_new_immutable_revision(client, auth):
    bp = _bp(client, auth)
    r = client.post(f"/api/blueprints/{bp['id']}/metadata", headers=auth, json={"name": "Office Thermostat", "description": "v2"})
    assert r.status_code == 201
    d = r.json()
    assert d["latest_version"] == 2 and d["name"] == "Office Thermostat"
    assert [x["version"] for x in d["revisions"]] == [1, 2]
    v1 = client.get(f"/api/blueprints/{bp['id']}/revisions/1", headers=auth).json()
    assert v1["manifest"]["name"] == "Smart Thermostat"
    # existing instances stay pinned to revision 1
    insts = client.get("/api/instances", headers=auth).json()
    assert {i["blueprint_version"] for i in insts} == {1}


def test_revisions_cannot_be_updated_in_database(client, auth):
    _bp(client, auth)
    with pytest.raises(DBAPIError, match="immutable"):
        with engine.begin() as conn:
            conn.execute(text("UPDATE blueprint_revisions SET changelog = 'tampered'"))


def test_new_revision_with_invalid_manifest_is_rejected(client, auth):
    bp = _bp(client, auth)
    m = client.get(f"/api/blueprints/{bp['id']}", headers=auth).json()["latest"]["manifest"]
    bad = copy.deepcopy(m)
    bad["capabilities"][0]["commands"] = ["teleport"]
    r = client.post(f"/api/blueprints/{bp['id']}/revisions", headers=auth, json={"manifest": bad})
    assert r.status_code == 422
    assert "teleport" in str(r.json())
    assert client.get(f"/api/blueprints/{bp['id']}", headers=auth).json()["latest_version"] == 1


def test_duplicate_export_import_and_create_instances(client, auth):
    bp = _bp(client, auth)
    dup = client.post(f"/api/blueprints/{bp['id']}/duplicate", headers=auth, json={"name": "Lab Thermostat"}).json()
    assert dup["origin"] == "duplicated" and dup["source_blueprint_id"] == bp["id"] and dup["instance_count"] == 0

    exported = client.get(f"/api/blueprints/{bp['id']}/export", headers=auth)
    assert "attachment" in exported.headers["content-disposition"]
    doc = exported.json()
    assert doc["format"] == "udp-blueprint"
    imp = client.post("/api/blueprints/import", headers=auth, json=doc)
    assert imp.status_code == 201 and imp.json()["origin"] == "imported"

    created = client.post(f"/api/blueprints/{dup['id']}/instances", headers=auth, json={"count": 3, "config": {"outdoor_temperature": 30}})
    assert created.status_code == 201
    names = [i["name"] for i in created.json()]
    assert names == ["Lab Thermostat 01", "Lab Thermostat 02", "Lab Thermostat 03"]
    assert all(i["config"] == {"outdoor_temperature": 30} for i in created.json())
    bad = client.post(f"/api/blueprints/{dup['id']}/instances", headers=auth, json={"config": {"warp_drive": 1}})
    assert bad.status_code == 422


def test_import_bare_declarative_manifest(client, auth):
    manifest = {
        "device_id": "smart_lamp",
        "name": "Smart Lamp",
        "category": "smart_home",
        "state_schema": {"on": {"type": "boolean", "default": False}},
        "commands": [{"name": "switch", "params": {"on": {"type": "boolean"}}, "sets": {"on": "on"}}],
    }
    bp = client.post("/api/blueprints/import", headers=auth, json=manifest).json()
    inst = client.post(f"/api/blueprints/{bp['id']}/instances", headers=auth, json={"name": "Desk lamp"}).json()[0]
    assert inst["name"] == "Desk lamp" and inst["state"] == {"on": False}
    r = client.post(f"/api/instances/{inst['id']}/commands", headers=auth, json={"command": "switch", "params": {"on": True}})
    assert r.json()["state"] == {"on": True}
    assert client.post("/api/blueprints/import", headers=auth, json={"name": "no id"}).status_code == 422
