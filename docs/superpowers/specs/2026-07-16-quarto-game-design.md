# Quarto — Spec de remplacement d'Orbital

**Date :** 2026-07-16  
**Auteur :** Marius Durand — CNAM IA  
**Statut :** Validé

---

## Objectif

Remplacer **Orbital** par **Quarto** : jeu de stratégie 4×4 avec 16 pièces à 4 attributs binaires. L'étudiant implémente **MinMax + alpha-bêta + heuristique** manuellement.

**Hors scope (étudiant) :** `ai/minmax.py`, `ai/heuristic.py`, `tests/test_minmax.py`

---

## Règles

- Plateau **4×4**, **16 pièces** uniques (tall, light, round, solid).
- Tour : choisir une pièce pour l'adversaire → adversaire place → adversaire choisit une pièce pour vous.
- **Victoire :** 4 pièces alignées partageant au moins un attribut.
- **Nulle :** plateau plein sans quarto.

## Coup

```json
{ "place": null, "give": 5 }
{ "place": [1, 2], "give": 7 }
```

## Architecture

```
game/piece.py, pos.py, board.py, rules.py, engine.py
ai/types.py, stub_ai.py (+ minmax/heuristic TODO)
api/app.py
frontend/ (grille SVG + banque pièces)
```

## Heuristique (pistes étudiant)

- Menaces de quarto (lignes à 3/4)
- Pièces dangereuses à ne pas donner
- Contrôle du centre
- Mobilité

## Critères de succès

1. `pytest -v` passe (sans test_minmax)
2. UI Quarto sur `http://localhost:5000`
3. Humain vs IA (stub)
4. MinMax/heuristique restent NotImplementedError
