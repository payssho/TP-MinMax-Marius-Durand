from __future__ import annotations

from game.engine import GameState
from game.rules import valid_moves
from ai.types import AIResult, MoveScore


def choose_move_stub(state: GameState, depth: int = 4) -> AIResult:
    """IA temporaire jusqu'à implémentation MinMax. Scores fictifs pour l'UI."""
    moves = valid_moves(state.board)
    if not moves:
        raise ValueError("No valid moves")
    scored = [
        MoveScore(cell=m, score=float(len(moves) - i), label=f"Coup candidat {i+1}")
        for i, m in enumerate(moves[:3])
    ]
    while len(scored) < 3 and len(moves) > len(scored):
        scored.append(MoveScore(
            cell=moves[len(scored)],
            score=0.0,
            label="Alternative faible",
        ))
    return AIResult(
        best_move=scored[0].cell,
        top_moves=scored[:3],
        nodes_explored=0,
        depth=depth,
    )
