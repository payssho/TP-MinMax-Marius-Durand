# Orbital — Plan d'implémentation (sans MinMax)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Livrer le jeu **Orbital** (hexagonal, drift gravitationnel, empilage) avec API Flask, interface web, panneau d'explication IA — **sans implémenter MinMax** (réservé à l'étudiant).

**Architecture:** Moteur de jeu Python pur (`game/`) testé par pytest. Couche IA via interface (`ai/`) avec stub temporaire. API REST Flask (`api/`) expose état et coups. Frontend vanilla JS + SVG pour le plateau hex et le panneau top-3 coups.

**Tech Stack:** Python 3.11+, Flask, pytest, HTML/CSS/JS vanilla (pas de framework frontend).

**Nom du jeu :** Orbital — combinaison originale (drift + empilage + orbite). Inspirations proches : DVONN, Hive, Abalone.

---

## Carte des fichiers

| Fichier | Responsabilité |
|---------|----------------|
| `game/coords.py` | Coordonnées cubiques hex, voisins, distance au centre |
| `game/board.py` | Plateau rayon 3, piles par case, sérialisation |
| `game/rules.py` | Périphérie, coups valides, drift, victoire |
| `game/engine.py` | État de partie, appliquer un coup, fin de partie |
| `ai/types.py` | `MoveScore`, `AIResult` (contrat MinMax) |
| `ai/stub_ai.py` | IA temporaire (premier coup valide + scores fictifs) |
| `ai/minmax.py` | **TODO étudiant** — MinMax + alpha-bêta |
| `ai/heuristic.py` | **TODO étudiant** — fonction d'évaluation |
| `api/app.py` | Endpoints Flask + sessions en mémoire |
| `frontend/index.html` | Page principale |
| `frontend/css/style.css` | Styles plateau + panneau IA |
| `frontend/js/hex.js` | Conversion cubique → pixels SVG |
| `frontend/js/board.js` | Rendu plateau, clics humain |
| `frontend/js/ai-panel.js` | Top 3 coups + justification |
| `frontend/js/app.js` | Orchestration fetch API |
| `tests/test_*.py` | Tests unitaires moteur + API |
| `requirements.txt` | Dépendances |
| `README.md` | Installation, règles, usage IA déclaré |

---

## Règles verrouillées

- Plateau hexagonal **rayon 3** (37 cases), coordonnées cubiques `(q, r, s)` avec `q+r+s=0`.
- Centre = `(0, 0, 0)`. Cases adjacentes au centre = les 6 voisins du centre.
- **Coup :** poser une pièce sur une case **libre de la périphérie** (distance au centre = 3).
- **Drift :** après chaque pose, **toutes** les piles driftent d'un pas vers le centre (direction = signe de chaque coordonnée vers 0).
- **Collision :** deux piles sur la même case → **empilement** (liste de pièces par couleur en haut).
- **Victoire :** premier joueur présent sur **les 6 cases** adjacentes au centre (au moins 1 pièce sa couleur par case).
- **Modes :** Humain (joueur 1) vs IA (joueur 2).

---

### Task 1 : Bootstrap projet

**Files:**
- Create: `requirements.txt`
- Create: `pytest.ini`
- Create: `game/__init__.py`
- Create: `ai/__init__.py`
- Create: `api/__init__.py`
- Create: `tests/__init__.py`

- [ ] **Step 1 : Créer `requirements.txt`**

```
flask>=3.0.0
pytest>=8.0.0
```

- [ ] **Step 2 : Créer `pytest.ini`**

```ini
[pytest]
testpaths = tests
pythonpath = .
```

- [ ] **Step 3 : Créer les `__init__.py` vides**

```python
# game/__init__.py, ai/__init__.py, api/__init__.py, tests/__init__.py
```

- [ ] **Step 4 : Installer et vérifier**

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pytest --version
```

Expected: `pytest 8.x`

- [ ] **Step 5 : Commit**

```bash
git add requirements.txt pytest.ini game ai api tests
git commit -m "chore: bootstrap projet Orbital"
```

---

### Task 2 : Coordonnées hexagonales cubiques

**Files:**
- Create: `game/coords.py`
- Create: `tests/test_coords.py`

- [ ] **Step 1 : Écrire le test qui échoue**

```python
# tests/test_coords.py
from game.coords import Cube, CENTER, distance, neighbors, all_cells, periphery, drift_step

