from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Cube:
    q: int
    r: int
    s: int

    def __post_init__(self) -> None:
        if self.q + self.r + self.s != 0:
            raise ValueError(f"Invalid cube coords: {self}")


DIRECTIONS = (
    Cube(1, -1, 0),
    Cube(1, 0, -1),
    Cube(0, 1, -1),
    Cube(-1, 1, 0),
    Cube(-1, 0, 1),
    Cube(0, -1, 1),
)

CENTER = Cube(0, 0, 0)


def distance(a: Cube, b: Cube) -> int:
    return max(abs(a.q - b.q), abs(a.r - b.r), abs(a.s - b.s))


def add(a: Cube, b: Cube) -> Cube:
    return Cube(a.q + b.q, a.r + b.r, a.s + b.s)


def neighbors(cell: Cube) -> list[Cube]:
    return [add(cell, d) for d in DIRECTIONS]


def all_cells(radius: int) -> list[Cube]:
    cells: list[Cube] = []
    for q in range(-radius, radius + 1):
        for r in range(max(-radius, -q - radius), min(radius, -q + radius) + 1):
            s = -q - r
            cells.append(Cube(q, r, s))
    return cells


def periphery(radius: int) -> list[Cube]:
    return [c for c in all_cells(radius) if distance(c, CENTER) == radius]


def drift_step(cell: Cube) -> Cube:
    if cell == CENTER:
        return CENTER
    current_dist = distance(cell, CENTER)
    candidates = [n for n in neighbors(cell) if distance(n, CENTER) < current_dist]
    return max(candidates, key=lambda c: (c.r, c.s, c.q))


def to_key(cell: Cube) -> str:
    return f"{cell.q},{cell.r},{cell.s}"
