from __future__ import annotations

from game.engine import GameState
from game.rules import Move, valid_moves
from ai.types import AIResult, MoveScore


def choose_move_stub(state: GameState, depth: int = 3) -> AIResult:
    moves = valid_moves(state.board, state.available_pieces, state.pending_piece)
    if not moves:
        raise ValueError("No valid moves")
    scored = [
        MoveScore(
            move=m,
            score=float(len(moves) - i),
            label=_label_for_move(m),
        )
        for i, m in enumerate(moves[:3])
    ]
    while len(scored) < 3 and len(moves) > len(scored):
        scored.append(MoveScore(
            move=moves[len(scored)],
            score=0.0,
            label="Alternative faible",
        ))
    return AIResult(
        best_move=scored[0].move,
        top_moves=scored[:3],
        nodes_explored=0,
        depth=depth,
    )


def _label_for_move(move: Move) -> str:
    if move.place is None:
        return f"Donne pièce #{move.give} à l'adversaire"
    if move.give is None:
        return f"Place en ({move.place.row},{move.place.col})"
    return f"Place en ({move.place.row},{move.place.col}), donne #{move.give}"