def test_cube_invariant():
    c = Cube(1, -2, 1)
    assert c.q + c.r + c.s == 0

def test_distance_to_center():
    assert distance(Cube(3, 0, -3), CENTER) == 3
    assert distance(CENTER, CENTER) == 0

def test_neighbors_count():
    assert len(neighbors(CENTER)) == 6

def test_all_cells_radius_3():
    cells = all_cells(3)
    assert len(cells) == 37

def test_periphery_is_outer_ring():
    peri = periphery(3)
    assert len(peri) == 18
    assert all(distance(c, CENTER) == 3 for c in peri)

def test_drift_step_moves_toward_center():
    c = Cube(2, -1, -1)
    assert drift_step(c) == Cube(1, 0, -1)
```

- [ ] **Step 2 : Lancer le test (échec attendu)**

```bash
pytest tests/test_coords.py -v
```

Expected: FAIL — `ModuleNotFoundError` ou fonctions manquantes

- [ ] **Step 3 : Implémenter `game/coords.py`**

```python
from __future__ import annotations
from dataclasses import dataclass
from typing import Iterable

DIRECTIONS = (
    Cube(1, -1, 0), Cube(1, 0, -1), Cube(0, 1, -1),
    Cube(-1, 1, 0), Cube(-1, 0, 1), Cube(0, -1, 1),
)

@dataclass(frozen=True, slots=True)
class Cube:
    q: int
    r: int
    s: int

    def __post_init__(self) -> None:
        if self.q + self.r + self.s != 0:
            raise ValueError(f"Invalid cube coords: {self}")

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
    dq = -1 if cell.q > 0 else (1 if cell.q < 0 else 0)
    dr = -1 if cell.r > 0 else (1 if cell.r < 0 else 0)
    ds = -1 if cell.s > 0 else (1 if cell.s < 0 else 0)
    return Cube(cell.q + dq, cell.r + dr, cell.s + ds)

def to_key(cell: Cube) -> str:
    return f"{cell.q},{cell.r},{cell.s}"
```

- [ ] **Step 4 : Relancer les tests**

```bash
pytest tests/test_coords.py -v
```

Expected: 6 passed

- [ ] **Step 5 : Commit**

```bash
git add game/coords.py tests/test_coords.py
git commit -m "feat: coordonnées hexagonales cubiques"
```

---

### Task 3 : Plateau et piles

**Files:**
- Create: `game/board.py`
- Create: `tests/test_board.py`

- [ ] **Step 1 : Écrire le test qui échoue**

```python
# tests/test_board.py
from game.board import Board, Player
from game.coords import Cube

def test_empty_board():
    b = Board(radius=3)
    assert b.is_empty(Cube(3, 0, -3))
    assert b.get_stack(Cube(3, 0, -3)) == []

def test_place_and_stack():
    b = Board(radius=3)
    cell = Cube(3, 0, -3)
    b.place(cell, Player.HUMAN)
    b.place(cell, Player.AI)  # empile
    assert b.get_stack(cell) == [Player.HUMAN, Player.AI]
    assert b.top_owner(cell) == Player.AI

def test_serialization_roundtrip():
    b = Board(radius=3)
    b.place(Cube(2, -1, -1), Player.HUMAN)
    data = b.to_dict()
    b2 = Board.from_dict(data)
    assert b2.to_dict() == data
```

- [ ] **Step 2 : Lancer test (échec)**

```bash
pytest tests/test_board.py -v
```

- [ ] **Step 3 : Implémenter `game/board.py`**

```python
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
```

- [ ] **Step 4 : Tests passent**

```bash
pytest tests/test_board.py -v
```

- [ ] **Step 5 : Commit**

```bash
git add game/board.py tests/test_board.py
git commit -m "feat: plateau avec piles et sérialisation"
```

---

### Task 4 : Règles — coups valides, drift, victoire

**Files:**
- Create: `game/rules.py`
- Create: `tests/test_rules.py`

- [ ] **Step 1 : Écrire les tests**

```python
# tests/test_rules.py
from game.board import Board, Player
from game.coords import Cube, CENTER, neighbors
from game.rules import valid_moves, apply_drift, check_winner, ADJACENT_TO_CENTER

