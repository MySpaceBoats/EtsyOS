# Interface — MCP seo

## Méthode exposée

`generate_listing_copy`

## Schéma d’entrée

```json
{
  "productDescription": "A calm abstract mountain illustration for a ceramic mug.",
  "category": "Mugs",
  "keywords": ["mountain mug", "minimalist gift"],
  "productTitle": "Minimal Mountain Mug",
  "tone": "warm"
}
```

`productDescription` et `category` sont obligatoires. `keywords`, `productTitle` et `tone` sont facultatifs.

## Schéma de sortie

```json
{
  "title": "Minimal Mountain Mug · mountain gift · handmade style",
  "description": "...",
  "tags": ["mountain mug", "minimalist gift", "unique gift", "home decor", "gift for her", "gift for him", "print on demand", "ceramic mug", "mountain", "minimalist", "decor", "gift idea", "etsy gift"],
  "categories": ["Mugs"],
  "score": 82,
  "source": "offline-heuristic"
}
```

Le serveur garantit `title.length <= 140`, `tags.length === 13` et `tag.length <= 20` pour chaque tag. Une réponse distante qui ne respecte pas ces contraintes est rejetée avec une erreur.
