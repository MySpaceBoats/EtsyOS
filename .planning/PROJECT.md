# EtsyOS — MCP Ecosystem

## What This Is

EtsyOS is a multi-agent automation platform for running an Etsy/Printify print-on-demand business (market research, product creation, publishing, pricing, analytics, learning). v1.0 shipped the **MCP audit + registry**: a single `mcp-registry.yaml` cataloguing every MCP EtsyOS uses or evaluated, with a security-hard-gated scoring rubric driving each install/build-in-house/deferred decision. The governing principle — never build a proprietary MCP when a mature open-source one already exists — reverses the project's original roadmap, which had scaffolded 12 of 15 domain MCPs as to-be-built proprietary skeletons.

Per `VISION.md` (North Star, 2026-07-28), success is measured only by the real operational loop (niche → collection → products → listings → QA → drafts → publish → learn) — never by MCP/agent/file count. That gate narrowed v1.0 from a planned 4-phase MCP-ecosystem build-out to just Phase 1 (audit/registry); the remaining tooling (Adapter Layer, MCP Manager, Control Center, maintenance automation) sits deferred in `ROADMAP.md`'s `## Backlog` until a real collection ships or manual MCP management proves it doesn't scale.

## Core Value

Every external integration EtsyOS needs goes through one identified, supervised MCP — chosen from the open-source ecosystem whenever a mature option exists, built in-house only when none does — and all of it is visible and controllable from one Control Center screen. (v1.0 delivered the "identified" half — the registry and audit; "supervised"/Control Center visibility remains Backlog work, deferred per VISION.md until it's shop-facing-value-justified.)

## Business Context

- **Customer**: Reda (sole operator of the EtsyOS shop automation)
- **Revenue model**: Print-on-demand product sales on Etsy, fulfilled via Printify
- **Success metric**: % of required external integrations backed by a supervised MCP (target 100%); proprietary-MCP share of that total minimized
- **Strategy notes**: This milestone is the first business-facing capability (not infra) — it produces a real niche→draft-listing loop, the first slice of VISION.md's operational loop

## Current Milestone: v1.1 Market/SEO/Design MCPs

**Goal:** Wire up `market`, `seo`, and `higgsfield` (design/asset generation) as directly-installed MCPs — same pattern as `etsy`/`printify` — and chain them into the first real niche → draft-listing loop.

**Target features:**
- Resolve higgsfield's headless/service-account auth blocker and audit it properly (currently `not_yet_audited` in the registry)
- Install `market` (selloracle-mcp) and `seo` (seerxo) MCPs directly per their existing registry install decisions, honoring each candidate's `install_preconditions`
- Build the loop: niche input → `market` (demand/niche analysis) → `higgsfield` (design generation) → Printify (existing, product creation) → `seo` (listing copy) → an Etsy draft
- No Adapter Layer this milestone (Backlog 999.1 stays deferred) — direct install matches the existing etsy/printify/higgsfield wiring in `.mcp.json`
- Stops before QA/publish/analytics/learning (later VISION.md loop stages) — those are future milestones

## Requirements

### Validated

- ✓ MCP `etsy` — OAuth2 PKCE wrapper + vendored `etsy-mcp-2026-complete` submodule (50+ tools), CRUD complete, smoke-tested — existing
- ✓ MCP `printify` — personal-token auth + npm `@tsavo/printify-mcp`, CRUD complete, smoke-tested — existing
- ✓ Both already follow the "prefer existing MCP over proprietary" principle this milestone formalizes — existing
- ✓ AUDIT-01: Systematic audit of public MCPs across 6 categories — v1.0
- ✓ AUDIT-02: Security-hard-gated scoring model driving install/ignore/build-in-house decisions — v1.0
- ✓ AUDIT-03: Per-domain OSS-alternative challenge before any proprietary build — v1.0 (assets/analytics both confirmed build-in-house only after an OSS search came up empty)
- ✓ REG-01: `mcp-registry.yaml` cataloguing every MCP EtsyOS uses or evaluated — v1.0

### Active

- [ ] Higgsfield headless/service-account auth resolved + properly audited (registry entry updated from `not_yet_audited`)
- [ ] `market` MCP (selloracle-mcp) installed directly, honoring its install_preconditions
- [ ] `seo` MCP (seerxo) installed directly, honoring its install_preconditions
- [ ] Niche → draft-listing loop: market → higgsfield → Printify → seo → Etsy draft, end to end

### Out of Scope

- Replacing the existing `etsy`/`printify` MCPs without a concrete technical justification — they already satisfy the "prefer existing" principle
- Business logic (Season/Campaign/Product Matching/Learning/Pricing/QA/Workflow Engine) — stays in EtsyOS proper, MCPs are adapters only
- Auto-applying MCP updates to production without human validation
- Resolving the Etsy CRUD write-gate or ephemeral-runner refresh-token persistence as part of this milestone — pre-existing blockers tracked in the base ROADMAP.md, unrelated to market/seo/design (Higgsfield's auth blocker, by contrast, IS in scope this milestone — see Current Milestone above)
- REG-02 (Control Center registry view), INSTALL-01/02 (install pipeline), ADAPT-01 (Adapter Layer), MGR-01/02 (MCP Manager + Control Center), RESEARCH-01 (Research Hub), MAINT-01/02 (weekly maintenance + security pass), REPORT-01 (final coverage report) — deferred to `ROADMAP.md ## Backlog` (999.1-999.3) per the VISION.md governance gate; none produce shop-facing value yet. Revisit once a first real collection ships or v1.0's manual/ad-hoc registry approach shows it doesn't scale.

## Context

- Brownfield repo, codebase mapped 2026-07-21 (`.planning/codebase/`). Mixes an Obsidian-vault documentation layer (numbered folders) with real code under `MCP/`, `Agents/`, `Core/`, `Infrastructure/`, `Routines/`.
- `mcp-registry.yaml` (repo root) is now the single source of truth for MCP status/decisions; `MCP.md` is a generated view of it (`Scripts/regen-mcp-md.mjs`, byte-identity gated) — no longer a second hand-maintained document.
- v1.0 shipped: 15 domains catalogued across 6 categories, `market`/`seo` marked install (both small/new, human-verification precondition before Backlog 999.1 acts on them), `assets`/`analytics` marked build-in-house (OSS search came up empty), 8 domains + `higgsfield` explicitly "not yet audited — deferred."
- Known unresolved issues from `.planning/codebase/CONCERNS.md` relevant to sequencing: no write-gate/allowlist on `etsy`/`printify` (Tier 0 security risk), Etsy refresh-token doesn't survive ephemeral GitHub Actions runners, Higgsfield has no headless auth path, and the `etsy-mcp-2026-complete` git submodule has an uncommitted dirty state. None of these were in v1.0 scope.
- `.mcp.json` currently wires 3 servers (`etsy`, `printify`, `higgsfield`) directly by name — still unreconciled; whichever milestone eventually builds the Adapter Layer/MCP Manager (Backlog 999.1) needs to reconcile with or supersede this file.
- ~67K LOC in the repo (ts/js/mjs/yaml/md, excluding the `etsy-mcp-2026-complete` vendor submodule) as of v1.0 close.

## Constraints

- **Architecture**: MCPs communicate only with the Workflow Engine; no business component calls an MCP directly — non-negotiable per mission brief
- **Build policy**: Proprietary MCP development is permitted only when audit finds no mature/maintained/compatible open-source alternative for that functional need
- **Safety**: MCP updates are never auto-applied to production without explicit human validation
- **Compatibility targets**: every catalogued/installed MCP is evaluated for Claude Code, Workflow Engine, Cloudflare, Docker, and GitHub Actions compatibility

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Run this as a GSD milestone in the existing EtsyOS repo (not a new project) | Repo already has real code, git history, and a competing manual ROADMAP.md that this work must reconcile with, not replace blindly | ✓ Good |
| Treat `etsy` and `printify` MCPs as Validated/existing, not re-audited from scratch | Both already vendor/npm an external MCP rather than being built in-house — they're the existing proof the "prefer existing" principle works | ✓ Good |
| Coarse phase granularity, adaptive model profile, research+plan-check+verifier+drift-guard all enabled | User's explicit config choice for this milestone — high-stakes infra work (external installs, security) warrants the extra verification gates | ✓ Good — verification caught nothing wrong, but the drift/byte-identity gate and security threat register gave real, demonstrated proof (not just claims) |
| VISION.md North Star + 4-question governance gate narrowed v1.0 from 4 planned phases to Phase 1 only | Phases 2-4 (Adapter Layer, MCP Manager, Control Center, maintenance) produce no shop-facing value until a real niche→listing loop exists | ✓ Good — shipped a fast, useful registry instead of speculative infrastructure |
| Security hard-gate (SEC-1..SEC-5) kept structurally separate from the averaged maturity/docs/community score | A candidate can't buy its way past a security failure with good docs/community scores | ✓ Good — demonstrated concretely: `image-worker-mcp` hard-rejected (`failed_rules: [SEC-2]`) despite being "otherwise a clean, well-shaped, MIT-licensed fit" |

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
*Last updated: 2026-07-28 after v1.0 milestone*