def test_valid_moves_only_empty_periphery():
    b = Board(radius=3)
    moves = valid_moves(b)
    assert len(moves) == 18
    b.place(Cube(3, 0, -3), Player.HUMAN)
    moves = valid_moves(b)
    assert Cube(3, 0, -3) not in moves
    assert len(moves) == 17

def test_drift_moves_all_stacks_one_step():
    b = Board(radius=3)
    start = Cube(3, 0, -3)
    b.place(start, Player.HUMAN)
    apply_drift(b)
    assert b.is_empty(start)
    assert not b.is_empty(Cube(2, 0, -2))

def test_drift_stacks_on_collision():
    b = Board(radius=3)
    b.place(Cube(2, 0, -2), Player.AI)
    b.place(Cube(3, 0, -3), Player.HUMAN)
    apply_drift(b)
    cell = Cube(2, 0, -2)
    assert b.get_stack(cell) == [Player.AI, Player.HUMAN]

def test_center_does_not_move():
    b = Board(radius=3)
    b.place(CENTER, Player.HUMAN)
    apply_drift(b)
    assert b.top_owner(CENTER) == Player.HUMAN

def test_win_when_all_adjacent_occupied_by_player():
    b = Board(radius=3)
    for cell in ADJACENT_TO_CENTER:
        b.place(cell, Player.AI)
    assert check_winner(b) == Player.AI
```

- [ ] **Step 2 : Lancer (échec)**

```bash
pytest tests/test_rules.py -v
```

- [ ] **Step 3 : Implémenter `game/rules.py`**

```python
from __future__ import annotations
from game.board import Board, Player
from game.coords import CENTER, Cube, drift_step, neighbors, periphery, to_key

ADJACENT_TO_CENTER: tuple[Cube, ...] = tuple(neighbors(CENTER))

def valid_moves(board: Board) -> list[Cube]:
    return [c for c in periphery(board.radius) if board.is_empty(c)]

def apply_drift(board: Board) -> None:
    """Déplace chaque pile d'un pas vers le centre. Les collisions empilent."""
    new_stacks: dict[str, list[Player]] = {}
    for cell in board.occupied_cells():
        stack = board.get_stack(cell)
        target = drift_step(cell)
        key = to_key(target)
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
```

> **Note :** La condition de victoire exige que le joueur ait **au moins une pièce** sur chacune des 6 cases adjacentes au centre (pas forcément en haut de pile).

- [ ] **Step 4 : Tests passent**

```bash
pytest tests/test_rules.py -v
```

- [ ] **Step 5 : Commit**

```bash
git add game/rules.py tests/test_rules.py
git commit -m "feat: règles drift, coups valides et victoire"
```

---

### Task 5 : Moteur de partie

**Files:**
- Create: `game/engine.py`
- Create: `tests/test_engine.py`

- [ ] **Step 1 : Écrire les tests**

```python
# tests/test_engine.py
from game.board import Player
from game.coords import Cube
from game.engine import GameState, IllegalMoveError

def test_initial_state():
    g = GameState()
    assert g.current_player == Player.HUMAN
    assert g.winner is None
    assert g.is_over is False

def test_human_move_then_ai_turn():
    g = GameState()
    cell = Cube(3, 0, -3)
    g.play_move(cell)
    assert g.current_player == Player.AI
    assert not g.board.is_empty(cell)

def test_illegal_move_raises():
    g = GameState()
    with pytest.raises(IllegalMoveError):
        g.play_move(Cube(0, 0, 0))  # centre interdit
