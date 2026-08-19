# Niche-To-Draft

Cette routine transforme un mot-clé de niche en proposition de listing Etsy. Elle enchaîne `market → higgsfield → storage → printify → seo → etsy-draft`, journalise chaque étape avec un `runId` et compense la création Printify si une étape ultérieure échoue.

## Dry-run par défaut recommandé

```bash
node Routines/Niche-To-Draft/run.mjs --niche="minimalist mountain mug" --dry-run
```

Le dry-run appelle les MCP d’analyse et SEO en mode local, mais ne dépense aucun crédit Higgsfield et ne crée aucun objet Printify/Etsy.

## Exécution live contrôlée

L’exécution live exige explicitement `ALLOW_WRITES=true`, ainsi que les identifiants et secrets appropriés. Les variables non secrètes attendues sont `PRINTIFY_BLUEPRINT_ID`, `PRINTIFY_PROVIDER_ID`, `PRINTIFY_VARIANT_ID`, `ETSY_SHOP_ID`, `ETSY_TAXONOMY_ID`, `ETSY_CATEGORY` et, si nécessaire, `PRINTIFY_PRICE_CENTS`/`ETSY_PRICE`. Les secrets restent dans l’environnement ou les secrets GitHub.

```bash
ALLOW_WRITES=true node Routines/Niche-To-Draft/run.mjs --niche="minimalist mountain mug"
```

Chaque exécution écrit `Core/state/runs/<runId>.ndjson` et `Core/state/runs/<runId>.json`. La routine n’est pas planifiée automatiquement ; elle doit être déclenchée manuellement ou par `workflow_dispatch` après validation des secrets et des paramètres de boutique.
