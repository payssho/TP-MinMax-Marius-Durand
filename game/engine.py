from __future__ import annotations

from dataclasses import dataclass, field

from game.board import Board, Player
from game.piece import ALL_PIECES, Piece, piece_from_id
from game.rules import Move, check_winner, is_draw, valid_moves


class IllegalMoveError(Exception):
    pass


@dataclass
class GameState:
    board: Board = field(default_factory=Board)
    available_pieces: set[Piece] = field(default_factory=lambda: set(ALL_PIECES))
    pending_piece: Piece | None = None
    current_player: Player = Player.HUMAN
    winner: bool = False
    winner_player: Player | None = None
    history: list[dict] = field(default_factory=list)
    mode: str = "pve"  # "pve" | "pvp"

    @property
    def awaiting(self) -> str:
        return "pick" if self.pending_piece is None else "place"

    @property
    def is_over(self) -> bool:
        return self.winner or is_draw(self.board)

    def play_move(self, move: Move) -> None:
        if self.is_over:
            raise IllegalMoveError("Game is over")
        legal = valid_moves(self.board, self.available_pieces, self.pending_piece)
        if move not in legal:
            raise IllegalMoveError(f"Invalid move: {move}")

        if move.place is None:
            piece = piece_from_id(move.give)
            self.available_pieces.remove(piece)
            self.pending_piece = piece
            self.current_player = self.current_player.opponent()
            self.history.append({
                "action": "pick",
                "give": move.give,
                "by": self.current_player.opponent().value,
            })
            return

        assert self.pending_piece is not None
        self.board.place(move.place, self.pending_piece)
        self.history.append({
            "action": "place",
            "piece": self.pending_piece.id,
            "cell": move.place.to_dict(),
            "by": self.current_player.value,
        })

        if check_winner(self.board):
            self.winner = True
            self.winner_player = self.current_player
            self.pending_piece = None
            return

        if is_draw(self.board):
            self.pending_piece = None
            return

        if move.give is None:
            raise IllegalMoveError("Must give a piece to the opponent")

        give_piece = piece_from_id(move.give)
        self.available_pieces.remove(give_piece)
        self.pending_piece = give_piece
        self.current_player = self.current_player.opponent()
        self.history.append({
            "action": "pick",
            "give": move.give,
            "by": self.current_player.opponent().value,
        })

    def to_dict(self) -> dict:
        return {
            "board": self.board.to_dict(),
            "available_pieces": [
                p.to_dict() for p in sorted(self.available_pieces, key=lambda x: x.id)
            ],
            "pending_piece": self.pending_piece.to_dict() if self.pending_piece else None,
            "awaiting": self.awaiting,
            "current_player": self.current_player.value,
            "winner": self.winner_player.value if self.winner_player else None,
            "is_over": self.is_over,
            "mode": self.mode,
            "valid_moves": [
                m.to_dict() for m in valid_moves(
                    self.board, self.available_pieces, self.pending_piece
                )
            ],
            "history": self.history,
        }

    @classmethod
    def from_dict(cls, data: dict) -> GameState:
        available = {Piece.from_dict(p) for p in data["available_pieces"]}
        pending = Piece.from_dict(data["pending_piece"]) if data["pending_piece"] else None
        return cls(
            board=Board.from_dict(data["board"]),
            available_pieces=available,
            pending_piece=pending,
            current_player=Player(data["current_player"]),
            winner=data["winner"] is not None,
            winner_player=Player(data["winner"]) if data["winner"] else None,
            history=data.get("history", []),
            mode=data.get("mode", "pve"),
        )
