# MCP Servers — EtsyOS

15 serveurs MCP, un par domaine d'integration. Aucun agent ne parle a une API externe sans passer par son
serveur MCP dedie.

> Ce tableau est genere depuis `mcp-registry.yaml` via `Scripts/regen-mcp-md.mjs` — ne pas editer les lignes
> du tableau directement, editer le registre puis relancer le script.

<!-- mcp-registry:begin -->
| Serveur | Role | Statut |
|---|---|---|
| `etsy` | Integration API Etsy — 50+ outils (vendored, voir THIRD_PARTY_NOTICES.md). | Adopte — auth OK, CRUD complet (vendored) |
| `printify` | Integration API Printify (npm `@tsavo/printify-mcp`, voir THIRD_PARTY_NOTICES.md). | Adopte — auth OK, CRUD complet (npm @tsavo/printify-mcp) |
| `higgsfield` | Generation d'images (Popcorn Auto) — wrapper in-house autour de @higgsfield/client. | Build in-house — wrapper @higgsfield/client (v2, HF_API_KEY/HF_API_SECRET) |
| `storage` | Interface de stockage S3-compatible (Cloudflare R2). | Adopte — client R2 construit (post-P0) |
| `quality` | Controle qualite pre-publication (copyright, politique Etsy, doublons). | Non audite — differe |
| `competitor` | Analyse des concurrents — boutiques, listings, prix, positionnement. | Non audite — differe |
| `pricing` | Strategie et calcul de prix. | Non audite — differe |
| `knowledge` | Lecture/ecriture de la base de connaissances persistante. | Non audite — differe |
| `experiments` | Framework d'A/B testing — creation, suivi, resultats. | Non audite — differe |
| `notifications` | Notifications systeme (rapports, alertes, erreurs). | Non audite — differe |
| `publishing` | Orchestration de la publication cross-plateforme (Etsy + Printify). | Non audite — differe |
| `market` | Analyse de marche Etsy — niches, volumes de recherche, opportunites. | Candidat retenu — com.selloracle/etsy-data (verification humaine avant install) |
| `seo` | Generation SEO — mots-cles, titres, descriptions, tags. | Candidat retenu — semihbugrasezer/seerxo (verification humaine avant install) |
| `assets` | Gestion du cycle de vie des assets generes. | Build in-house — extension de MCP/storage |
| `analytics` | Collecte et agregation des metriques de performance. | Build in-house — agregation etsy + printify |
<!-- mcp-registry:end -->

## Contrat commun

Chaque serveur MCP expose : `README.md` (role), `interface.md` (methodes, schemas), `config.example.json`
(configuration sans secrets), `examples/` (exemples d'appel), `tests/` (tests, quand applicable).

## Vendored vs squelette

`etsy` et `printify` ne sont pas construits maison — voir THIRD_PARTY_NOTICES.md pour la provenance et la
licence de chaque dependance/submodule. Les deux exposent bien plus que de la lecture seule ; voir la
section "⚠️ Not read-only" de chaque README avant de les invoquer depuis un agent/routine.

## Statut

`etsy`, `printify`, `storage` et `higgsfield` sont construits. Les 11 autres domaines restent des
squelettes ; quatre d'entre eux (`market`, `seo`, `assets`, `analytics`) portent desormais une
decision auditee dans `mcp-registry.yaml` (Phase 1). Voir ROADMAP.md pour l'ordre d'implementation.
`mcp-registry.yaml` fait foi pour le statut de chaque serveur.
