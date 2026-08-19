# Interface — MCP market

## Méthode exposée

`get_niche_score`

## Schéma d’entrée

```json
{
  "keyword": "minimalist mountain mug",
  "category": "Mugs",
  "season": "evergreen"
}
```

`keyword` est obligatoire et limité à 120 caractères. `category` et `season` sont facultatifs.

## Schéma de sortie

```json
{
  "keyword": "minimalist mountain mug",
  "category": "Mugs",
  "demand": 72,
  "competition": 41,
  "opportunity": 65,
  "monthlyVolumeEstimate": 912,
  "priceMedian": 29.5,
  "seasonality": "evergreen",
  "confidence": "offline",
  "source": "offline-heuristic",
  "notes": "Estimate déterministe locale. Aucune donnée externe n’a été consultée."
}
```

`source` vaut `offline-heuristic` sans API configurée et `market-api` lorsqu’une API externe validée est utilisée. Les résultats hors bornes ou incomplets sont refusés.
