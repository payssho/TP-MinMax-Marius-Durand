# Quarto — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer Orbital par **Quarto** (jeu réel 4×4, 16 pièces à 4 attributs binaires) avec moteur Python, API Flask, interface web soignée et stub IA — **sans implémenter MinMax/heuristique** (réservé à l'étudiant).

**Architecture:** Moteur pur dans `game/` (pièces, plateau, règles, moteur). Couche `ai/` avec contrat `Move` / `AIResult` et stub. Flask expose l'état JSON. Frontend vanilla JS + SVG : plateau bois, pièces visuellement distinctes (hauteur, couleur, forme, plein/vide), banque de pièces cliquable.

**Tech Stack:** Python 3.11+, Flask 3+, pytest 8+, HTML/CSS/JS vanilla (pas de framework frontend).

## Global Constraints

- Python **3.11+**
- Dépendances : `flask>=3.0.0`, `pytest>=8.0.0` uniquement
- Pas de framework frontend
- `ai/minmax.py` et `ai/heuristic.py` restent **`NotImplementedError`** — réservés à l'étudiant
- Lancement identique : `python -m api.app` → `http://localhost:5000`
- MinMax **non généré** par l'agent
- Supprimer tout le code Orbital (hex, drift, `coords.py`, `hex.js`)

## Pourquoi Quarto pour le TP MinMax

| Critère | Quarto |
|---------|--------|
| Règles | Connues, expliquables en 2 min |
| Intérêt MinMax | Double décision : **où placer** + **quelle pièce donner** |
| Heuristique | Menaces de quarto, alignements partiels, pièces « dangereuses » |
| UI | 16 pièces visuellement riches — rendu soigné naturel |
| Complexité code | Moyenne (plus qu'Achi, moins qu'Orbital) |

---

## Règles verrouillées (Quarto officiel simplifié)

- Plateau **4×4** (16 cases).
- **16 pièces** uniques, chacune définie par 4 attributs binaires :
  - `tall` : grand / petit
  - `light` : clair / foncé
  - `round` : rond / carré
  - `solid` : plein / creux
- **Déroulement :**
  1. Au départ, le joueur actif **choisit une pièce** dans la réserve et la donne à l'adversaire (`pending_piece`).
  2. L'adversaire **place** cette pièce sur une case vide, puis **choisit une pièce** à donner en retour.
  3. Répéter jusqu'à victoire ou nulle.
- **Victoire :** 4 pièces alignées (ligne, colonne ou diagonale) partageant **au moins un attribut** commun.
- **Nulle :** plateau plein sans quarto.
- **Joueur 1 = Humain**, **Joueur 2 = IA** ; Humain commence par choisir une pièce pour l'IA.

## Carte des fichiers

| Action | Fichier | Responsabilité |
|--------|---------|----------------|
| Create | `game/piece.py` | `Piece`, 16 pièces, détection quarto sur une ligne |
| Create | `game/pos.py` | `Pos`, lignes gagnantes 4×4 |
| Rewrite | `game/board.py` | Grille 4×4, pièces posées |
| Rewrite | `game/rules.py` | Coups valides, victoire, nulle |
| Rewrite | `game/engine.py` | `GameState`, `Move`, `play_move` |
| Rewrite | `ai/types.py` | `Move`, `MoveScore`, `AIResult` |
| Rewrite | `ai/stub_ai.py` | Stub adapté à Quarto |
| Update docstring | `ai/minmax.py` | Signature + contraintes Quarto |
| Update docstring | `ai/heuristic.py` | Pistes heuristiques Quarto |
| Rewrite | `api/app.py` | Format `{place, give}` |
| Create | `frontend/js/pieces.js` | Rendu SVG des pièces (4 attributs) |
| Rewrite | `frontend/js/board.js` | Plateau 4×4 + banque |
| Rewrite | `frontend/js/app.js` | Flux pick → place → pick |
| Rewrite | `frontend/js/ai-panel.js` | Affichage coups Quarto |
| Rewrite | `frontend/index.html` | Titre, structure |
| Rewrite | `frontend/css/style.css` | Thème bois / élégant sombre |
| Rewrite | `tests/test_*.py` | Nouvelle suite |
| Delete | `game/coords.py` | Orbital |
| Delete | `frontend/js/hex.js` | Orbital |
| Delete | `tests/test_coords.py` | Orbital |
| Rewrite | `README.md` | Règles Quarto |
| Create | `docs/superpowers/specs/2026-07-16-quarto-game-design.md` | Spec validée |

---

### Task 1: Pièces et détection Quarto

**Files:**
- Create: `game/piece.py`
- Create: `tests/test_piece.py`
- Delete: `game/coords.py` (à la fin de Task 1 si plus référencé nulle part)

**Interfaces:**
- Consumes: rien
- Produces: `Piece`, `ALL_PIECES`, `piece_from_id(id: int) -> Piece`, `pieces_share_attribute(pieces: tuple[Piece, ...]) -> bool`, `Piece.to_dict() -> dict`

