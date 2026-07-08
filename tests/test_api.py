import pytest
from api.app import app


@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c


def test_create_and_play(client):
    r = client.post("/api/games")
    assert r.status_code == 200
    game_id = r.get_json()["game_id"]
    moves = r.get_json()["state"]["valid_moves"]
    r2 = client.post(f"/api/games/{game_id}/move", json={"cell": moves[0]})
    assert r2.status_code == 200
    assert r2.get_json()["current_player"] == "ai"
