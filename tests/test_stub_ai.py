from game.engine import GameState
from game.rules import Move
from ai.stub_ai import choose_move_stub


def test_stub_returns_legal_move_at_start():
    state = GameState()
    result = choose_move_stub(state)
    legal = {Move.from_dict(m) for m in state.to_dict()["valid_moves"]}
    assert result.best_move in legal
    assert len(result.top_moves) <= 3
    assert result.nodes_explored == 0
