# Requirements — EtsyOS MCP Ecosystem

## v1 Requirements

### Audit & Scoring

- [x] **AUDIT-01**: Systematic audit of public MCPs (GitHub, MCP Registry, Smithery, Glama, Awesome MCP, MCP Marketplace) across 6 categories: Market Research, Product Platforms, Assets, Development, Analytics, Productivity
- [x] **AUDIT-02**: Scoring model per candidate MCP (maturity, docs, tests, maintenance, community, security, performance, Claude Code/Workflow Engine/Cloudflare compatibility) driving an install/ignore/build-in-house decision. Full scoring applies to the 4 next-milestone-critical domains (market, seo, assets, analytics) in Phase 1; the other 8 domains + higgsfield get a "not yet audited — deferred" placeholder entry, not a rushed decision (narrowed 2026-07-28 per VISION.md governance gate — see Phase 1 CONTEXT.md D-01/D-02/D-03)
- [x] **AUDIT-03**: Per-domain challenge of ROADMAP.md's assumption that all 12 undeveloped domains will be built proprietary — audit each against open-source alternatives first

### Registry

- [x] **REG-01**: `mcp-registry.yaml` cataloguing every MCP EtsyOS uses or evaluated, with maturity/compat/status metadata
- [ ] **REG-02**: MCP Registry web view inside EtsyOS Control Center

### Install Pipeline

- [ ] **INSTALL-01**: Automated install pipeline for retained MCPs — install, config, tests, docs, Workflow Engine integration, Control Center integration, monitoring, health checks, logs, versioning
- [ ] **INSTALL-02**: Proprietary MCP path (fallback only, for domains lacking a satisfactory open-source match) — tests, README, Docker, GitHub Actions, docs, health endpoint, metrics, versioning

### Adapter Layer

- [ ] **ADAPT-01**: Strict layering — Workflow Engine → Business Services → MCP Layer → external services, via a new Adapter Layer; no business module calls an MCP directly

### MCP Manager

- [ ] **MGR-01**: MCP Manager — install/update/config/monitoring/logs/latency/restart/version/health for every MCP
- [ ] **MGR-02**: Control Center "MCP Center" section — list/version/status/last-used/latency/errors/logs/config/updates/health/usage/docs/deps, with install/uninstall/update/restart/test/disable actions

### Research Hub

- [ ] **RESEARCH-01**: Research Hub orchestrating multiple MCPs in parallel per research query (e.g. trend discovery fan-out across Trends/Pinterest/Reddit/Exa/Firecrawl/Etsy/Printify → fusion → dedup → scoring)

### Maintenance

- [ ] **MAINT-01**: Weekly auto-update routine — detect new versions, new MCPs, deprecated MCPs, refresh registry, propose (never silently apply) updates
- [ ] **MAINT-02**: Security pass per MCP — license, dependency vulnerabilities, permissions, network access, secrets handling, sandboxing — written up as a security report

### Reporting

- [ ] **REPORT-01**: Final report — installed MCPs, recommended-but-not-installed, rejected (with justification), in-house-built, functional coverage matrix, evolution plan

## v2 Requirements (Deferred)

- Nothing explicitly deferred yet — this is the milestone's full scope per PROJECT.md.

## Out of Scope

- Replacing the existing `etsy`/`printify` MCPs without a concrete technical justification — they already satisfy the "prefer existing" principle
- Business logic (Season/Campaign/Product Matching/Learning/Pricing/QA/Workflow Engine) — stays in EtsyOS proper, MCPs are adapters only
- Auto-applying MCP updates to production without human validation
- Resolving the Etsy CRUD write-gate (now done, see AUDIT-03 context), ephemeral-runner refresh-token persistence (now done), and Higgsfield headless-auth issues as part of this milestone — pre-existing Phase 1/3 blockers tracked in base ROADMAP.md

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUDIT-01 | Phase 1 | Complete |
| AUDIT-02 | Phase 1 | Complete |
| AUDIT-03 | Phase 1 | Complete |
| REG-01 | Phase 1 | Complete |
| ADAPT-01 | Backlog 999.1 | Deferred |
| INSTALL-01 | Backlog 999.1 | Deferred |
| INSTALL-02 | Backlog 999.1 | Deferred |
| MGR-01 | Backlog 999.2 | Deferred |
| MGR-02 | Backlog 999.2 | Deferred |
| RESEARCH-01 | Backlog 999.2 | Deferred |
| REG-02 | Backlog 999.2 | Deferred |
| MAINT-01 | Backlog 999.3 | Deferred |
| MAINT-02 | Backlog 999.3 | Deferred |
| REPORT-01 | Backlog 999.3 | Deferred |

**Coverage:** 14/14 v1 requirements mapped (4 active in Phase 1, 10 deferred to Backlog per VISION.md
governance gate — see ROADMAP.md `## Backlog`). No orphans. Phase 1's four requirements (AUDIT-01,
AUDIT-02, AUDIT-03, REG-01) are satisfied by `mcp-registry.yaml` at the repo root and its generated
view in `MCP.md`.
