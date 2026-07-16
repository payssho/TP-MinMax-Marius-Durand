import pytest
from api.app import app


@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c


def test_create_and_pick(client):
    r = client.post("/api/games")
    assert r.status_code == 200
    game_id = r.get_json()["game_id"]
    state = r.get_json()["state"]
    assert state["awaiting"] == "pick"
    r2 = client.post(f"/api/games/{game_id}/move", json={"place": None, "give": 0})
    assert r2.status_code == 200
    assert r2.get_json()["current_player"] == "ai"
    assert r2.get_json()["awaiting"] == "place"


def test_ai_move(client):
    r = client.post("/api/games")
    game_id = r.get_json()["game_id"]
    client.post(f"/api/games/{game_id}/move", json={"place": None, "give": 0})
    r_ai = client.post(f"/api/games/{game_id}/ai-move")
    assert r_ai.status_code == 200
    body = r_ai.get_json()
    assert body["state"]["current_player"] == "human"
    assert "ai_analysis" in body
