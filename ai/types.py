from __future__ import annotations

from dataclasses import dataclass

from game.coords import Cube


@dataclass(frozen=True)
class MoveScore:
    cell: Cube
    score: float
    label: str  # ex: "Sécurise l'orbite nord-est"


@dataclass(frozen=True)
class AIResult:
    best_move: Cube
    top_moves: list[MoveScore]  # 3 meilleurs, triés desc
    nodes_explored: int
    depth: int
