# Roadmap: EtsyOS — MCP Ecosystem

## Overview

This milestone replaces the old assumption that all 12 unbuilt domain MCPs get built in-house with a supervised, mostly-install ecosystem. Work proceeds as horizontal technical layers, assembled in dependency order: first know what exists and score it (Audit & Registry), then build the single choke point everything must pass through and the pipeline that installs into it (Adapter Layer & Install Pipeline), then make every installed MCP centrally managed, visible, and usable for cross-MCP research (MCP Manager, Research Hub & Control Center), and finally put ongoing security/update discipline and a closing report in place (Maintenance & Final Reporting). Each phase is a complete layer — nothing is user-facing-slice-shaped, because this milestone is infrastructure, not product features.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: MCP Registry & Systematic Audit** - Every candidate MCP across 6 categories is discovered, scored (security hard-gated), and given a documented accept/reject/build decision in `mcp-registry.yaml`.
- [ ] **Phase 2: Adapter Layer & Supervised Install Pipeline** - No business module reaches an external service except through the Adapter Layer; retained MCPs install through a repeatable, tested pipeline (with a proprietary fallback path for domains lacking an OSS match).
- [ ] **Phase 3: MCP Manager, Research Hub & Control Center** - Every MCP is centrally managed and visible from one Control Center screen; a Research Hub fans out research queries across multiple MCPs in parallel.
- [ ] **Phase 4: Maintenance & Final Reporting** - A weekly auto-update routine and per-MCP security reports keep the ecosystem current; a final report closes the milestone with installed/rejected/built coverage and an evolution plan.

## Phase Details

### Phase 1: MCP Registry & Systematic Audit
**Goal**: Every MCP EtsyOS could use — whether already adopted, a candidate, or a rejected alternative — is known, scored against a security-hard-gated rubric, and has a documented install/ignore/build-in-house decision, recorded in a single registry.
**Depends on**: Nothing (first phase)
**Requirements**: AUDIT-01, AUDIT-02, AUDIT-03, REG-01
**Success Criteria** (what must be TRUE):
  1. `mcp-registry.yaml` exists and lists every MCP EtsyOS uses or evaluated across all 6 categories (Market Research, Product Platforms, Assets, Development, Analytics, Productivity), each entry carrying maturity/compat/status metadata.
  2. Every one of the 12 previously-skeleton domains (market, seo, analytics, quality, competitor, pricing, assets, knowledge, experiments, notifications, publishing, higgsfield) has a written install/ignore/build-in-house decision with justification — not just the domains that end up finalists.
  3. The scoring rubric applied to each candidate treats security as a hard pass/fail gate, kept separate from maturity/docs/community/performance averaging.
  4. For any domain fragmented across multiple competing repos (e.g., Search Console, Amazon SP-API, Google Trends), exactly one is selected as the registry entry, with rejected alternatives listed and reasoned in the registry.
**Plans**: TBD

### Phase 2: Adapter Layer & Supervised Install Pipeline
**Goal**: A single Adapter Layer is the only path from business code to any MCP, and retained MCPs from Phase 1's registry install through one repeatable, tested pipeline — with a proprietary-build path as fallback only.
**Depends on**: Phase 1
**Requirements**: ADAPT-01, INSTALL-01, INSTALL-02
**Success Criteria** (what must be TRUE):
  1. Every business-facing call to `etsy`, `printify`, or any newly-installed MCP goes through `Adapters/<domain>/` — a search for direct `MCP/<domain>` imports outside the Adapter Layer returns zero matches in business/agent code.
  2. Running the install pipeline against a Phase 1 "install" decision produces, without manual steps: passing tests, a README, Workflow Engine wiring, and a Control-Center-visible entry.
  3. Attempting to install for a domain Phase 1 marked "build-in-house" instead scaffolds the proprietary path: tests, README, Docker, GitHub Actions, docs, health endpoint, metrics, versioning.
  4. Credentials for every installed MCP resolve centrally through the Adapter Layer/install pipeline rather than being hardcoded per-MCP.
**Plans**: TBD

### Phase 3: MCP Manager, Research Hub & Control Center
**Goal**: Every installed MCP is centrally managed (install/update/monitor/health) and visible from one Control Center screen, and a Research Hub can orchestrate a single research query across multiple MCPs in parallel.
**Depends on**: Phase 2
**Requirements**: MGR-01, MGR-02, RESEARCH-01, REG-02
**Success Criteria** (what must be TRUE):
  1. The MCP Manager can install, update, configure, monitor, restart, and report version/health/latency for any registered MCP, end to end.
  2. Control Center's "MCP Center" section lists every MCP with status/last-used/latency/errors/logs/config/health/usage/docs/deps, and its install/uninstall/update/restart/test/disable actions actually invoke the MCP Manager (not placeholders).
  3. A single Research Hub query fans out in parallel across multiple retained MCPs (e.g. Trends/Pinterest/Reddit/Exa/Firecrawl/Etsy/Printify) and returns a deduped, fused, scored result set.
  4. `mcp-registry.yaml` renders live in the Control Center web view, reflecting Phase 1's registry without a second hand-maintained copy.
**Plans**: TBD
**UI hint**: yes

### Phase 4: Maintenance & Final Reporting
**Goal**: The MCP ecosystem stays current and secure without silent changes, and the milestone closes with a definitive account of what was installed, rejected, and built, plus what remains.
**Depends on**: Phase 1, Phase 2, Phase 3
**Requirements**: MAINT-01, MAINT-02, REPORT-01
**Success Criteria** (what must be TRUE):
  1. A weekly auto-update routine detects new MCP versions, new candidate MCPs, and deprecated MCPs, refreshes the registry, and proposes updates for human approval — never applying them silently.
  2. Every installed MCP has a written security report covering license, dependency vulnerabilities, permissions, network access, secrets handling, and sandboxing.
  3. A final report exists listing installed MCPs, recommended-but-not-installed candidates, rejected candidates (with justification), in-house-built MCPs, a functional coverage matrix, and an evolution plan.
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. MCP Registry & Systematic Audit | 0/TBD | Not started | - |
| 2. Adapter Layer & Supervised Install Pipeline | 0/TBD | Not started | - |
| 3. MCP Manager, Research Hub & Control Center | 0/TBD | Not started | - |
| 4. Maintenance & Final Reporting | 0/TBD | Not started | - |
