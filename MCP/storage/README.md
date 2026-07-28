---
type: mcp-server
layer: mcp
created: 2026-07-17
updated: 2026-07-28
status: phase-1-implemented
---

# MCP — storage

## Role

S3-compatible object storage (Cloudflare R2). Used by other MCP servers/agents to persist state that must
survive ephemeral GitHub Actions runners — starting with the Etsy refresh token (see `MCP/etsy`).

## Setup

```bash
cd MCP/storage
npm install
cp .env.example .env   # fill in R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY / R2_BUCKET
npm start               # stdio MCP server
```

Credentials come from a Cloudflare R2 API token (Account → R2 → Manage API Tokens) scoped to the target
bucket.

## Tools

See `interface.md`. 4 tools: `storage_upload`, `storage_download`, `storage_delete`, `storage_list`.

## Tests

`npm test` — Node's built-in test runner. No live R2 bucket is hit; tests cover config loading and error
paths only.

## Statut

Phase 1 — implemented (upload/download/delete/list against R2 via `@aws-sdk/client-s3`).
