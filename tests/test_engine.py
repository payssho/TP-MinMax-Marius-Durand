import pytest

from game.board import Player
from game.engine import GameState, IllegalMoveError
from game.piece import piece_from_id
from game.pos import Pos
from game.rules import Move


def test_initial_state_human_picks_first():
    g = GameState()
    assert g.current_player == Player.HUMAN
    assert g.pending_piece is None
    assert g.awaiting == "pick"
    assert len(g.available_pieces) == 16
    assert g.mode == "pve"


def test_pvp_mode():
    g = GameState(mode="pvp")
    assert g.mode == "pvp"
    assert g.to_dict()["mode"] == "pvp"


def test_pick_then_ai_turn():
    g = GameState()
    g.play_move(Move(place=None, give=0))
    assert g.current_player == Player.AI
    assert g.pending_piece == piece_from_id(0)
    assert g.awaiting == "place"
    assert len(g.available_pieces) == 15


def test_place_and_give():
    g = GameState()
    g.play_move(Move(place=None, give=0))
    g.play_move(Move(place=Pos(1, 1), give=1))
    assert g.board.get(Pos(1, 1)) == piece_from_id(0)
    assert g.current_player == Player.HUMAN
    assert g.pending_piece == piece_from_id(1)


def test_illegal_move_raises():
    g = GameState()
    with pytest.raises(IllegalMoveError):
        g.play_move(Move(place=Pos(0, 0), give=1))
