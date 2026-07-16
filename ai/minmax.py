"""
TODO (Marius) — À IMPLÉMENTER À LA MAIN

Implémenter MinMax avec élagage alpha-bêta pour Quarto.

Signature attendue:
    def choose_move(state: GameState, depth: int = 3) -> AIResult

Contraintes:
    - Un coup = Move(place, give) : placement + pièce à donner (ou pick seul si awaiting=="pick")
    - Retourner best_move + top 3 coups (top_moves)
    - Compter nodes_explored pendant la recherche
    - Utiliser ai/heuristic.py pour les feuilles
    - Profondeur 3 recommandée (branching factor élevé)

Tests à écrire dans tests/test_minmax.py (par l'étudiant).
"""
from game.engine import GameState
from ai.types import AIResult


def choose_move(state: GameState, depth: int = 3) -> AIResult:
    raise NotImplementedError("MinMax à implémenter par l'étudiant")
