# Technology Stack

**Analysis Date:** 2026-07-21

## Languages

**Primary:**
- TypeScript 5.7.3 - All source code (`MCP/etsy/src`, `MCP/printify`) uses native TypeScript support via Node's `--experimental-strip-types` flag

**Secondary:**
- JavaScript - MCP skeleton stubs and configuration files

## Runtime

**Environment:**
- Node.js (no explicit version pinned; uses `--env-file=.env` for environment variable loading)
- GitHub Actions runners (`ubuntu-latest` for all workflows)

**Package Manager:**
- npm (package-lock.json present in `MCP/etsy`)
- Workspaces: each MCP server has its own `package.json` (`MCP/etsy/package.json`, `MCP/printify/package.json`)

## Frameworks

**Core:**
- MCP (Model Context Protocol) servers - 15 domain-specific servers defined in `MCP/` (15 total: etsy, printify, higgsfield, market, seo, analytics, storage, quality, competitor, pricing, assets, knowledge, experiments, notifications, publishing)

**Build/Dev:**
- TypeScript (`typescript@^5.7.3`) - no bundler configured; runs directly via `node --experimental-strip-types`
- GitHub Actions - workflow orchestration (schedule-based routines)

## Key Dependencies

**Critical:**
- `etsy-mcp-2026-complete` (Git submodule, vendored at `MCP/etsy/vendor/etsy-mcp-2026-complete`, MIT license) - 50+ Etsy API v3 tools
- `@tsavo/printify-mcp` (`^0.1.1`, npm package, ISC license) - Printify API integration with full CRUD support

**Infrastructure:**
- `@types/node` (`^22.10.5`) - TypeScript definitions for Node.js APIs

## Configuration

**Environment:**
- `.env` files (gitignored, never committed) - used for:
  - `ETSY_CLIENT_ID` - OAuth2 PKCE client ID
  - `ETSY_SHOP_ID` - Etsy shop identifier
  - `PRINTIFY_API_KEY` - Printify personal access token
  - `PRINTIFY_SHOP_ID` - Printify shop identifier (auto-selected if unset)
  - `HF_API_KEY`, `HF_API_SECRET` - Higgsfield Cloud API credentials (Phase 2)
  - `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` - Cloudflare R2 credentials

**Build:**
- `tsconfig.json` present in `MCP/etsy` - TypeScript configuration
- `.mcp.json` at repository root - registers MCP servers for Claude Code (defines: etsy, printify, storage, higgsfield all as local npm scripts)

**Secrets Management:**
- GitHub Actions secrets (`.github/workflows/*`) - all API keys/credentials managed exclusively via GitHub Actions Secrets and Variables (never in code)
- `.gitignore` - excludes `.env`, `.etsy-tokens.json` (token cache), `node_modules/`

## Platform Requirements

**Development:**
- Git with submodule support (`git clone --recurse-submodules`)
- Node.js (version unspecified, but must support `--env-file` and `--experimental-strip-types`)
- npm (any recent version supporting workspaces pattern)
- Claude Code CLI (configured with MCP server support)
- Obsidian (optional, for Vault navigation)

**Production:**
- GitHub Actions runner (`ubuntu-latest`)
- Cloudflare R2 account (S3-compatible storage)
- Etsy API account (developer.etsy.com) with OAuth2 PKCE enabled
- Printify API account (personal access token)
- Higgsfield Cloud account (API credentials — `HF_API_KEY`/`HF_API_SECRET`)

## Implementation Status

| Component | Status | Notes |
|-----------|--------|-------|
| **Etsy MCP** | Phase 1 ✅ | OAuth2 PKCE wrapper + vendored 50+ tool server (etsy-mcp-2026-complete). Token refresh logic implemented; persistence on CI runners open. |
| **Printify MCP** | Phase 1 ✅ | Bearer token auth + npm package (@tsavo/printify-mcp). Full CRUD support. |
| **Higgsfield MCP** | Phase 2 ✅ | In-house `@higgsfield/client` v2 wrapper (local stdio server). Headless API-key auth (`HF_API_KEY`/`HF_API_SECRET`) — no browser login in the path. |
| **Other MCPs (12)** | Skeleton | market, seo, analytics, storage, quality, competitor, pricing, assets, knowledge, experiments, notifications, publishing all stubs only. |

## Build & Test Commands

**Etsy:**
```bash
npm run authorize          # OAuth2 PKCE one-time setup (interactive)
npm run vendor:build       # Install + build vendored etsy-mcp-2026-complete
npm start                  # Run MCP server (auto-refresh token)
npm test                   # Run tests (Node's built-in test runner)
npm run typecheck          # Type-check only
```

**Printify:**
```bash
npm start                  # Run printify-mcp binary (stdio)
npm test                   # Smoke-test MCP initialize handshake
```

---

*Stack analysis: 2026-07-21*
