from __future__ import annotations

from game.board import Board, Player
from game.coords import CENTER, Cube, drift_step, neighbors, periphery, to_key

ADJACENT_TO_CENTER: tuple[Cube, ...] = tuple(neighbors(CENTER))


def valid_moves(board: Board) -> list[Cube]:
    return [c for c in periphery(board.radius) if board.is_empty(c)]


def apply_drift(board: Board) -> None:
    """Déplace chaque pile d'un pas vers le centre. Les collisions empilent."""
    occupied = board.occupied_cells()
    drift_targets = {cell: drift_step(cell) for cell in occupied}
    targeted_cells = set(drift_targets.values())

    new_stacks: dict[str, list[Player]] = {}
    for cell in occupied:
        stack = board.get_stack(cell)
        if cell in targeted_cells and cell != CENTER:
            dest = cell
        else:
            dest = drift_targets[cell]
        key = to_key(dest)
        new_stacks.setdefault(key, []).extend(stack)
    board.stacks = new_stacks


def check_winner(board: Board) -> Player | None:
    for player in Player:
        if all(
            not board.is_empty(c) and player in board.get_stack(c)
            for c in ADJACENT_TO_CENTER
        ):
            return player
    return None


def is_draw(board: Board) -> bool:
    return len(valid_moves(board)) == 0 and check_winner(board) is None
