from __future__ import annotations

from dataclasses import dataclass

from game.board import Board
from game.piece import Piece, pieces_share_attribute
from game.pos import Pos, WIN_LINES


@dataclass(frozen=True)
class Move:
    place: Pos | None
    give: int | None  # None = aucun don (dernier placement)

    def to_dict(self) -> dict:
        return {
            "place": self.place.to_dict() if self.place else None,
            "give": self.give,
        }

    @classmethod
    def from_dict(cls, data: dict) -> Move:
        place = Pos.from_list(data["place"]) if data["place"] is not None else None
        return cls(place=place, give=data["give"])


def _placement_ends_game(board: Board, cell: Pos, piece: Piece) -> bool:
    """Simule un placement : vrai si Quarto ou plateau plein."""
    board.place(cell, piece)
    ends = check_winner(board) or board.is_full()
    board.grid[cell.row][cell.col] = None
    return ends


def valid_moves(
    board: Board,
    available: set[Piece],
    pending: Piece | None,
) -> list[Move]:
    if pending is None:
        return [Move(place=None, give=p.id) for p in sorted(available, key=lambda x: x.id)]
    moves: list[Move] = []
    for cell in board.empty_cells():
        # Victoire / nulle immédiate → pas besoin de donner une pièce
        if _placement_ends_game(board, cell, pending):
            moves.append(Move(place=cell, give=None))
            continue
        if not available:
            moves.append(Move(place=cell, give=None))
        else:
            for piece in available:
                moves.append(Move(place=cell, give=piece.id))
    return moves


def check_winner(board: Board) -> bool:
    for line in WIN_LINES:
        pieces = tuple(board.get(p) for p in line)
        if None in pieces:
            continue
        if pieces_share_attribute(pieces):  # type: ignore[arg-type]
            return True
    return False


def is_draw(board: Board) -> bool:
    return board.is_full() and not check_winner(board)
