# Roadmap: EtsyOS — MCP Ecosystem

## Milestones

- ✅ **v1.0 MCP Registry & Systematic Audit** — Phase 1 (shipped 2026-07-28). Full details: `.planning/milestones/v1.0-ROADMAP.md`.
- 📋 **Next** — build `market`/`seo`/`design` MCPs + agents directly (the first real niche→draft loop), checking each against v1.0's registry inline rather than building more ecosystem tooling first. Scope with `/gsd-new-milestone`.

## Phases

<details>
<summary>✅ v1.0 MCP Registry & Systematic Audit (Phase 1) — SHIPPED 2026-07-28</summary>

- [x] Phase 1: MCP Registry & Systematic Audit (2/2 plans) — completed 2026-07-28

Full goal, success criteria, and plan history archived at `.planning/milestones/v1.0-ROADMAP.md`.

</details>

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|-----------------|--------|-----------|
| 1. MCP Registry & Systematic Audit | v1.0 | 2/2 | Complete | 2026-07-28 |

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
