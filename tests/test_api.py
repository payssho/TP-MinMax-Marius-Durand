import pytest
from api.app import app, games


@pytest.fixture
def client():
    app.config["TESTING"] = True
    games.clear()
    with app.test_client() as c:
        yield c
    games.clear()


def test_create_and_pick(client):
    r = client.post("/api/games")
    assert r.status_code == 200
    game_id = r.get_json()["game_id"]
    state = r.get_json()["state"]
    assert state["awaiting"] == "pick"
    assert state["mode"] == "pve"
    r2 = client.post(f"/api/games/{game_id}/move", json={"place": None, "give": 0})
    assert r2.status_code == 200
    assert r2.get_json()["current_player"] == "ai"
    assert r2.get_json()["awaiting"] == "place"


def test_ai_move(client):
    r = client.post("/api/games", json={"mode": "pve"})
    game_id = r.get_json()["game_id"]
    client.post(f"/api/games/{game_id}/move", json={"place": None, "give": 0})
    r_ai = client.post(f"/api/games/{game_id}/ai-move")
    assert r_ai.status_code == 200
    body = r_ai.get_json()
    assert body["state"]["current_player"] == "human"
    assert "ai_analysis" in body


def test_create_pvp_mode(client):
    r = client.post("/api/games", json={"mode": "pvp"})
    assert r.status_code == 200
    assert r.get_json()["state"]["mode"] == "pvp"


def test_ai_move_rejected_in_pvp(client):
    r = client.post("/api/games", json={"mode": "pvp"})
    game_id = r.get_json()["game_id"]
    client.post(f"/api/games/{game_id}/move", json={"place": None, "give": 0})
    r_ai = client.post(f"/api/games/{game_id}/ai-move")
    assert r_ai.status_code == 400
    assert "PvP" in r_ai.get_json()["error"]


def test_invalid_mode(client):
    r = client.post("/api/games", json={"mode": "coop"})
    assert r.status_code == 400
