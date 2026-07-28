---
type: routine
layer: routines
created: 2026-07-17
updated: 2026-07-28
status: active
---

# Health Check

## Declencheur

GitHub Actions — `.github/workflows/health.yml`, toutes les 30 minutes (`workflow_dispatch` aussi disponible).

## Frequence

`*/30 * * * *`

## Dependances

`MCP/etsy`, `MCP/printify`, `MCP/storage`

## Description

`run.mjs` spawn chaque serveur MCP exactement comme `.mcp.json` le ferait, complete le handshake MCP
`initialize`, et — pour `storage` — fait un appel `storage_list` (read-only) pour prouver la connectivite R2
reelle, pas seulement la presence de credentials.

Un serveur dont les variables d'env requises sont absentes est reporte `SKIPPED` (pas `FAIL`) : ce depot n'a
pas encore de secrets reels configures (voir `INSTALL.md`), et le health-check ne doit pas bloquer la CI sur
une etape que le owner n'a pas encore franchie. Seul un serveur dont les credentials **sont presents** mais
qui echoue quand meme au handshake compte comme `FAIL` (et fait echouer le job).

## Logs

Resultats affiches dans les logs du job + `$GITHUB_STEP_SUMMARY` (tableau markdown). Pas encore de log
persistant dans `/Logs/Health-Check/` — a ajouter si un historique inter-executions devient necessaire.

## Recuperation apres erreur

Idempotent par construction : chaque execution ne fait que lire/spawn, sans effet de bord (le read-only gate
empeche tout `tools/call` d'ecriture). Re-executable a volonte sans etat a nettoyer.

## Statut

Implemente — voir `run.mjs`. Bloque encore sur les credentials reels (Etsy, Printify, R2) : tant qu'ils ne
sont pas configures, `etsy`/`printify`/`storage` restent `SKIPPED`.
