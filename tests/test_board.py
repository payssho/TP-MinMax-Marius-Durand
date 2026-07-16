from game.board import Board, Player
from game.piece import piece_from_id
from game.pos import Pos


def test_empty_board():
    b = Board()
    assert len(b.empty_cells()) == 16
    assert b.get(Pos(0, 0)) is None


def test_place_and_serialize():
    b = Board()
    p = piece_from_id(3)
    b.place(Pos(1, 2), p)
    assert b.get(Pos(1, 2)) == p
    data = b.to_dict()
    restored = Board.from_dict(data)
    assert restored.get(Pos(1, 2)) == p


def test_player_opponent():
    assert Player.HUMAN.opponent() == Player.AI
    assert Player.AI.opponent() == Player.HUMAN
