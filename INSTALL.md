# Installation — EtsyOS

## Prerequis

- Compte GitHub avec Actions active (org MySpaceBoats)
- Compte Etsy API (developer.etsy.com) + shop existant
- Compte Printify API
- Compte Cloudflare R2 (ou stockage compatible S3)
- Claude Code CLI configure avec acces MCP
- Obsidian (optionnel, pour la navigation humaine du Vault)

## Etapes

1. Cloner le depot avec ses submodules : `git clone --recurse-submodules git@github.com:MySpaceBoats/EtsyOS.git`
   (deja clone sans `--recurse-submodules` ? lancer `git submodule update --init` apres coup)
2. Ouvrir le dossier dans Obsidian comme Vault (racine du depot = racine du Vault)
3. Configurer les secrets GitHub Actions (Settings > Secrets and variables > Actions) — **etape a la charge du
   owner, aucune valeur ne peut etre generee depuis le code** :
   - `ETSY_CLIENT_ID`, `ETSY_SHOP_ID` — depuis developer.etsy.com (creer une app), puis `npm run authorize`
     en local une fois pour obtenir le shop ID
   - `PRINTIFY_API_KEY`, `PRINTIFY_SHOP_ID` — Printify > My Profile > Connections > Generate personal access
     token
   - `HIGGSFIELD_API_KEY` — non applicable, connecteur distant (auth via compte Higgsfield)
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` — Cloudflare dashboard >
     R2 > Manage API Tokens (scoper le token au bucket cible)
4. Verifier que le workflow `.github/workflows/health.yml` s'execute correctement (`workflow_dispatch` pour
   le lancer a la demande) — tant que l'etape 3 n'est pas faite, `etsy`/`printify`/`storage` y apparaissent
   comme `SKIPPED`, pas `FAIL` ; voir `Routines/Health-Check/README.md`
5. Suivre ROADMAP.md pour l'ordre d'implementation des MCP et agents

## Configuration locale (Claude Code)

Aucun secret n'est stocke dans le repo. Utiliser les variables d'environnement du runner GitHub Actions ou
un fichier `.env` local non commite (voir `.gitignore`).

## MCP — Etsy, Printify et Storage (Phase 1)

Etsy et Printify sont vendored depuis des projets MCP existants plutot que construits maison — voir
THIRD_PARTY_NOTICES.md. Aucun des trois serveurs n'est en lecture seule cote API sous-jacente (CRUD complet),
mais chacun passe par le read-only gate partage (`MCP/shared/readonlyGate.ts`), qui bloque tout tool non
explicitement marque read-only (`ALLOW_WRITES=true` pour lever le blocage). Voir le README de chaque serveur.

```bash
# Etsy — submodule + OAuth2 PKCE, one-time
git submodule update --init MCP/etsy/vendor/etsy-mcp-2026-complete
cd MCP/etsy
npm install
cp .env.example .env      # renseigner ETSY_CLIENT_ID (developer.etsy.com)
npm run authorize          # ouvre une URL d'autorisation, capture le callback local,
                            # cache les tokens, affiche les shop IDs -> reporter dans ETSY_SHOP_ID
npm run vendor:build && npm start

# Printify — token personnel, dependance npm @tsavo/printify-mcp
cd ../printify
npm install
cp .env.example .env      # renseigner PRINTIFY_API_KEY (Printify > My Profile > Connections)
npm start

# Storage — R2 (S3-compatible), utilise par Etsy pour mirrorer le refresh token en CI
cd ../storage
npm install
cp .env.example .env      # renseigner R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY / R2_BUCKET
npm start
```

Une fois les `.env` remplis, `.mcp.json` a la racine du depot enregistre automatiquement `etsy`, `printify` et
`storage` aupres de Claude Code (avec `higgsfield`, en mode connecteur distant — auth via compte Higgsfield,
pas de cle API).
