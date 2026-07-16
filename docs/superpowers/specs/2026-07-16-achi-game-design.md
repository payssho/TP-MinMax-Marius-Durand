# Achi — Spec de remplacement d'Orbital

**Date :** 2026-07-16  
**Auteur :** Marius Durand — CNAM IA  
**Statut :** En attente de validation

---

## Objectif

Remplacer le jeu **Orbital** (hexagonal, drift, empilage) par **Achi**, un jeu de stratégie existant plus simple, afin que l'étudiant se concentre sur l'implémentation manuelle de **MinMax + alpha-bêta + heuristique**.

**Hors scope (étudiant) :**
- `ai/minmax.py` — reste `NotImplementedError`
- `ai/heuristic.py` — reste `NotImplementedError`
- `tests/test_minmax.py` — à créer par l'étudiant

---

## Règles du jeu Achi

### Plateau

- Grille **3×3** (9 cases).
- Coordonnées entières `(row, col)` avec `row, col ∈ {0, 1, 2}`.

### Pièces

- Chaque joueur (**Humain**, **IA**) possède **3 pions**.
- Couleur affichée : bleu (humain), rouge (IA).

### Phases

| Phase | Condition d'entrée | Action |
|-------|-------------------|--------|
| **Placement** | Tant que moins de 6 pions posés au total | Poser un pion sur une case **vide** |
| **Déplacement** | Les 6 pions sont posés (3 par joueur) | Déplacer **un** de ses pions vers une case **vide adjacente** (4-voisinage : haut, bas, gauche, droite — pas de diagonales pour le déplacement) |

Les joueurs alternent à chaque coup.

### Victoire

- Un joueur gagne s'il aligne ses **3 pions** sur une ligne (horizontale, verticale ou **diagonale**).
- 8 lignes gagnantes possibles sur 3×3.

### Nulle

- Plus de coups légaux et aucun gagnant (rare en pratique ; couvert par le moteur).

---

## Représentation d'un coup

Un coup unifie placement et déplacement :

```python
@dataclass(frozen=True)
class Move:
    to: Pos          # case destination (row, col)
    fr: Pos | None   # None = phase placement ; sinon case source
```

**API JSON :**

```json
{ "to": [1, 2], "from": null }
{ "to": [0, 1], "from": [0, 0] }
```

---

## Architecture (conservée)

```
game/           # Moteur pur — sans Flask
ai/             # Contrat MinMax + stub (MinMax/heuristique = étudiant)
api/            # Flask REST
frontend/       # HTML/CSS/JS vanilla
tests/          # pytest
```

### Fichiers moteur

| Fichier | Rôle |
|---------|------|
| `game/pos.py` | `Pos(row, col)`, voisins orthogonaux, lignes gagnantes, sérialisation |
| `game/board.py` | Grille 3×3, `Player`, lecture/écriture case |
| `game/rules.py` | Phase courante, `valid_moves()`, `check_winner()`, `is_draw()` |
| `game/engine.py` | `GameState`, `play_move(Move)`, `to_dict()` / `from_dict()` |

### Fichiers supprimés

| Fichier | Raison |
|---------|--------|
| `game/coords.py` | Coordonnées cubiques hex — remplacé par `pos.py` |
| `frontend/js/hex.js` | Rendu hexagonal — remplacé par grille SVG |

### Fichiers IA (contrat étudiant)

| Fichier | Changement |
|---------|------------|
| `ai/types.py` | `MoveScore.cell: Cube` → `MoveScore.move: Move` |
| `ai/stub_ai.py` | Adapter au nouveau type `Move` |
| `ai/minmax.py` | **Inchangé** — TODO étudiant, docstring mise à jour pour Achi |
| `ai/heuristic.py` | **Inchangé** — TODO étudiant, idées heuristiques Achi |

### API Flask

Endpoints identiques ; seul le format de coup change :

| Route | Corps |
|-------|-------|
| `POST /api/games/<id>/move` | `{ "to": [r,c], "from": [r,c] \| null }` |
| `POST /api/games/<id>/ai-move` | inchangé (réponse inclut `ai_analysis`) |

État sérialisé (`to_dict`) :

```json
{
  "board": { "grid": [[null,"human",null], ...] },
  "phase": "placement" | "movement",
  "current_player": "human" | "ai",
  "winner": null | "human" | "ai",
  "is_over": false,
  "valid_moves": [
    { "to": [1,1], "from": null },
    { "to": [0,1], "from": [0,0] }
  ],
  "history": [...]
}
```

### Frontend

- Titre : **Achi** — jeu de stratégie 3×3 (Ghana).
- SVG **grille 3×3** (carrés, pas d'hex).
- **Phase placement** : clic sur case vide valide → envoi `{ to, from: null }`.
- **Phase déplacement** : clic sur son pion (sélection) puis clic sur destination valide ; ou clic direct sur destination si une seule source possible.
- Panneau IA : top 3 coups avec labels du stub (`Coup candidat 1`, etc.).
- Suppression de `hex.js` ; logique dans `board.js`.

### Tests (remplacement complet)

| Fichier | Contenu |
|---------|---------|
| `tests/test_pos.py` | Voisins, lignes gagnantes |
| `tests/test_board.py` | Grille, sérialisation |
| `tests/test_rules.py` | Coups valides (placement + déplacement), victoire, nulle |
| `tests/test_engine.py` | Enchaînement coups, changement de phase |
| `tests/test_stub_ai.py` | Stub retourne un coup légal |
| `tests/test_api.py` | Endpoints Flask avec format Achi |

`tests/test_coords.py` supprimé.

---

## Heuristique — pistes pour l'étudiant (non implémentées)

Idées documentées dans `ai/heuristic.py` :

- Nombre de **lignes ouvertes à 2** pour le joueur vs l'adversaire
- **Contrôle du centre** `(1,1)`
- **Mobilité** : nombre de coups légaux disponibles
- Détection de **menace immédiate** (alignement gagnant en 1 coup)

---

## Contraintes globales

- Python **3.11+**
- Dépendances : `flask`, `pytest` (inchangé)
- Pas de framework frontend
- MinMax **non généré** — réservé à l'étudiant
- README mis à jour (règles Achi, lancement identique : `python -m api.app`)

---

## Critères de succès

1. `pytest -v` passe (sans `test_minmax.py`)
2. Serveur Flask sert l'UI Achi sur `http://localhost:5000`
3. Partie jouable Humain vs IA (stub)
4. `ai/minmax.py` et `ai/heuristic.py` lèvent toujours `NotImplementedError`
5. Panneau IA affiche top 3 coups (scores fictifs du stub)

---

## Risques / décisions verrouillées

- **Variante Achi** : placement complet (6 coups) avant toute phase de déplacement — règle standard.
- **Déplacement** : 4-voisinage uniquement (pas de diagonales).
- **Orbital** : code hex/drift entièrement remplacé, pas de mode dual.
