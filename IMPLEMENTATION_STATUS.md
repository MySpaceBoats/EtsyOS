# EtsyOS — Implementation Status

**Date:** 2026-08-19  
**Commit de base analysé:** `a93508d`  
**Statut:** prototype avancé / alpha technique, avec boucle niche → draft implémentée en dry-run.

## Livrables réalisés

Le dépôt contient maintenant des serveurs MCP Market et SEO locaux, read-only et exécutables en stdio. Market produit un score déterministe de niche en mode offline et accepte un endpoint API optionnel via `MARKET_API_URL`. SEO produit un titre Etsy plafonné à 140 caractères, exactement 13 tags plafonnés à 20 caractères et une description ; une réponse API non conforme est rejetée.

Le Workflow Engine accepte désormais `liveProviders` dans l’état persistant, expose un client MCP interne et branche Market, Higgsfield et SEO sur les étapes correspondantes lorsqu’une exécution non-dry-run est explicitement lancée avec `--live-providers`. Le dry-run reste sans appels d’écriture et conserve la provenance `offline-heuristic` ou `simulated`.

La publication live est doublement protégée : validation QA, validation humaine, `--live-providers` et `ALLOW_WRITES=true` sont requis. La séquence est `Printify upload_image → create_product → Etsy etsy_listing_create`. Si la création Etsy échoue après la création Printify, une compensation `delete_product` est tentée et l’échec de compensation est écrit dans les logs.

La routine `Routines/Niche-To-Draft/run.mjs` enchaîne Market, Design, Storage, Printify, SEO et Etsy draft. Elle valide chaque sortie, s’arrête sur erreur, journalise chaque étape sous `Core/state/runs/<runId>.*` et refuse toute exécution live sans `ALLOW_WRITES=true`. Le fichier de workflow manuel `workflow_dispatch` a été préparé localement, mais n’a pas pu être publié dans cette branche car le jeton GitHub actif ne possède pas la permission `workflows`; aucune exécution automatique n’a été ajoutée.

## Commandes de vérification

```bash
npm --prefix Core/engine run typecheck
npm --prefix Core/engine test
npm --prefix MCP/market run typecheck
npm --prefix MCP/market test
npm --prefix MCP/seo run typecheck
npm --prefix MCP/seo test
npm --prefix MCP/etsy ci
npm --prefix MCP/etsy run typecheck
npm --prefix MCP/etsy test
npm --prefix Web run typecheck
npm --prefix Web run build
node Routines/Health-Check/run.mjs
node Routines/Niche-To-Draft/run.mjs --niche="minimalist mountain mug" --dry-run
```

## Publication de la branche

Les changements de code sont publiés sur la branche `agent/complete-implementation-20260819` et proposés dans la [pull request #2](https://github.com/MySpaceBoats/EtsyOS/pull/2). Les fichiers `.github/workflows/*` modifiés restent à appliquer après obtention de la permission GitHub `workflows`.

## Prérequis live

Le mode live Higgsfield requiert `HF_API_KEY` et `HF_API_SECRET`, ainsi qu’un compte disposant de crédits ; la dernière sonde connue a été bloquée par `403 not_enough_credits`. Le mode live Storage requiert les quatre variables R2. La création Printify requiert `PRINTIFY_API_KEY`, `PRINTIFY_BLUEPRINT_ID`, `PRINTIFY_PROVIDER_ID` et `PRINTIFY_VARIANT_ID`. La création de draft Etsy requiert le cache OAuth Etsy, `ETSY_CLIENT_ID`, `ETSY_SHOP_ID` et `ETSY_TAXONOMY_ID`.

Aucune écriture réelle ne doit être activée par défaut. Pour une exécution contrôlée, configurer les secrets hors dépôt, vérifier le produit et les catégories, puis lancer explicitement :

```bash
ALLOW_WRITES=true node Routines/Niche-To-Draft/run.mjs --niche="minimalist mountain mug"
```

## Limites restantes

Les fournisseurs live n’ont pas été exécutés dans cette passe faute de crédits Higgsfield et de secrets boutique utilisables. Les routines Analytics, Learning, Knowledge, Pricing et les autres domaines non nécessaires à la boucle v1.1 restent documentaires ou hors périmètre. Next.js signale également une version vulnérable/ancienne lors de l’installation ; cette dette doit être traitée dans un changement dédié après vérification de compatibilité.
