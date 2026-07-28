# Interface — MCP storage

## Methodes exposees

| Tool | Read-only | Description |
|---|---|---|
| `storage_upload` | non | Upload un objet (body base64) vers R2 |
| `storage_download` | oui | Telecharge un objet (retourne base64, ou `null` si absent) |
| `storage_delete` | non (destructif) | Supprime un objet |
| `storage_list` | oui | Liste les cles d'un bucket, filtre optionnel par prefixe |

## Schema d'entree

Voir les schemas Zod dans `src/server.ts`.

## Schema de sortie

Chaque tool retourne `{ content: [{ type: "text", text }] }` — texte brut ou JSON stringifie
selon le tool.
