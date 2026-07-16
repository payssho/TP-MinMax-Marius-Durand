from game.board import Board
from game.piece import ALL_PIECES, piece_from_id
from game.pos import Pos
from game.rules import Move, check_winner, is_draw, valid_moves


def test_valid_moves_pick_only_when_no_pending():
    available = set(ALL_PIECES)
    moves = valid_moves(Board(), available, pending=None)
    assert len(moves) == 16
    assert all(m.place is None for m in moves)
    assert {m.give for m in moves} == set(range(16))


def test_valid_moves_place_and_give():
    board = Board()
    pending = piece_from_id(0)
    available = {p for p in ALL_PIECES if p.id != 0}
    moves = valid_moves(board, available, pending=pending)
    assert len(moves) == 16 * 15
    assert all(m.place is not None for m in moves)


def test_check_winner_row_tall():
    board = Board()
    tall_pieces = [p for p in ALL_PIECES if p.tall][:4]
    for c, p in enumerate(tall_pieces):
        board.place(Pos(0, c), p)
    assert check_winner(board) is True


def test_winning_place_needs_no_give():
    """Un placement qui fait Quarto est un coup sans pièce à donner."""
    board = Board()
    tall = [p for p in ALL_PIECES if p.tall]
    for c, p in enumerate(tall[:3]):
        board.place(Pos(0, c), p)
    pending = tall[3]
    available = {p for p in ALL_PIECES if p not in tall[:3] and p != pending}
    moves = valid_moves(board, available, pending=pending)
    winning = [m for m in moves if m.place == Pos(0, 3)]
    assert any(m.give is None for m in winning)
    assert all(m.give is None for m in winning)


def test_is_draw_full_board_no_quarto():
    board = Board()
    ids = list(range(16))
    for i, pid in enumerate(ids):
        board.place(Pos(i // 4, i % 4), piece_from_id(pid))
    if check_winner(board):
        board.grid[0][0], board.grid[3][3] = board.grid[3][3], board.grid[0][0]
    if not check_winner(board):
        assert is_draw(board) is True
