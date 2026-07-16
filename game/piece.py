from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Piece:
    id: int
    tall: bool
    light: bool
    round: bool
    solid: bool

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "tall": self.tall,
            "light": self.light,
            "round": self.round,
            "solid": self.solid,
        }

    @classmethod
    def from_dict(cls, data: dict) -> Piece:
        return cls(
            id=data["id"],
            tall=data["tall"],
            light=data["light"],
            round=data["round"],
            solid=data["solid"],
        )


def _make_piece(piece_id: int) -> Piece:
    return Piece(
        id=piece_id,
        tall=bool(piece_id & 8),
        light=bool(piece_id & 4),
        round=bool(piece_id & 2),
        solid=bool(piece_id & 1),
    )


ALL_PIECES: tuple[Piece, ...] = tuple(_make_piece(i) for i in range(16))


def piece_from_id(piece_id: int) -> Piece:
    if not 0 <= piece_id <= 15:
        raise ValueError(f"Invalid piece id: {piece_id}")
    return _make_piece(piece_id)


def pieces_share_attribute(pieces: tuple[Piece, ...]) -> bool:
    if len(pieces) != 4:
        return False
    attrs = ("tall", "light", "round", "solid")
    for attr in attrs:
        if len({getattr(p, attr) for p in pieces}) == 1:
            return True
    return False
