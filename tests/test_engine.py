import pytest

from game.board import Player
from game.coords import Cube, drift_step
from game.engine import GameState, IllegalMoveError


def test_initial_state():
    g = GameState()
    assert g.current_player == Player.HUMAN
    assert g.winner is None
    assert g.is_over is False


def test_human_move_then_ai_turn():
    g = GameState()
    cell = Cube(3, 0, -3)
    g.play_move(cell)
    assert g.current_player == Player.AI
    assert not g.board.is_empty(drift_step(cell))


def test_illegal_move_raises():
    g = GameState()
    with pytest.raises(IllegalMoveError):
        g.play_move(Cube(0, 0, 0))
