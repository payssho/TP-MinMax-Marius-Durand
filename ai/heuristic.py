from game.board import Player
from game.engine import GameState
from game.pos import Pos, WIN_LINES
from game.rules import check_winner


def evaluate(state: GameState, player: Player) -> float:
    # premier cas la partie est fini
    if state.winner:
        if state.winner_player == player:
            return 1000
        return -1000
    if state.is_over:
        return 0  # nul

    score = 0

    # on parcourt les lignes qui peuvent gagner pour comparer et calculer le score de la pièce
    for ligne in WIN_LINES:
        # La boucle permet de calculer le score de la pièce actuelle
        pieces = []
        for case in ligne:
            piece = state.board.get(case)
            if piece is not None:
                pieces.append(piece)

        nb = len(pieces)
        if nb < 2:
            continue

        menace = 0
        # je teste les 4 attributs un par un pour voir si la ligne est gagnable
        for attr in ["tall", "light", "round", "solid"]:
            ok = True
            ref = getattr(pieces[0], attr)
            i = 1
            while i < nb:
                if getattr(pieces[i], attr) != ref:
                    ok = False
                i = i + 1
            if ok:
                # si 2 pièces sont dans une ligne il faut faire attention : on augmente la menace
                if nb == 2 and menace < 10:
                    menace = 10
                # Or si il y a 3 pièces c'est très dangereux donc on augmente encore la menace
                if nb == 3 and menace < 50:
                    menace = 50

        if state.current_player == player:
            score += menace
        else:
            score -= menace

    # vérification de si la pièce peut gagner en 1 coup
    if state.pending_piece is not None:
        gagne = False
        for case in state.board.empty_cells():
            state.board.place(case, state.pending_piece)
            if check_winner(state.board):
                gagne = True
            state.board.grid[case.row][case.col] = None  # on remet la case vide
            if gagne:
                break

        # le score augmente si on peut gagner direct pour favoriser à tout prix
        if gagne:
            if state.current_player == player:
                score += 200
            else:
                score -= 200

    # les cases du centre dans la stratégie logique sont plus importantes donc on rajoute des points
    for case in [Pos(1, 1), Pos(1, 2), Pos(2, 1), Pos(2, 2)]:
        if state.board.get(case) is not None:
            score += 2

    return score
