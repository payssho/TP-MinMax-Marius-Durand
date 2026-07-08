from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum

from game.coords import Cube, all_cells, to_key, CENTER


class Player(str, Enum):
    HUMAN = "human"
    AI = "ai"

    def opponent(self) -> Player:
        return Player.AI if self == Player.HUMAN else Player.HUMAN


@dataclass
class Board:
    radius: int = 3
    stacks: dict[str, list[Player]] = field(default_factory=dict)

    def _key(self, cell: Cube) -> str:
        return to_key(cell)

    def in_bounds(self, cell: Cube) -> bool:
        return max(abs(cell.q), abs(cell.r), abs(cell.s)) <= self.radius

    def is_empty(self, cell: Cube) -> bool:
        return len(self.get_stack(cell)) == 0

    def get_stack(self, cell: Cube) -> list[Player]:
        return list(self.stacks.get(self._key(cell), []))

    def top_owner(self, cell: Cube) -> Player | None:
        stack = self.get_stack(cell)
        return stack[-1] if stack else None

    def place(self, cell: Cube, player: Player) -> None:
        if not self.in_bounds(cell):
            raise ValueError("Out of bounds")
        key = self._key(cell)
        self.stacks.setdefault(key, []).append(player)

    def occupied_cells(self) -> list[Cube]:
        return [c for c in all_cells(self.radius) if not self.is_empty(c)]

    def to_dict(self) -> dict:
        return {
            "radius": self.radius,
            "stacks": {k: [p.value for p in v] for k, v in self.stacks.items()},
        }

    @classmethod
    def from_dict(cls, data: dict) -> Board:
        board = cls(radius=data["radius"])
        for key, players in data["stacks"].items():
            board.stacks[key] = [Player(p) for p in players]
        return board
