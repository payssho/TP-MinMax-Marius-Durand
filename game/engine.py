from __future__ import annotations

from dataclasses import dataclass, field

from game.board import Board, Player
from game.coords import Cube
from game.rules import apply_drift, check_winner, is_draw, valid_moves


class IllegalMoveError(Exception):
    pass


@dataclass
class GameState:
    board: Board = field(default_factory=Board)
    current_player: Player = Player.HUMAN
    winner: Player | None = None
    history: list[dict] = field(default_factory=list)

    @property
    def is_over(self) -> bool:
        return self.winner is not None or is_draw(self.board)

    def play_move(self, cell: Cube) -> None:
        if self.is_over:
            raise IllegalMoveError("Game is over")
        if cell not in valid_moves(self.board):
            raise IllegalMoveError(f"Invalid move: {cell}")
        self.board.place(cell, self.current_player)
        apply_drift(self.board)
        self.winner = check_winner(self.board)
        self.history.append({
            "player": self.current_player.value,
            "cell": [cell.q, cell.r, cell.s],
        })
        if not self.is_over:
            self.current_player = self.current_player.opponent()

    def to_dict(self) -> dict:
        return {
            "board": self.board.to_dict(),
            "current_player": self.current_player.value,
            "winner": self.winner.value if self.winner else None,
            "is_over": self.is_over,
            "valid_moves": [[c.q, c.r, c.s] for c in valid_moves(self.board)],
            "history": self.history,
        }

    @classmethod
    def from_dict(cls, data: dict) -> GameState:
        state = cls(
            board=Board.from_dict(data["board"]),
            current_player=Player(data["current_player"]),
            winner=Player(data["winner"]) if data["winner"] else None,
            history=data.get("history", []),
        )
        return state
