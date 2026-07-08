# Orbital — TP MinMax (CNAM IA)

Jeu de stratégie à deux joueurs sur un plateau hexagonal, avec mécanique de **drift gravitationnel** et objectif de **contrôle de l'orbite** autour du centre. Ce dépôt contient le moteur de jeu, une API Flask, une interface web et une IA temporaire (stub) en attendant l'implémentation MinMax par l'étudiant.

**Auteur :** Marius Durand — CNAM, module Intelligence Artificielle

---

## Présentation du jeu

### Plateau

- Grille **hexagonale** en coordonnées cubiques `(q, r, s)` avec contrainte `q + r + s = 0`.
- **Rayon 3** : 37 cases au total, du centre `(0, 0, 0)` à la périphérie.
- La **périphérie** regroupe les 18 cases à distance exacte 3 du centre.

### Déroulement d'une partie

1. Les joueurs **Humain** et **IA** alternent les coups.
2. À chaque tour, le joueur actif **pose une pièce** sur une case **vide de la périphérie**.
3. Immédiatement après la pose, un **drift gravitationnel** s'applique : chaque pile se déplace d'un pas vers le centre (case voisine plus proche du centre). Les piles qui convergent sur la même case **s'empilent** (la pièce du dessus détermine le contrôle visible).
4. Une case dont la pile est ciblée par le drift d'une autre pile **ne bouge pas** ce tour (collision / blocage).

### Condition de victoire

Un joueur gagne s'il contrôle (**présence dans la pile**) les **6 cases adjacentes au centre** — l'« orbite » interne. En l'absence de gagnant et de coups légaux restants, la partie est nulle.

### Public cible

Ce projet s'adresse aux étudiants du CNAM travaillant sur la **recherche adversariale** (MinMax, élagage alpha-bêta, heuristiques). Le jeu est volontairement riche : drift, empilage et contrôle spatial rendent l'évaluation non triviale.

---

## Installation

Prérequis : **Python 3.11+** recommandé.

```bash
# Cloner ou se placer à la racine du projet
cd TP-MinMax-Marius-Durand

# Créer et activer un environnement virtuel
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1

# Linux / macOS
source .venv/bin/activate

# Installer les dépendances
pip install -r requirements.txt
```

Dépendances principales : `flask` (serveur web), `pytest` (tests).

---

## Lancer le jeu

Démarrer le serveur Flask :

```bash
python -m api.app
```

