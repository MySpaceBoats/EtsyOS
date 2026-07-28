# Roadmap: EtsyOS — MCP Ecosystem

## Overview

Per `VISION.md` (North Star, 2026-07-28): success is never measured by MCP/agent/file count — only by the
real operational loop (niche → collection → products → listings → QA → drafts → publish → learn). Applying
that governance gate to this milestone trimmed it from 4 phases to 1: Phase 1 (audit + registry) is fast,
prevents wasted proprietary builds, and is worth doing before scaling to 12 domains. Phases 2-4 (Adapter
Layer, MCP Manager UI, Control Center, weekly maintenance automation) produce no shop-facing value and were
moved to `## Backlog` below — deferred, not deleted, and worth revisiting once a first real collection ships
or once Phase 1's results show the manual/ad-hoc approach doesn't scale.

**Next after Phase 1:** build `market`/`seo`/`design` MCPs + agents directly (the first real niche-to-draft
loop), checking each against Phase 1's registry inline rather than building more ecosystem tooling first.

## Phases

**Phase Numbering:**

- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: MCP Registry & Systematic Audit** - Every candidate MCP across 6 categories is discovered, scored (security hard-gated), and given a documented accept/reject/build decision in `mcp-registry.yaml`.

## Phase Details

### Phase 1: MCP Registry & Systematic Audit

**Goal**: Every MCP EtsyOS could use — whether already adopted, a candidate, or a rejected alternative — is known, scored against a security-hard-gated rubric, and has a documented install/ignore/build-in-house decision, recorded in a single registry.
**Depends on**: Nothing (first phase)
**Requirements**: AUDIT-01, AUDIT-02, AUDIT-03, REG-01
**Success Criteria** (what must be TRUE):

  1. `mcp-registry.yaml` exists and lists every MCP EtsyOS uses or evaluated across all 6 categories (Market Research, Product Platforms, Assets, Development, Analytics, Productivity), each entry carrying maturity/compat/status metadata.
  2. The 4 next-milestone-critical domains (market, seo, assets, analytics) each have a written install/ignore/build-in-house decision with justification. The remaining 8 domains + higgsfield (quality, competitor, pricing, knowledge, experiments, notifications, publishing) have an explicit "not yet audited — deferred" placeholder entry in the registry, not a rushed decision (narrowed 2026-07-28 per VISION.md governance gate, see Phase 1 CONTEXT.md D-01/D-02).
  3. The scoring rubric applied to each candidate treats security as a hard pass/fail gate, kept separate from maturity/docs/community/performance averaging.
  4. For any domain fragmented across multiple competing repos (e.g., Search Console, Amazon SP-API, Google Trends), exactly one is selected as the registry entry, with rejected alternatives listed and reasoned in the registry.

**Plans**: 2/2 plans executed

Plans:
**Wave 1**

- [x] 01-01-PLAN.md — Author `mcp-registry.yaml` (repo root): 6 categories, D-05/D-06 scoring rubric, 15 server entries (3 adopted, 4 audited with decisions + rejected alternatives, 8 deferred placeholders)

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 01-02-PLAN.md — Make `MCP.md` a generated view of the registry (`Scripts/regen-mcp-md.mjs` + root `package.json`/js-yaml), and close out REQUIREMENTS.md traceability

## Progress

**Execution Order:**
Phase 1 only. See `## Backlog` for deferred phases.

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. MCP Registry & Systematic Audit | 2/2 | In Progress|  |

## Backlog

Deferred 2026-07-28 per `VISION.md` governance gate (question 2: "necessary now or can it be deferred?").
Not deleted — the requirement mapping and success criteria below are ready to reinstate as real phases once
justified (e.g. after a first collection ships, or if Phase 1's audit shows manual MCP management doesn't
scale).

### Phase 999.1: Adapter Layer & Supervised Install Pipeline (BACKLOG)

**Goal**: A single Adapter Layer is the only path from business code to any MCP, and retained MCPs from Phase 1's registry install through one repeatable, tested pipeline — with a proprietary-build path as fallback only.
**Requirements**: ADAPT-01, INSTALL-01, INSTALL-02
**Success Criteria** (what must be TRUE):

  1. Every business-facing call to `etsy`, `printify`, or any newly-installed MCP goes through `Adapters/<domain>/` — a search for direct `MCP/<domain>` imports outside the Adapter Layer returns zero matches in business/agent code.
  2. Running the install pipeline against a Phase 1 "install" decision produces, without manual steps: passing tests, a README, Workflow Engine wiring, and a Control-Center-visible entry.
  3. Attempting to install for a domain Phase 1 marked "build-in-house" instead scaffolds the proprietary path: tests, README, Docker, GitHub Actions, docs, health endpoint, metrics, versioning.
  4. Credentials for every installed MCP resolve centrally through the Adapter Layer/install pipeline rather than being hardcoded per-MCP.

### Phase 999.2: MCP Manager, Research Hub & Control Center (BACKLOG)

**Goal**: Every installed MCP is centrally managed (install/update/monitor/health) and visible from one Control Center screen, and a Research Hub can orchestrate a single research query across multiple MCPs in parallel.
**Requirements**: MGR-01, MGR-02, RESEARCH-01, REG-02
**Success Criteria** (what must be TRUE):

  1. The MCP Manager can install, update, configure, monitor, restart, and report version/health/latency for any registered MCP, end to end.
  2. Control Center's "MCP Center" section lists every MCP with status/last-used/latency/errors/logs/config/health/usage/docs/deps, and its install/uninstall/update/restart/test/disable actions actually invoke the MCP Manager (not placeholders).
  3. A single Research Hub query fans out in parallel across multiple retained MCPs (e.g. Trends/Pinterest/Reddit/Exa/Firecrawl/Etsy/Printify) and returns a deduped, fused, scored result set.
  4. `mcp-registry.yaml` renders live in the Control Center web view, reflecting Phase 1's registry without a second hand-maintained copy.

**UI hint**: yes

### Phase 999.3: Maintenance & Final Reporting (BACKLOG)

**Goal**: The MCP ecosystem stays current and secure without silent changes, and the milestone closes with a definitive account of what was installed, rejected, and built, plus what remains.
**Requirements**: MAINT-01, MAINT-02, REPORT-01
**Success Criteria** (what must be TRUE):

  1. A weekly auto-update routine detects new MCP versions, new candidate MCPs, and deprecated MCPs, refreshes the registry, and proposes updates for human approval — never applying them silently.
  2. Every installed MCP has a written security report covering license, dependency vulnerabilities, permissions, network access, secrets handling, and sandboxing.
  3. A final report exists listing installed MCPs, recommended-but-not-installed candidates, rejected candidates (with justification), in-house-built MCPs, a functional coverage matrix, and an evolution plan.