```

Ajouter `import pytest` en tête du fichier.

- [ ] **Step 2 : Implémenter `game/engine.py`**

```python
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
```

- [ ] **Step 3 : Tests**

```bash
pytest tests/test_engine.py -v
```

- [ ] **Step 4 : Commit**

```bash
git add game/engine.py tests/test_engine.py
git commit -m "feat: moteur de partie Orbital"
```

---

### Task 6 : Interface IA (stub — MinMax à implémenter par l'étudiant)

**Files:**
- Create: `ai/types.py`
- Create: `ai/stub_ai.py`
- Create: `ai/minmax.py` (squelette TODO uniquement)
- Create: `ai/heuristic.py` (squelette TODO uniquement)
- Create: `tests/test_stub_ai.py`

- [ ] **Step 1 : Définir le contrat dans `ai/types.py`**

```python
from __future__ import annotations
from dataclasses import dataclass
from game.coords import Cube

@dataclass(frozen=True)
class MoveScore:
    cell: Cube
    score: float
    label: str  # ex: "Sécurise l'orbite nord-est"

@dataclass(frozen=True)
class AIResult:
    best_move: Cube
    top_moves: list[MoveScore]  # 3 meilleurs, triés desc
    nodes_explored: int
    depth: int
```

- [ ] **Step 2 : Créer le squelette MinMax (TODO étudiant)**

```python
# ai/minmax.py
"""
TODO (Marius) — À IMPLÉMENTER À LA MAIN

Implémenter MinMax avec élagage alpha-bêta.

Signature attendue:
    def choose_move(state: GameState, depth: int = 4) -> AIResult

Contraintes:
- Retourner best_move + top 3 coups évalués (top_moves)
- Compter nodes_explored pendant la recherche
- Utiliser ai/heuristic.py pour les feuilles et états non terminaux

Tests à écrire dans tests/test_minmax.py (par l'étudiant).
"""
from game.engine import GameState
from ai.types import AIResult

def choose_move(state: GameState, depth: int = 4) -> AIResult:
    raise NotImplementedError("MinMax à implémenter par l'étudiant")
```

```python
# ai/heuristic.py
"""
TODO (Marius) — À IMPLÉMENTER À LA MAIN

def evaluate(state: GameState, player: Player) -> float:
    Score positif = favorable au player.
    Idées: cases orbite occupées, distance moyenne au centre, hauteur des piles.
"""
from game.board import Player
from game.engine import GameState

def evaluate(state: GameState, player: Player) -> float:
    raise NotImplementedError("Heuristique à implémenter par l'étudiant")
```

- [ ] **Step 3 : Stub temporaire `ai/stub_ai.py`**

```python
from __future__ import annotations
from game.engine import GameState
from game.rules import valid_moves
from ai.types import AIResult, MoveScore

def choose_move_stub(state: GameState, depth: int = 4) -> AIResult:
    """IA temporaire jusqu'à implémentation MinMax. Scores fictifs pour l'UI."""
    moves = valid_moves(state.board)
    if not moves:
        raise ValueError("No valid moves")
    scored = [
        MoveScore(cell=m, score=float(len(moves) - i), label=f"Coup candidat {i+1}")
        for i, m in enumerate(moves[:3])
    ]
    while len(scored) < 3 and len(moves) > len(scored):
        scored.append(MoveScore(
            cell=moves[len(scored)],
            score=0.0,
            label="Alternative faible",
        ))
    return AIResult(
        best_move=scored[0].cell,
        top_moves=scored[:3],
        nodes_explored=0,
        depth=depth,
    )
```

- [ ] **Step 4 : Test du stub**

```python
# tests/test_stub_ai.py
from ai.stub_ai import choose_move_stub
from game.engine import GameState

def test_stub_returns_three_candidates():
    result = choose_move_stub(GameState())
    assert len(result.top_moves) == 3
    assert result.best_move == result.top_moves[0].cell
```

```bash
pytest tests/test_stub_ai.py -v
```

- [ ] **Step 5 : Commit**

```bash
git add ai/ tests/test_stub_ai.py
git commit -m "feat: contrat IA + stub temporaire (MinMax TODO)"
```

---

### Task 7 : API Flask

**Files:**
- Create: `api/app.py`
- Create: `tests/test_api.py`

- [ ] **Step 1 : Implémenter `api/app.py`**

```python
from __future__ import annotations
import uuid
from flask import Flask, jsonify, request, send_from_directory
from pathlib import Path

