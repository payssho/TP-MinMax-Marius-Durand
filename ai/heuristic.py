"""
TODO (Marius) — À IMPLÉMENTER À LA MAIN

def evaluate(state: GameState, player: Player) -> float:
    Score positif = favorable au player.
    Idées: cases orbite occupées, distance moyenne au centre, hauteur des piles.
"""
from game.board import Player
from game.engine import GameState


def evaluate(state: GameState, player: Player) -> float:
    raise NotImplementedError("Heuristique à implémenter par l'étudiant")
