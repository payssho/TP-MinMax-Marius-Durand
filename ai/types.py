from __future__ import annotations

from dataclasses import dataclass

from game.rules import Move


@dataclass(frozen=True)
class MoveScore:
    move: Move
    score: float
    label: str


@dataclass(frozen=True)
class AIResult:
    best_move: Move
    top_moves: list[MoveScore]
    nodes_explored: int
    depth: int
