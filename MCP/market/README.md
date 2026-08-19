---
type: mcp-server
layer: mcp
created: 2026-07-17
updated: 2026-08-19
status: implemented
---

# MCP — market

## Role

Analyse de marche Etsy — niches, volumes de recherche, opportunites.

## Interface

`get_niche_score({ keyword, category?, season? })` renvoie `demand`, `competition`, `opportunity`, `monthlyVolumeEstimate`, `priceMedian`, `seasonality`, `confidence`, `source` et `notes`. Voir `interface.md` pour le schéma complet.

## Configuration

Voir `config.example.json`. Aucun secret ne doit etre commite — utiliser les GitHub Actions secrets / variables d'environnement.

## Exemples

Voir `examples/`.

## Tests

Voir `tests/`.

## Statut

`implemente` — mode offline déterministe par défaut et point d’extension API live via `MARKET_API_URL` et `MARKET_API_KEY`. L’outil est annoté read-only et ne peut pas écrire dans Etsy, Printify ou le système de fichiers.

