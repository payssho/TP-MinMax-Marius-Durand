from __future__ import annotations

import uuid
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

from ai.stub_ai import choose_move_stub
from game.board import Player
from game.engine import GameState, IllegalMoveError
from game.pos import Pos
from game.rules import Move

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")
games: dict[str, GameState] = {}


def _parse_move(data: dict) -> Move:
    place = Pos.from_list(data["place"]) if data.get("place") is not None else None
    give = data.get("give")
    return Move(place=place, give=None if give is None else int(give))


def _serialize_ai_result(result) -> dict:
    return {
        "best_move": result.best_move.to_dict(),
        "top_moves": [
            {
                "move": m.move.to_dict(),
                "score": m.score,
                "label": m.label,
            }
            for m in result.top_moves
        ],
        "nodes_explored": result.nodes_explored,
        "depth": result.depth,
    }


@app.get("/")
def index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.post("/api/games")
def create_game():
    data = request.get_json(silent=True) or {}
    mode = data.get("mode", "pve")
    if mode not in ("pve", "pvp"):
        return jsonify({"error": "mode must be 'pve' or 'pvp'"}), 400
    game_id = str(uuid.uuid4())
    games[game_id] = GameState(mode=mode)
    return jsonify({"game_id": game_id, "state": games[game_id].to_dict()})


@app.get("/api/games/<game_id>")
def get_game(game_id: str):
    state = games.get(game_id)
    if not state:
        return jsonify({"error": "Game not found"}), 404
    return jsonify(state.to_dict())


@app.post("/api/games/<game_id>/move")
def play_move(game_id: str):
    state = games.get(game_id)
    if not state:
        return jsonify({"error": "Game not found"}), 404
    data = request.get_json()
    try:
        move = _parse_move(data)
        state.play_move(move)
    except (IllegalMoveError, KeyError, ValueError, TypeError) as e:
        return jsonify({"error": str(e)}), 400
    return jsonify(state.to_dict())


@app.post("/api/games/<game_id>/ai-move")
def ai_move(game_id: str):
    state = games.get(game_id)
    if not state:
        return jsonify({"error": "Game not found"}), 404
    if state.mode == "pvp":
        return jsonify({"error": "AI moves disabled in PvP mode"}), 400
    if state.is_over:
        return jsonify({"error": "Game is over"}), 400
    if state.current_player != Player.AI:
        return jsonify({"error": "Not AI turn"}), 400
    result = choose_move_stub(state)
    state.play_move(result.best_move)
    return jsonify({
        "state": state.to_dict(),
        "ai_analysis": _serialize_ai_result(result),
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
