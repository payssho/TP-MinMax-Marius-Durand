"""
TODO (Marius) — À IMPLÉMENTER À LA MAIN

Implémenter MinMax avec élagage alpha-bêta.

Signature attendue:
    def choose_move(state: GameState, depth: int = 4) -> AIResult

Contraintes:
- Retourner best_move + top 3 coups évalués (top_moves)
- Compter nodes_explored pendant la recherche
- Utiliser ai/heuristic.py pour les feuilles et états non terminaux

Tests à écrire dans tests/test_minmax.py (par l'étudiant).
"""
from game.engine import GameState
from ai.types import AIResult


def choose_move(state: GameState, depth: int = 4) -> AIResult:
    raise NotImplementedError("MinMax à implémenter par l'étudiant")
