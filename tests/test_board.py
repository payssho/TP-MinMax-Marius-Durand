from game.board import Board, Player
from game.coords import Cube


def test_empty_board():
    b = Board(radius=3)
    assert b.is_empty(Cube(3, 0, -3))
    assert b.get_stack(Cube(3, 0, -3)) == []


def test_place_and_stack():
    b = Board(radius=3)
    cell = Cube(3, 0, -3)
    b.place(cell, Player.HUMAN)
    b.place(cell, Player.AI)  # empile
    assert b.get_stack(cell) == [Player.HUMAN, Player.AI]
    assert b.top_owner(cell) == Player.AI


def test_serialization_roundtrip():
    b = Board(radius=3)
    b.place(Cube(2, -1, -1), Player.HUMAN)
    data = b.to_dict()
    b2 = Board.from_dict(data)
    assert b2.to_dict() == data
