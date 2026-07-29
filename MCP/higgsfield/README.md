---
type: mcp-server
layer: mcp
created: 2026-07-17
updated: 2026-07-29
status: phase-2-implemented
---

# MCP — higgsfield

## Role

Image generation via Higgsfield Popcorn Auto (square 1:1 print-safe default) — in-house wrapper
around `@higgsfield/client` v2. Consumed by `Design-Agent` in Phase 4.

D-01's original default was Flux; a live `GET /models` call on 2026-07-29 confirmed no Flux-branded
model exists on this account/API (13 models total). Reda approved Popcorn Auto
(`higgsfield-ai/popcorn/auto`) as the replacement default the same day — closest fast/general-purpose
text2image match to the original intent.

## Setup

```bash
cd MCP/higgsfield
npm install
cp .env.example .env   # fill in HF_API_KEY / HF_API_SECRET
npm start               # stdio MCP server
```

Credentials come from the Higgsfield Cloud dashboard at `cloud.higgsfield.ai`. CI supplies the same
two vars from GitHub Actions Secrets, matching `etsy`/`printify`/`storage`.

## Tools

See `interface.md`. 2 tools: `generate_image`, `get_generation_status`.

## Tests

`npm test` — Node's built-in test runner. No live Higgsfield API call is made; tests cover config
loading, the poll-timeout path, and idempotent retry only.

## Statut

Phase 2 — implemented. Two facts on the record:

- Prompt construction lives in `Design-Agent`, not here — `generate_image` is a thin pass-through
  (D-03).
- Idempotency is scoped to a single MCP server process lifetime. Higgsfield request ids are
  server-assigned UUIDs, and the promptHash-to-request_id map is in-process only, so a process
  restart between a failure and its retry can produce a second artifact. Cross-process durability
  (R2-backed, mirroring `MCP/etsy`'s remote token store) is deliberately deferred to the Phase 5
  failure-handling work.

This server is intentionally not wrapped in `MCP/shared/readonlyGate.ts`, unlike `etsy` and
`printify`, because ROADMAP Phase 2 criterion 1 requires generation to work with only the two
credential vars present.