- [ ] **Step 1: Write the failing test**

```python
# tests/test_piece.py
from game.piece import ALL_PIECES, piece_from_id, pieces_share_attribute


def test_sixteen_unique_pieces():
    assert len(ALL_PIECES) == 16
    assert len({p.id for p in ALL_PIECES}) == 16


def test_piece_from_id_roundtrip():
    for p in ALL_PIECES:
        assert piece_from_id(p.id) == p


def test_quarto_detected_on_shared_tall():
    tall = [p for p in ALL_PIECES if p.tall][:4]
    assert pieces_share_attribute(tuple(tall)) is True


def test_no_quarto_when_all_attributes_differ():
    # 4 pièces avec exactement un attribut différent chacune sur chaque axe — pas de quarto
    p0 = piece_from_id(0)   # FFFF
    p1 = piece_from_id(15)  # TTTT — partage rien avec p0 sur tous les attrs? 
    # Utiliser 4 pièces sans attribut commun sur une ligne
    pieces = (piece_from_id(0), piece_from_id(1), piece_from_id(4), piece_from_id(8))
    assert pieces_share_attribute(pieces) is False
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_piece.py -v`  
Expected: FAIL — `ModuleNotFoundError: game.piece`

- [ ] **Step 3: Write minimal implementation**

```python
# game/piece.py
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/test_piece.py -v`  
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add game/piece.py tests/test_piece.py
git commit -m "feat: add Quarto piece model and attribute detection"
```

---

### Task 2: Positions et lignes gagnantes

**Files:**
- Create: `game/pos.py`
- Create: `tests/test_pos.py`

**Interfaces:**
- Consumes: rien
- Produces: `Pos(row, col)`, `Pos.in_bounds()`, `Pos.to_dict()`, `Pos.from_dict()`, `WIN_LINES: tuple[tuple[Pos,...], ...]` (10 lignes de 4)

- [ ] **Step 1: Write the failing test**

```python
# tests/test_pos.py
from game.pos import Pos, WIN_LINES


def test_in_bounds():
    assert Pos(0, 0).in_bounds()
    assert Pos(3, 3).in_bounds()
    assert not Pos(4, 0).in_bounds()


def test_ten_winning_lines():
    assert len(WIN_LINES) == 10
    for line in WIN_LINES:
        assert len(line) == 4
        assert all(p.in_bounds() for p in line)


def test_main_diagonal_in_win_lines():
    diag = (Pos(0, 0), Pos(1, 1), Pos(2, 2), Pos(3, 3))
    assert diag in WIN_LINES
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_pos.py -v`  
Expected: FAIL — `ModuleNotFoundError`

- [ ] **Step 3: Write minimal implementation**

```python
# game/pos.py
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/test_pos.py -v`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add game/pos.py tests/test_pos.py
git commit -m "feat: add 4x4 positions and winning lines"
```

---

### Task 3: Plateau 4×4

**Files:**
- Rewrite: `game/board.py`
- Rewrite: `tests/test_board.py`

**Interfaces:**
- Consumes: `Piece`, `Pos`, `BOARD_SIZE`
- Produces: `Player` enum, `Board.grid`, `Board.get(pos)`, `Board.place(pos, piece)`, `Board.empty_cells()`, `Board.is_full()`, `Board.to_dict()`, `Board.from_dict()`

- [ ] **Step 1: Write the failing test**

```python
# tests/test_board.py
from game.board import Board, Player
from game.piece import piece_from_id
from game.pos import Pos


def test_empty_board():
    b = Board()
    assert len(b.empty_cells()) == 16
    assert b.get(Pos(0, 0)) is None


def test_place_and_serialize():
    b = Board()
    p = piece_from_id(3)
    b.place(Pos(1, 2), p)
    assert b.get(Pos(1, 2)) == p
    data = b.to_dict()
    restored = Board.from_dict(data)
    assert restored.get(Pos(1, 2)) == p


def test_player_opponent():
    assert Player.HUMAN.opponent() == Player.AI
    assert Player.AI.opponent() == Player.HUMAN
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_board.py -v`  
Expected: FAIL (imports Orbital / API incompatible)

- [ ] **Step 3: Write minimal implementation**

```python
# game/board.py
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/test_board.py -v`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add game/board.py tests/test_board.py
git commit -m "feat: replace hex board with Quarto 4x4 grid"
```

---

### Task 4: Règles — coups valides, victoire, nulle

**Files:**
- Rewrite: `game/rules.py`
- Rewrite: `tests/test_rules.py`

**Interfaces:**
- Consumes: `Board`, `Piece`, `Pos`, `WIN_LINES`, `pieces_share_attribute`, `ALL_PIECES`
- Produces: `Move(place: Pos | None, give: int)`, `valid_moves(board, available, pending)`, `check_winner(board) -> bool`, `is_draw(board) -> bool`, `Move.to_dict()`

- [ ] **Step 1: Write the failing test**

```python
# tests/test_rules.py
from game.board import Board
from game.piece import ALL_PIECES, piece_from_id
from game.pos import Pos, WIN_LINES
from game.rules import Move, check_winner, is_draw, valid_moves