Ouvrir un navigateur sur [http://localhost:5000](http://localhost:5000).

L'interface permet de :

- créer une nouvelle partie ;
- jouer un coup en cliquant sur une case valide de la périphérie ;
- demander à l'IA de jouer (stub actuel) ;
- consulter le panneau d'analyse IA (top 3 coups, scores, profondeur).

### Endpoints API

| Méthode | Route | Description |
|---------|-------|-------------|
| `GET` | `/` | Interface web |
| `POST` | `/api/games` | Créer une partie |
| `GET` | `/api/games/<id>` | État de la partie |
| `POST` | `/api/games/<id>/move` | Jouer un coup humain |
| `POST` | `/api/games/<id>/ai-move` | Jouer un coup IA |

---

## Tests

Exécuter la suite de tests :

```bash
pytest -v
```

Couverture actuelle :

| Fichier | Module testé |
|---------|--------------|
| `tests/test_coords.py` | Coordonnées cubiques, périphérie, drift |
| `tests/test_board.py` | Plateau, piles, sérialisation |
| `tests/test_rules.py` | Coups valides, drift, victoire, nulle |
| `tests/test_engine.py` | Moteur de partie, enchaînement des coups |
| `tests/test_stub_ai.py` | IA temporaire |
| `tests/test_api.py` | Endpoints Flask |

> **Note :** `tests/test_minmax.py` est à créer par l'étudiant lors de l'implémentation MinMax (Task 13).

---

## Architecture

```
.
├── game/           # Moteur de jeu (règles pures, sans dépendance web)
│   ├── coords.py   # Coordonnées cubiques, périphérie, drift_step
│   ├── board.py    # Plateau, piles, joueurs
│   ├── rules.py    # Coups valides, drift, victoire, nulle
│   └── engine.py   # GameState, play_move, sérialisation
├── ai/             # Intelligence artificielle
│   ├── types.py    # AIResult, MoveScore
│   ├── stub_ai.py  # IA temporaire (scores fictifs pour l'UI)
│   ├── heuristic.py # TODO étudiant — fonction evaluate()
│   └── minmax.py   # TODO étudiant — MinMax + alpha-bêta
├── api/            # Couche HTTP
│   └── app.py      # Flask, routes REST, branchement IA
├── frontend/       # Interface web (HTML/CSS/JS)
│   ├── index.html
│   ├── css/style.css
│   └── js/         # app.js, board.js, hex.js, ai-panel.js
└── tests/          # Tests unitaires pytest
```

### Flux d'une partie

```
Frontend (JS)  →  API Flask (api/app.py)  →  GameState (game/engine.py)
                                              ↓
                                         rules.py / board.py
                                              ↓
                                    IA : stub_ai.py (→ minmax.py)
```

Le module `game/` est indépendant de Flask et peut être testé ou réutilisé sans serveur web.

---

## Usage IA (déclaration CNAM)

Conformément aux consignes du TP, voici la répartition entre assistance IA et travail étudiant :

| Élément | Origine |
|---------|---------|
| Brainstorming, conception architecture, plan de développement | **Cursor / Claude** (assistant IA) |
| Moteur de jeu (`game/`), API (`api/`), frontend (`frontend/`), tests de base | Généré avec assistance **Cursor / Claude**, relu et validé |
| IA stub (`ai/stub_ai.py`) | Généré pour permettre le jeu et l'UI avant MinMax |
| **Heuristique** (`ai/heuristic.py`) | **À implémenter manuellement par l'étudiant** |
| **MinMax alpha-bêta** (`ai/minmax.py`) | **À implémenter manuellement par l'étudiant** |
| **Tests MinMax** (`tests/test_minmax.py`) | **À écrire par l'étudiant** |

L'objectif pédagogique du TP est l'implémentation autonome de l'algorithme MinMax et de la fonction d'évaluation — ces parties ne doivent pas être générées par un LLM.

---

## Limites et pistes d'amélioration

### État actuel

- **IA stub** : `ai/stub_ai.py` choisit arbitrairement parmi les coups valides et renvoie des scores fictifs (`nodes_explored = 0`). L'interface d'analyse IA fonctionne, mais les scores ne reflètent pas une vraie recherche.
- **MinMax non implémenté** : `ai/minmax.py` lève `NotImplementedError`.
- **Heuristique non implémentée** : `ai/heuristic.py` lève `NotImplementedError`.

### Fichiers TODO (Task 13 — étudiant)

| Fichier | À faire |
|---------|---------|
| `ai/heuristic.py` | Implémenter `evaluate(state, player) -> float` (orbite, distance au centre, hauteur des piles) |
| `ai/minmax.py` | Implémenter `choose_move(state, depth=4) -> AIResult` avec élagage alpha-bêta |
| `tests/test_minmax.py` | Tests : victoire immédiate, élagage, coups légaux |
| `api/app.py` | Remplacer le stub par MinMax (voir ci-dessous) |

### Pistes

- Ajuster la **profondeur de recherche** (`depth`) selon les performances.
- Enrichir les **labels** des coups dans `MoveScore` (« Bloque l'orbite », « Accélère le drift », etc.).
- Mesurer l'efficacité de l'**élagage alpha-bêta** (`nodes_explored` avec/sans élagage).

---

## Prochaine étape — Task 13 : brancher MinMax

Une fois `ai/heuristic.py` et `ai/minmax.py` implémentés, modifier `api/app.py` :

```python
# Remplacer :
from ai.stub_ai import choose_move_stub
# ...
result = choose_move_stub(state)

# Par :
from ai.minmax import choose_move
# ...
result = choose_move(state, depth=4)
```

Relancer le serveur et vérifier que le panneau IA affiche des scores réels issus de la recherche MinMax.

---

## Licence

Projet académique — CNAM, module Intelligence Artificielle.
