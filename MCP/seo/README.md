---
type: mcp-server
layer: mcp
created: 2026-07-17
updated: 2026-08-19
status: implemented
---

# MCP — seo

## Role

Generation SEO — mots-cles, titres, descriptions, tags.

## Interface

`generate_listing_copy({ productDescription, category, keywords?, productTitle?, tone? })` renvoie un titre de 140 caractères maximum, exactement 13 tags de 20 caractères maximum, une description, des catégories et un score.

## Configuration

Voir `config.example.json`. Aucun secret ne doit etre commite — utiliser les GitHub Actions secrets / variables d'environnement.

## Exemples

Voir `examples/`.

## Tests

Voir `tests/`.

## Statut

`implemente` — fallback offline déterministe et point d’extension API live via `SEO_API_URL` et `SEO_API_KEY`. Le serveur est read-only et rejette toute réponse API non conforme aux budgets Etsy.

