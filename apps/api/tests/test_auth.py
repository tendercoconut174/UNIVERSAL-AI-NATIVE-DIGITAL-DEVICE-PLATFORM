from conftest import register


def test_register_login_me(client):
    headers = register(client)
    me = client.get("/api/auth/me", headers=headers).json()
    assert me["user"]["email"] == "ada@example.com"
    assert me["role"] == "owner"
    r = client.post("/api/auth/login", json={"email": "ADA@example.com", "password": "correct-horse"})
    assert r.status_code == 200 and r.json()["access_token"]


def test_bad_password_and_duplicates(client):
    register(client)
    assert client.post("/api/auth/login", json={"email": "ada@example.com", "password": "nope"}).status_code == 401
    r = client.post("/api/auth/register", json={"email": "ada@example.com", "password": "another-pass"})
    assert r.status_code == 409
    r = client.post("/api/auth/register", json={"email": "x@example.com", "password": "short"})
    assert r.status_code == 422


def test_requires_auth(client):
    assert client.get("/api/instances").status_code == 401
    assert client.get("/api/instances", headers={"Authorization": "Bearer junk"}).status_code == 401
    assert client.get("/api/health").json()["status"] == "ok"


def test_workspaces_are_isolated(client):
    a = register(client, "a@example.com")
    b = register(client, "b@example.com")
    a_inst = client.get("/api/instances", headers=a).json()[0]["id"]
    a_bp = client.get("/api/blueprints", headers=a).json()[0]["id"]
    assert client.get(f"/api/instances/{a_inst}", headers=b).status_code == 404
    assert client.post(f"/api/instances/{a_inst}/commands", headers=b, json={"command": "set_power", "params": {"on": False}}).status_code == 404
    assert client.get(f"/api/blueprints/{a_bp}", headers=b).status_code == 404
    assert len(client.get("/api/instances", headers=b).json()) == 5
