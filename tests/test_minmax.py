from game.board import Board, Player
from game.engine import GameState
from game.piece import piece_from_id
from game.pos import Pos
from game.rules import Move, valid_moves

from ai.heuristic import evaluate
from ai.minmax import choose_move


def test_evaluate_terminal_win():
    state = GameState()
    state.winner = True
    state.winner_player = Player.AI
    assert evaluate(state, Player.AI) == 1000
    assert evaluate(state, Player.HUMAN) == -1000


def test_choose_move_returns_legal_move_at_start():
    state = GameState()
    state.current_player = Player.AI
    result = choose_move(state, depth=2)
    legal = {Move.from_dict(m) for m in state.to_dict()["valid_moves"]}
    assert result.best_move in legal
    assert len(result.top_moves) <= 3
    assert result.nodes_explored > 0


def test_adaptive_depth_on_first_placement():
    state = GameState(
        available_pieces={piece_from_id(i) for i in range(1, 16)},
        pending_piece=piece_from_id(0),
        current_player=Player.AI,
    )
    assert len(valid_moves(state.board, state.available_pieces, state.pending_piece)) > 80
    result = choose_move(state, depth=3)
    assert result.depth == 1


def test_choose_move_picks_immediate_win():
    board = Board()
    pieces = [piece_from_id(i) for i in (0, 1, 2)]
    for pos, piece in zip(
        (Pos(0, 0), Pos(0, 1), Pos(0, 2)),
        pieces,
        strict=True,
    ):
        board.place(pos, piece)

    state = GameState(
        board=board,
        available_pieces={piece_from_id(i) for i in range(3, 16)},
        pending_piece=piece_from_id(3),
        current_player=Player.AI,
    )
    winning = Move(place=Pos(0, 3), give=None)
    legal = valid_moves(state.board, state.available_pieces, state.pending_piece)
    assert winning in legal

    result = choose_move(state, depth=1)
    assert result.best_move == winning
