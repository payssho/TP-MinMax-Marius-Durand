from game.board import Board, Player
from game.coords import Cube, CENTER, neighbors
from game.rules import valid_moves, apply_drift, check_winner, ADJACENT_TO_CENTER


def test_valid_moves_only_empty_periphery():
    b = Board(radius=3)
    moves = valid_moves(b)
    assert len(moves) == 18
    b.place(Cube(3, 0, -3), Player.HUMAN)
    moves = valid_moves(b)
    assert Cube(3, 0, -3) not in moves
    assert len(moves) == 17


def test_drift_moves_all_stacks_one_step():
    b = Board(radius=3)
    start = Cube(3, 0, -3)
    b.place(start, Player.HUMAN)
    apply_drift(b)
    assert b.is_empty(start)
    assert not b.is_empty(Cube(2, 0, -2))


def test_drift_stacks_on_collision():
    b = Board(radius=3)
    b.place(Cube(2, 0, -2), Player.AI)
    b.place(Cube(3, 0, -3), Player.HUMAN)
    apply_drift(b)
    cell = Cube(2, 0, -2)
    assert b.get_stack(cell) == [Player.AI, Player.HUMAN]


def test_center_does_not_move():
    b = Board(radius=3)
    b.place(CENTER, Player.HUMAN)
    apply_drift(b)
    assert b.top_owner(CENTER) == Player.HUMAN


def test_win_when_all_adjacent_occupied_by_player():
    b = Board(radius=3)
    for cell in ADJACENT_TO_CENTER:
        b.place(cell, Player.AI)
    assert check_winner(b) == Player.AI
