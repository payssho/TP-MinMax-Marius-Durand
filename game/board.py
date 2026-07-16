from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum

from game.piece import Piece
from game.pos import BOARD_SIZE, Pos


class Player(str, Enum):
    HUMAN = "human"
    AI = "ai"

    def opponent(self) -> Player:
        return Player.AI if self == Player.HUMAN else Player.HUMAN


@dataclass
class Board:
    grid: list[list[Piece | None]] = field(default_factory=lambda: [
        [None for _ in range(BOARD_SIZE)] for _ in range(BOARD_SIZE)
    ])

    def get(self, pos: Pos) -> Piece | None:
        if not pos.in_bounds():
            raise ValueError("Out of bounds")
        return self.grid[pos.row][pos.col]

    def place(self, pos: Pos, piece: Piece) -> None:
        if not pos.in_bounds():
            raise ValueError("Out of bounds")
        if self.grid[pos.row][pos.col] is not None:
            raise ValueError("Cell occupied")
        self.grid[pos.row][pos.col] = piece

    def empty_cells(self) -> list[Pos]:
        return [
            Pos(r, c)
            for r in range(BOARD_SIZE)
            for c in range(BOARD_SIZE)
            if self.grid[r][c] is None
        ]

    def is_full(self) -> bool:
        return len(self.empty_cells()) == 0

    def to_dict(self) -> dict:
        return {
            "grid": [
                [p.to_dict() if p else None for p in row]
                for row in self.grid
            ]
        }

    @classmethod
    def from_dict(cls, data: dict) -> Board:
        board = cls()
        for r, row in enumerate(data["grid"]):
            for c, cell in enumerate(row):
                if cell is not None:
                    board.grid[r][c] = Piece.from_dict(cell)
        return board
