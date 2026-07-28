---
type: mcp-server
layer: mcp
created: 2026-07-17
updated: 2026-07-17
status: phase-1-vendored
---

# MCP — printify

## Role

Printify API access via the published npm package
[`@tsavo/printify-mcp`](https://github.com/TSavo/printify-mcp) (ISC license). `src/run.ts` is a thin wrapper
that execs the vendored binary through the shared read-only gate (see below).

## Read-only gate

The vendored binary exposes full CRUD (`create_product`, `update_product`, `delete_product`,
`publish_product`, `upload_image`, ...), not just reads, and carries no MCP tool annotations to distinguish
them. `src/run.ts` routes every call through `MCP/shared/readonlyGate.ts`, which allows only tools whose
name starts with `get_` or `list_`, blocking everything else unless `ALLOW_WRITES=true` is set — e.g. once
the `Quality-Agent` gate exists upstream and a routine is ready to publish.

## Setup

```bash
cd MCP/printify
npm install
cp .env.example .env   # Printify > My Profile > Connections > Generate personal access token
npm start                # runs the vendored `printify-mcp` bin through the read-only gate (stdio)
```

## Tools

Shop management, product CRUD, blueprint/variant browsing, image upload, plus optional AI image generation
(Replicate) — full list in the
[upstream README](https://github.com/TSavo/printify-mcp#available-tools). Write tools are blocked by the
read-only gate above until `ALLOW_WRITES=true` is set.

## Auth

Personal access token (Bearer), no OAuth, no expiry. `PRINTIFY_SHOP_ID` is optional — the server
auto-selects the account's first shop if unset.

## Updating

Bump the pinned version in `package.json` (`@tsavo/printify-mcp`), then `npm install`.

## Tests

`npm test` — smoke-tests the `printify-mcp` binary against a real MCP `initialize` handshake, plus a
read-only gate test confirming a write tool (`create_product`) is blocked by default (Node's built-in test
runner, no framework).

## Statut

Phase 1 — auth wired to the upstream `@tsavo/printify-mcp` package, smoke-tested end to end, write tools
blocked by the read-only gate.
