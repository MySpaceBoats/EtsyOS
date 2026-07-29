# Interface — MCP higgsfield

Local stdio MCP server.

## Methodes exposees

| Tool | Read-only | Description |
|---|---|---|
| `generate_image` | non | Popcorn Auto text-to-image, square 1:1 default, 60s poll cap |
| `get_generation_status` | oui | Verifie le statut d'une generation par `request_id` |

## Schema d'entree

Voir les schemas Zod dans `src/server.ts`.

- `generate_image`: `prompt` (string, requis — un prompt deja finalise ; aucun prompt engineering
  n'a lieu dans ce serveur), `aspect_ratio` (string, optionnel, defaut `1:1`).
- `get_generation_status`: `request_id` (string, requis, restreint au charset `[A-Za-z0-9_-]`).

## Schema de sortie

Chaque tool retourne l'enveloppe standard `{ content: [{ type: "text", text }] }` portant du JSON.

- `generate_image` retourne `request_id` et `url` en cas de succes. Un timeout ou un statut
  terminal non-complete revient comme un resultat d'erreur MCP, jamais comme une URL.
- `get_generation_status` retourne le statut brut du job.
