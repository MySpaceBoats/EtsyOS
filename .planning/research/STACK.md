# Stack Research

**Domain:** MCP integration — market/SEO/design-asset MCPs for EtsyOS v1.1 (subsequent milestone; supersedes the v1.0 STACK.md which covered the registry/audit layer itself)
**Researched:** 2026-07-29
**Confidence:** HIGH (market, seo — verified via npm registry API + GitHub API + official docs) / HIGH (higgsfield auth-surface split — verified via 3 independent official sources) / MEDIUM (higgsfield final implementation choice — no candidate has a large track record)

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `.mcp.json` direct entries (existing pattern) | n/a | Wire all 3 new MCPs | Milestone constraint: no Adapter Layer this cycle (Backlog 999.1 stays deferred) — every server is wired exactly the way `etsy`/`printify`/`storage`/`higgsfield` already are in the repo: either `{command:"npm", args:["--prefix","MCP/<name>","start"]}` (local process) or `{type:"http", url, headers}` (remote) |
| `seerxo` (npm, global bin `seerxo-mcp`) | **1.13.0** | SEO domain — Etsy listing titles/descriptions/13 tags | Registry-selected candidate (`mcp-registry.yaml`). Confirmed current on npm as of 2026-07-26 (3 days before this research) and repo pushed same day. stdio transport. Verified integration correction below: the registry's `auth: none` describes the MCP-protocol handshake only — account auth is still required |
| `com.selloracle/etsy-data` (remote HTTP, no local package) | protocol `2025-06-18` | Market domain — niche/demand Blue Ocean scoring | Registry-selected candidate. Pure remote MCP — no npm install; wired directly as a `type:"http"` entry with an `Authorization: Bearer` header, same shape as the current `higgsfield` entry but key-based instead of OAuth |
| `@higgsfield/client` (official Node/TS SDK) | **0.2.1** | Design/asset generation — underlying SDK for a thin in-house MCP wrapper | Resolves the milestone's headless-auth blocker (full writeup below). Official, MIT-licensed, API-key based, matches the project's existing Node/TS MCP pattern |
| `@modelcontextprotocol/sdk` | **1.30.0** current upstream (project's `MCP/storage` already pins `^1.0.0`) | MCP server framework for the higgsfield wrapper | Already a project dependency — reuse it rather than adding a second MCP framework. The existing pin is 30 minor versions behind; bump when building the new wrapper package rather than pinning a stale version into new code |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `zod` | `^3.24.1` (already used in `MCP/storage`) | Input schema validation for the higgsfield wrapper's MCP tool definitions | Reuse — every in-house MCP in this repo (`MCP/storage`) already validates tool args with zod; keep the new higgsfield wrapper consistent |
| `axios` (transitive dep of `@higgsfield/client`) | `^1.6.5` | HTTP client the official SDK uses internally | No direct action needed — pulled in automatically; do not add a second HTTP client for this wrapper |

## Installation

```bash
# seo — global npm install, matches registry decision
npm install -g seerxo@1.13.0

# market — no install; remote HTTP entry only (see .mcp.json below)

# higgsfield — new in-house wrapper package (mirrors MCP/storage's shape)
mkdir -p MCP/higgsfield
cd MCP/higgsfield && npm init -y
npm install @higgsfield/client@0.2.1 @modelcontextprotocol/sdk@^1.30.0 zod@^3.24.1
npm install -D typescript@^5.7.3 @types/node@^22.10.5
```

## .mcp.json Integration Points

```json
{
  "mcpServers": {
    "etsy":     { "command": "npm", "args": ["--prefix", "MCP/etsy", "start"] },
    "printify": { "command": "npm", "args": ["--prefix", "MCP/printify", "start"] },
    "storage":  { "command": "npm", "args": ["--prefix", "MCP/storage", "start"] },

    "market": {
      "type": "http",
      "url": "https://selloracle.com/mcp",
      "headers": { "Authorization": "Bearer ${SELLORACLE_API_KEY}" }
    },
    "seo": {
      "command": "seerxo-mcp",
      "env": { "SEERXO_EMAIL": "${SEERXO_EMAIL}", "SEERXO_API_KEY": "${SEERXO_API_KEY}" }
    },
    "higgsfield": {
      "command": "npm",
      "args": ["--prefix", "MCP/higgsfield", "start"],
      "env": { "HF_API_KEY": "${HF_API_KEY}", "HF_API_SECRET": "${HF_API_SECRET}" }
    }
  }
}
```

**Change from the current `.mcp.json`:** the `higgsfield` entry flips from `{type:"http", url:"https://mcp.higgsfield.ai/mcp"}` (hosted, OAuth-only) to a local `npm --prefix` stdio entry, same shape as `etsy`/`printify`/`storage`. This is the concrete unblock — see rationale below. `market` and `seo` are net-new entries; neither existed in `.mcp.json` before this milestone.

Never hardcode `SELLORACLE_API_KEY`, `SEERXO_API_KEY`, `HF_API_KEY`, `HF_API_SECRET` — source from `.env` (already the pattern in `MCP/etsy`, `MCP/printify`, `MCP/storage`, all launched with `node --env-file-if-exists=.env`).

## Higgsfield Headless/Service-Account Auth — Resolved

This was the milestone's key blocker. Findings cross-verified across `higgsfield.ai/mcp`, `higgsfield.ai/cli`, and the official `@higgsfield/cli` GitHub README:

**Higgsfield has two separate auth surfaces that are easy to conflate:**

1. **Consumer product** — the hosted remote MCP at `mcp.higgsfield.ai/mcp` (currently wired in `.mcp.json`) and the `@higgsfield/cli` (`higgsfield auth login`). Both are **interactive-only**: browser-based OAuth sign-in through a Higgsfield account, explicitly marketed as "No API keys to manage or configure." The official CLI's own troubleshooting docs confirm session tokens are short-lived ("Session expired... re-run `higgsfield auth login`"). **This surface cannot do headless/service-account auth — confirmed directly from official docs, not assumed.** This is why the registry's blocker is real: the current `.mcp.json` entry literally cannot run unattended in a Workflow Engine/CI context.

2. **Higgsfield Cloud API** (`cloud.higgsfield.ai` — a separate developer/API product from the consumer app) — issues a long-lived **API Key + Secret** pair from an account dashboard (`https://cloud.higgsfield.ai/api-keys`), consumed via env vars: `HF_API_KEY` + `HF_API_SECRET` (or a combined `HF_KEY="KEY_ID:KEY_SECRET"`), sent as `Authorization: Key KEY_ID:KEY_SECRET`. This is exactly the shape of a service-account credential, and it's what the official `@higgsfield/client` Node SDK (v0.2.1, MIT) authenticates with. **This is the headless-compatible surface.**

**Resolution:** stop wiring the OAuth-only hosted remote MCP. Build a minimal in-house wrapper (`MCP/higgsfield/`) around the official `@higgsfield/client` SDK, exposed as an MCP stdio server via `@modelcontextprotocol/sdk` — architecturally identical to how `MCP/storage` already wraps `@aws-sdk/client-s3`. Auth becomes two env vars, no browser, no session expiry. This satisfies "no Adapter Layer, direct install matches existing wiring" because it *is* the existing wiring pattern (local npm package + env-var creds), not a new abstraction layer.

Community alternatives considered and rejected for this specific need:
- `higgsfield-mcp` (npm, `Storyvord/higgsfield-mcp`, v0.2.0, published 2026-04-23): **avoid**. Its GitHub repository returns 404 (confirmed via GitHub API) — the source no longer exists or was moved/deleted, so it is unauditable. This is functionally a SEC-4-equivalent failure (no way to audit what the published tarball actually does) even though the npm package itself is still downloadable.
- `higgsfield_ai_mcp` (`geopopos/higgsfield_ai_mcp`, Python, MIT, 38 stars, last pushed 2025-11-03 — about 9 months before this research, just inside the registry's 12-month SEC-2 boundary): technically passes the security hard-gate and does use the correct `HF_API_KEY`/`HF_SECRET` headless pattern, but it is Python/FastMCP-based. Introducing a second language runtime for one MCP server, when the project is Node/TypeScript end to end (`etsy`, `printify`, `storage` all TS), is an avoidable operational cost. Building on the *official* Node SDK is lower-risk than depending on a 5-commit, single-maintainer community wrapper regardless of language.

Update `mcp-registry.yaml`'s `higgsfield` entry from `status: deferred` / `decision: not_yet_audited` to `decision: build_in_house` with this justification once implemented — mirrors the existing `assets`/`analytics` precedent (build-in-house chosen on absence of a suitable *direct-fit* OSS candidate, not by default).

## Integration Correction — seerxo auth is not actually "none"

The registry's `seo` candidate entry records `auth: none`. Verified directly against the `semihbugrasezer/seerxo` README: the MCP binary (`seerxo-mcp`) reads credentials from `~/.seerxo-mcp/config.json`, written by an interactive `seerxo login` step, or from env var overrides `SEERXO_EMAIL` / `SEERXO_API_KEY`. **`auth: none` describes the MCP transport handshake (no bearer token at the protocol level), not the underlying account auth**, which is required for the tool calls to actually work. Not re-litigating the install decision — just flagging that the install step needs one of:
- Run `seerxo login` once interactively before first automated use (writes the local config file), or
- Set `SEERXO_EMAIL` + `SEERXO_API_KEY` env vars for a fully headless setup (preferred — consistent with how `etsy`/`printify` already source credentials from `.env`).

Get `SEERXO_API_KEY` from the seerxo.com account dashboard after signup.

## What NOT to Add

| Avoid | Why | Use Instead |
|-------|-----|--------------|
| Wiring `mcp.higgsfield.ai/mcp` as-is (current `.mcp.json` entry) | OAuth-only, interactive-browser sign-in, cannot run in a Workflow Engine/CI/service context — this is precisely the blocker this milestone must resolve, not carry forward | In-house `MCP/higgsfield` wrapper around `@higgsfield/client` with `HF_API_KEY`/`HF_API_SECRET` |
| `higgsfield-mcp` npm package (Storyvord) | Its source repository no longer exists (404 via GitHub API) — unauditable, functionally equivalent to a security hard-gate failure | Official `@higgsfield/client` SDK, wrapped in-house |
| An Adapter Layer / abstraction shim in front of `market`/`seo`/`higgsfield` | Explicitly out of scope this milestone (Backlog 999.1 stays deferred); direct install matches existing `etsy`/`printify`/`higgsfield` wiring | Direct `.mcp.json` entries, exactly as shown above |
| Re-evaluating the `market`/`seo` candidate selection | Already decided in `mcp-registry.yaml` (D-05/D-06 audit complete); this research verifies integration specifics only | Honor `install_preconditions` already recorded in the registry (human verification steps) |
| A second paid asset-management vendor for higgsfield outputs | `assets` domain is already build-in-house on top of Cloudflare R2 (`MCP/storage`) per the registry's `assets` entry — don't introduce a second asset-of-record system for generated Higgsfield mockups | Persist Higgsfield outputs through the existing `MCP/storage` R2 client |

## Stack Patterns by Variant

**If the candidate MCP is a pure remote HTTP endpoint with key-based auth (`market`):**
- No local install, no version to pin. Record only the endpoint URL, protocol version, and header shape in the registry/`.mcp.json` — same as the existing `higgsfield` `remotes[]`-style entry, but note explicitly that this one is key-based (revocable, headless-safe) rather than OAuth-based.
- Smoke-test `initialize`/`tools/list` before committing the real API key — both are publicly reachable on selloracle without auth, per its own docs.

**If the candidate MCP is a global npm CLI binary with account-based auth (`seo`):**
- Install globally (`npm install -g`), not as a project `package.json` dependency — it does not enter any `MCP/*` lockfile.
- Prefer the env-var auth override (`SEERXO_API_KEY`) over the interactive `login` step for anything that must run unattended (CI, Workflow Engine).

**If the candidate MCP requires OAuth/interactive login only, and the project needs headless use (`higgsfield`, this milestone):**
- Do not accept "no API key needed" marketing copy at face value — check specifically for a separate developer/API product page (here: `cloud.higgsfield.ai`, distinct from the consumer `higgsfield.ai`) before concluding the vendor has no headless path at all.
- If a key/secret developer surface exists, prefer wrapping the *official* SDK in-house over adopting an unofficial community MCP wrapper, unless that community wrapper has a strong maintenance/audit track record (multi-year history, active issues, matches the project's existing runtime).

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|------------------|-------|
| `@higgsfield/client@0.2.1` | `@modelcontextprotocol/sdk@^1.0.0` or later | No known conflicts; `@higgsfield/client`'s only deps are `axios@^1.6.5` and `form-data@^4.0.0`, neither of which collides with `MCP/storage`'s existing `@aws-sdk/client-s3` dependency tree |
| `seerxo@1.13.0` | Node.js (global CLI install) | Installed globally, not as a project dependency — does not enter `package.json`/lockfile of any `MCP/*` package |
| `com.selloracle/etsy-data` MCP protocol | `2025-06-18` protocol version | Confirm the Workflow Engine's MCP client supports this protocol version before wiring; `initialize` and `tools/list` are publicly reachable without a key, so this is smoke-testable before committing the real `SELLORACLE_API_KEY` |

## Sources

- https://claudemarketplaces.com/mcp/com.selloracle/etsy-data — selloracle install/auth/transport/pricing (fetched directly) — HIGH
- https://registry.npmjs.org/seerxo (npm registry API) — version 1.13.0, published 2026-07-26, package created 2025-11-28 — HIGH (primary registry data)
- https://github.com/semihbugrasezer/seerxo — README auth/config details (fetched directly) — HIGH
- https://higgsfield.ai/mcp, https://higgsfield.ai/cli — official product pages confirming OAuth-only, no-API-key consumer auth (fetched directly, cross-verified twice) — HIGH
- https://github.com/higgsfield-ai/cli — official CLI README, confirms interactive-only `auth login`, short-lived sessions (fetched directly) — HIGH
- https://github.com/higgsfield-ai/higgsfield-js — official `@higgsfield/client` SDK README, API key/secret auth format (fetched directly) — HIGH
- https://registry.npmjs.org/@higgsfield/client (npm registry API) — version 0.2.1 — HIGH (primary registry data)
- https://api.github.com/repos/Storyvord/higgsfield-mcp — GitHub API, confirms repo does not exist / 404 — HIGH (primary source)
- https://api.github.com/repos/geopopos/higgsfield_ai_mcp — GitHub API, 38 stars, pushed 2025-11-03, MIT — HIGH (primary source)
- https://github.com/geopopos/higgsfield_ai_mcp — README, `HF_API_KEY`/`HF_SECRET` env vars, cloud.higgsfield.ai/api-keys credential source (fetched directly) — HIGH
- WebSearch aggregate: "cloud.higgsfield.ai api-keys headless CI service account" — corroborates the HF_KEY/HF_API_KEY/HF_API_SECRET env-var pattern — MEDIUM (aggregated search summary; treated as HIGH where it agrees with the direct-fetch sources above)
- mcp-registry.yaml (repo root) — existing candidate audit data for market/seo (source of the decisions this file does not re-litigate)
- .mcp.json (repo root) — existing wiring pattern for etsy/printify/storage/higgsfield

---
*Stack research for: EtsyOS v1.1 market/SEO/design MCP integration*
*Researched: 2026-07-29*
