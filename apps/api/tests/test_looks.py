import base64

PNG = "data:image/png;base64," + base64.b64encode(
    bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010806000000" "1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082")
).decode()


def _clone(client, auth, name=None):
    r = client.post("/api/clone/phone", headers=auth, json={"name": name} if name else {})
    assert r.status_code == 201, r.text
    return r.json()


def _look(image_id=None):
    pages = [{"kind": "apps", "apps": [{"id": "a1", "name": "Messages", "color": "#22c55e", "glyph": "M"}]}]
    if image_id:
        pages.append({"kind": "screenshot", "image": image_id, "hotspots": [{"id": "h1", "name": "Camera", "x": 5, "y": 10, "w": 20, "h": 10}]})
    return {"aspect": 2.1, "platform": "android", "pages": pages, "dock": [{"id": "d1", "name": "Phone"}], "source": "mixed"}


def test_assets_upload_validate_and_isolate(client, auth, make_user):
    r = client.post("/api/assets", headers=auth, json={"data_url": PNG})
    assert r.status_code == 201, r.text
    aid = r.json()["id"]
    got = client.get(f"/api/assets/{aid}", headers=auth)
    assert got.status_code == 200 and got.headers["content-type"] == "image/png" and got.content.startswith(b"\x89PNG")
    # not an image / wrong type
    fake = "data:image/png;base64," + base64.b64encode(b"<script>alert(1)</script>").decode()
    assert client.post("/api/assets", headers=auth, json={"data_url": fake}).status_code == 422
    assert client.post("/api/assets", headers=auth, json={"data_url": "data:image/svg+xml;base64,PHN2Zz4="}).status_code == 422
    # another workspace can't read it
    other = make_user("other@example.com")
    assert client.get(f"/api/assets/{aid}", headers=other).status_code == 404


def test_twin_look_save_as_device_and_instances(client, auth, make_user):
    c = _clone(client, auth)
    iid, token = c["instance_id"], c["token"]
    client.post("/api/device-link/hello", headers={"Authorization": f"Device {token}"}, json={"info": {"model": "Pixel 8", "os": "Android 16", "screen": "412x915"}})
    aid = client.post("/api/assets", headers=auth, json={"data_url": PNG}).json()["id"]

    # invalid look is rejected; images must belong to this workspace
    assert client.put(f"/api/instances/{iid}/appearance", headers=auth, json={"appearance": {"pages": []}}).status_code == 422
    other = make_user("other2@example.com")
    foreign = client.post("/api/assets", headers=other, json={"data_url": PNG}).json()["id"]
    assert client.put(f"/api/instances/{iid}/appearance", headers=auth, json={"appearance": _look(foreign)}).status_code == 422

    r = client.put(f"/api/instances/{iid}/appearance", headers=auth, json={"appearance": _look(aid)})
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["appearance_source"] == "instance" and d["appearance"]["pages"][1]["hotspots"][0]["name"] == "Camera"

    # duplicates keep the look
    dup = client.post(f"/api/instances/{iid}/duplicate", headers=auth, json={}).json()
    assert dup["appearance"]["pages"][0]["apps"][0]["name"] == "Messages"

    # save as a reusable device, then make several independent instances
    saved = client.post(f"/api/instances/{iid}/save-as-device", headers=auth, json={"name": "Aavesh's Pixel"})
    assert saved.status_code == 201, saved.text
    bp = saved.json()
    m = bp["latest"]["manifest"]
    assert m["appearance"]["platform"] == "android" and m["model"]["value"] == "Pixel 8"
    assert m["model"]["provenance"]["source"] == "discovered" and bp["origin"] == "saved_twin"
    made = client.post(f"/api/blueprints/{bp['id']}/instances", headers=auth, json={"count": 3}).json()
    assert len(made) == 3
    one = client.get(f"/api/instances/{made[0]['id']}", headers=auth).json()
    assert one["appearance_source"] == "blueprint" and one["binding"] is None and one["supports_binding"]

    # changing one instance's look doesn't touch the others or the saved device
    look2 = _look()
    look2["pages"][0]["apps"][0]["name"] = "Notes"
    client.put(f"/api/instances/{made[0]['id']}/appearance", headers=auth, json={"appearance": look2})
    two = client.get(f"/api/instances/{made[1]['id']}", headers=auth).json()
    assert two["appearance"]["pages"][0]["apps"][0]["name"] == "Messages"
    # reset falls back to the saved device's look
    back = client.delete(f"/api/instances/{made[0]['id']}/appearance", headers=auth).json()
    assert back["appearance_source"] == "blueprint" and back["appearance"]["pages"][0]["apps"][0]["name"] == "Messages"

    # cloning another phone still uses the plain Smartphone blueprint
    assert _clone(client, auth)["instance"]["appearance"] is None
