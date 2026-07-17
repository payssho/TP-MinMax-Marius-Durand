import copy

from ai.heuristic import evaluate
from ai.types import AIResult, MoveScore
from game.engine import GameState
from game.rules import Move, valid_moves

INFINI = float("inf")


def minmax(state, depth, alpha, beta, joueur, compteur):
    """Calcul du minmax récursif pour voir le plus de coup possible pour l'IA et pour avoir le meilleur à la fin : parcours de l'arbre sans les coupes de branches si inutiles.
    C'est comme si on simulait plusieurs parties pour prendre le meilleur coup"""
    compteur[0] = compteur[0] + 1

    #Plus d'arbre donc on retourne le score
    if state.is_over or depth == 0:
        return evaluate(state, joueur)

    coups = valid_moves(state.board, state.available_pieces, state.pending_piece)

    if state.current_player == joueur:
        # Ce bloc calcul le score de l'IA pour prendre le meilleur coup dans cette situation
        meilleur = -INFINI
        for coup in coups:
            copie = copy.deepcopy(state)
            copie.play_move(coup)
            score = minmax(copie, depth - 1, alpha, beta, joueur, compteur)
            if score > meilleur:
                meilleur = score
            if meilleur > alpha:
                alpha = meilleur
        return meilleur

    #le deuxième bloc calcul le meilleur score du joureur contre l'IA donc le pire pour l'IA
    meilleur = INFINI
    for coup in coups:
        copie = copy.deepcopy(state)
        copie.play_move(coup)
        score = minmax(copie, depth - 1, alpha, beta, joueur, compteur)
        if score < meilleur:
            meilleur = score
        if meilleur < beta:
            beta = meilleur
        if beta <= alpha:
            break
    return meilleur


def choose_move(state: GameState, depth: int = 3) -> AIResult:
    """Choix du meilleur coup pour l'IA"""
    coups = valid_moves(state.board, state.available_pieces, state.pending_piece)
    if len(coups) == 0:
        raise ValueError("No valid moves")

    joueur = state.current_player
    compteur = [0]  # liste avec 0 pour la récursivité

    resultats = []
    #On choisi le meilleur coup possible pour l'IA avec min max
    for coup in coups:
        copie = copy.deepcopy(state)  # copie sinon on abime la vraie partie
        copie.play_move(coup)
        score = minmax(copie, depth - 1, -INFINI, INFINI, joueur, compteur)
        # print(coup, score)
        resultats.append((coup, score))

    # ON prend les résultats et on les tries du meilleurs au pire selon le score 
    for i in range(len(resultats)):
        for j in range(i + 1, len(resultats)):
            if resultats[j][1] > resultats[i][1]:
                tmp = resultats[i]
                resultats[i] = resultats[j]
                resultats[j] = tmp

    # interface pour voir les meilleurs coups IA
    top = []
    for i in range(len(resultats)):
        if i >= 3:
            break
        top.append(MoveScore(
            move=resultats[i][0],
            score=resultats[i][1],
            label=label_du_coup(resultats[i][0]),
        ))

    return AIResult(
        best_move=resultats[0][0],
        top_moves=top,
        nodes_explored=compteur[0],
        depth=depth,
    )


def label_du_coup(coup: Move):
    # texte qui affiche les infos de la partie pour l'IA
    if coup.place is None:
        return "Donne pièce #" + str(coup.give) + " à l'adversaire"
    texte = "Place en (" + str(coup.place.row) + "," + str(coup.place.col) + ")"
    if coup.give is not None:
        texte = texte + ", donne #" + str(coup.give)
    return texte
