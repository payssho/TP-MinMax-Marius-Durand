"""
TODO (Marius) — À IMPLÉMENTER À LA MAIN

def evaluate(state: GameState, player: Player) -> float:
    Score positif = favorable au player.

    Idées Quarto:
    - Lignes à 3/4 avec attribut commun (menace)
    - Éviter de donner une pièce qui complète un quarto adverse
    - Contrôle du centre (1,1), (1,2), (2,1), (2,2)
    - Mobilité : nombre de coups sûrs
"""
from game.board import Player
from game.engine import GameState


def evaluate(state: GameState, player: Player) -> float:
    raise NotImplementedError("Heuristique à implémenter par l'étudiant")
