from __future__ import annotations

from dataclasses import dataclass

BOARD_SIZE = 4


@dataclass(frozen=True)
class Pos:
    row: int
    col: int

    def in_bounds(self) -> bool:
        return 0 <= self.row < BOARD_SIZE and 0 <= self.col < BOARD_SIZE

    def to_dict(self) -> list[int]:
        return [self.row, self.col]

    @classmethod
    def from_list(cls, coords: list[int]) -> Pos:
        return cls(coords[0], coords[1])


def _build_win_lines() -> tuple[tuple[Pos, ...], ...]:
    lines: list[tuple[Pos, ...]] = []
    for r in range(BOARD_SIZE):
        lines.append(tuple(Pos(r, c) for c in range(BOARD_SIZE)))
    for c in range(BOARD_SIZE):
        lines.append(tuple(Pos(r, c) for r in range(BOARD_SIZE)))
    lines.append(tuple(Pos(i, i) for i in range(BOARD_SIZE)))
    lines.append(tuple(Pos(i, BOARD_SIZE - 1 - i) for i in range(BOARD_SIZE)))
    return tuple(lines)


WIN_LINES: tuple[tuple[Pos, ...], ...] = _build_win_lines()
