# Quarto — TP MinMax (CNAM IA)

Jeu de stratégie **Quarto** sur plateau 4×4, avec 16 pièces à 4 attributs binaires. Ce dépôt contient le moteur de jeu, une API Flask, une interface web et une IA temporaire (stub) en attendant l'implémentation MinMax par l'étudiant.

**Auteur :** Marius Durand — CNAM, module Intelligence Artificielle

---

## Présentation du jeu

### Plateau et pièces

- Grille **4×4** (16 cases).
- **16 pièces** uniques, chacune définie par 4 attributs binaires :
  - **Grand / petit** (`tall`)
  - **Clair / foncé** (`light`)
  - **Rond / carré** (`round`)
  - **Plein / creux** (`solid`)

### Déroulement d'une partie

1. Au départ, le joueur actif **choisit une pièce** dans la réserve et la donne à l'adversaire.
2. L'adversaire **place** cette pièce sur une case vide, puis **choisit une pièce** à donner en retour.
3. Les joueurs alternent ainsi jusqu'à la fin.

### Condition de victoire

Un joueur gagne s'il forme un **Quarto** : 4 pièces alignées (ligne, colonne ou diagonale) partageant **au moins un attribut** commun.

En l'absence de quarto et avec le plateau plein, la partie est nulle.

### Intérêt pour le TP MinMax

Chaque coup combine deux décisions : **où placer** la pièce reçue et **quelle pièce donner** à l'adversaire. La fonction heuristique peut évaluer les menaces de quarto, les alignements partiels et les pièces « dangereuses ».

---

## Installation

Prérequis : **Python 3.11+** recommandé.

```bash
cd TP-MinMax-Marius-Durand
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

---

## Lancer le jeu

```bash
python -m api.app
```

Ouvrir [http://localhost:5000](http://localhost:5000).

L'interface permet de :

- créer une nouvelle partie ;
- choisir une pièce à donner à l'IA ;
- placer une pièce reçue puis en choisir une pour l'IA ;
- consulter le panneau d'analyse IA (top 3 coups, scores, profondeur).

### Endpoints API

| Méthode | Route | Description |
|---------|-------|-------------|
| `GET` | `/` | Interface web |
| `POST` | `/api/games` | Créer une partie |
| `GET` | `/api/games/<id>` | État de la partie |
| `POST` | `/api/games/<id>/move` | Jouer un coup `{ "place": null\|[r,c], "give": int }` |
| `POST` | `/api/games/<id>/ai-move` | Jouer un coup IA |

---

## Tests

```bash
pytest -v
```

| Fichier | Module testé |
|---------|--------------|
| `tests/test_piece.py` | Pièces, attributs, détection quarto |
| `tests/test_pos.py` | Positions, lignes gagnantes |
| `tests/test_board.py` | Plateau 4×4 |
| `tests/test_rules.py` | Coups valides, victoire, nulle |
| `tests/test_engine.py` | Moteur de partie |
| `tests/test_stub_ai.py` | IA temporaire |
| `tests/test_api.py` | Endpoints Flask |

> **Note :** `tests/test_minmax.py` est à créer par l'étudiant.

---

## Architecture

```
.
├── game/
│   ├── piece.py    # 16 pièces, attributs, détection quarto
│   ├── pos.py      # Positions, lignes gagnantes
│   ├── board.py    # Grille 4×4
│   ├── rules.py    # Coups valides, victoire, nulle
│   └── engine.py   # GameState, play_move
├── ai/
│   ├── types.py    # Move, MoveScore, AIResult
│   ├── stub_ai.py  # IA temporaire
│   ├── heuristic.py # TODO étudiant
│   └── minmax.py   # TODO étudiant
├── api/app.py
├── frontend/       # HTML/CSS/JS + rendu SVG des pièces
└── tests/
```

---

## Usage IA (déclaration CNAM)

| Élément | Origine |
|---------|---------|
| Conception, plan, moteur, API, frontend, tests de base | Assistance **Cursor / Claude** |
| **Heuristique** (`ai/heuristic.py`) | **À implémenter par l'étudiant** |
| **MinMax alpha-bêta** (`ai/minmax.py`) | **À implémenter par l'étudiant** |
| **Tests MinMax** (`tests/test_minmax.py`) | **À écrire par l'étudiant** |

---

## Prochaine étape — brancher MinMax

Une fois `ai/heuristic.py` et `ai/minmax.py` implémentés :

```python
# api/app.py — remplacer :
from ai.stub_ai import choose_move_stub
result = choose_move_stub(state)

# par :
from ai.minmax import choose_move
result = choose_move(state, depth=3)
```

Profondeur **3** recommandée (branching factor élevé en Quarto).

---

## Licence

Projet académique — CNAM, module Intelligence Artificielle.
