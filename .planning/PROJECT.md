# EtsyOS — MCP Ecosystem

## What This Is

EtsyOS is a multi-agent automation platform for running an Etsy/Printify print-on-demand business (market research, product creation, publishing, pricing, analytics, learning). This milestone builds its **MCP layer**: the single, supervised integration boundary through which every business agent talks to every external service. The governing principle — never build a proprietary MCP when a mature open-source one already exists — reverses the project's original roadmap, which had scaffolded 12 of 15 domain MCPs as to-be-built proprietary skeletons.

## Core Value

Every external integration EtsyOS needs goes through one identified, supervised MCP — chosen from the open-source ecosystem whenever a mature option exists, built in-house only when none does — and all of it is visible and controllable from one Control Center screen.

## Business Context

- **Customer**: Reda (sole operator of the EtsyOS shop automation)
- **Revenue model**: Print-on-demand product sales on Etsy, fulfilled via Printify
- **Success metric**: % of required external integrations backed by a supervised MCP (target 100%); proprietary-MCP share of that total minimized
- **Strategy notes**: n/a — this milestone is infrastructure, not product strategy

## Requirements

### Validated

- ✓ MCP `etsy` — OAuth2 PKCE wrapper + vendored `etsy-mcp-2026-complete` submodule (50+ tools), CRUD complete, smoke-tested — existing
- ✓ MCP `printify` — personal-token auth + npm `@tsavo/printify-mcp`, CRUD complete, smoke-tested — existing
- ✓ Both already follow the "prefer existing MCP over proprietary" principle this milestone formalizes — existing

### Active

- [ ] MCP Registry (`mcp-registry.yaml`) cataloguing every MCP EtsyOS uses or evaluated, with maturity/compat/status metadata
- [ ] MCP Registry web view inside EtsyOS Control Center
- [ ] Systematic audit of public MCPs (GitHub, MCP Registry, Smithery, Glama, Awesome MCP, MCP Marketplace) across 6 categories: Market Research, Product Platforms, Assets, Development, Analytics, Productivity
- [ ] Scoring model per candidate MCP (maturity, docs, tests, maintenance, community, security, performance, Claude Code/Workflow Engine/Cloudflare compatibility) driving an install/ignore/build-in-house decision
- [ ] Automated install pipeline for retained MCPs: install, config, tests, docs, Workflow Engine integration, Control Center integration, monitoring, health checks, logs, versioning
- [ ] Proprietary MCP path (fallback only, for the 12 skeleton domains lacking a satisfactory open-source match): tests, README, Docker, GitHub Actions, docs, health endpoint, metrics, versioning
- [ ] Strict layering: Workflow Engine → Business Services → MCP Layer → external services, via a new Adapter Layer; no business module calls an MCP directly
- [ ] MCP Manager: install/update/config/monitoring/logs/latency/restart/version/health for every MCP
- [ ] Research Hub: orchestrates multiple MCPs in parallel per research query (e.g. trend discovery fan-out across Trends/Pinterest/Reddit/Exa/Firecrawl/Etsy/Printify → fusion → dedup → scoring)
- [ ] Control Center "MCP Center" section: list/version/status/last-used/latency/errors/logs/config/updates/health/usage/docs/deps, with install/uninstall/update/restart/test/disable actions
- [ ] Weekly auto-update routine: detect new versions, new MCPs, deprecated MCPs, refresh registry, propose (never silently apply) updates
- [ ] Security pass per MCP: license, dependency vulnerabilities, permissions, network access, secrets handling, sandboxing — written up as a security report
- [ ] Final report: installed MCPs, recommended-but-not-installed, rejected (with justification), in-house-built, functional coverage matrix, evolution plan

### Out of Scope

- Replacing the existing `etsy`/`printify` MCPs without a concrete technical justification — they already satisfy the "prefer existing" principle
- Business logic (Season/Campaign/Product Matching/Learning/Pricing/QA/Workflow Engine) — stays in EtsyOS proper, MCPs are adapters only
- Auto-applying MCP updates to production without human validation
- Resolving the Etsy CRUD write-gate, ephemeral-runner refresh-token persistence, and Higgsfield headless-auth issues as part of this milestone — these are pre-existing Phase 1/3 blockers (see Context) tracked in the base ROADMAP.md, not MCP-ecosystem work; may become dependencies if a phase here needs them

## Context

- Brownfield repo, codebase mapped 2026-07-21 (`.planning/codebase/`). Mixes an Obsidian-vault documentation layer (numbered folders) with real code under `MCP/`, `Agents/`, `Core/`, `Infrastructure/`, `Routines/`.
- Existing root docs already partially encode this mission's intent: `MCP.md` documents the "one MCP per domain, no agent talks to an external API directly" contract; `ROADMAP.md` phases 1–6 currently assume all 12 undeveloped domains will be built proprietary — this milestone's audit step should challenge that assumption per-domain before any of those phases execute.
- Known unresolved issues from `.planning/codebase/CONCERNS.md` relevant to sequencing: no write-gate/allowlist on `etsy`/`printify` (Tier 0 security risk), Etsy refresh-token doesn't survive ephemeral GitHub Actions runners, Higgsfield has no headless auth path, and the `etsy-mcp-2026-complete` git submodule has an uncommitted dirty state.
- `.mcp.json` currently wires 3 servers (`etsy`, `printify`, `higgsfield`) directly by name — the Adapter Layer/MCP Manager this milestone introduces will need to reconcile with (or supersede) that file.

## Constraints

- **Architecture**: MCPs communicate only with the Workflow Engine; no business component calls an MCP directly — non-negotiable per mission brief
- **Build policy**: Proprietary MCP development is permitted only when audit finds no mature/maintained/compatible open-source alternative for that functional need
- **Safety**: MCP updates are never auto-applied to production without explicit human validation
- **Compatibility targets**: every catalogued/installed MCP is evaluated for Claude Code, Workflow Engine, Cloudflare, Docker, and GitHub Actions compatibility

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Run this as a GSD milestone in the existing EtsyOS repo (not a new project) | Repo already has real code, git history, and a competing manual ROADMAP.md that this work must reconcile with, not replace blindly | — Pending |
| Treat `etsy` and `printify` MCPs as Validated/existing, not re-audited from scratch | Both already vendor/npm an external MCP rather than being built in-house — they're the existing proof the "prefer existing" principle works | ✓ Good |
| Coarse phase granularity, adaptive model profile, research+plan-check+verifier+drift-guard all enabled | User's explicit config choice for this milestone — high-stakes infra work (external installs, security) warrants the extra verification gates | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-07-21 after initialization*