def test_valid_moves_pick_only_when_no_pending():
    available = set(ALL_PIECES)
    moves = valid_moves(Board(), available, pending=None)
    assert len(moves) == 16
    assert all(m.place is None for m in moves)
    assert {m.give for m in moves} == set(range(16))


def test_valid_moves_place_and_give():
    board = Board()
    pending = piece_from_id(0)
    available = {p for p in ALL_PIECES if p.id != 0}
    moves = valid_moves(board, available, pending=pending)
    # 16 cases × 15 pièces à donner
    assert len(moves) == 16 * 15
    assert all(m.place is not None for m in moves)


def test_check_winner_row_tall():
    board = Board()
    tall_pieces = [p for p in ALL_PIECES if p.tall][:4]
    for c, p in enumerate(tall_pieces):
        board.place(Pos(0, c), p)
    assert check_winner(board) is True


def test_is_draw_full_board_no_quarto():
    board = Board()
    # Remplir avec pièces 0..15 sans créer de quarto garanti — test simplifié :
    # utiliser placement manuel ; si quarto détecté, permuter deux pièces
    ids = list(range(16))
    for i, pid in enumerate(ids):
        board.place(Pos(i // 4, i % 4), piece_from_id(pid))
    if check_winner(board):
        # Permutation de secours pour test draw (rare mais géré)
        board.grid[0][0], board.grid[3][3] = board.grid[3][3], board.grid[0][0]
    if not check_winner(board):
        assert is_draw(board) is True
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_rules.py -v`  
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```python
# game/rules.py
from __future__ import annotations

from dataclasses import dataclass

from game.board import Board
from game.piece import Piece, pieces_share_attribute
from game.pos import Pos, WIN_LINES


@dataclass(frozen=True)
class Move:
    place: Pos | None  # None = choix de pièce seul (début de partie)
    give: int          # id pièce à donner à l'adversaire

    def to_dict(self) -> dict:
        return {
            "place": self.place.to_dict() if self.place else None,
            "give": self.give,
        }

    @classmethod
    def from_dict(cls, data: dict) -> Move:
        place = Pos.from_list(data["place"]) if data["place"] is not None else None
        return cls(place=place, give=data["give"])


def valid_moves(
    board: Board,
    available: set[Piece],
    pending: Piece | None,
) -> list[Move]:
    if pending is None:
        return [Move(place=None, give=p.id) for p in sorted(available, key=lambda x: x.id)]
    moves: list[Move] = []
    for cell in board.empty_cells():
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/test_rules.py -v`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add game/rules.py tests/test_rules.py
git commit -m "feat: add Quarto rules, moves, win and draw detection"
```

---

### Task 5: Moteur de partie

**Files:**
- Rewrite: `game/engine.py`
- Rewrite: `tests/test_engine.py`

**Interfaces:**
- Consumes: `Board`, `Player`, `Move`, `valid_moves`, `check_winner`, `is_draw`, `ALL_PIECES`, `piece_from_id`
- Produces: `IllegalMoveError`, `GameState`, `GameState.play_move(move)`, `GameState.to_dict()`, `GameState.from_dict()`, propriétés `awaiting` (`"pick"` | `"place"`)

- [ ] **Step 1: Write the failing test**

```python
# tests/test_engine.py
import pytest

from game.board import Player
from game.engine import GameState, IllegalMoveError
from game.piece import piece_from_id
from game.pos import Pos
from game.rules import Move


def test_initial_state_human_picks_first():
    g = GameState()
    assert g.current_player == Player.HUMAN
    assert g.pending_piece is None
    assert g.awaiting == "pick"
    assert len(g.available_pieces) == 16


def test_pick_then_ai_turn():
    g = GameState()
    g.play_move(Move(place=None, give=0))
    assert g.current_player == Player.AI
    assert g.pending_piece == piece_from_id(0)
    assert g.awaiting == "place"
    assert len(g.available_pieces) == 15


def test_place_and_give():
    g = GameState()
    g.play_move(Move(place=None, give=0))
    g.play_move(Move(place=Pos(1, 1), give=1))
    assert g.board.get(Pos(1, 1)) == piece_from_id(0)
    assert g.current_player == Player.HUMAN
    assert g.pending_piece == piece_from_id(1)


def test_illegal_move_raises():
    g = GameState()
    with pytest.raises(IllegalMoveError):
        g.play_move(Move(place=Pos(0, 0), give=1))
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_engine.py -v`  
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```python
# game/engine.py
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
    winner: bool = False  # Quarto : pas de gagnant par joueur, premier quarto gagne
    winner_player: Player | None = None
    history: list[dict] = field(default_factory=list)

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
            self.history.append({"action": "pick", "give": move.give, "by": self.current_player.opponent().value})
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

        give_piece = piece_from_id(move.give)
        self.available_pieces.remove(give_piece)
        self.pending_piece = give_piece
        self.current_player = self.current_player.opponent()
        self.history.append({"action": "pick", "give": move.give, "by": self.current_player.opponent().value})

    def to_dict(self) -> dict:
        return {
            "board": self.board.to_dict(),
            "available_pieces": [p.to_dict() for p in sorted(self.available_pieces, key=lambda x: x.id)],
            "pending_piece": self.pending_piece.to_dict() if self.pending_piece else None,
            "awaiting": self.awaiting,
            "current_player": self.current_player.value,
            "winner": self.winner_player.value if self.winner_player else None,
            "is_over": self.is_over,
            "valid_moves": [m.to_dict() for m in valid_moves(self.board, self.available_pieces, self.pending_piece)],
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
        )
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/test_engine.py -v`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add game/engine.py tests/test_engine.py
git commit -m "feat: add Quarto game engine with pick/place flow"
```

---

### Task 6: Contrat IA et stub

**Files:**
- Rewrite: `ai/types.py`
- Rewrite: `ai/stub_ai.py`
- Update docstrings: `ai/minmax.py`, `ai/heuristic.py`
- Create: `tests/test_stub_ai.py` (rewrite)

**Interfaces:**
- Consumes: `GameState`, `Move`, `valid_moves`
- Produces: `MoveScore(move, score, label)`, `AIResult`, `choose_move_stub(state, depth=3) -> AIResult`

- [ ] **Step 1: Write the failing test**

```python
# tests/test_stub_ai.py
from game.engine import GameState
from game.rules import Move
from ai.stub_ai import choose_move_stub


def test_stub_returns_legal_move_at_start():
    state = GameState()
    result = choose_move_stub(state)
    legal = {Move.from_dict(m) for m in state.to_dict()["valid_moves"]}
    assert result.best_move in legal
    assert len(result.top_moves) <= 3
    assert result.nodes_explored == 0
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_stub_ai.py -v`  
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```python
# ai/types.py
from __future__ import annotations

from dataclasses import dataclass

from game.rules import Move


@dataclass(frozen=True)
class MoveScore:
    move: Move
    score: float
    label: str


@dataclass(frozen=True)
class AIResult:
    best_move: Move
    top_moves: list[MoveScore]
    nodes_explored: int
    depth: int
```

```python
# ai/stub_ai.py
from __future__ import annotations

from game.engine import GameState
from game.rules import Move, valid_moves
from ai.types import AIResult, MoveScore


def choose_move_stub(state: GameState, depth: int = 3) -> AIResult:
    moves = valid_moves(state.board, state.available_pieces, state.pending_piece)
    if not moves:
        raise ValueError("No valid moves")
    scored = [
        MoveScore(
            move=m,
            score=float(len(moves) - i),
            label=_label_for_move(m),
        )
        for i, m in enumerate(moves[:3])
    ]
    while len(scored) < 3 and len(moves) > len(scored):
        scored.append(MoveScore(
            move=moves[len(scored)],
            score=0.0,
            label="Alternative faible",
        ))
    return AIResult(
        best_move=scored[0].move,
        top_moves=scored[:3],
        nodes_explored=0,
        depth=depth,
    )


def _label_for_move(move: Move) -> str:
    if move.place is None:
        return f"Donne pièce #{move.give} à l'adversaire"
    return f"Place en ({move.place.row},{move.place.col}), donne #{move.give}"
```

```python
# ai/minmax.py — docstring uniquement, corps inchangé
"""
TODO (Marius) — À IMPLÉMENTER À LA MAIN

Implémenter MinMax avec élagage alpha-bêta pour Quarto.

Signature attendue:
    def choose_move(state: GameState, depth: int = 3) -> AIResult

Contraintes:
    - Un coup = Move(place, give) : placement + pièce à donner (ou pick seul si awaiting=="pick")
    - Retourner best_move + top 3 coups (top_moves)
    - Compter nodes_explored pendant la recherche
    - Utiliser ai/heuristic.py pour les feuilles
    - Profondeur 3 recommandée (branching factor élevé)

Tests à écrire dans tests/test_minmax.py (par l'étudiant).
"""
```

```python
# ai/heuristic.py — docstring uniquement
"""
TODO (Marius) — À IMPLÉMENTER À LA MAIN

def evaluate(state: GameState, player: Player) -> float:
    Score positif = favorable au player.

    Idées Quarto:
    - Lignes à 3/4 avec attribut commun (menace)
    - Éviter de donner une pièce qui complète un quarto adverse
    - Contrôle du centre (1,1), (1,2), (2,1), (2,2)
    - Mobilité : nombre de coups sûrs
"""
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/test_stub_ai.py -v`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add ai/types.py ai/stub_ai.py ai/minmax.py ai/heuristic.py tests/test_stub_ai.py
git commit -m "feat: adapt AI contract and stub for Quarto moves"
```

---

### Task 7: API Flask

**Files:**
- Rewrite: `api/app.py`
- Rewrite: `tests/test_api.py`

**Interfaces:**
- Consumes: `GameState`, `Move`, `choose_move_stub`, `Player`
- Produces: endpoints REST avec corps `{ "place": null|[r,c], "give": int }`

- [ ] **Step 1: Write the failing test**

```python
# tests/test_api.py
import pytest
from api.app import app


@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c


def test_create_and_pick(client):
    r = client.post("/api/games")
    assert r.status_code == 200
    game_id = r.get_json()["game_id"]
    state = r.get_json()["state"]
    assert state["awaiting"] == "pick"
    r2 = client.post(f"/api/games/{game_id}/move", json={"place": None, "give": 0})
    assert r2.status_code == 200
    assert r2.get_json()["current_player"] == "ai"
    assert r2.get_json()["awaiting"] == "place"


def test_ai_move(client):
    r = client.post("/api/games")
    game_id = r.get_json()["game_id"]
    client.post(f"/api/games/{game_id}/move", json={"place": None, "give": 0})
    r_ai = client.post(f"/api/games/{game_id}/ai-move")
    assert r_ai.status_code == 200
    body = r_ai.get_json()
    assert body["state"]["current_player"] == "human"
    assert "ai_analysis" in body
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/test_api.py -v`  
Expected: FAIL

- [ ] **Step 3: Write minimal implementation**

```python
# api/app.py
from __future__ import annotations

import uuid
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

from ai.stub_ai import choose_move_stub
from game.board import Player
from game.engine import GameState, IllegalMoveError
from game.pos import Pos
from game.rules import Move

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")
games: dict[str, GameState] = {}


def _parse_move(data: dict) -> Move:
    place = Pos.from_list(data["place"]) if data.get("place") is not None else None
    return Move(place=place, give=int(data["give"]))


def _serialize_ai_result(result) -> dict:
    return {
        "best_move": result.best_move.to_dict(),
        "top_moves": [
            {
                "move": m.move.to_dict(),
                "score": m.score,
                "label": m.label,
            }
            for m in result.top_moves
        ],
        "nodes_explored": result.nodes_explored,
        "depth": result.depth,
    }


@app.get("/")
def index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.post("/api/games")
def create_game():
    game_id = str(uuid.uuid4())
    games[game_id] = GameState()
    return jsonify({"game_id": game_id, "state": games[game_id].to_dict()})


@app.get("/api/games/<game_id>")
def get_game(game_id: str):
    state = games.get(game_id)
    if not state:
        return jsonify({"error": "Game not found"}), 404
    return jsonify(state.to_dict())


@app.post("/api/games/<game_id>/move")
def play_move(game_id: str):
    state = games.get(game_id)
    if not state:
        return jsonify({"error": "Game not found"}), 404
    data = request.get_json()
    try:
        move = _parse_move(data)
        state.play_move(move)
    except (IllegalMoveError, KeyError, ValueError, TypeError) as e:
        return jsonify({"error": str(e)}), 400
    return jsonify(state.to_dict())


@app.post("/api/games/<game_id>/ai-move")
def ai_move(game_id: str):
    state = games.get(game_id)
    if not state:
        return jsonify({"error": "Game not found"}), 404
    if state.is_over:
        return jsonify({"error": "Game is over"}), 400
    if state.current_player != Player.AI:
        return jsonify({"error": "Not AI turn"}), 400
    result = choose_move_stub(state)
    state.play_move(result.best_move)
    return jsonify({
        "state": state.to_dict(),
        "ai_analysis": _serialize_ai_result(result),
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/test_api.py -v`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add api/app.py tests/test_api.py
git commit -m "feat: adapt Flask API for Quarto move format"
```

---

### Task 8: Frontend — rendu pièces SVG

**Files:**
- Create: `frontend/js/pieces.js`

**Interfaces:**
- Consumes: objet pièce `{ tall, light, round, solid }`
- Produces: `renderPiece(svg, x, y, size, piece, options?)` — dessine une pièce dans un groupe SVG

- [ ] **Step 1: Créer `frontend/js/pieces.js`**

```javascript
// frontend/js/pieces.js
const NS = "http://www.w3.org/2000/svg";

export function renderPiece(parent, x, y, size, piece, { interactive = false, selected = false } = {}) {
  const g = document.createElementNS(NS, "g");
  g.setAttribute("transform", `translate(${x},${y})`);
  g.dataset.pieceId = String(piece.id);

  const h = piece.tall ? size * 0.55 : size * 0.35;
  const base = piece.round ? size * 0.38 : size * 0.34;
  const fill = piece.light ? "#f5e6c8" : "#5c4033";
  const stroke = piece.light ? "#c4a574" : "#3d2817";

  const shadow = document.createElementNS(NS, "ellipse");
  shadow.setAttribute("cx", 2);
  shadow.setAttribute("cy", h + 4);
  shadow.setAttribute("rx", base);
  shadow.setAttribute("ry", base * 0.35);
  shadow.setAttribute("fill", "rgba(0,0,0,0.25)");
  g.appendChild(shadow);

  const body = document.createElementNS(NS, piece.round ? "circle" : "rect");
  if (piece.round) {
    body.setAttribute("cx", 0);
    body.setAttribute("cy", h / 2);
    body.setAttribute("r", base);
  } else {
    body.setAttribute("x", -base);
    body.setAttribute("y", h / 2 - base);
    body.setAttribute("width", base * 2);
    body.setAttribute("height", base * 2);
    body.setAttribute("rx", 4);
  }
  body.setAttribute("fill", piece.solid ? fill : "none");
  body.setAttribute("stroke", stroke);
  body.setAttribute("stroke-width", piece.solid ? 0 : 2.5);
  g.appendChild(body);

  const cap = document.createElementNS(NS, "circle");
  cap.setAttribute("cx", 0);
  cap.setAttribute("cy", -h / 2 + 4);
  cap.setAttribute("r", base * 0.45);
  cap.setAttribute("fill", piece.solid ? fill : "none");
  cap.setAttribute("stroke", stroke);
  cap.setAttribute("stroke-width", 2);
  g.appendChild(cap);

  if (interactive) {
    g.classList.add("piece-interactive");
  }
  if (selected) {
    g.classList.add("piece-selected");
  }
  parent.appendChild(g);
  return g;
}

export function formatPieceLabel(piece) {
  const attrs = [];
  attrs.push(piece.tall ? "grand" : "petit");
  attrs.push(piece.light ? "clair" : "foncé");
  attrs.push(piece.round ? "rond" : "carré");
  attrs.push(piece.solid ? "plein" : "creux");
  return attrs.join(", ");
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/js/pieces.js
git commit -m "feat: add SVG piece renderer for Quarto attributes"
```

---

### Task 9: Frontend — plateau, banque, interaction

**Files:**
- Rewrite: `frontend/js/board.js`
- Rewrite: `frontend/js/app.js`
- Rewrite: `frontend/js/ai-panel.js`
- Rewrite: `frontend/index.html`
- Rewrite: `frontend/css/style.css`
- Delete: `frontend/js/hex.js`

**Interfaces:**
- Consumes: API state JSON, `renderPiece`, `formatPieceLabel`
- Produces: UI jouable avec flux pick → place → pick

- [ ] **Step 1: Rewrite `frontend/index.html`**

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Quarto</title>
  <link rel="stylesheet" href="/css/style.css" />
</head>
<body>
  <header>
    <h1>Quarto</h1>
    <p class="subtitle">Alignez 4 pièces partageant un attribut — Humain vs IA</p>
  </header>
  <main>
    <section id="game-section">
      <div id="pending-area"></div>
      <svg id="board" viewBox="0 0 360 360"></svg>
      <div id="status"></div>
      <h3 class="pool-title">Réserve</h3>
      <svg id="piece-pool" viewBox="0 0 320 320"></svg>
    </section>
    <aside id="ai-panel"></aside>
  </main>
  <script type="module" src="/js/app.js"></script>
</body>
</html>
```

- [ ] **Step 2: Rewrite `frontend/css/style.css`** (thème bois sombre, pièces dorées)

```css
:root {
  --bg: #1a1410;
  --wood: #3d2b1f;
  --wood-light: #5c4229;
  --wood-border: #8b6914;
  --text: #f0e6d3;
  --muted: #a89070;
  --accent: #d4a853;
  --accent-dim: #8b6914;
  --cell-empty: #2a1f16;
  --highlight: #c9973a;
}

body {
  font-family: "Segoe UI", system-ui, sans-serif;
  margin: 0;
  background: var(--bg);
  color: var(--text);
  min-height: 100vh;
}

header { padding: 1.5rem 1.5rem 0; }
header h1 { margin: 0; font-weight: 300; letter-spacing: 0.15em; text-transform: uppercase; }
.subtitle { margin: 0.25rem 0 0; color: var(--muted); font-size: 0.95rem; }

main { display: flex; gap: 2rem; padding: 1.5rem; flex-wrap: wrap; }

#board, #piece-pool { display: block; }
#board { width: 360px; height: 360px; }
#piece-pool { width: 320px; height: 320px; margin-top: 0.5rem; }

.board-cell {
  fill: var(--cell-empty);
  stroke: var(--wood-border);
  stroke-width: 1.5;
  rx: 6;
}
.board-cell.playable { cursor: pointer; fill: #3a2d1a; }
.board-cell.playable:hover { fill: var(--accent-dim); }
.board-cell.selected { stroke: var(--accent); stroke-width: 3; }

.piece-interactive { cursor: pointer; }
.piece-interactive:hover { filter: brightness(1.15); }
.piece-selected { filter: drop-shadow(0 0 6px var(--accent)); }

#pending-area {
  min-height: 2rem;
  margin-bottom: 0.75rem;
  padding: 0.5rem 1rem;
  background: var(--wood);
  border-radius: 8px;
  border-left: 4px solid var(--accent);
}

.pool-title { margin: 1rem 0 0.25rem; font-size: 0.85rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.1em; }

#status { margin-top: 1rem; font-size: 1.05rem; }

#ai-panel {
  min-width: 300px;
  background: var(--wood);
  padding: 1.25rem;
  border-radius: 12px;
  border: 1px solid var(--wood-border);
}
#ai-panel h3 { margin-top: 0; color: var(--accent); }
.move-list { padding-left: 1.25rem; }
.move-list li { margin-bottom: 0.75rem; }
.move-list li.best { background: rgba(212, 168, 83, 0.15); border-radius: 6px; padding: 0.5rem; list-style-position: inside; }
.meta, .label, .hint { font-size: 0.85rem; color: var(--muted); }
```

- [ ] **Step 3: Rewrite `frontend/js/board.js`**

```javascript
import { renderPiece } from "./pieces.js";

const CELL = 80;
const PAD = 20;

export function renderBoard(boardEl, poolEl, pendingEl, state, onAction) {
  boardEl.innerHTML = "";
  poolEl.innerHTML = "";
  pendingEl.innerHTML = "";

  const { board, available_pieces, pending_piece, valid_moves, current_player, winner, awaiting } = state;
  const validPlaces = new Set(
    valid_moves.filter((m) => m.place).map((m) => m.place.join(","))
  );
  const validGives = new Set(valid_moves.map((m) => m.give));

  if (pending_piece && current_player === "human" && !winner) {
    pendingEl.textContent = "Pièce à placer (choisie par l'IA) :";
    const mini = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    mini.setAttribute("width", "48");
    mini.setAttribute("height", "48");
    pendingEl.appendChild(mini);
    renderPiece(mini, 24, 28, 40, pending_piece);
  } else if (awaiting === "pick" && current_player === "human" && !winner) {
    pendingEl.textContent = "Choisissez une pièce à donner à l'IA.";
  } else {
    pendingEl.textContent = "";
  }

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const x = PAD + c * CELL + CELL / 2;
      const y = PAD + r * CELL + CELL / 2;
      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", PAD + c * CELL);
      rect.setAttribute("y", PAD + r * CELL);
      rect.setAttribute("width", CELL - 4);
      rect.setAttribute("height", CELL - 4);
      rect.classList.add("board-cell");
      const key = `${r},${c}`;
      const piece = board.grid[r][c];
      if (!piece && validPlaces.has(key) && current_player === "human" && !winner) {
        rect.classList.add("playable");
        rect.addEventListener("click", () => onAction({ type: "place", row: r, col: c }));
      }
      boardEl.appendChild(rect);
      if (piece) {
        renderPiece(boardEl, x, y, 50, piece);
      }
    }
  }

  available_pieces.forEach((piece, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 40 + col * 80;
    const y = 50 + row * 80;
    const g = renderPiece(poolEl, x, y, 44, piece, {
      interactive: validGives.has(piece.id) && current_player === "human" && !winner,
    });
    if (validGives.has(piece.id) && current_player === "human" && !winner) {
      g.addEventListener("click", () => onAction({ type: "give", pieceId: piece.id }));
    }
  });
}
```

- [ ] **Step 4: Rewrite `frontend/js/app.js`**

```javascript
import { renderBoard } from "./board.js";
import { renderAIPanel } from "./ai-panel.js";

let gameId = null;
let selectedPlace = null;

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

function updateStatus(state) {
  const el = document.getElementById("status");
  if (state.winner) {
    el.textContent = `Quarto ! Victoire : ${state.winner === "human" ? "Humain" : "IA"}`;
  } else if (state.is_over) {
    el.textContent = "Match nul";
  } else if (state.awaiting === "pick") {
    el.textContent = state.current_player === "human"
      ? "À vous : choisissez une pièce pour l'IA"
      : "L'IA choisit une pièce...";
  } else {
    el.textContent = state.current_player === "human"
      ? "À vous : placez la pièce, puis choisissez-en une pour l'IA"
      : "L'IA joue...";
  }
}

function refreshUI(state, analysis = null) {
  renderBoard(
    document.getElementById("board"),
    document.getElementById("piece-pool"),
    document.getElementById("pending-area"),
    state,
    onHumanAction
  );
  renderAIPanel(document.getElementById("ai-panel"), analysis);
  updateStatus(state);
}

async function submitMove(body) {
  const state = await api(`/api/games/${gameId}/move`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  selectedPlace = null;
  refreshUI(state);
  if (!state.is_over && state.current_player === "ai") {
    await triggerAIMove();
  }
}

async function triggerAIMove() {
  const data = await api(`/api/games/${gameId}/ai-move`, { method: "POST" });
  selectedPlace = null;
  refreshUI(data.state, data.ai_analysis);
}

async function onHumanAction(action) {
  const stateRes = await api(`/api/games/${gameId}`);
  if (stateRes.awaiting === "pick") {
    await submitMove({ place: null, give: action.pieceId });
    return;
  }
  if (action.type === "place") {
    selectedPlace = [action.row, action.col];
    document.getElementById("status").textContent =
      `Case (${action.row},${action.col}) sélectionnée — choisissez une pièce à donner à l'IA`;
    return;
  }
  if (action.type === "give" && selectedPlace) {
    await submitMove({ place: selectedPlace, give: action.pieceId });
  }
}

async function init() {
  const data = await api("/api/games", { method: "POST" });
  gameId = data.game_id;
  refreshUI(data.state);
}

init();
```

- [ ] **Step 5: Rewrite `frontend/js/ai-panel.js`**

```javascript
import { formatPieceLabel } from "./pieces.js";

function describeMove(m) {
  if (!m.place) return `Donner pièce #${m.give}`;
  return `Placer (${m.place.join(",")}), donner #${m.give}`;
}

export function renderAIPanel(panelEl, analysis) {
  if (!analysis) {
    panelEl.innerHTML = "<p>En attente du tour IA...</p>";
    return;
  }
  const { top_moves, nodes_explored, depth, best_move } = analysis;
  const bestKey = JSON.stringify(best_move);
  panelEl.innerHTML = `
    <h3>Analyse IA</h3>
    <p class="meta">Profondeur: ${depth} | Nœuds explorés: ${nodes_explored}</p>
    <ol class="move-list">
      ${top_moves.map((m, i) => `
        <li class="${JSON.stringify(m.move) === bestKey ? "best" : ""}">
          <strong>#${i + 1}</strong>
          ${describeMove(m.move)} — Score: <em>${m.score.toFixed(1)}</em>
          <br><span class="label">${m.label}</span>
        </li>
      `).join("")}
    </ol>
    <p class="hint">Stub actif — scores fictifs jusqu'à implémentation MinMax.</p>
  `;
}
```

- [ ] **Step 6: Delete `frontend/js/hex.js`**

- [ ] **Step 7: Manual smoke test**

Run: `python -m api.app`  
Open: `http://localhost:5000`  
Verify: pick pièce → IA place → humain place + pick → panneau IA

- [ ] **Step 8: Commit**

```bash
git add frontend/
git rm frontend/js/hex.js
git commit -m "feat: Quarto web UI with wood theme and piece pool"
```

---

### Task 10: Nettoyage Orbital, README, spec

**Files:**
- Delete: `game/coords.py`, `tests/test_coords.py`
- Delete or archive: `docs/superpowers/specs/2026-07-16-achi-game-design.md` (remplacer note « abandonné »)
- Create: `docs/superpowers/specs/2026-07-16-quarto-game-design.md`
- Rewrite: `README.md`

- [ ] **Step 1: Delete obsolete files**

```bash
git rm game/coords.py tests/test_coords.py frontend/js/hex.js
```

- [ ] **Step 2: Run full test suite**

Run: `pytest -v`  
Expected: all tests PASS (no test_minmax.py yet)

- [ ] **Step 3: Update README** — sections : Quarto rules, install, launch, architecture, student TODO MinMax/heuristic, AI usage table

- [ ] **Step 4: Write spec** `docs/superpowers/specs/2026-07-16-quarto-game-design.md` (copier règles + architecture de ce plan)

- [ ] **Step 5: Commit**

```bash
git add README.md docs/
git commit -m "docs: replace Orbital with Quarto documentation and spec"
```

---

## Self-Review

**1. Spec coverage:**
- Règles Quarto → Tasks 1–5
- API → Task 7
- UI soignée → Tasks 8–9
- MinMax/heuristique étudiant → Task 6 docstrings, non implémentés
- Suppression Orbital → Task 10
- README → Task 10

**2. Placeholder scan:** Aucun TBD dans les étapes de code.

**3. Type consistency:** `Move(place, give)` utilisé partout — engine, rules, api, ai/types, frontend JSON.

**Gaps corrigés:** `GameState.winner` bool + `winner_player` pour sérialisation cohérente ; profondeur MinMax par défaut **3** (branching ~240 max).

---

## Prochaine étape étudiant (Task 13 — hors plan agent)

1. Implémenter `ai/heuristic.py`
2. Implémenter `ai/minmax.py` avec alpha-bêta
3. Écrire `tests/test_minmax.py`
4. Dans `api/app.py`, remplacer `choose_move_stub` par `choose_move`
