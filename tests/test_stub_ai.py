from ai.stub_ai import choose_move_stub
from game.engine import GameState


def test_stub_returns_three_candidates():
    result = choose_move_stub(GameState())
    assert len(result.top_moves) == 3
    assert result.best_move == result.top_moves[0].cell