from game.coords import Cube
from game.engine import GameState, IllegalMoveError
from game.board import Player
from ai.stub_ai import choose_move_stub
# Quand MinMax sera prêt, remplacer par:
# from ai.minmax import choose_move as choose_move_ai

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")
games: dict[str, GameState] = {}

def _cell_from_list(coords: list[int]) -> Cube:
    return Cube(coords[0], coords[1], coords[2])

def _serialize_ai_result(result) -> dict:
    return {
        "best_move": [result.best_move.q, result.best_move.r, result.best_move.s],
        "top_moves": [
            {
                "cell": [m.cell.q, m.cell.r, m.cell.s],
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
        cell = _cell_from_list(data["cell"])
        state.play_move(cell)
    except (IllegalMoveError, KeyError, ValueError) as e:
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
    result = choose_move_stub(state)  # TODO: remplacer par minmax.choose_move
    state.play_move(result.best_move)
    return jsonify({
        "state": state.to_dict(),
        "ai_analysis": _serialize_ai_result(result),
    })

if __name__ == "__main__":
    app.run(debug=True, port=5000)
```

- [ ] **Step 2 : Tests API**

```python
# tests/test_api.py
import pytest
from api.app import app

@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c

def test_create_and_play(client):
    r = client.post("/api/games")
    assert r.status_code == 200
    game_id = r.get_json()["game_id"]
    moves = r.get_json()["state"]["valid_moves"]
    r2 = client.post(f"/api/games/{game_id}/move", json={"cell": moves[0]})
    assert r2.status_code == 200
    assert r2.get_json()["current_player"] == "ai"
```

```bash
pytest tests/test_api.py -v
```

- [ ] **Step 3 : Commit**

```bash
git add api/app.py tests/test_api.py
git commit -m "feat: API Flask pour Orbital"
```

---

### Task 8 : Rendu hexagonal SVG (`frontend/js/hex.js`)

**Files:**
- Create: `frontend/js/hex.js`

- [ ] **Step 1 : Implémenter conversion cubique → pixel**

```javascript
// frontend/js/hex.js
const HEX_SIZE = 28;

export function cubeToPixel(q, r) {
  const x = HEX_SIZE * (3 / 2 * q);
  const y = HEX_SIZE * (Math.sqrt(3) / 2 * q + Math.sqrt(3) * r);
  return { x, y };
}

export function hexPoints(cx, cy, size = HEX_SIZE) {
  const points = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    points.push(`${cx + size * Math.cos(angle)},${cy + size * Math.sin(angle)}`);
  }
  return points.join(" ");
}
```

Pas de test JS automatisé requis pour le TP ; validation manuelle au Task 10.

- [ ] **Step 2 : Commit**

```bash
git add frontend/js/hex.js
git commit -m "feat: utilitaires rendu hex SVG"
```

---

### Task 9 : Plateau interactif (`frontend/js/board.js`)

**Files:**
- Create: `frontend/js/board.js`

- [ ] **Step 1 : Implémenter rendu + clics**

```javascript
// frontend/js/board.js
import { cubeToPixel, hexPoints } from "./hex.js";

const PLAYER_COLORS = { human: "#3b82f6", ai: "#ef4444" };

export function renderBoard(svgEl, state, onCellClick) {
  svgEl.innerHTML = "";
  const { board, valid_moves, current_player, winner } = state;
  const radius = board.radius;
  const cells = [];
  for (let q = -radius; q <= radius; q++) {
    for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) {
      cells.push([q, r, -q - r]);
    }
  }
  const validSet = new Set(valid_moves.map((c) => c.join(",")));

  cells.forEach(([q, r, s]) => {
    const { x, y } = cubeToPixel(q, r);
    const key = `${q},${r},${s}`;
    const stack = board.stacks[key] || [];
    const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    polygon.setAttribute("points", hexPoints(x, y));
    polygon.classList.add("hex-cell");
    if (q === 0 && r === 0 && s === 0) polygon.classList.add("hex-center");
    if (validSet.has(key) && current_player === "human" && !winner) {
      polygon.classList.add("hex-playable");
      polygon.addEventListener("click", () => onCellClick([q, r, s]));
    }
    svgEl.appendChild(polygon);

    if (stack.length > 0) {
      const owner = stack[stack.length - 1];
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
      circle.setAttribute("r", 10 + stack.length * 2);
      circle.setAttribute("fill", PLAYER_COLORS[owner]);
      circle.setAttribute("class", "hex-piece");
      svgEl.appendChild(circle);
    }
  });
}
```

- [ ] **Step 2 : Commit**

```bash
git add frontend/js/board.js
git commit -m "feat: rendu plateau hex interactif"
```

---

### Task 10 : Panneau IA — top 3 coups

**Files:**
- Create: `frontend/js/ai-panel.js`

- [ ] **Step 1 : Implémenter le panneau**

```javascript
// frontend/js/ai-panel.js
export function renderAIPanel(panelEl, analysis) {
  if (!analysis) {
    panelEl.innerHTML = "<p>En attente du tour IA...</p>";
    return;
  }
  const { top_moves, nodes_explored, depth, best_move } = analysis;
  panelEl.innerHTML = `
    <h3>Analyse IA</h3>
    <p class="meta">Profondeur: ${depth} | Nœuds explorés: ${nodes_explored}</p>
    <ol class="move-list">
      ${top_moves.map((m, i) => `
        <li class="${m.cell.join(",") === best_move.join(",") ? "best" : ""}">
          <strong>#${i + 1}</strong>
          Case (${m.cell.join(", ")}) — Score: <em>${m.score.toFixed(1)}</em>
          <br><span class="label">${m.label}</span>
        </li>
      `).join("")}
    </ol>
    <p class="hint">Le coup en surbrillance est celui choisi par l'IA.</p>
  `;
}
```

- [ ] **Step 2 : Commit**

```bash
git add frontend/js/ai-panel.js
git commit -m "feat: panneau top 3 coups IA"
```

---

### Task 11 : Orchestration frontend + styles

**Files:**
- Create: `frontend/index.html`
- Create: `frontend/css/style.css`
- Create: `frontend/js/app.js`

- [ ] **Step 1 : `frontend/index.html`**

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Orbital</title>
  <link rel="stylesheet" href="/css/style.css" />
</head>
<body>
  <header>
    <h1>Orbital</h1>
    <p class="subtitle">Jeu hexagonal à drift gravitationnel — Humain vs IA</p>
  </header>
  <main>
    <section id="board-section">
      <svg id="board" viewBox="-200 -200 400 400"></svg>
      <div id="status"></div>
    </section>
    <aside id="ai-panel"></aside>
  </main>
  <script type="module" src="/js/app.js"></script>
</body>
</html>
```

- [ ] **Step 2 : `frontend/css/style.css`** (styles minimaux)

```css
body { font-family: system-ui, sans-serif; margin: 0; background: #0f172a; color: #e2e8f0; }
main { display: flex; gap: 2rem; padding: 1.5rem; }
#board { width: 420px; height: 420px; }
.hex-cell { fill: #1e293b; stroke: #475569; stroke-width: 1.5; }
.hex-center { fill: #334155; }
.hex-playable { cursor: pointer; fill: #164e63; }
.hex-playable:hover { fill: #0e7490; }
#ai-panel { min-width: 280px; background: #1e293b; padding: 1rem; border-radius: 8px; }
.move-list li.best { background: #14532d; border-radius: 4px; padding: 0.5rem; }
.meta { font-size: 0.85rem; color: #94a3b8; }
```

- [ ] **Step 3 : `frontend/js/app.js`**

```javascript
import { renderBoard } from "./board.js";
import { renderAIPanel } from "./ai-panel.js";

let gameId = null;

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
    el.textContent = `Victoire : ${state.winner === "human" ? "Humain" : "IA"}`;
  } else if (state.is_over) {
    el.textContent = "Match nul";
  } else {
    el.textContent = `Tour : ${state.current_player === "human" ? "Humain" : "IA"}`;
  }
}

async function triggerAIMove() {
  const data = await api(`/api/games/${gameId}/ai-move`, { method: "POST" });
  renderBoard(document.getElementById("board"), data.state, onHumanMove);
  renderAIPanel(document.getElementById("ai-panel"), data.ai_analysis);
  updateStatus(data.state);
}

async function onHumanMove(cell) {
  const state = await api(`/api/games/${gameId}/move`, {
    method: "POST",
    body: JSON.stringify({ cell }),
  });
  renderBoard(document.getElementById("board"), state, onHumanMove);
  updateStatus(state);
  if (!state.is_over && state.current_player === "ai") {
    await triggerAIMove();
  }
}

async function init() {
  const data = await api("/api/games", { method: "POST" });
  gameId = data.game_id;
  renderBoard(document.getElementById("board"), data.state, onHumanMove);
  renderAIPanel(document.getElementById("ai-panel"), null);
  updateStatus(data.state);
}

init();
```

- [ ] **Step 4 : Test manuel**

```bash
python -m api.app
```

Ouvrir `http://localhost:5000` — cliquer une case périphérique, vérifier drift + tour IA + panneau top 3.

- [ ] **Step 5 : Commit**

```bash
git add frontend/
git commit -m "feat: interface web Orbital complète"
```

---

### Task 12 : README et documentation

**Files:**
- Modify: `README.md`

- [ ] **Step 1 : Rédiger README**

Sections obligatoires :
1. Présentation du jeu (règles, public cible)
2. Installation (`venv`, `pip install`, `python -m api.app`)
3. Lancer / tester (`pytest`)
4. Architecture (schéma des modules)
5. **Usage IA** (déclaration CNAM : prompts utilisés pour le brainstorm, code généré marqué)
6. Limites et pistes (MinMax à implémenter, profondeur de recherche)
7. Lien vers `ai/minmax.py` TODO

- [ ] **Step 2 : Commit**

```bash
git add README.md
git commit -m "docs: README Orbital"
```

---

### Task 13 : Branchement MinMax (À FAIRE PAR L'ÉTUDIANT — hors scope agent)

**Files:**
- Implement: `ai/heuristic.py`
- Implement: `ai/minmax.py`
- Create: `tests/test_minmax.py`
- Modify: `api/app.py` (remplacer `choose_move_stub` par `choose_move`)

- [ ] **TODO Marius — Heuristique**

Implémenter `evaluate(state, player)` :
- +100 par case orbite contrôlée (présence du joueur)
- +distance moyenne des pièces adverses au centre (pénalité adverse)
- Bonus si pile haute sur case orbite

- [ ] **TODO Marius — MinMax + Alpha-Bêta**

```python
def choose_move(state: GameState, depth: int = 4) -> AIResult:
    # 1. Générer coups valides
    # 2. MinMax récursif avec alpha, beta
    # 3. Compter nodes_explored
    # 4. Retourner best_move + top 3 scores réels
    # 5. Labels explicites: "Bloque l'orbite", "Accélère drift vers centre", etc.
```

- [ ] **TODO Marius — Tests MinMax**

Scénarios à couvrir :
- État gagnant immédiat détecté en profondeur 1
- Alpha-bêta élagge (comparer nodes_explored avec/sans élagage)
- IA ne joue jamais un coup illégal

- [ ] **TODO Marius — Remplacer stub dans API**

```python
# api/app.py
from ai.minmax import choose_move as choose_move_ai
# ...
result = choose_move_ai(state, depth=4)
```

---

## Self-review

| Exigence sujet | Task |
|----------------|------|
| Jeu à 2 joueurs adversité | Task 4-5 |
| Entrées/sorties (API + web) | Task 7, 11 |
| IA autonome | Task 6 stub + Task 13 MinMax étudiant |
| Tests unitaires | Tasks 2-7, 13 |
| Complexité du jeu | Règles drift + empilage + orbite |
| Documentation exécution | Task 12 |
| Visualisation choix IA | Task 10 |
| MinMax alpha-bêta | **Task 13 — étudiant** |

Aucun placeholder TBD dans les tasks 1-12. Task 13 est explicitement marquée TODO étudiant.

---

## Commandes utiles

```bash
# Tous les tests (hors MinMax)
pytest -v

# Lancer le jeu
python -m api.app

# Après implémentation MinMax
pytest tests/test_minmax.py -v
```
